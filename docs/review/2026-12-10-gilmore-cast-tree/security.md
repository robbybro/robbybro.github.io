---
seat: CISO
agent: hatch-security (fresh seat, no part in the build)
round: 1
date: 2026-12-10
range: c1004fe..e06ad9a (HEAD e06ad9a; working tree has build.md modified and captures/ untracked, nothing under artifacts/ changed)
---

# CISO implementation review, round 1: gilmore-cast 3D drawing

Counts: P1 0, P2 0, P3 7. Cross-seat notes carry no weight.

## Findings

1. P3 (note, pre-commit) -- the review folder's `captures/` (untracked, 63 entries, 9,752 KB) and the modified `build.md` will publish within 5 minutes of the Lead's commit; the whole repo is served (`curl` of `/docs/review/.../build.md` gave 200, 38,485 B; `/captures/evidence.json` gave 404 because it is not committed yet) -- `du -sk captures` = 9752; `grep -cE "/Users|/Volumes|beelzebub|userAgent|hostname" captures/evidence.json` = 0; `build.md:90` has only the home-relative `~/.cache/gilmore-cast/vendor-fBGR03/` -- Commit with explicit paths; decide on 9.7 MB of PNGs in a public repo (no secret or machine path found in them or in evidence.json).
2. P3 -- Only the entry module has SRI; the three vendored files, `logic.js` and `app.js` have none, and the hashes are pinned only by a test, not at runtime -- `index.html:190-193` (`integrity` on `stage.js` only); `tests/logic.test.js:690-697` -- Accepted: this is what 2026-12-10 T2.4 said ("covers the entry only"). Same host serves both index and files, so SRI here is a tripwire, not a boundary. No fix.
3. P3 -- `three` 0.187.0 has no provenance attestation (`dist.attestations` absent, checked now). The builder's tag-`r187` comparison I did **not** re-run (no WebFetch of 1.4 MB files); what I did verify is registry equality and tarball equality (item 1 below) -- registry packument integrity equals README:66 -- Accepted residual (principle 23). Re-run the tag diff at the next update.
4. P3 -- Staleness window: GitHub Pages sends `cache-control: max-age=600`; after an update that changes `stage.js`, a browser holding the old `stage.js` with the new `index.html` (or the reverse) fails the integrity check and falls back to the text block for up to 10 minutes. Fails closed, lists work -- `curl -sI .../stage.js`: `cache-control: max-age=600` -- Say so in the README update steps; no code change.
5. P3 -- Layout cost on "Show 40 more": each press re-lays out everything; builder measured about 1.3 s on this desktop at 13 groups (`build.md:301`), unmeasured on a phone. User-initiated only (a URL cannot raise `batches`: `app.js:57` starts at 1 and only `app.js:835-838` raises it), bounded by 2,000/10,000 caps (`logic.js:22-23`, checked at `app.js:346`, `stage.js:139`). Main-thread stall on the reader's own device, no money or data cost -- Optional: stop offering "Show more" after a count the builder measures on a phone.
6. P3 -- `window.GilmoreCastPage.inspect()` stays public (`app.js:667-674`, `stage.js:588-608`). Returns: frame count, camera type, turn/tilt/zoom, each body's key (`p<id>`/`m<id>`), screen position and radius, label boxes, line count. No device, GPU, storage or cookie value; nothing that is not already on the page or in `data/cast.js`. `attach` is first-call-wins (`app.js:669`). Reachable only by a script of this origin, and `script-src 'self'` allows no other -- Acceptable on the public page; no fix. (A same-origin script can already read the DOM and `window.GILMORE_CAST`.)
7. P3 (not in this diff, observed) -- A `curl -I` of `https://robbybro.com/artifacts/gilmore-cast/` returned no `strict-transport-security`, and `stage.js` returns `access-control-allow-origin: *` (GitHub Pages default) -- headers shown by `curl -sI` above; nothing in the repo can set either -- Platform limit, unchanged by this change; CORS `*` exposes only public static files. Recorded once.

## 1. Vendored files (question 1 of the brief)

