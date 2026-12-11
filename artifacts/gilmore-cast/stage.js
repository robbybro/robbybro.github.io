/* Where the Gilmore Girls cast went: the drawing.
 *
 * Cast members are cubes, movies are spheres, and a flat ribbon joins a movie to each cast member in it.
 * This file knows nothing about the cast data: app.js hands it a list of bodies with positions and label
 * text, and it tells app.js which body was tapped. Label text reaches the page through textContent only.
 *
 * It draws a frame only when something changed (a turn, a zoom, a selection, a new scene, a resize),
 * and never while the tab is hidden or the stage is scrolled off the screen.
 *
 * three.js is vendored under vendor/three/ (see the README). Imports are by name; no loaders.
 */
import {
  AmbientLight, BackSide, BoxGeometry, BufferGeometry, Color, DirectionalLight, DoubleSide, Float32BufferAttribute,
  InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, OrthographicCamera, Scene, SphereGeometry,
  Vector3, WebGLRenderer
} from "./vendor/three/three.module.js";
import { OrbitControls } from "./vendor/three/OrbitControls.js";

const MAX_PIXEL_RATIO = 2;
const MAX_BUFFER_PIXELS = 4000000;        // width x height x ratio squared
const CAMERA_DISTANCE = 200000;           // an orthographic camera: distance changes nothing on screen
const TILT_LIMIT = 80;                    // degrees from level, both ways
const ZOOM_OUT_LIMIT = 0.5, ZOOM_IN_LIMIT = 8;   // times the starting view
const LINE_WIDTH = 1.5, LINE_WIDTH_PICKED = 3;   // CSS px on screen at every zoom
const SMALL_RING = 1.5;                   // CSS px around a small movie
const DIM = 0.67;                         // how far an unselected body fades toward the background
const LABEL_FONT = '14px system-ui, -apple-system, "Segoe UI", sans-serif';
const LABEL_FONT_STRONG = "700 " + LABEL_FONT;
const LABEL_LINE = 18;                    // px
const TAP_SLOP = 8;                       // px a pointer may move and still count as a tap
const DEGREES = Math.PI / 180;

/* Creates the drawing inside options.view. Throws when this browser will not give a hardware WebGL
 * context; the caller shows the text block instead and the lists carry on.
 *
 *   view      element the canvas goes into (it sets the size)
 *   overlay   element for labels and rings, laid over the canvas
 *   logic     the pure functions from logic.js
 *   onPick({kind: "p" or "m", id} or null), onView({canZoomIn, canZoomOut, canTiltUp, canTiltDown}),
 *   onResize(), onLost(), onRestored()
 */