| Check | Result |
|---|---|
| sha256 of the four files vs README:77-80 | Equal for all four: `three.module.js` 104f5614..., `three.core.js` 613e370f..., `OrbitControls.js` a747d56d..., `LICENSE` 8b378ebe... (`shasum -a 256`) |
| Registry integrity for three 0.187.0 | Reached `registry.npmjs.org` (allowed domain, not a sandbox denial). Packument `dist.integrity` = `sha512-Qiu7R+Cmh8...WY8etA==` = README:66; I downloaded the tarball and recomputed sha512: equal. `tar -tzf | grep -vc '^package/'` = 0. `deprecated` none, `attestations` none |
| Edit scope | `cmp` of tarball vs committed: `three.module.js`, `three.core.js`, `LICENSE` identical. `diff` of `OrbitControls.js` prints exactly line 12: `} from 'three';` to `} from './three.module.js';`. `grep -nE "from *['\"]three['\"]" vendor/three/*.js` = 0 |
| Sink grep on the three scripts (`eval(`, `new Function`, `[^a-zA-Z.]Function\(`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `Worker(`, `WebSocket`, `sendBeacon`, `importScripts`, `WEBGL_debug_renderer_info`, `UNMASKED`, storage, `cookie`, `postMessage`, `cssText`, `setAttribute('style'`, `createElement('style'|'script')`) | 0 hits. `OrbitControls.js`: 0 hits on the whole list including `fetch(`, `XMLHttpRequest`, `toDataURL`, timers, `getExtension` |
| Remaining hits, all in `three.core.js` | `:6913` `canvas.toDataURL` (ImageUtils.getDataURL), `:45076` JSDoc, `:45253/45291/45362-63` comments, `:45625` `fetch( req )` (FileLoader), `:50914` warn string, `:51026` `fetch( url ...)` (ImageBitmapLoader). `three.module.js:15904/16219` `preserveDrawingBuffer = false` default |
| Reachable from the page? | No. `stage.js:12-17` imports 18 names: AmbientLight, BackSide, BoxGeometry, BufferGeometry, Color, DirectionalLight, DoubleSide, Float32BufferAttribute, InstancedMesh, Mesh, MeshBasicMaterial, MeshLambertMaterial, Object3D, OrthographicCamera, Scene, SphereGeometry, Vector3, WebGLRenderer, plus `OrbitControls`. None is on the T2.6 list (a Python pass over `three.module.js:6` found only `UniformsUtils` and the internal `WebXRController` matching `Loader|Cache|Utils|Audio|Video|XR|Compressed`; `three.module.js` has no `Loader` or `ImageUtils` reference outside comments). `three.module.js` re-exports every loader name (line 7) but a named import does not run them. `connect-src 'none'` and `img-src 'self' data:` are the second lock. `WebXRController` exists inside the renderer but XR is off by default and nothing calls `renderer.xr` |
| GPU fingerprint | `grep -nE "debug_renderer|getParameter\( *(gl\.)?(UNMASKED|VENDOR|RENDERER)"` on `three.module.js` = 0. `stage.js`, `app.js`, `logic.js`: `getExtension`, `hardwareConcurrency`, `preserveDrawingBuffer`, `toDataURL`, `toBlob` = 0 |
| Own scripts, wider sweep | `eval(`, `new Function`, `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `fetch(`, `XMLHttpRequest`, `WebSocket`, `importScripts`, `Worker(`, `Loader`, `import(`, `import *`, storage, `clipboard`, `window.open`, `sendBeacon`, `postMessage`, `cookie`, `setInterval`: 0 in `stage.js`, `app.js`, `logic.js`, `index.html`. Only `setTimeout` at `app.js:385` and `:739`, both with function arguments. `requestAnimationFrame` once, `stage.js:257`. `restart`, `alphaTarget`, `setAnimationLoop`: 0 |
| Tests | `node --test tests/logic.test.js`: 46 pass, 0 fail. I did not run the browser suite |
| Live equals committed | `curl | shasum` of `index.html`, `stage.js`, `logic.js`, `app.js`, `style.css`, and the four vendor files: all same as the working tree (= HEAD for these paths) |

## 2. The builder's two "impossible as written" claims

- **T2.2 / T2.4 / T2.5 (app.js stays classic, stage.js is the one module): ruled accepted.** The three constraints cannot all hold. T2.4 needs the lists to render when any import fails; a static import that fails rejects the entire module graph, so if `app.js` were the module the lists would go with it. T2.5 bans the escape (a dynamic `import()`). The builder's split keeps each intent: SRI on the entry module (`index.html:192`, value equals my recomputed `openssl dgst -sha384 stage.js`), named imports only, the greps run on all three own files (0 hits above), `app.js` fails closed (`app.js:630-647`, `:863-869`). Amend 2026-12-10 T2.2/T2.4/T2.5 to name `stage.js` where they say `app.js`. Residual: `app.js` and `logic.js` have no SRI (finding 2).
- **T1.7 (one `https?://` on a code line, `three.core.js:1865`): ruled accepted.** It is `document.createElementNS( 'http://www.w3.org/1999/xhtml', name )`: a namespace identifier that the browser never requests. Every other hit in the vendored files is in a comment or a URL inside text (`:7525`, `:32539-40`). The file is byte-identical to the tarball, so the line cannot be removed without breaking T1.5. The README records it (README:84). Amend T1.7 to say "no URL the code can request".

## 3. CSP, SRI, URL state, the hook

- CSP: `index.html:5` is byte-identical to `c1004fe`'s line (`git show c1004fe:... | grep Content-Security` equals the current line). No `'unsafe-eval'`, `'unsafe-inline'`, `blob:`, worker or wasm directive. WebGL needs none. No inline script, no `<style>`, no `style=`, no `on*=`, no `importmap`, `<iframe>`, `<form>` in `index.html` (grep = 0). CSSOM style writes only (`stage.js:71,386-387,414-416`, `app.js:117,449-450`), allowed under `style-src 'self'`. The browser-side zero-violation claim is the builder's capture run; I did not drive a browser.
- Module script: `integrity="sha384-t4G44v..."` equals the sha384 of the shipped `stage.js`; the live file's hash equals the working tree's.
- URL state: `?bar=` is `settings.indexOf(Number(...))`, `?eps=` is `EPISODE_STEPS.indexOf(Number(...))` with `[1,5,10,50,100]` (`logic.js:20`, `app.js:696-699`), `?guests` is `=== "1"`; no `parseInt`, no clamp. `Number("1.0")` or `"0x5"` map to a listed value, harmless. `eps[]=1` is a different key. `#p`/`#m` use `/^#p(\d{1,12})$/` and `/^#m(\d{1,12})$/` (`app.js:746-747`), 12 digits stays under 2^53, then `isDrawn` (a `Set`) or `model.byId.get` (a `Map`); a miss is ignored. `#m1;alert(1)`, `#mx`: no regex match, then `SECTION_IDS.indexOf` = -1, nothing happens. Ids are checked at load (`logic.js:106`, `isCount` = safe integer, `>= 0`). View state (turn, tilt, zoom) is never written (`app.js:679-692`, `replaceState` only). Open redirect: none; no `location =`, `window.open`, `assign`, `href` set from data (grep `href` in the three own scripts = 0; the `<a href>` values are literals in `index.html`).
- `inspect()`: finding 6.

## 4. Labels and the detail panel

- Every data string reaches the DOM through `textContent`: `app.js:31` (`el`), `stage.js:378-382` (label spans), the `<option>` text and the `aria-label` values (`app.js:98,184`: attribute values, not markup). `innerHTML`-class sinks: 0 (above).
- Class names are fixed literals or numbers from a closed set: `place.side` is one of `"after"|"before"|"below"|"above"` (`logic.js:471-478`, returned at `:936`); `ring.kind` is `"picked"|"near"|"found"` (`stage.js:400`); label widths and positions are numbers from `measureText` and layout, written to `style.*` (CSSOM). `dataset.value` holds `String(number)` and is read back through `Number()` and a list check (`app.js:321-324,795-802`).
- The panel's movie titles are **buttons, not links**: `textButton` (`app.js:95-101`, `:506`) that call `select(...)`. They link nowhere; no `href` is built from data anywhere. The lead's premise "rendered as links" is not what the code does, which is the safer shape. The one external link is the literal TMDB `<a>` in the footer (`index.html:180`, `rel="noopener noreferrer"`).
- Pick path: `stage.js:517-519` `Number(id)`, `Number.isSafeInteger`, then `{kind: "p"|"m", id}`; `app.js:562-563` `isDrawn` before `select`.

## 5. Caps and loops

| Control | Where |
|---|---|
| 40 cast members shown at once | `BATCH = 40` `logic.js:21` |
| 2,000 bodies, 10,000 lines, 150 labels | `logic.js:22-24`; `withinCaps` `:399`; checked before layout `app.js:344-346` and again before any object `stage.js:139`; labels `placeLabels(..., logic.MAX_LABELS)` `stage.js:360` (`logic.js:65` stops at the limit); rings `stage.js:401` |
| Pixel ratio and buffer | `stage.js:19-20,482-484` (ratio at most 2; scaled so width x height x ratio^2 stays at or under 4,000,000) |
| `failIfMajorPerformanceCaveat: true`, `powerPreference: "low-power"`, failure falls back | `stage.js:48-54`; `app.js:643-647` |
| Render on demand, pause hidden/off-screen | one `requestAnimationFrame`, `stage.js:252-264`, gated by `visibilityState`, `IntersectionObserver` (`:549-553`) and `lost`. `controls.enableDamping = false`, no auto-rotate (`:72-73`); `OrbitControls.js` has no timer or `requestAnimationFrame` |
| Context loss | `stage.js:521-528,541-542` (`preventDefault`, stop drawing); rebuild `app.js:656-664`, `MAX_REBUILDS = 3`, counter never resets, then `drawingFailed()`; "Try again" goes through the same `rebuild()` so it is bounded too |
| Teardown | `stage.js:556-578` (`controls.dispose()`, geometries, materials, `renderer.dispose()`; no `forceContextLoss`, at most 4 contexts per page load) |
| Geometry numbers | every coordinate passes `logic.clamp` (`logic.js:405-409`: non-finite becomes low or 0) before `setMatrixAt` or the position buffer (`stage.js:150-152,273-294`) |

## 6. Published size and what is public

- `vendor/` is 2,132 KB (`du -sk`), under the 2.5 MB ceiling; four files only (`ls -la vendor/three`).
- The whole repo is served: `tests/capture.js` (200, 28,318 B), `tests/page.test.js` (200, 108,064 B), `model/fetch.py`, `README.md` all return 200. Machine-path grep (`/Users/robby|/Volumes/|beelzebub|@gmail|find-generic-password`) over `artifacts/gilmore-cast`: only `model/fetch.py:11,13,41,117` and `README.md:108,110,114,123`, `.gitignore:2`, all of which are the Keychain **item name** `tmdb-api` and `~/.cache/gilmore-cast/` (pre-existing from 2026-12-08; `git diff c1004fe..e06ad9a -- README.md | grep -c "^+.*tmdb-api"` = 0). `capture.js` and the tests take `PLAYWRIGHT_PATH` from the environment; no hard-coded path. No finding.

## 7. Key hygiene

Key read from Keychain item `tmdb-api` into a shell variable (length guard: at least 16 characters, passed), matched with `grep -F -f` from a process substitution, counts only, never printed, variable unset after:

| Scope | Matches |
|---|---|
| `artifacts/gilmore-cast` working tree (`grep -rIF -c`, summed) | 0 |
| `docs/review/2026-12-10-gilmore-cast-tree` text files | 0 |
| `captures/` including binary PNGs (`grep -rlaF`) | 0 |
| `git log -p c1004fe..HEAD --all` | 0 |
| `git log -p --all` (whole history) | 0 |

## 8. Questions only I ask (short)

- Secrets: none in source, bundle, log line or URL; the only credential in this change's neighbourhood is the Keychain item, used only by `model/fetch.py`, untouched. Client JavaScript holds no key.
- Authentication and authorization: no route, no endpoint, no table; static files only.
- Exposure: GitHub Pages; no listener of ours. Cross-origin: the page makes no requests (`connect-src 'none'`); CORS `*` is the platform's on public files.
- Untrusted input: TMDB strings are data in `cast.js`, validated in `buildModel` (`logic.js:110-135`), reach the DOM by `textContent`, never a selector, class, URL or markup.
- Third-party terms: no new external source. three.js is MIT, license file travels (`vendor/three/LICENSE`, 21 lines, "The MIT License" asserted by test). TMDB attribution lines unchanged (`index.html:185-187`).
- Money and quotas: no metered call; none added.
- 3am: a compromised upstream `three` reaches this page only through a person updating the files (README:86, no job, no bot). If the vendored files were altered on GitHub, SRI on `stage.js` does not cover them (finding 2); the CSP still blocks requests, workers and eval, and does not block navigation (08 residual, unchanged). Nobody is alerted; the page holds no secrets and no accounts.
- Declarations I do not believe: none contradicted by the code. One nuance: the premise that panel titles are "links" is wrong in the safer direction (buttons).

## Checked and found clean

Vendored hashes, registry integrity and tarball equality, one-line patch only, sink and loader sweeps on vendored and own files, 18-name import allowlist, CSP unchanged and no inline script or style, SRI value, URL parsing (`bar`, `eps`, `guests`, `#p`, `#m`), `textContent`-only rendering and fixed class names, no `href` from data, caps, pixel ratio, single `requestAnimationFrame`, context-loss handling, key grep (0 in tree, review folder, captures and all history), live files equal to committed files.