function createStage(options) {
  const { view, overlay, logic } = options;
  const safe = (value, low, high) => logic.clamp(value, low, high);

  const canvas = document.createElement("canvas");
  // Asked for here, not left to three.js, so a refusal is a quiet null and not a console error.
  const context = canvas.getContext("webgl2", {
    alpha: false, antialias: true, depth: true, stencil: false,
    failIfMajorPerformanceCaveat: true,     // no software rendering: a phone without a working GPU gets the lists
    powerPreference: "low-power"
  });
  if (!context) { throw new Error("no hardware WebGL"); }
  const renderer = new WebGLRenderer({ canvas, context, antialias: true, failIfMajorPerformanceCaveat: true });
  canvas.setAttribute("aria-hidden", "true");   // the summary, the details and the lists are the text of this picture
  view.insertBefore(canvas, view.firstChild);

  const scene = new Scene();
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, CAMERA_DISTANCE * 2);
  scene.add(camera);
  // The light rides with the camera, so a body's shading is the same from every side.
  // Together they give a face turned to the light the body's own color, and a face turned away about two thirds of it.
  const light = new DirectionalLight(0xffffff, 0.36 * Math.PI);
  light.position.set(-0.6, 0.9, 0);          // up and to the left of the reader
  light.target.position.set(0, 0, -1);       // shining into the stage
  camera.add(light);
  camera.add(light.target);
  scene.add(new AmbientLight(0xffffff, 0.64 * Math.PI));

  const controls = new OrbitControls(camera, canvas);
  canvas.style.touchAction = "";            // the stylesheet decides (auto until the reader turns dragging on)
  controls.enablePan = false;
  controls.enableDamping = false;
  controls.minPolarAngle = (90 - TILT_LIMIT) * DEGREES;
  controls.maxPolarAngle = (90 + TILT_LIMIT) * DEGREES;

  const sphere = new SphereGeometry(1, 16, 12);
  const box = new BoxGeometry(1, 1, 1);
  const dummy = new Object3D();
  const point = new Vector3();
  const towardReader = new Vector3();
  const across = new Vector3();
  const along = new Vector3();
  const measurer = document.createElement("canvas").getContext("2d");

  let colors = readColors();
  let current = { bodies: [], lines: [], fit: 1, center: { x: 0, y: 0, z: 0 } };
  let meshes = null;             // {movies, rings, cubes, ribbons} for the current scene
  let marks = { selected: null, near: new Set(), found: new Set() };
  let flat = [];                 // the bodies on screen at the last frame: {x, y, r, rx, ry, kind, depth, shown}
  let labelled = [];             // keys that carried a label at the last frame
  let labelBoxes = [];           // where those labels are: {at, left, top, w, h}; a tap on a label selects its body
  let cubeNow = logic.cubeOutline(logic.CUBE / 2, 0, 0);   // the outline every cube has on screen in the current view
  let titlesFirst = false;       // the reader's switch: movie titles are placed before cast members' names
  let lastTap = null;            // where the last tap was and what it picked, so a second tap there picks the next
  let boxes = new Map();         // label text + weight -> its measured lines and size
  let size = { width: 0, height: 0 };
  let drag = false;
  let lost = false;
  let onScreen = true;
  let queued = false;
  let pending = false;           // something changed while the stage could not be seen
  let frames = 0;
  let down = null;
  const labelPool = new Map();   // body key -> {node, text} for the label on screen
  const ringPool = [];

  // ---------------------------------------------------------------- colors, from the stylesheet

  function readColors() {
    const style = getComputedStyle(view);
    const read = (name) => new Color(style.getPropertyValue(name).trim());
    return {
      surface: read("--surface"), movie: read("--draw-movie"), cast: read("--draw-cast"),
      ring: read("--draw-ring"), line: read("--draw-line"), lineDim: read("--draw-line-dim"), lineStrong: read("--ink")
    };
  }

  // ---------------------------------------------------------------- the scene

  function clearScene() {
    if (!meshes) { return; }
    [meshes.movies, meshes.rings, meshes.cubes, meshes.ribbons].forEach((mesh) => {
      if (!mesh) { return; }
      scene.remove(mesh);
      mesh.material.dispose();
      if (mesh.isInstancedMesh) { mesh.dispose(); } else { mesh.geometry.dispose(); }
    });
    meshes = null;
  }

  /* next = {bodies: [{key, kind, id, x, y, z, r, hollow, small, home, nameAt, label, order, lead}], lines: [[i, j]], fit, center}.
   * lead: the largest movie on show, whose label is placed early.
   * order: the place a body's label takes among its kind (cast members by hits, movies by box office).
   * keepView leaves the camera where the reader put it (a group was added); otherwise the view starts over. */
  function setScene(next, keepView) {
    clearScene();
    boxes = new Map();
    flat = [];                   // what was on screen belongs to the scene that is going
    labelled = [];
    labelBoxes = [];
    lastTap = null;
    // The ceilings are checked again here, before any object is made.
    if (!logic.withinCaps(next.bodies.length, next.lines.length)) {
      next = { bodies: [], lines: [], fit: 1, center: { x: 0, y: 0, z: 0 } };
    }
    current = next;
    const movies = current.bodies.filter((body) => body.kind === "m");
    const cubes = current.bodies.filter((body) => body.kind === "p");
    const ringed = movies.filter((body) => body.small);
    meshes = { movies: null, rings: null, cubes: null, ribbons: null, movieList: movies, cubeList: cubes, ringList: ringed };
    if (movies.length) {
      meshes.movies = new InstancedMesh(sphere, new MeshLambertMaterial({ color: 0xffffff }), movies.length);
      movies.forEach((body, at) => {
        dummy.position.set(safe(body.x, -1e5, 1e5), safe(body.y, -1e5, 1e5), safe(body.z, -1e5, 1e5));
        dummy.scale.setScalar(safe(body.r, 0.01, 1000));
        dummy.updateMatrix();
        meshes.movies.setMatrixAt(at, dummy.matrix);
      });
      scene.add(meshes.movies);
    }
    if (ringed.length) {
      // A shell seen from inside: it shows as a ring around the sphere it holds.
      meshes.rings = new InstancedMesh(sphere, new MeshBasicMaterial({ color: 0xffffff, side: BackSide }), ringed.length);
      scene.add(meshes.rings);
    }
    if (cubes.length) {
      meshes.cubes = new InstancedMesh(box, new MeshLambertMaterial({ color: 0xffffff }), cubes.length);
      cubes.forEach((body, at) => {
        dummy.position.set(safe(body.x, -1e5, 1e5), safe(body.y, -1e5, 1e5), safe(body.z, -1e5, 1e5));
        dummy.scale.setScalar(safe(body.r * 2, 0.01, 1000));
        dummy.rotation.set(0, logic.CUBE_TURN * DEGREES, 0);   // a corner toward the reader at the start, so it reads as a cube and not a square
        dummy.updateMatrix();
        meshes.cubes.setMatrixAt(at, dummy.matrix);
      });
      dummy.rotation.set(0, 0, 0);
      scene.add(meshes.cubes);
    }
    if (current.lines.length) {
      // Every line in one mesh: four corners each, moved to face the reader before each frame.
      const geometry = new BufferGeometry();
      geometry.setAttribute("position", new Float32BufferAttribute(new Float32Array(current.lines.length * 12), 3));
      geometry.setAttribute("color", new Float32BufferAttribute(new Float32Array(current.lines.length * 12), 3));
      const corners = [];
      current.lines.forEach((line, at) => { corners.push(at * 4, at * 4 + 1, at * 4 + 2, at * 4, at * 4 + 2, at * 4 + 3); });
      geometry.setIndex(corners);
      meshes.ribbons = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide }));
      meshes.ribbons.frustumCulled = false;
      scene.add(meshes.ribbons);
    }
    controls.minZoom = current.fit * ZOOM_OUT_LIMIT;
    controls.maxZoom = current.fit * ZOOM_IN_LIMIT;
    paint();
    if (keepView) {
      camera.zoom = safe(camera.zoom, controls.minZoom, controls.maxZoom);
      camera.updateProjectionMatrix();
      invalidate();
    } else {
      reset();
    }
  }

  /* Colors for the current selection: the selected body, its neighbours and search matches keep
   * their color; with a selection, everything else fades toward the background. */
  function paint() {
    if (!meshes) { return; }
    const dimming = marks.selected !== null;
    const lit = (body) => !dimming || body.key === marks.selected || marks.near.has(body.key);
    const shade = new Color();
    const tint = (mesh, list, base) => {
      if (!mesh) { return; }
      list.forEach((body, at) => {
        shade.copy(body.hollow ? colors.surface : base);
        if (!lit(body)) { shade.lerp(colors.surface, DIM); }
        mesh.setColorAt(at, shade);
      });
      mesh.instanceColor.needsUpdate = true;
    };
    tint(meshes.movies, meshes.movieList, colors.movie);
    tint(meshes.cubes, meshes.cubeList, colors.cast);
    if (meshes.rings) {
      meshes.ringList.forEach((body, at) => {
        shade.copy(colors.ring);
        if (!lit(body)) { shade.lerp(colors.surface, DIM); }
        meshes.rings.setColorAt(at, shade);
      });
      meshes.rings.instanceColor.needsUpdate = true;
    }
    if (meshes.ribbons) {
      const color = meshes.ribbons.geometry.getAttribute("color");
      current.lines.forEach((line, at) => {
        const picked = lineIsPicked(line);
        const use = picked ? colors.lineStrong : (dimming ? colors.lineDim : colors.line);
        for (let corner = 0; corner < 4; corner++) { color.setXYZ(at * 4 + corner, use.r, use.g, use.b); }
      });
      color.needsUpdate = true;
    }
    renderer.setClearColor(colors.surface);
  }

  function lineIsPicked(line) {
    if (marks.selected === null) { return false; }
    const a = current.bodies[line[0]].key, b = current.bodies[line[1]].key;
    return a === marks.selected || b === marks.selected;
  }

  function setMarks(next) {
    marks = { selected: next.selected || null, near: new Set(next.near || []), found: new Set(next.found || []) };
    paint();
    invalidate();
  }

  // ---------------------------------------------------------------- frames

  /* The one place a frame is asked for. Nothing is drawn while the tab is hidden, the stage is
   * off the screen, or the context is lost; the change is remembered and drawn when it can be seen. */
  function invalidate() {
    if (lost) { return; }
    if (document.visibilityState !== "visible" || !onScreen) { pending = true; return; }
    if (queued) { return; }
    queued = true;
    window.requestAnimationFrame(() => {
      queued = false;
      if (lost) { return; }
      if (document.visibilityState !== "visible" || !onScreen) { pending = true; return; }
      pending = false;
      draw();
    });
  }

  function draw() {
    const zoom = safe(camera.zoom, 0.001, 1000);
    camera.updateMatrixWorld();
    camera.getWorldDirection(towardReader).negate();

    if (meshes && meshes.rings) {
      meshes.ringList.forEach((body, at) => {
        dummy.position.set(safe(body.x, -1e5, 1e5), safe(body.y, -1e5, 1e5), safe(body.z, -1e5, 1e5));
        dummy.scale.setScalar(safe(body.r + SMALL_RING / zoom, 0.01, 2000));
        dummy.updateMatrix();
        meshes.rings.setMatrixAt(at, dummy.matrix);
      });
      meshes.rings.instanceMatrix.needsUpdate = true;
    }
    if (meshes && meshes.ribbons) {
      const position = meshes.ribbons.geometry.getAttribute("position");
      current.lines.forEach((line, at) => {
        const a = current.bodies[line[0]], b = current.bodies[line[1]];
        const half = (lineIsPicked(line) ? LINE_WIDTH_PICKED : LINE_WIDTH) / 2 / zoom;
        along.set(b.x - a.x, b.y - a.y, b.z - a.z);
        across.crossVectors(along, towardReader);
        const length = across.length();
        // A line seen end-on has no width to draw.
        if (length > 1e-6) { across.multiplyScalar(half / length); } else { across.set(0, 0, 0); }
        const ax = safe(across.x, -1e3, 1e3), ay = safe(across.y, -1e3, 1e3), az = safe(across.z, -1e3, 1e3);
        position.setXYZ(at * 4, safe(a.x - ax, -1e5, 1e5), safe(a.y - ay, -1e5, 1e5), safe(a.z - az, -1e5, 1e5));
        position.setXYZ(at * 4 + 1, safe(a.x + ax, -1e5, 1e5), safe(a.y + ay, -1e5, 1e5), safe(a.z + az, -1e5, 1e5));
        position.setXYZ(at * 4 + 2, safe(b.x + ax, -1e5, 1e5), safe(b.y + ay, -1e5, 1e5), safe(b.z + az, -1e5, 1e5));
        position.setXYZ(at * 4 + 3, safe(b.x - ax, -1e5, 1e5), safe(b.y - ay, -1e5, 1e5), safe(b.z - az, -1e5, 1e5));
      });
      position.needsUpdate = true;
    }

    renderer.render(scene, camera);
    frames += 1;

    // A cube's outline on screen changes as the view turns; every cube has the same one.
    const now = getView();
    const cube = logic.cubeOutline(logic.CUBE / 2 * zoom, now.azimuth, Math.PI / 2 - now.polar);
    cubeNow = cube;
    flat = current.bodies.map((body) => {
      point.set(body.x, body.y, body.z).project(camera);
      const x = (point.x + 1) / 2 * size.width, y = (1 - point.y) / 2 * size.height;
      const rx = body.kind === "p" ? cube.rx : body.r * zoom, ry = body.kind === "p" ? cube.ry : body.r * zoom;
      return { x, y, rx, ry, r: Math.max(rx, ry), kind: body.kind, depth: -point.z,     // depth grows toward the reader
        shown: x >= 0 && y >= 0 && x <= size.width && y <= size.height };
    });
    drawOverlay();
    options.onView(limits());
  }

  // ---------------------------------------------------------------- labels and rings (HTML over the canvas)

  function boxFor(text, strong) {
    const key = (strong ? "b:" : "r:") + text;
    if (!measurer) { return { lines: [], w: 0, h: 0, folded: null }; }   // no way to measure text: no labels; the details still name everything
    if (!boxes.has(key)) {
      measurer.font = strong ? LABEL_FONT_STRONG : LABEL_FONT;
      const measure = (words) => measurer.measureText(words).width;
      const limit = size.width < 600 ? 132 : 220;
      const boxed = logic.labelBox(text, measure, limit, LABEL_LINE);
      // The same words on two lines of about equal length, for where one line has no room.
      const folded = boxed.lines.length === 1 && text.indexOf(" ") !== -1 ? logic.labelBox(text, measure, Math.max(40, boxed.w * 0.62), LABEL_LINE) : null;
      boxed.folded = folded && folded.lines.length === 2 ? folded : null;
      boxes.set(key, boxed);
    }
    return boxes.get(key);
  }

  function drawOverlay() {
    // In order: the selection and its neighbours, the largest movie (it carries its amount, so size can be
    // read on the stage), search matches, then cast members by hits and movies by box office; with the
    // reader's switch on, movies before cast members.
    const ranked = [];
    const seen = new Set();
    const offer = (at) => {
      const body = current.bodies[at];
      if (seen.has(at) || !body.label || !flat[at].shown) { return; }
      seen.add(at);
      const strong = body.kind === "p" || body.key === marks.selected;
      const boxed = boxFor(body.label, strong);
      // Three lines is too much for the stage (the details and lists have the words), except for the
      // selection and the one label that is always shown.
      if (boxed.lines.length > 2 && body.key !== marks.selected && body.lead !== true) { return; }
      // A title first tries the side facing away from its cube.
      // A label with a place kept for it (every name, and the largest movie's label) tries that first.
      const prefer = body.nameAt >= 0 ? body.nameAt
        : (body.home >= 0 && flat[body.home] ? logic.placeFacing(flat[at].x - flat[body.home].x, flat[at].y - flat[body.home].y) : 0);
      ranked.push({ at, self: at, body, strong, boxed, first: body.kind === "p", prefer, always: body.lead === true,
        x: flat[at].x, y: flat[at].y, rx: flat[at].rx, ry: flat[at].ry, w: boxed.w, h: boxed.h,
        folded: boxed.folded ? { w: boxed.folded.w, h: boxed.folded.h } : null });
    };
    const byOrder = (kind) => current.bodies.map((body, at) => at).filter((at) => current.bodies[at].kind === kind)
      .sort((a, b) => current.bodies[a].order - current.bodies[b].order);
    current.bodies.forEach((body, at) => { if (body.key === marks.selected) { offer(at); } });
    current.bodies.forEach((body, at) => { if (marks.near.has(body.key)) { offer(at); } });
    current.bodies.forEach((body, at) => { if (body.lead === true) { offer(at); } });
    current.bodies.forEach((body, at) => { if (marks.found.has(body.key)) { offer(at); } });
    (titlesFirst ? ["m", "p"] : ["p", "m"]).forEach((kind) => byOrder(kind).forEach(offer));

    const places = logic.placeLabels(ranked, flat, size, logic.MAX_LABELS, cubeNow);
    const used = new Set();
    labelled = [];
    labelBoxes = [];
    ranked.forEach((item, at) => {
      const place = places[at];
      if (!place) { return; }
      let held = labelPool.get(item.body.key);
      if (!held) {
        held = { node: document.createElement("div"), text: null };
        labelPool.set(item.body.key, held);
        overlay.appendChild(held.node);
      }
      const node = held.node;
      const shape = place.folded ? item.boxed.folded : item.boxed;
      const text = shape.lines.join("\n");
      if (held.text !== text) {
        node.textContent = "";
        shape.lines.forEach((line) => {
          const span = document.createElement("span");
          span.textContent = line;
          node.appendChild(span);
        });
        held.text = text;
      }
      node.className = "label" + (item.strong ? " strong" : "") + " " + place.side;
      node.style.width = shape.w + "px";
      node.style.transform = "translate(" + place.left + "px, " + place.top + "px)";
      used.add(item.body.key);
      labelled.push(item.body.key);
      labelBoxes.push({ at: item.at, left: place.left, top: place.top, w: shape.w, h: shape.h });
    });
    labelPool.forEach((held, key) => {
      if (!used.has(key)) { held.node.remove(); labelPool.delete(key); }
    });

    // Rings: 3 px on the selection and on search matches, 2 px on the selection's neighbours.
    const rings = [];
    current.bodies.forEach((body, at) => {
      if (!flat[at].shown) { return; }
      const kind = body.key === marks.selected ? "picked" : (marks.near.has(body.key) ? "near" : (marks.found.has(body.key) ? "found" : ""));
      if (kind && rings.length < logic.MAX_LABELS) { rings.push({ kind, x: flat[at].x, y: flat[at].y, r: flat[at].r }); }
    });
    while (ringPool.length < rings.length) {
      const node = document.createElement("div");
      overlay.appendChild(node);
      ringPool.push(node);
    }
    ringPool.forEach((node, at) => {
      const ring = rings[at];
      if (!ring) { node.hidden = true; return; }
      const across = Math.round((ring.r + (ring.kind === "near" ? 4 : 5)) * 2);
      node.hidden = false;
      node.className = "ring " + ring.kind;
      node.style.width = across + "px";
      node.style.height = across + "px";
      node.style.transform = "translate(" + Math.round(ring.x - across / 2) + "px, " + Math.round(ring.y - across / 2) + "px)";
    });
  }

  // ---------------------------------------------------------------- the view

  function limits() {
    const polar = controls.getPolarAngle();
    return {
      canZoomIn: camera.zoom < controls.maxZoom * 0.999, canZoomOut: camera.zoom > controls.minZoom * 1.001,
      canTiltUp: polar > controls.minPolarAngle + 0.001, canTiltDown: polar < controls.maxPolarAngle - 0.001
    };
  }

  function place(azimuth, polar, zoom, target) {
    controls.target.set(safe(target.x, -1e5, 1e5), safe(target.y, -1e5, 1e5), safe(target.z, -1e5, 1e5));
    const p = safe(polar, controls.minPolarAngle, controls.maxPolarAngle);
    camera.position.set(
      controls.target.x + CAMERA_DISTANCE * Math.sin(p) * Math.sin(azimuth),
      controls.target.y + CAMERA_DISTANCE * Math.cos(p),
      controls.target.z + CAMERA_DISTANCE * Math.sin(p) * Math.cos(azimuth));
    camera.zoom = safe(zoom, controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix();
    camera.lookAt(controls.target);
    controls.update();
    invalidate();
  }

  function reset() {
    place(0, (90 - logic.RESET_TILT) * DEGREES, current.fit, current.center);
  }

  function setView(saved) {
    place(saved.azimuth, saved.polar, saved.zoom, saved.target);
  }

  /* Where the reader is looking from. fit is the starting zoom of the scene on show, so zoom / fit is how far they zoomed. */
  function getView() {
    return { azimuth: controls.getAzimuthalAngle(), polar: controls.getPolarAngle(), zoom: camera.zoom, fit: current.fit,
      target: { x: controls.target.x, y: controls.target.y, z: controls.target.z } };
  }

  function turn(degrees) {           // positive: the drawing turns to the right
    controls.rotateLeft(safe(degrees, -360, 360) * DEGREES);
    invalidate();
  }

  function tilt(degrees) {           // positive: toward looking down from above
    controls.rotateUp(safe(degrees, -180, 180) * DEGREES);
    invalidate();
  }

  function zoomBy(factor) {
    camera.zoom = safe(camera.zoom * safe(factor, 0.01, 100), controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix();
    invalidate();
  }

  /* Puts a body in the middle of the stage, keeping the angle and the zoom. */
  function focusOn(key) {
    const body = current.bodies.find((candidate) => candidate.key === key);
    if (!body) { return; }
    const now = getView();
    place(now.azimuth, now.polar, now.zoom, body);
  }

  function resize() {
    const width = Math.round(view.clientWidth), height = Math.round(view.clientHeight);
    if (!(width > 0) || !(height > 0)) { return false; }
    const changed = width !== size.width || height !== size.height;
    size = { width, height };
    let ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    if (width * height * ratio * ratio > MAX_BUFFER_PIXELS) { ratio = Math.sqrt(MAX_BUFFER_PIXELS / (width * height)); }
    renderer.setPixelRatio(Math.min(ratio, MAX_PIXEL_RATIO));
    renderer.setSize(width, height, false);
    camera.left = -width / 2;
    camera.right = width / 2;
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    boxes = new Map();
    return changed;
  }

  // ---------------------------------------------------------------- input

  /* Before OrbitControls sees a pointer or the wheel, decide whether it may act:
   * a finger turns the drawing only when the reader has turned dragging on (otherwise it scrolls the page);
   * the wheel zooms only with Ctrl or Cmd held, or with the switch on (otherwise it scrolls the page). */
  function onPointerDown(event) {
    controls.enabled = !(event.pointerType === "touch" && !drag);
    controls.enableZoom = true;
    down = { x: event.clientX, y: event.clientY, view: getView() };
  }
  function onWheel(event) {
    controls.enabled = true;
    controls.enableZoom = drag || event.ctrlKey || event.metaKey;
  }
  function onClick(event) {
    if (lost || !down || Math.hypot(event.clientX - down.x, event.clientY - down.y) > TAP_SLOP) { return; }
    // A tap is not a turn: a pointer that moved a little on its way up leaves the view where it was.
    const now = getView();
    if (now.azimuth !== down.view.azimuth || now.polar !== down.view.polar) { setView(down.view); }
    const edge = canvas.getBoundingClientRect();
    const x = event.clientX - edge.left, y = event.clientY - edge.top;
    // A label is part of its body: a tap on the words selects what they name.
    const onLabel = labelBoxes.filter((box) => x >= box.left && x <= box.left + box.w && y >= box.top && y <= box.top + box.h)[0];
    let at = -1;
    if (onLabel) {
      at = onLabel.at;
      lastTap = null;
    } else {
      // Every body the tap could mean, nearest first. A second tap on the same spot takes the next one.
      const near = logic.pickBodies(flat.map((body) => (body.shown ? body : { x: -1e6, y: -1e6, r: 0, kind: body.kind })), x, y);
      const again = lastTap && Math.hypot(x - lastTap.x, y - lastTap.y) <= TAP_SLOP ? near.indexOf(lastTap.at) : -1;
      at = near.length ? near[(again + 1) % near.length] : -1;
      lastTap = at === -1 ? null : { x, y, at };
    }
    const id = at === -1 ? null : Number(current.bodies[at].id);
    // A hit reaches the data only as a kind and a whole number.
    options.onPick(at !== -1 && Number.isSafeInteger(id) ? { kind: current.bodies[at].kind === "p" ? "p" : "m", id } : null);
  }
  function onLost(event) {
    event.preventDefault();
    lost = true;
    options.onLost();
  }
  function onRestored() {
    options.onRestored();
  }
  function onVisible() {
    if (pending) { invalidate(); }
  }
  function onScheme() {
    colors = readColors();
    paint();
    invalidate();
  }

  view.addEventListener("pointerdown", onPointerDown, true);
  view.addEventListener("wheel", onWheel, { capture: true, passive: true });
  canvas.addEventListener("click", onClick);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  controls.addEventListener("change", invalidate);
  document.addEventListener("visibilitychange", onVisible);
  // Older browsers have no addEventListener on a media query: there the colors stay as they were at load.
  const scheme = window.matchMedia("(prefers-color-scheme: dark)");
  if (scheme.addEventListener) { scheme.addEventListener("change", onScheme); }
  const sizes = new ResizeObserver(() => { if (resize()) { options.onResize(); } });
  sizes.observe(view);
  const sight = new IntersectionObserver((entries) => {
    onScreen = entries[entries.length - 1].isIntersecting;
    if (onScreen && pending) { invalidate(); }
  });
  sight.observe(view);
  resize();

  function dispose() {
    lost = true;                 // no frame after this
    view.removeEventListener("pointerdown", onPointerDown, true);
    view.removeEventListener("wheel", onWheel, { capture: true });
    canvas.removeEventListener("click", onClick);
    canvas.removeEventListener("webglcontextlost", onLost);
    canvas.removeEventListener("webglcontextrestored", onRestored);
    controls.removeEventListener("change", invalidate);
    document.removeEventListener("visibilitychange", onVisible);
    if (scheme.removeEventListener) { scheme.removeEventListener("change", onScheme); }
    sizes.disconnect();
    sight.disconnect();
    controls.dispose();
    clearScene();
    sphere.dispose();
    box.dispose();
    renderer.dispose();
    canvas.remove();
    labelPool.forEach((held) => held.node.remove());
    labelPool.clear();
    ringPool.forEach((node) => node.remove());
    ringPool.length = 0;
  }

  return {
    setScene, setMarks, turn, tilt, zoomBy, reset, focusOn, getView, dispose,
    setView,
    setDrag(on) { drag = on === true; },
    /* The reader's switch: on, movie titles are placed before cast members' names. */
    setTitlesFirst(on) { titlesFirst = on === true; invalidate(); },
    /* The size a label with this text will have, in px: {w, h}. */
    measure(text, strong) { const boxed = boxFor(text, strong === true); return { w: boxed.w, h: boxed.h }; },
    size() { return { width: size.width, height: size.height }; },
    /* What a test or a capture script may read: what is on screen now. Nothing about the device. */
    inspect() {
      const now = getView();
      return {
        frames,
        camera: camera.type,
        turn: Math.round(now.azimuth / DEGREES * 10) / 10,
        tilt: Math.round((90 - now.polar / DEGREES) * 10) / 10,
        zoom: Math.round(camera.zoom / current.fit * 1000) / 1000,
        scale: camera.zoom,
        bodies: current.bodies.map((body, at) => ({
          key: body.key, kind: body.kind, hollow: body.hollow,
          x: flat[at] ? Math.round(flat[at].x * 10) / 10 : null, y: flat[at] ? Math.round(flat[at].y * 10) / 10 : null,
          r: Math.round(body.r * camera.zoom * 100) / 100,
          rx: flat[at] ? Math.round(flat[at].rx * 100) / 100 : null, ry: flat[at] ? Math.round(flat[at].ry * 100) / 100 : null,
          depth: flat[at] ? flat[at].depth : null,
          labelled: labelled.indexOf(body.key) !== -1
        })),
        cube: cubeNow.points.map((corner) => ({ x: corner.x, y: corner.y })),
        labels: labelBoxes.map((box) => ({ key: current.bodies[box.at].key, left: box.left, top: box.top, w: box.w, h: box.h })),
        lines: current.lines.length
      };
    }
  };
}

// app.js is a classic script and ran first; it left this hook for the drawing to announce itself.
if (window.GilmoreCastPage && typeof window.GilmoreCastPage.attach === "function") {
  window.GilmoreCastPage.attach(createStage);
}
