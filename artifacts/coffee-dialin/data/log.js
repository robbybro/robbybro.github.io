window.DIALIN = {
 "generated_at": "2027-01-02T00:48-08:00",
 "source": "postgres claude: coffee_bags, coffee_shots, coffee_experiments, kv coffee-dialin, coffee_* (untamped), kv marzocco-telemetry",
 "rules": {
  "_doc": "Espresso house rules for Balthamos (Linea Mini R) + Zerno Z2. SOURCE OF TRUTH since 2026-10-10 (the Coffee Dial-In sheet is retired; its Reference tab is preserved verbatim in `sections`). Shots live in coffee_shots, bags in coffee_bags (data.dialin). Edit `laws`/`priors`/`rules` here; the public page renders `sections` and these fields.",
  "laws": {
   "timing": "clock starts at pump start and INCLUDES the 5 s pre-brew (3 on / 2 off); target 30–35 s total (classic 25–30 + 5); the sweet spot is 30–32 s total",
   "prebrew": {
    "on_s": 3,
    "off_s": 2,
    "always_on": true
   },
   "cut_at_g": {
    "slow_flow": 33.5,
    "normal_flow": 34
   },
   "espresso_ratio": 2.05,
   "pourover_ratio": 16,
   "espresso_dose_g": 18,
   "espresso_yield_g": 37
  },
  "burrs": {
   "rule": "every espresso shot carries the installed burr set (db.py fills it from here when --burrs is omitted); settled recipes are per burr set (bag data.dialin.by_burrs); a burr swap re-dials every bag from scratch",
   "zero": {
    "plan": "Then for each in-scope shot: keep the original in data.microns_logged, rewrite microns (and data.microns_exact) to the corrected value, and correct queued plans and any Lab Sweet settled recipe the same way.",
    "noted": "2026-11-10 thinks the Z2 was not zeroed right on the Lab Sweet install",
    "scope": "every Zerno Z2 shot logged with burrs = SSP Lab Sweet (espresso and pourover) since 2026-11-07",
    "status": "suspect — re-zero pending",
    "offset_um": null
   },
   "owned": [
    "Core",
    "SSP Lab Sweet"
   ],
   "history": [
    {
     "to": "2026-11-07",
     "from": "start",
     "burrs": "Core"
    },
    {
     "to": null,
     "from": "2026-11-07",
     "burrs": "SSP Lab Sweet"
    }
   ],
   "installed": "SSP Lab Sweet",
   "seasoning": {
    "rule": "Shots on a burr set before its seasoned_on date are estimates for the NEXT shot only: use them to plan, never for long-term calibration (dial_model, rpm_rule, settled recipes as priors).",
    "noted": "2026-11-10 new burrs not seasoned yet, numbers will swing",
    "since": "2026-11-07",
    "status": "seasoning",
    "seasoned_on": null
   },
   "installed_on": "2026-11-07",
   "seasoning_note": "Lab Sweet installed 2026-11-07 at 0 kg through it; expect the dial to drift finer over the first 2–7 kg (sections: STARTING POINTS)"
  },
  "links": [
   [
    "Zerno FAQ",
    "https://zerno.co/pages/faq"
   ],
   [
    "espressoAF Zerno",
    "https://espressoaf.com/manufacturers/zerno/z1.html"
   ]
  ],
  "power": "20 A circuit shared by Mini + fridge + Z2: grind above 400 RPM only with the Mini in standby until the grinder moves circuits",
  "water": {
   "url": "https://robbybro.com/marzocco-water/",
   "base": "distilled",
   "note": "chloride-free: all hardness from Epsom salt (MgSO4·7H2O), alkalinity from baking soda; inside La Marzocco spec (hardness 70–100, alkalinity 40–80, chloride <30 ppm)",
   "hardness_ppm": 75,
   "alkalinity_ppm": 47,
   "epsom_g_per_gal": 0.7,
   "baking_soda_g_per_gal": 0.3
  },
  "priors": {
   "note": "READ `estimation` FIRST (2026-12-30): the micron priors below are Core-burr numbers and are not a start on Lab Sweet. Then dial grind at one RPM until time is in window; only then bracket RPM",
   "espresso_blend": {
    "microns": 180
   },
   "sugarcane_decaf": {
    "rpm": 400,
    "microns": 140
   },
   "light_single_origin": {
    "microns": "165–170"
   }
  },
  "grinder": "Zerno Z2",
  "machine": "Linea Mini R (Balthamos)",
  "glossary": [
   [
    "Next up",
    "the queue of shots planned for this bag, newest plan first — grind, motor speed and grams in. Logging a shot at that grind clears its entry; marking the bag out clears the whole queue."
   ],
   [
    "µm",
    "grind size on the Zerno Z2 dial, in microns (real microns, 0–2000; lower = finer)"
   ],
   [
    "RPM",
    "grinder motor speed; set per bag (decaf 400, Ghost Rider 1200, new bags start at 1200)"
   ],
   [
    "cut at 34",
    "stop the shot when the scale under the cup reads 34 g — drip lands it at ~36–37 g"
   ],
   [
    "time",
    "seconds from pressing brew, INCLUDING the 5 s pre-brew (3 s on, 2 s pause); target 30–35 s"
   ],
   [
    "ratio",
    "grams out ÷ grams in; the house law is 1:2.05 (18 g in → ~37 g out)"
   ],
   [
    "RDT",
    "Ross droplet technique — one or two sprays of water on the beans before grinding, kills static and clumps"
   ],
   [
    "WDT",
    "Weiss distribution technique — stirring the grounds in the basket with thin needles before tamping; here an orbital raker"
   ],
   [
    "PF",
    "portafilter, the basket handle"
   ],
   [
    "Core / Lab Sweet",
    "the two burr sets owned for the Z2; SSP Lab Sweet installed 2026-11-07 (Core before that)"
   ],
   [
    "GR",
    "Ghost Rider, the Proud Mary espresso blend"
   ],
   [
    "VdC",
    "Valle del Cauca, the Push x Pull sugarcane decaf"
   ],
   [
    "EA",
    "ethyl acetate (sugarcane) decaffeination"
   ],
   [
    "masl",
    "metres above sea level, farm elevation"
   ],
   [
    "settled",
    "the bag has a final recipe; dialing in = still being adjusted"
   ],
   [
    "queued",
    "a planned next shot that has not been pulled yet"
   ]
  ],
  "pourover": {
   "rule": "4 for less dense, lower-elevation roasts; 5 for denser, high-altitude coffees",
   "ratio": "1:16 (kv laws.pourover_ratio)",
   "logged": "2026-10-10",
   "brewers": [
    {
     "use": "single cup",
     "name": "Kinto Slow Coffee Style",
     "water": "~360 g (12 oz) or ~480 g (16 oz) at 1:16",
     "scoops": "1.5 or 2",
     "coffee_g": "~22 or ~30"
    },
    {
     "use": "two cups",
     "name": "Chemex",
     "water": "~710 g (2 × 12 oz cups)",
     "scoops": 3,
     "coffee_g": "~45"
    }
   ],
   "grinder": "Fellow Ode Gen 2",
   "scoop_g": null,
   "scoop_note": "That is ~8–10 g of beans, which would put the Chemex at ~1:25 — so either the scoop is bigger than it looks or pourover runs weaker than the 1:16 law. Pourover precision is deliberately low: an A− cup for X+ effort is the standard.",
   "setting_range": "4–5"
  },
  "rpm_rule": {
   "why": "brittle beans (sugarcane decaf) → fewer fines wanted → low RPM; dense sweet blends → fines add body → high RPM",
   "new_bag": "dial grind at 1200 first, then bracket RPM per bean",
   "ghost_rider": 1200,
   "decaf_sugarcane": 400,
   "new_bag_changed": "2026-12-23 house rule for a new bag is 1200 RPM (was 1000)"
  },
  "sections": [
   {
    "rows": [
     [
      "Espresso — Core",
      "150–200µm",
      "medium roasts ~170, light ~150, dark ~200"
     ],
     [
      "Espresso — Lab Sweet",
      "125–150µm",
      "light-roast burr; will drift over first 2–7kg seasoning"
     ],
     [
      "Pourover — Lab Sweet",
      "600µm",
      "community range 500–700"
     ]
    ],
    "title": "STARTING POINTS (Z2 dial = real microns, 0–2000)",
    "title_value": ""
   },
   {
    "rows": [
     [
      "Sour / gushing / fast",
      "go FINER ~10µm",
      ""
     ],
     [
      "Bitter / choking / slow",
      "go COARSER ~10µm",
      ""
     ],
     [
      "Adjust finer only with motor running",
      "",
      ""
     ],
     [
      "Re-zero after every burr swap: loosen knob 1–2 turns, run to first chirp, set dial to 0",
      "",
      ""
     ],
     [
      "RDT: 1–2 sprays max (more = clumps)",
      "",
      ""
     ]
    ],
    "title": "DIAL RULES",
    "title_value": ""
   },
   {
    "rows": [
     [
      "Zerno FAQ",
      "https://zerno.co/pages/faq",
      ""
     ],
     [
      "espressoAF Zerno",
      "https://espressoaf.com/manufacturers/zerno/z1.html",
      ""
     ],
     [
      "Owners settings spreadsheet",
      "https://docs.google.com/spreadsheets/d/1l_Q2Ebh48SsCl7b0TFkflBrK11kf-bfUthRuspAanuI/edit",
      ""
     ]
    ],
    "title": "LINKS",
    "title_value": ""
   },
   {
    "rows": [
     [
      "Clock starts at pump start and INCLUDES pre-brew",
      "",
      ""
     ],
     [
      "Pre-brew = 3s on + 2s off (5s total) → target 30–35s total",
      "classic 25–30s window + the 5s pre-brew",
      ""
     ]
    ],
    "title": "TIMING",
    "title_value": ""
   },
   {
    "rows": [
     [
      "Espresso dose",
      "18g",
      ""
     ],
     [
      "Espresso ratio",
      "1:2.05 (37g out) — cut at 34 on ~30s flow, 33.5 slower (amended 9/10 from 36g: the cup kept voting 37–38)",
      ""
     ],
     [
      "Pourover ratio",
      "1:16 (e.g. 20g → 320g water); 1:15 stronger, 1:17 lighter",
      ""
     ],
     [
      "Pre-brew",
      "3s on + 2s off, always on, counted in shot time",
      ""
     ]
    ],
    "title": "LAWS (fixed — not variables)",
    "title_value": ""
   },
   {
    "rows": [],
    "title": "VARIABLES (dial these)",
    "title_value": "grind µm (primary), RPM (per method, A/B first), water temp (later)"
   },
   {
    "rows": [],
    "title": "POWER (20A shared circuit: Mini + fridge + Z2)",
    "title_value": "Z2 solo is fine to 2000 RPM; trips = cumulative load. Grind >400 RPM only with Mini in standby, until grinder moves to another circuit."
   },
   {
    "rows": [
     [
      "Retired tools",
      "distributor (edge flow + bald middle, +4s), Weber blind shaker (clumps with RDT)",
      ""
     ]
    ],
    "title": "PREP CHAIN (as of 9/9)",
    "title_value": "weigh → RDT 1–2 sprays → shake beans → grind → orbital raker → tamp ×2 (twist at top) → pull"
   },
   {
    "rows": [
     [
      "Prior: espresso-roast blend",
      "start 180µm",
      ""
     ],
     [
      "Prior: lighter single origin",
      "start 165–170 (−10–15 vs blend)",
      ""
     ],
     [
      "Prior: sugarcane decaf",
      "start ~140 AND 400 RPM (−40 vs blend)",
      ""
     ],
     [
      "Then",
      "dial grind at one RPM until time is in window; only then bracket RPM per bean",
      ""
     ]
    ],
    "title": "NEW-BAG INTAKE (v1, 9/11)",
    "title_value": "log roaster/producer/region/variety/process/masl/roast date + MEASURE density (weigh 100mL beans → g/L)"
   }
  ],
  "variables": [
   "grind µm (primary)",
   "RPM (per bag; A/B first)",
   "water temp (later)"
  ],
  "dial_model": {
   "rpm": "+200 rpm = +4..+8 s at fixed grind (GR +4-5, Kuma +8); -400 rpm = -10..-13 s (Luna, Makeworth). RPM is worth about the same as 10-15 um",
   "as_of": "2026-10-29",
   "noise": "same setting repeats spread +-2-4 s (Ghost Rider 177 @1000: 27.7-31.7); steps under 10 um are inside noise, do not read them",
   "shape": "convex, not linear: far from the window (<22 s) 10 um finer buys ~1-3 s; inside ~5 s of the window it buys ~5-8 s (Luna @600: +0.9, +3.0, +8.4 s/10um on successive steps; VdC decaf @400: +0.5 then +6.7)",
   "source": "all pulled espresso shots in coffee_shots, within-bag pairs at fixed RPM + dose",
   "n_shots": 40,
   "per_variety": "unknown: too few bags per variety/process to separate; the window POSITION varies 125-225 um across bags, the near-window slope does not obviously",
   "coarse_prior": "big steps (>=15 um) across all bags: median +3.2 s per 10 um finer (range -2.5..+7.5); use as the first-move estimate only",
   "calibration_scope": "Exclude shots taken during a burr set's seasoning window (burrs.seasoning) and any shot whose zero is unresolved (burrs.zero). The as_of 2026-10-29 model is Core-burr data only."
  },
  "dial_rules": [
   "sour / gushing / fast → finer ~10 µm",
   "bitter / choking / slow → coarser ~10 µm",
   "adjust finer only with the motor running",
   "re-zero after every burr swap: loosen knob 1–2 turns, run to first chirp, set dial to 0",
   "RDT 1–2 sprays max (more = clumps)"
  ],
  "estimation": {
   "why": "Do not make things up; say unknown.",
   "gaps": [
    "density is not measured for any bag (new_bag_intake asks for it: weigh 100 mL of beans)",
    "roast level is rarely on the bag",
    "Ghost Rider anchor shots on Lab Sweet stop at 2026-11-11 in the log"
   ],
   "as_of": "2026-12-30",
   "never": "Never take one grind number for 'where the dial is' from other beans' fast shots and apply it to a new bag. On the Core burrs the in-window grind at 1000 rpm ran from 133 (Dak Booze Cruise) to 225 (Makeworth Danche) across bags.",
   "method": [
    "1. Anchor = Ghost Rider's current in-window grind on the installed burrs (150 on Lab Sweet 2026-12-30; no shot at 150 is logged). Ask for it if it is older than about two weeks while burrs.seasoning is open.",
    "2. Like bean first: same roaster, then same roast level + process. Quote the like bean's offset from Ghost Rider measured on the same burr state, never its absolute microns from another month.",
    "3. No like bean in the log: start at the anchor, say the start is unknown within about ±45 µm, and plan 20 µm steps.",
    "4. Dose is fixed at 18 g by house law, so it is not a between-bag variable; a dose change is its own step."
   ],
   "bean_level": {
    "why": "estimate from the bean itself (this variety, this process, this farm, this elevation), not from the roaster or the bag; use more quantifiable variables to be statistically accurate.",
    "record": "Every bag carries data.bean: species, variety[], process, process_class, decaf, blend, country, region, farm, producer, masl_low, masl_high, roast_level, roast_date, density_g_l. null = not recorded, never inferred. Fill it at intake; write it with coffee bag set --data '{\"bean\": {...}}'.",
    "target": "A bag's comparable result = its in-window grind (bracketed to about 32 s) minus Ghost Rider's in-window grind at the same RPM on the same burr state. Absolute microns are not comparable across burr sets or across the seasoning period.",
    "match_order": "For a new bag, find logged bags that share variety, then process_class, then elevation within 200 m, then roast level; quote each match's offset from Ghost Rider and how many matches there are. Zero matches = say so and start at the anchor.",
    "external_data": "EAF Zerno Grindsize Chart (the owners' sheet in links) read 2026-12-30: about 28 entries, none on Core or SSP Lab Sweet burrs, zero point differs by entry (chirp vs lock, 10-60 µm apart), different machines and doses. Not usable to add data points.",
    "kuma_roast_level": "Kuma's own listings call Gotiti, Hunapu, Chuito and Bear Claus medium light (web search index 2026-12-30, pages not loaded).",
    "what_adds_accuracy": [
     "density_g_l for every bag (weigh 100 mL of beans): one measured number that stands in for variety, elevation and roast together, and one continuous variable can be fitted with far fewer bags than a category with ten kinds",
     "a Ghost Rider shot at 1200 rpm logged in the same week as each new bag, so every bag gets an offset",
     "dial every bag until one shot lands in the window; 7 logged bags stopped before that and give only 'finer than' or 'coarser than'",
     "days off roast (roast_date is recorded on 9 bags) once there are enough bags"
    ],
    "stats_status_2026-12-30": {
     "verdict": "No variable's effect can be estimated yet. Five bags and five candidate variables: a model with that many terms fits any five numbers exactly and predicts nothing.",
     "condition": "Core burrs, 1000 rpm, 18 g",
     "variety_repeats": 0,
     "bags_with_density": 0,
     "washed_light_spread": "Makeworth +49, Luna -1, Perdido finer than -16: at least 65 µm inside one process and roast label",
     "bags_with_a_comparable_result": [
      "Ghost Rider (anchor)",
      "Makeworth Danche +49",
      "Kuma Gotiti +12",
      "Luna Victor Florez -1",
      "VdC Decaf -28",
      "Dak Booze Cruise -45"
     ],
     "honey_process_bags_with_shots": 0
    },
    "density_by_process_sources": [
     "Yulianti et al., Food Science and Technology 42, 2022 (one Indonesian arabica): roasted bulk density natural 0.41, honey 0.41, washed 0.39 g/mL, not significantly different",
     "Moon et al., AgriEngineering 6(3), 2024-07-16 (Thai arabica, green): no consistent process effect on density",
     "Royal Coffee, Green Coffee Analytics Part IV, 2016-10-19 (green): higher elevation tends denser; naturals often less dense, no figure",
     "By variety: no source with numbers found (2026-12-30)"
    ]
   },
   "directions": [
    {
     "claim": "At the same grind setting a darker roast flows slower, so it needs a coarser setting (not faster).",
     "status": "supported by practitioner sources only; no controlled study found",
     "own_log": "Ghost Rider (espresso roast) sits coarser than Huver Castillo and coarser than Dak, Perdido and the decafs; but Makeworth Danche (light) sat 48 µm coarser than Ghost Rider, so it is not a rule in the log.",
     "sources": [
      "Counter Culture Coffee, Coffee Basics: Grind Size (date not shown): darker roast = less dense, softer, more fines, coarser setting",
      "home-barista.com and retailer guides via search 2026-12-30 (pages not read in full)",
      "Uman et al., Scientific Reports, 2016-04-18: did not test dark roast"
     ]
    },
    {
     "claim": "Denser beans (higher elevation, lighter roast) make fewer fines, flow faster at the same setting and need a finer grind.",
     "status": "supported by blogs only; not confirmed by a study",
     "own_log": "untestable: no bag has a measured density. Elevation does not sort the log (Makeworth 2,200 m = 225; Perdido 2,000-2,100 m = finer than 160).",
     "sources": [
      "papelespresso.com bean-density guide and others via search 2026-12-30",
      "Uman et al. 2016: particle size distribution independent of origin and processing across four light/medium coffees; densities not measured"
     ]
    },
    {
     "claim": "Denser beans absorb more water in the puck and that slows the flow.",
     "status": "unknown; no source found. Puck swelling is real in the physics literature (arXiv 2512.21528, Dec 2025; size of the effect contested) but nothing read ties it to bean density, elevation or variety."
    }
   ],
   "like_beans": {
    "Kuma Coffee": "about Ghost Rider's setting. Gotiti (Core, 1000 rpm): 190 = 29.4 s vs Ghost Rider 177 = 27.7-31.7 s. Hunapu (Lab Sweet, Nov 2026): 198 @ 1200 = 30.4 s vs Ghost Rider 215 @ 1000 = 28.0 s. Bear Claus 120 @ 1200 = 50.1 s on 2026-12-30 with Ghost Rider at 150.",
    "Gloom Huver Castillo (Lab Sweet)": "130 @ 1200 = 17.3 s on 2026-12-30",
    "light single origins (Core, 1000 rpm, vs Ghost Rider 177)": "Makeworth Danche 225 = 28.1 s (+48); Luna Victor Florez 175 = 32.4 s (about 0); Perdido Felipe Estela 160 = 17.6-23.8 s (finer than 160); Dak Booze Cruise 133 = 29.4 s (-44). Roast label alone does not sort these."
   },
   "default_roast": ""
  },
  "prep_chain": [
   "weigh",
   "RDT 1–2 sprays",
   "shake beans",
   "grind",
   "orbital raker",
   "tamp ×2 (twist at top)",
   "pull"
  ],
  "new_bag_intake": "log roaster/producer/region/variety/process/masl/roast date + measure density (weigh 100 mL → g/L)"
 },
 "bags": [
  {
   "id": 6,
   "short_name": "Hyacinth Decaf",
   "label": "Hyacinth Coffee (Sea Wolf Bakers) — Decaf",
   "verdict": null,
   "noted_at": "2026-10-10 14:47:03.577224-07:00",
   "offering_id": null,
   "data": {
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": true,
     "region": null,
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": null,
     "process": "decaf, method not recorded",
     "species": "arabica",
     "variety": null,
     "masl_low": null,
     "producer": null,
     "masl_high": null,
     "roast_date": null,
     "density_g_l": null,
     "roast_level": null,
     "process_class": "decaf"
    },
    "decaf": true,
    "house": true,
    "roast": "unknown (espresso-blend roaster, likely medium)",
    "dialin": {
     "burrs": "Core",
     "start": {
      "rpm": 400,
      "microns": 135
     },
     "settled": false,
     "start_note": "18 g → 36 g, cut at 34, aim 30–35 s total (decaf prior ~140 @ 400; VdC Decaf settled at 125)"
    },
    "logged": "2026-10-10",
    "opened": "2026-10-10",
    "vendor": "Sea Wolf Bakers",
    "process": "unknown decaf process",
    "roaster": "Hyacinth Coffee",
    "roaster_city": "Seattle, WA"
   },
   "shots": 1,
   "last_shot": {
    "id": 29,
    "shot_at": "2026-10-10T15:09:47.429041-07:00",
    "burrs": "Core",
    "microns": 155,
    "rpm": 500,
    "dose_g": 18,
    "yield_g": 35.3,
    "time_s": 29.8,
    "ratio": 1.96,
    "taste": "good crema; a little bitter straight, should be great with milk",
    "verdict": "in window, first shot",
    "next_change": "160 µm, or stay at 155 and drop to 400 rpm, for drinking it straight; for milk hold 155 @ 500",
    "by_whom": null
   },
   "queued": null,
   "queue": []
  },
  {
   "id": 7,
   "short_name": "Ghost Rider",
   "label": "Proud Mary — Ghost Rider (Brazil + Ethiopia, natural)",
   "verdict": null,
   "noted_at": "2026-08-31 12:00:00-07:00",
   "offering_id": 2296,
   "data": {
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": true,
     "decaf": false,
     "region": null,
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Brazil + Ethiopia",
     "process": "natural",
     "species": "arabica",
     "variety": null,
     "masl_low": null,
     "producer": null,
     "masl_high": null,
     "roast_date": null,
     "density_g_l": null,
     "roast_level": "espresso (medium)",
     "process_class": "natural"
    },
    "house": true,
    "roast": "Espresso (medium)",
    "dialin": {
     "burrs": "SSP Lab Sweet",
     "start": {
      "rpm": null,
      "microns": 175
     },
     "settled": false,
     "by_burrs": {
      "Core": {
       "rpm": 1200,
       "recipe": "18g → 37g, ~35s total, 1200 RPM, no distributor (Core) — SETTLED 9/10; cut 34 fast/33.5 slow",
       "microns": 180,
       "retired": "2026-11-07 (burrs swapped to SSP Lab Sweet; recipe kept as the Core prior)",
       "settled": true,
       "settled_on": "2026-09-10"
      }
     },
     "start_note": "Core recipe was 180 @ 1200). Re-dial from scratch; dial grind first, then bracket RPM"
    },
    "opened": "2026-08-31",
    "process": "Brazil + Ethiopia, natural",
    "roaster": "Proud Mary"
   },
   "shots": 18,
   "last_shot": {
    "id": 94,
    "shot_at": "2026-11-11T07:40:12.420476-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 215,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 39.58,
    "time_s": 16.8,
    "ratio": 2.2,
    "taste": null,
    "verdict": "fast (16.8 s); 215 @ 1000 ran 28.0 s on Nov 7, so the dial has moved while the burrs season",
    "next_change": "→ 205 @ 1200",
    "by_whom": null
   },
   "queued": {
    "id": 118,
    "shot_at": "2026-12-30T13:17:28.286019-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 150,
    "rpm": 1200,
    "dose_g": 18,
    "next_change": "150 µm, 18 g → 37 g, cut at 34. Ghost Rider needs 150 now on the Lab Sweet burrs. 1200 is the house rule for this bag. Replaces the 205 plan from 2026-11-11."
   },
   "queue": [
    {
     "id": 118,
     "shot_at": "2026-12-30T13:17:28.286019-08:00",
     "burrs": "SSP Lab Sweet",
     "microns": 150,
     "rpm": 1200,
     "dose_g": 18,
     "next_change": "150 µm, 18 g → 37 g, cut at 34. Ghost Rider needs 150 now on the Lab Sweet burrs. 1200 is the house rule for this bag. Replaces the 205 plan from 2026-11-11."
    }
   ]
  },
  {
   "id": 24,
   "short_name": "Kuma Bear Claus",
   "label": "Kuma — Bear Claus Holiday Blend",
   "verdict": null,
   "noted_at": "2026-12-30 13:10:50.103068-08:00",
   "offering_id": 52629,
   "data": {
    "url": "https://kumacoffee.com/products/bear-claus-holiday-blend",
    "bean": {
     "farm": "Bella Vista (Guatemala) + Karatu Coop (Kenya)",
     "as_of": "2026-12-30",
     "blend": true,
     "decaf": false,
     "region": null,
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Guatemala + Kenya",
     "process": "washed",
     "species": "arabica",
     "variety": [
      "Bourbon",
      "SL-28",
      "SL-34"
     ],
     "masl_low": 1700,
     "producer": null,
     "web_note": "blend shares not stated",
     "masl_high": 2100,
     "roast_date": "2026-12-09",
     "web_source": "roaster's page as returned by a site-restricted web search 2026-12-30; the page itself did not load (HTTP 429), so unverified until someone opens it",
     "density_g_l": null,
     "roast_level": "medium light",
     "process_class": "washed"
    },
    "burrs": "SSP Lab Sweet",
    "notes": null,
    "roast": "not stated on the bag front",
    "dialin": {
     "start": {
      "rpm": 1200,
      "microns": 120
     },
     "settled": false
    },
    "opened": "2026-12-30",
    "source": "bag photo 2026-12-30; roast date (December 9)",
    "process": "blend; components not stated on the bag front",
    "roaster": "Kuma Coffee",
    "roast_date": "2026-12-09",
    "intake_missing": [
     "blend components",
     "roast level",
     "process",
     "masl",
     "density"
    ],
    "dialin_start_note": "120 @ 1200 is an estimate: Lab Sweet shots Dec 23-30 at 1200 rpm put a light single origin start at 110 (155 ran 16.5 s, 140 ran 18.6 s, 130 ran 17.3 s, 95 ran 27.1 s, four different bags); the house prior puts a blend 10-15 µm coarser than a light single origin (kv priors: blend 180, light single origin 165-170, Core-burr numbers). The offset assumes Bear Claus is roasted like an espresso blend; the bag front does not say. Burrs still seasoning and the zero is suspect."
   },
   "shots": 1,
   "last_shot": {
    "id": 115,
    "shot_at": "2026-12-30T13:15:34.818362-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 120,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 36.96,
    "time_s": 50.1,
    "ratio": 2.05,
    "taste": null,
    "verdict": "slow, about 15 s over the 30-35 s window; first shot on the bag. The 120 start was Claude's estimate and was too fine",
    "next_change": "→ 150 @ 1200 (probably closer to 150, where Ghost Rider is now)",
    "by_whom": null
   },
   "queued": {
    "id": 116,
    "shot_at": "2026-12-30T13:17:27.81397-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 150,
    "rpm": 1200,
    "dose_g": 18,
    "next_change": "150 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. 120 @ 1200 ran 50.1 s (2026-12-30). 150 is the number: where Ghost Rider is now. Kuma bags have run at about Ghost Rider's setting twice before (Gotiti, Hunapu). Over 38 s → 160; under 25 s → 140."
   },
   "queue": [
    {
     "id": 116,
     "shot_at": "2026-12-30T13:17:27.81397-08:00",
     "burrs": "SSP Lab Sweet",
     "microns": 150,
     "rpm": 1200,
     "dose_g": 18,
     "next_change": "150 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. 120 @ 1200 ran 50.1 s (2026-12-30). 150 is the number: where Ghost Rider is now. Kuma bags have run at about Ghost Rider's setting twice before (Gotiti, Hunapu). Over 38 s → 160; under 25 s → 140."
    }
   ]
  },
  {
   "id": 23,
   "short_name": "Kuma Chuito",
   "label": "Kuma — Guatemala Chuito (Antigua, washed)",
   "verdict": null,
   "noted_at": "2026-12-30 13:10:11.068296-08:00",
   "offering_id": 40357,
   "data": {
    "url": "https://kumacoffee.com/products/guatemala-chuito-new",
    "bean": {
     "farm": "Chuito",
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Antigua",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Guatemala",
     "process": "washed",
     "species": "arabica",
     "variety": [
      "Bourbon",
      "Caturra"
     ],
     "masl_low": 1600,
     "producer": "Luis Pedro Zelaya Zamora",
     "web_note": "variety and roast level cited from Kuma's home-page listing, not the product page",
     "masl_high": 1600,
     "roast_date": "2026-12-09",
     "web_source": "roaster's page as returned by a site-restricted web search 2026-12-30; the page itself did not load (HTTP 429), so unverified until someone opens it",
     "density_g_l": null,
     "roast_level": "medium light",
     "process_class": "washed"
    },
    "farm": "Chuito",
    "masl": 1600,
    "burrs": "SSP Lab Sweet",
    "notes": "almond joy, orange cream, vanilla",
    "roast": "not stated on the bag",
    "dialin": {
     "start": {
      "rpm": 1200,
      "microns": 110
     },
     "settled": false
    },
    "opened": "2026-12-30",
    "region": "Antigua, Guatemala",
    "source": "bag photo 2026-12-30",
    "process": "washed",
    "roaster": "Kuma Coffee",
    "producer": "Luis Pedro Zelaya Zamora",
    "roast_date": "2026-12-09",
    "intake_missing": [
     "roast level",
     "variety",
     "density"
    ],
    "origin_country": "Guatemala",
    "roast_date_note": "bag stamp reads DEC 09, no year; taken as 2026",
    "dialin_start_note": "110 @ 1200 is an estimate from Lab Sweet shots Dec 23-30, all at 1200 rpm: Pink Bourbon 155 ran 16.5 s, Gloom decaf 140 ran 18.6 s, Gloom Huver Castillo 130 ran 17.3 s, River Phin robusta 95 ran 27.1 s. Kuma Hunapu (same roaster, Guatemala) ran 30.4 s at 197.5 @ 1200 on 2026-11-10, but the dial has moved since (burrs seasoning), so that number is not the start. Zero is suspect."
   },
   "shots": 0,
   "last_shot": null,
   "queued": {
    "id": 117,
    "shot_at": "2026-12-30T13:17:28.052303-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 150,
    "rpm": 1200,
    "dose_g": 18,
    "next_change": "150 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. Replaces the 110 plan, which was wrong: Kuma Bear Claus (same roaster, same roast date) ran 50.1 s at 120 @ 1200 on 2026-12-30, and Kuma bags have run at about Ghost Rider's setting twice before (Gotiti on Core, Hunapu on Lab Sweet). Ghost Rider is at 150 now. Over 38 s → 160; under 25 s → 135."
   },
   "queue": [
    {
     "id": 117,
     "shot_at": "2026-12-30T13:17:28.052303-08:00",
     "burrs": "SSP Lab Sweet",
     "microns": 150,
     "rpm": 1200,
     "dose_g": 18,
     "next_change": "150 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. Replaces the 110 plan, which was wrong: Kuma Bear Claus (same roaster, same roast date) ran 50.1 s at 120 @ 1200 on 2026-12-30, and Kuma bags have run at about Ghost Rider's setting twice before (Gotiti on Core, Hunapu on Lab Sweet). Ghost Rider is at 150 now. Over 38 s → 160; under 25 s → 135."
    }
   ]
  },
  {
   "id": 22,
   "short_name": "Gloom Huver Castillo",
   "label": "Gloom Coffee — Huver Castillo Geisha (Finca La Golondrina, Buesaco, Nariño, Colombia, anaerobic washed, hops + ale yeasts)",
   "verdict": null,
   "noted_at": "2026-12-30 08:13:48.090221-08:00",
   "offering_id": null,
   "data": {
    "bean": {
     "farm": "Finca La Golondrina",
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Buesaco, Nariño",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Colombia",
     "process": "anaerobic washed, fermented with hops and ale yeasts",
     "species": "arabica",
     "variety": [
      "Geisha"
     ],
     "masl_low": null,
     "producer": "Huver Castillo",
     "masl_high": null,
     "roast_date": null,
     "density_g_l": null,
     "roast_level": null,
     "process_class": "anaerobic washed"
    },
    "farm": "Finca La Golondrina",
    "burrs": "SSP Lab Sweet",
    "notes": "bergamot, yuzu, black tea, demerara",
    "roast": "not stated on the bag front",
    "dialin": {
     "start": {
      "rpm": 1200,
      "microns": 130
     },
     "settled": false
    },
    "opened": "2026-12-30",
    "region": "Buesaco, Nariño, Colombia",
    "source": "bag photo 2026-12-30",
    "process": "anaerobic washed, fermented with hops and ale yeasts",
    "roaster": "Gloom Coffee",
    "variety": "Geisha",
    "producer": "Huver Castillo",
    "intake_missing": [
     "roast level",
     "roast date",
     "masl",
     "density"
    ],
    "origin_country": "Colombia",
    "dialin_start_note": "130 @ 1200 is an estimate from Lab Sweet shots in the last week, not from the 165-170 light single origin prior (that prior is Core-burr data): Luis Aníbal Pink Bourbon (light washed Colombia) ran 16.5 s at 155 @ 1200 on 2026-12-23; Gloom Go To Bed decaf ran 18.6 s at 140 @ 1200 on 2026-12-29; kv Lab Sweet espresso band is 125-150. Burrs still seasoning and the zero is suspect.",
    "roaster_in_untamped": false
   },
   "shots": 1,
   "last_shot": {
    "id": 111,
    "shot_at": "2026-12-30T08:15:39.571448-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 130,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 38.45,
    "time_s": 17.3,
    "ratio": 2.14,
    "taste": null,
    "verdict": "fast, about 13 s short of the 30-35 s window; first shot on the bag",
    "next_change": "→ 110 @ 1200",
    "by_whom": null
   },
   "queued": {
    "id": 112,
    "shot_at": "2026-12-30T08:15:39.696364-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 110,
    "rpm": 1200,
    "dose_g": 18,
    "next_change": "110 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. 130 @ 1200 ran 17.3 s (2026-12-30). A 20 µm step, not 10: this far from the window 10 µm has bought only about 1–3 s. Under 25 s → 100; 25–29 s → 105; over 38 s → 118. Burrs still seasoning and the zero is suspect, so this plans the next shot only."
   },
   "queue": [
    {
     "id": 112,
     "shot_at": "2026-12-30T08:15:39.696364-08:00",
     "burrs": "SSP Lab Sweet",
     "microns": 110,
     "rpm": 1200,
     "dose_g": 18,
     "next_change": "110 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. 130 @ 1200 ran 17.3 s (2026-12-30). A 20 µm step, not 10: this far from the window 10 µm has bought only about 1–3 s. Under 25 s → 100; 25–29 s → 105; over 38 s → 118. Burrs still seasoning and the zero is suspect, so this plans the next shot only."
    }
   ]
  },
  {
   "id": 21,
   "short_name": "Gloom Go To Bed",
   "label": "Gloom Coffee — Go To Bed! Decaf (Cumbres de Nariño, Colombia)",
   "verdict": null,
   "noted_at": "2026-12-29 15:11:25.721667-08:00",
   "offering_id": null,
   "data": {
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": true,
     "region": "Cumbres de Nariño",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Colombia",
     "process": "EA sugarcane decaf, washed",
     "species": "arabica",
     "variety": null,
     "masl_low": 1800,
     "producer": null,
     "web_note": "variety given only as 'mixed varieties'; 14 producers; roaster's espresso start is 17 g in, 38 g out, about 26 s",
     "masl_high": 2100,
     "roast_date": null,
     "web_source": "roaster's page as returned by a site-restricted web search 2026-12-30; the page itself did not load (HTTP 429), so unverified until someone opens it",
     "density_g_l": null,
     "roast_level": null,
     "process_class": "decaf"
    },
    "burrs": "SSP Lab Sweet",
    "decaf": true,
    "notes": "maple candy, red cherries, shortbread cookie",
    "roast": "not stated on the bag front",
    "dialin": {
     "start": {
      "rpm": 1200,
      "microns": 140
     },
     "settled": false
    },
    "opened": "2026-12-29",
    "region": "Cumbres de Nariño, Colombia",
    "source": "bag photo 2026-12-29",
    "process": "decaf; process not stated on the bag front",
    "roaster": "Gloom Coffee",
    "intake_missing": [
     "decaf process",
     "producer",
     "variety",
     "masl",
     "roast date",
     "density"
    ]
   },
   "shots": 1,
   "last_shot": {
    "id": 108,
    "shot_at": "2026-12-29T15:11:25.840035-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 140,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 38,
    "time_s": 18.6,
    "ratio": 2.11,
    "taste": null,
    "verdict": "fast, about 12 s short of the 30-35 s window; first shot on the bag",
    "next_change": "→ 120 @ 1200",
    "by_whom": null
   },
   "queued": {
    "id": 109,
    "shot_at": "2026-12-29T15:11:25.961591-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 120,
    "rpm": 1200,
    "dose_g": 18,
    "next_change": "120 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. 140 @ 1200 ran 18.6 s (2026-12-29). Still under 25 s → 110; over 38 s → 130. Grind first at 1200; once the time is in the window, try 400 rpm (the decaf rule). Burrs still seasoning and the zero is suspect, so this plans the next shot only."
   },
   "queue": [
    {
     "id": 109,
     "shot_at": "2026-12-29T15:11:25.961591-08:00",
     "burrs": "SSP Lab Sweet",
     "microns": 120,
     "rpm": 1200,
     "dose_g": 18,
     "next_change": "120 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. 140 @ 1200 ran 18.6 s (2026-12-29). Still under 25 s → 110; over 38 s → 130. Grind first at 1200; once the time is in the window, try 400 rpm (the decaf rule). Burrs still seasoning and the zero is suspect, so this plans the next shot only."
    }
   ]
  },
  {
   "id": 20,
   "short_name": "River Phin Mystic Mountain",
   "label": "River Phin — Lộc Rừng Mystic Mountain, Fine Robusta (Đưng K'Nớ, Vietnam, carbonic maceration anaerobic natural)",
   "verdict": null,
   "noted_at": "2026-12-25 15:15:35.125656-08:00",
   "offering_id": null,
   "data": {
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Đưng K'Nớ",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Vietnam",
     "process": "carbonic maceration anaerobic natural",
     "species": "robusta",
     "variety": null,
     "masl_low": 1100,
     "producer": "Lộc Rừng Rừ",
     "web_note": "roaster's product page (loaded directly) states no elevation; the 1,100 m is from the bag photo",
     "masl_high": 1100,
     "roast_date": null,
     "density_g_l": null,
     "roast_level": "medium dark",
     "process_class": "anaerobic natural"
    },
    "masl": 1100,
    "burrs": "SSP Lab Sweet",
    "notes": "dark cherry wine, pink lemonade, marzipan, cacao",
    "roast": "medium dark",
    "dialin": {
     "start": {
      "rpm": null,
      "microns": 145
     },
     "settled": false
    },
    "opened": "2026-12-25",
    "region": "Đưng K'Nớ, Vietnam",
    "source": "bag photo 2026-12-25",
    "process": "carbonic maceration anaerobic natural",
    "roaster": "River Phin Coffee Roasters",
    "species": "robusta (fine robusta)",
    "bag_size": "8 oz",
    "producer": "Lộc Rừng Rừ",
    "intake_missing": [
     "roast date",
     "density"
    ]
   },
   "shots": 5,
   "last_shot": {
    "id": 106,
    "shot_at": "2026-12-28T12:42:43.569248-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 95,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 35.8,
    "time_s": 27.1,
    "ratio": 1.99,
    "taste": "very intense, a little bitter. favorite so far was a 22 s shot at 1200 rpm a few days ago (no 22 s shot is in the log)",
    "verdict": "bitter and intense at 27.1 s; pulled at 1200 rpm instead of the planned 400",
    "next_change": "→ 105 @ 1200, aim about 22 s",
    "by_whom": null
   },
   "queued": {
    "id": 107,
    "shot_at": "2026-12-28T12:42:43.69768-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 105,
    "rpm": 1200,
    "dose_g": 18,
    "next_change": "105 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim about 22 s total (the time of the favorite cup, not the 30–35 s house window). 95 @ 1200 ran 27.1 s and was bitter (2026-12-28). Still bitter → 115; sour or thin → 100."
   },
   "queue": [
    {
     "id": 107,
     "shot_at": "2026-12-28T12:42:43.69768-08:00",
     "burrs": "SSP Lab Sweet",
     "microns": 105,
     "rpm": 1200,
     "dose_g": 18,
     "next_change": "105 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim about 22 s total (the time of the favorite cup, not the 30–35 s house window). 95 @ 1200 ran 27.1 s and was bitter (2026-12-28). Still bitter → 115; sour or thin → 100."
    }
   ]
  },
  {
   "id": 19,
   "short_name": "Luis Aníbal Pink Bourbon",
   "label": "Roaster not identified — Luis Aníbal Pink Bourbon (Acevedo, Huila, Colombia, washed)",
   "verdict": null,
   "noted_at": "2026-12-23 09:01:40.647131-08:00",
   "offering_id": null,
   "data": {
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Acevedo, Huila",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Colombia",
     "process": "washed",
     "species": "arabica",
     "variety": [
      "Pink Bourbon"
     ],
     "masl_low": null,
     "producer": "Luis Aníbal",
     "masl_high": null,
     "roast_date": null,
     "density_g_l": null,
     "roast_level": "light",
     "process_class": "washed"
    },
    "notes": "apricot, tea rose, lemon cookie, dark honey",
    "roast": "light",
    "dialin": {
     "rpm": 1200,
     "start": {
      "rpm": null,
      "microns": 155
     },
     "settled": false
    },
    "opened": "2026-12-23",
    "region": "Acevedo, Huila, Colombia",
    "process": "washed",
    "variety": "Pink Bourbon",
    "bag_size": "12 oz / 340 g",
    "producer": "Luis Aníbal",
    "roaster_note": "Bag photo 2026-12-23: geometric animal-head logo, no roaster name visible",
    "intake_missing": [
     "roaster",
     "masl",
     "roast date",
     "density"
    ]
   },
   "shots": 1,
   "last_shot": {
    "id": 96,
    "shot_at": "2026-12-23T09:01:40.801029-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 155,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 39,
    "time_s": 16.5,
    "ratio": 2.17,
    "taste": null,
    "verdict": "gusher, about half the 30-35 s window; first shot on the bag",
    "next_change": "→ 140",
    "by_whom": null
   },
   "queued": {
    "id": 97,
    "shot_at": "2026-12-23T09:01:40.940724-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 140,
    "rpm": 1200,
    "dose_g": null,
    "next_change": "140 µm, 1200 RPM, 18 g → 37 g, cut at 34, aim 30–35 s total. 155 ran 16.5 s (2026-12-23). Still under 25 s → 130; over 38 s → 147. Burrs still seasoning and the zero is suspect, so this plans the next shot only."
   },
   "queue": [
    {
     "id": 97,
     "shot_at": "2026-12-23T09:01:40.940724-08:00",
     "burrs": "SSP Lab Sweet",
     "microns": 140,
     "rpm": 1200,
     "dose_g": null,
     "next_change": "140 µm, 1200 RPM, 18 g → 37 g, cut at 34, aim 30–35 s total. 155 ran 16.5 s (2026-12-23). Still under 25 s → 130; over 38 s → 147. Burrs still seasoning and the zero is suspect, so this plans the next shot only."
    }
   ]
  },
  {
   "id": 18,
   "short_name": "Kuma Hunapu",
   "label": "Kuma — Guatemala Hunapu",
   "verdict": "meh",
   "noted_at": "2026-11-09 07:43:26.905827-08:00",
   "offering_id": 916,
   "data": {
    "bean": {
     "farm": "Hunapu",
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Antigua",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Guatemala",
     "process": "washed",
     "species": "arabica",
     "variety": [
      "Red Bourbon"
     ],
     "masl_low": 1500,
     "producer": "Luis Pedro Zelaya Zamora",
     "masl_high": 1800,
     "roast_date": "2026-10-05",
     "web_source": "roaster's page as returned by a site-restricted web search 2026-12-30; the page itself did not load (HTTP 429), so unverified until someone opens it",
     "density_g_l": null,
     "roast_level": "medium light",
     "process_class": "washed"
    },
    "dialin": {
     "settled": false
    },
    "opened": "2026-11-09",
    "roaster": "Kuma Coffee",
    "roast_date": "2026-10-05",
    "verdict_note": "harsh, almost acrid on espresso at 197.5 @ 1200 (30.4 s, in window)"
   },
   "shots": 4,
   "last_shot": {
    "id": 92,
    "shot_at": "2026-11-10T13:54:46.389042-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 198,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 37.7,
    "time_s": 30.4,
    "ratio": 2.09,
    "taste": "pretty harsh, almost a little acrid",
    "verdict": "time in window, taste off",
    "next_change": "→ 197.5 @ 1000 (time in window → bracket RPM)",
    "by_whom": null
   },
   "queued": {
    "id": 93,
    "shot_at": "2026-11-10T13:54:46.506005-08:00",
    "burrs": "SSP Lab Sweet",
    "microns": 198,
    "rpm": 1000,
    "dose_g": 18,
    "next_change": "197.5 @ 1000: time is in window, so bracket RPM per the house rule. 37 g out, 30–32 s. If it runs fast, step ~5 µm finer."
   },
   "queue": [
    {
     "id": 93,
     "shot_at": "2026-11-10T13:54:46.506005-08:00",
     "burrs": "SSP Lab Sweet",
     "microns": 198,
     "rpm": 1000,
     "dose_g": 18,
     "next_change": "197.5 @ 1000: time is in window, so bracket RPM per the house rule. 37 g out, 30–32 s. If it runs fast, step ~5 µm finer."
    }
   ]
  },
  {
   "id": 17,
   "short_name": "GR/Hyacinth 50:50",
   "label": "(blend) — GR/Hyacinth 50:50 (9g Ghost Rider + 9g Hyacinth Decaf, mixed pre-RDT)",
   "verdict": null,
   "noted_at": "2026-10-30 07:00:10.592764-07:00",
   "offering_id": null,
   "data": {
    "roast": "half-caf house blend",
    "dialin": {
     "start": {
      "rpm": 1200,
      "microns": 165
     },
     "settled": false
    },
    "opened": "2026-10-30",
    "process": "9g Ghost Rider + 9g Hyacinth Decaf, mixed pre-RDT",
    "roaster": "(blend)",
    "blend_of": [
     "Ghost Rider",
     "Hyacinth Decaf"
    ],
    "decaf_share": 0.5,
    "dialin_start_note": "165 µm at 1200 gets it in the right zone. Replaces GR/VdC 50:50 (Push x Pull VdC is gone). Midpoint rule would say ~158 (GR 180, Hyacinth ~135)"
   },
   "shots": 0,
   "last_shot": null,
   "queued": {
    "id": 72,
    "shot_at": "2026-10-30T07:00:10.719365-07:00",
    "burrs": "Core",
    "microns": 165,
    "rpm": 1200,
    "dose_g": null,
    "next_change": "18 g in (9 g each), cut at 34, aim 30–32 s total. 165 @ 1200 is the right zone. If fast → 160; if slow → 170."
   },
   "queue": [
    {
     "id": 72,
     "shot_at": "2026-10-30T07:00:10.719365-07:00",
     "burrs": "Core",
     "microns": 165,
     "rpm": 1200,
     "dose_g": null,
     "next_change": "18 g in (9 g each), cut at 34, aim 30–32 s total. 165 @ 1200 is the right zone. If fast → 160; if slow → 170."
    }
   ]
  },
  {
   "id": 16,
   "short_name": "Dak Booze Cruise",
   "label": "Dak — Booze Cruise (Turrialba, Costa Rica, anaerobic natural Centroamericano)",
   "verdict": null,
   "noted_at": "2026-10-28 06:20:35.933985-07:00",
   "offering_id": null,
   "data": {
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Turrialba",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Costa Rica",
     "process": "anaerobic natural",
     "species": "arabica",
     "variety": [
      "Centroamericano"
     ],
     "masl_low": null,
     "producer": null,
     "masl_high": null,
     "roast_date": "2026-10-02",
     "density_g_l": null,
     "roast_level": "filter",
     "process_class": "anaerobic natural"
    },
    "trip": "San Antonio Oct 23–27 2026",
    "notes": "purple grapes, cherry praline, brown sugar",
    "roast": "filter",
    "dialin": {
     "start": {
      "rpm": 1000,
      "microns": 168
     },
     "settled": false
    },
    "logged": "2026-10-28",
    "opened": "2026-10-28",
    "region": "Turrialba",
    "process": "anaerobic natural",
    "roaster": "Dak Coffee Roasters",
    "variety": "Centroamericano",
    "roast_date": "2026-10-02",
    "origin_country": "Costa Rica",
    "dialin_start_note": "filter roast, anaerobic natural: light single origin prior 165–170 @ 1000; dial grind first, then bracket RPM. Elevation not on box, so no Ode setting yet",
    "roaster_name_note": "the roaster is Dak, not DAC (earlier mis-heard). Box shows only the coffee name.",
    "roaster_in_untamped": false
   },
   "shots": 5,
   "last_shot": {
    "id": 70,
    "shot_at": "2026-10-30T06:49:24.898864-07:00",
    "burrs": "Core",
    "microns": 133,
    "rpm": 1000,
    "dose_g": 18,
    "yield_g": 37,
    "time_s": 29.4,
    "ratio": 2.06,
    "taste": null,
    "verdict": "in window (29.4 s total), a hair under the 30–32 aim; 133 landed where the bracket predicted",
    "next_change": "hold 133 @ 1000; taste decides (sour → 130, bitter → 136)",
    "by_whom": null
   },
   "queued": null,
   "queue": []
  },
  {
   "id": 15,
   "short_name": "Perdido Felipe Estela",
   "label": "Perdido — Felipe Estela (Cajamarca, Peru, washed Yellow Caturra)",
   "verdict": null,
   "noted_at": "2026-10-28 06:20:35.790734-07:00",
   "offering_id": null,
   "data": {
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Cajamarca",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Peru",
     "process": "washed",
     "species": "arabica",
     "variety": [
      "Yellow Caturra"
     ],
     "masl_low": 2000,
     "producer": "Felipe Estela",
     "masl_high": 2100,
     "roast_date": "2026-10-07",
     "density_g_l": null,
     "roast_level": "light",
     "process_class": "washed"
    },
    "trip": "San Antonio Oct 23–27 2026",
    "grams": 250,
    "notes": "peaches, manuka honey, lime leaf",
    "roast": "light (filter-leaning single origin; roast level not printed on bag)",
    "dialin": {
     "start": {
      "rpm": 1000,
      "microns": 168
     },
     "settled": false,
     "pourover": {
      "why": "2,000–2,100 masl washed Caturra, dense; same band as Makeworth Danche (2,200 masl → 5)",
      "grinder": "Fellow Ode Gen 2",
      "setting": 5.0
     }
    },
    "logged": "2026-10-28",
    "opened": null,
    "region": "Cajamarca",
    "process": "washed",
    "roaster": "Perdido Coffee",
    "variety": "Yellow Caturra",
    "producer": "Felipe Estela",
    "elevation": "2000-2100 masl",
    "roast_date": "2026-10-07",
    "roaster_id": 295,
    "opened_note": "not opened yet (logged 10/28 off the bag)",
    "roaster_city": "San Antonio, TX",
    "elevation_masl": "2000-2100",
    "origin_country": "Peru",
    "dialin_start_note": "light washed single origin prior 165–170 @ 1000; dial grind first, then bracket RPM",
    "roaster_in_untamped": true,
    "offering_in_untamped": false
   },
   "shots": 3,
   "last_shot": {
    "id": 77,
    "shot_at": "2026-11-02T13:46:17.161143-08:00",
    "burrs": "Core",
    "microns": 160,
    "rpm": 1000,
    "dose_g": 18,
    "yield_g": 40,
    "time_s": 23.8,
    "ratio": 2.22,
    "taste": null,
    "verdict": "fast; under 27 s on a repeat at 160",
    "next_change": "→ 150",
    "by_whom": null
   },
   "queued": {
    "id": 78,
    "shot_at": "2026-11-02T13:46:17.287175-08:00",
    "burrs": "Core",
    "microns": 150,
    "rpm": 1000,
    "dose_g": 18,
    "next_change": "150 @ 1000, 18g → 40g, cut 34, target 30–35 s. 160 repeated at 23.8 s so the grind moves."
   },
   "queue": [
    {
     "id": 78,
     "shot_at": "2026-11-02T13:46:17.287175-08:00",
     "burrs": "Core",
     "microns": 150,
     "rpm": 1000,
     "dose_g": 18,
     "next_change": "150 @ 1000, 18g → 40g, cut 34, target 30–35 s. 160 repeated at 23.8 s so the grind moves."
    }
   ]
  },
  {
   "id": 14,
   "short_name": "Kuma Gotiti",
   "label": "Kuma — Gotiti, Ethiopia",
   "verdict": null,
   "noted_at": "2026-10-19 11:34:55.149839-07:00",
   "offering_id": null,
   "data": {
    "bean": {
     "farm": "Banko Gotiti washing station",
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Gedeb, Gedeo Zone",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Ethiopia",
     "process": "washed",
     "species": "arabica",
     "variety": [
      "Ethiopian heirloom"
     ],
     "masl_low": 1900,
     "producer": null,
     "web_note": "values are from Kuma's Banko Gotiti listings, which may be a different harvest from this bag",
     "masl_high": 2100,
     "roast_date": "2026-10-05",
     "web_source": "roaster's page as returned by a site-restricted web search 2026-12-30; the page itself did not load (HTTP 429), so unverified until someone opens it",
     "density_g_l": null,
     "roast_level": "medium light",
     "process_class": "washed"
    },
    "roast": "2026-10-05",
    "dialin": {
     "start": {
      "rpm": 1000,
      "microns": 180
     },
     "settled": false
    },
    "opened": "2026-10-19",
    "roaster": "Kuma Coffee"
   },
   "shots": 4,
   "last_shot": {
    "id": 58,
    "shot_at": "2026-10-22T09:43:24.709608-07:00",
    "burrs": "Core",
    "microns": 190,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 36,
    "time_s": 37.8,
    "ratio": 2.0,
    "taste": null,
    "verdict": "slow; puck wobbly, two streams off the portafilter that never converged (channeling)",
    "next_change": "→ 190 @ 1000 (lower RPM, same grind; 10/19 at this setting = 29.4 s)",
    "by_whom": null
   },
   "queued": null,
   "queue": []
  },
  {
   "id": 13,
   "short_name": "Creature Friend Blend",
   "label": "Creature Coffee Co — Friend Blend (Guatemala, Costa Rica, Ethiopia)",
   "verdict": "meh",
   "noted_at": "2026-10-18 08:38:45.468623-07:00",
   "offering_id": null,
   "data": {
    "use": "espresso + filter blend",
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": true,
     "decaf": false,
     "region": null,
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Guatemala + Costa Rica + Ethiopia",
     "process": "washed + natural",
     "species": "arabica",
     "variety": null,
     "masl_low": null,
     "producer": null,
     "web_note": "roaster's pages disagree on components (Guatemala + Costa Rica + Ethiopia vs Guatemala + Ethiopia)",
     "masl_high": null,
     "roast_date": null,
     "web_source": "roaster's page as returned by a site-restricted web search 2026-12-30; the page itself did not load (HTTP 429), so unverified until someone opens it",
     "density_g_l": null,
     "roast_level": "medium (3 of 5 on the bag)",
     "process_class": "mixed"
    },
    "burrs": "Core",
    "grams": 309,
    "notes": "chocolate torte, black cherry, harmonized",
    "roast": "medium (3 of 5 on bag scale)",
    "dialin": {
     "start": {
      "rpm": 1000,
      "microns": 180
     },
     "settled": false
    },
    "logged": "2026-10-18",
    "opened": "2026-10-18",
    "origins": [
     "Guatemala",
     "Costa Rica",
     "Ethiopia"
    ],
    "process": "blend; processes not stated on bag",
    "roaster": "Creature Coffee Co",
    "roast_date": null,
    "verdict_note": "still have it, does not taste that good, so we are slacking on it; queue left as is (160 @ 1200)",
    "roast_date_note": "not visible on front of bag — check the back/bottom",
    "dialin_start_note": "espresso-blend prior 180 @ 1000 (Ghost Rider, the other medium espresso blend, settled at 180); dial grind first, then bracket RPM",
    "roaster_in_untamped": false
   },
   "shots": 3,
   "last_shot": {
    "id": 51,
    "shot_at": "2026-10-18T08:52:35.104143-07:00",
    "burrs": "Core",
    "microns": 169,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 36.58,
    "time_s": 27,
    "ratio": 2.03,
    "taste": null,
    "verdict": "still fast; 3.5 µm finer moved nothing",
    "next_change": "→ 160 @ 1200",
    "by_whom": null
   },
   "queued": {
    "id": 52,
    "shot_at": "2026-10-18T08:52:35.224046-07:00",
    "burrs": "Core",
    "microns": 160,
    "rpm": 1200,
    "dose_g": null,
    "next_change": "18 g in, cut at 34; aim 30–32 s total; a full 10 µm step this time"
   },
   "queue": [
    {
     "id": 52,
     "shot_at": "2026-10-18T08:52:35.224046-07:00",
     "burrs": "Core",
     "microns": 160,
     "rpm": 1200,
     "dose_g": null,
     "next_change": "18 g in, cut at 34; aim 30–32 s total; a full 10 µm step this time"
    }
   ]
  },
  {
   "id": 12,
   "short_name": "Luna Victor Florez",
   "label": "Luna — Victor Florez Chiroso (Urrao, Colombia, washed)",
   "verdict": "loved",
   "noted_at": "2026-10-13 07:21:15.047728-07:00",
   "offering_id": 27675,
   "data": {
    "url": "https://enjoylunacoffee.com/products/victor-florez-washed-chiroso-urrao-colombia",
    "bean": {
     "farm": "La Cartagena",
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Urrao, Antioquia",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Colombia",
     "process": "washed, 48 h whole-cherry + 60-66 h tank ferment",
     "species": "arabica",
     "variety": [
      "Chiroso"
     ],
     "masl_low": null,
     "producer": "Victor Florez",
     "masl_high": null,
     "roast_date": "2026-09-22",
     "density_g_l": null,
     "roast_level": "light",
     "process_class": "washed"
    },
    "farm": "La Cartagena",
    "grams": 250,
    "notes": "pear, butter cookie, satsuma; poached pear, fresh blueberry, orange butter cookie",
    "roast": "light",
    "dialin": {
     "start": {
      "rpm": 1000,
      "microns": 168
     },
     "settled": false,
     "pourover": {
      "why": "2 scoops in the Kinto at 4.2 worked well first try (10/13); low end of the 4–5 band",
      "grinder": "Fellow Ode Gen 2",
      "setting": 4.2
     }
    },
    "logged": "2026-10-13",
    "opened": "2026-10-13",
    "region": "Urrao, Antioquia",
    "harvest": "February 2026",
    "process": "washed with 48 hr whole-cherry ferment + 60–66 hr tank ferment after depulping",
    "roaster": "Luna",
    "variety": "Chiroso (Ethiopian landrace transplant)",
    "producer": "Victor Florez",
    "best_after": "2 weeks post-roast",
    "roast_date": "2026-09-22",
    "roaster_id": 185,
    "producer_id": 24914,
    "roaster_url": "https://enjoylunacoffee.com",
    "availability": "sold out on enjoylunacoffee.com as of 2026-10-13",
    "roaster_city": "just outside Vancouver, BC (Laura & Nate)",
    "luna_qc_recipe": "V60 1:17 (15 g → 255 g) at 96°C, 525 µm, low-mineral water",
    "origin_country": "Colombia",
    "dialin_start_note": "light washed single origin prior 165–170 @ 1000; dial grind first, then bracket RPM"
   },
   "shots": 6,
   "last_shot": {
    "id": 44,
    "shot_at": "2026-10-14T13:38:00-07:00",
    "burrs": "Core",
    "microns": 140,
    "rpm": 600,
    "dose_g": 18,
    "yield_g": 36.9,
    "time_s": 32.8,
    "ratio": 2.05,
    "taste": "huge body, well balanced; delicious with milk",
    "verdict": "in window — almost perfect",
    "next_change": "hold 140 @ 600; settle candidate",
    "by_whom": null
   },
   "queued": null,
   "queue": []
  },
  {
   "id": 11,
   "short_name": "Luna Kii AA",
   "label": "Luna — Kii AA (Kenya Kirinyaga, double washed)",
   "verdict": null,
   "noted_at": "2026-10-13 07:21:14.929759-07:00",
   "offering_id": 27680,
   "data": {
    "url": "https://enjoylunacoffee.com/products/kii-aa-field-blend-washed-kirinyaga-kenya",
    "bean": {
     "farm": "Kii washing station",
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Kirinyaga",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Kenya",
     "process": "double washed",
     "species": "arabica",
     "variety": [
      "SL28",
      "SL34",
      "Ruiru 11",
      "Batian"
     ],
     "masl_low": null,
     "producer": null,
     "masl_high": null,
     "roast_date": "2026-09-22",
     "density_g_l": null,
     "roast_level": "light",
     "process_class": "washed"
    },
    "grade": "AA",
    "grams": 250,
    "notes": "honeydew melon, herbal, forest fruits",
    "roast": "light",
    "dialin": {
     "start": {
      "rpm": 1000,
      "microns": 168
     },
     "settled": false
    },
    "logged": "2026-10-13",
    "opened": "2026-10-13",
    "region": "Kirinyaga",
    "process": "double washed (depulped, ferment, additional soak)",
    "roaster": "Luna",
    "station": "Kii washing station",
    "variety": "SL28, SL34, Ruiru 11, Batian",
    "producer": "Rungeto Farmers Cooperative members",
    "best_after": "2 weeks post-roast",
    "roast_date": "2026-09-22",
    "roaster_id": 185,
    "producer_id": 5160,
    "roaster_url": "https://enjoylunacoffee.com",
    "roaster_city": "just outside Vancouver, BC (Laura & Nate)",
    "origin_country": "Kenya",
    "dialin_start_note": "light washed single origin prior 165–170 @ 1000; dial grind first, then bracket RPM"
   },
   "shots": 0,
   "last_shot": null,
   "queued": null,
   "queue": []
  },
  {
   "id": 5,
   "short_name": "Makeworth Danche",
   "label": "Makeworth Coffee — Ethiopia Habtamu Danche, Washed",
   "verdict": null,
   "noted_at": "2026-10-07 12:38:21.769091-07:00",
   "offering_id": 23941,
   "data": {
    "bean": {
     "farm": "Danche station",
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Yirgacheffe (Gedeb)",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Ethiopia",
     "process": "washed",
     "species": "arabica",
     "variety": [
      "74110",
      "74112"
     ],
     "masl_low": 2200,
     "producer": null,
     "masl_high": 2200,
     "roast_date": null,
     "density_g_l": null,
     "roast_level": "light",
     "process_class": "washed"
    },
    "farm": "Danche station, Gedeb (via Falcon Coffees)",
    "grams": 300,
    "notes": "lemon, cherry candy, floral",
    "roast": "light",
    "dialin": {
     "burrs": "Core",
     "settled": false,
     "pourover": {
      "why": "dense washed Ethiopian at 2,200 masl → top of the 4–5 band",
      "brewers": "Kinto 1.5–2 scoops · Chemex 3 scoops for 2×12 oz",
      "grinder": "Fellow Ode Gen 2",
      "setting": 5
     }
    },
    "logged": "2026-10-07",
    "opened": "2026-10-09",
    "region": "Yirgacheffe (Danche, Gedeb woreda, Gedeo Zone)",
    "process": "washed",
    "roaster": "Makeworth Coffee",
    "station": "Danche",
    "variety": "74110, 74112",
    "importer": "Falcon Coffees",
    "elevation": "2200 masl",
    "price_usd": 27,
    "roaster_id": 159,
    "producer_id": 4397,
    "roaster_city": "Bellingham, WA",
    "elevation_masl": "2200",
    "origin_country": "Ethiopia"
   },
   "shots": 5,
   "last_shot": {
    "id": 32,
    "shot_at": "2026-10-11T12:40:01.116268-07:00",
    "burrs": "Core",
    "microns": 200,
    "rpm": 600,
    "dose_g": 18,
    "yield_g": 38,
    "time_s": 23.4,
    "ratio": 2.11,
    "taste": null,
    "verdict": "still fast (23.4 s total incl. 5 s pre-brew = ~18 s flow)",
    "next_change": "→ 190 at 600 RPM; want 30–32 s total",
    "by_whom": null
   },
   "queued": null,
   "queue": []
  },
  {
   "id": 10,
   "short_name": "Oaxaca (D. Garcia)",
   "label": "Drumroaster Coffee Co. — Oaxaca (D. Garcia) (Oaxaca, Mexico — producer Dionisio García; harvested Feb 2026)",
   "verdict": null,
   "noted_at": "2026-09-11 12:00:00-07:00",
   "offering_id": null,
   "data": {
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": false,
     "region": "Oaxaca",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Mexico",
     "process": "washed",
     "species": "arabica",
     "variety": [
      "Pluma Hidalgo"
     ],
     "masl_low": 1500,
     "producer": "Dionisio García",
     "web_note": "page gives 1700-1800 in the spec block and 1500-1700 in the text; stored as the outer range",
     "masl_high": 1800,
     "roast_date": "2026-08-16",
     "web_source": "roaster's page as returned by a site-restricted web search 2026-12-30; the page itself did not load (HTTP 429), so unverified until someone opens it",
     "density_g_l": null,
     "roast_level": null,
     "process_class": "washed"
    },
    "farm": "Dionisio García",
    "roast": "single origin (level TBD — lighter than GR per flow)",
    "dialin": {
     "burrs": "Core",
     "settled": false
    },
    "opened": "2026-09-11",
    "region": "Oaxaca",
    "country": "Mexico",
    "harvest": "harvested Feb 2026",
    "roaster": "Drumroaster Coffee Co.",
    "producer": "Dionisio García",
    "roast_date": "8/16/2026",
    "harvest_year": "2026 (Feb harvest)"
   },
   "shots": 1,
   "last_shot": {
    "id": 20,
    "shot_at": "2026-09-11T12:19:00-07:00",
    "burrs": "Core",
    "microns": 180,
    "rpm": 1200,
    "dose_g": 18,
    "yield_g": 38,
    "time_s": 19.7,
    "ratio": 2.11,
    "taste": "pretty sour — as the 19.7s predicted",
    "verdict": "gusher — bean denser/lighter-roasted than GR",
    "next_change": "→ 167; roast-level prior would have called this",
    "by_whom": null
   },
   "queued": null,
   "queue": []
  },
  {
   "id": 9,
   "short_name": "GR/VdC 50:50",
   "label": "(blend) — GR/VdC 50:50 (9g Ghost Rider + 9g VdC Decaf, mixed pre-RDT)",
   "verdict": null,
   "noted_at": "2026-09-02 12:00:00-07:00",
   "offering_id": null,
   "data": {
    "dialin": {
     "rpm": 1000,
     "burrs": "Core",
     "recipe": "18g → 36g, ~30s total, 1000 RPM — midpoint rule worked first try",
     "microns": 168,
     "settled": true
    },
    "opened": "2026-09-02",
    "process": "9g Ghost Rider + 9g VdC Decaf, mixed pre-RDT",
    "roaster": "(blend)",
    "blend_of": [
     "Ghost Rider",
     "VdC Decaf"
    ]
   },
   "shots": 1,
   "last_shot": {
    "id": 10,
    "shot_at": "2026-09-02T12:09:00-07:00",
    "burrs": "Core",
    "microns": 168,
    "rpm": 1000,
    "dose_g": 18,
    "yield_g": 36.1,
    "time_s": 30.3,
    "ratio": 2.01,
    "taste": "passable; a little sour + bitter, leaning bitter; not very sweet",
    "verdict": "good enough for a half-caf",
    "next_change": "optional: 172 next to shave the decaf bitterness",
    "by_whom": null
   },
   "queued": null,
   "queue": []
  },
  {
   "id": 8,
   "short_name": "VdC Decaf",
   "label": "Push Pull — VdC Decaf (Colombia Valle del Cauca, Castillo/Caturra, sugarcane (EA) decaf)",
   "verdict": null,
   "noted_at": "2026-08-31 12:00:00-07:00",
   "offering_id": 943,
   "data": {
    "bean": {
     "farm": null,
     "as_of": "2026-12-30",
     "blend": false,
     "decaf": true,
     "region": "Valle del Cauca",
     "source": "bag data + untamped as of 2026-12-30; null = not recorded, never inferred",
     "country": "Colombia",
     "process": "EA sugarcane decaf",
     "species": "arabica",
     "variety": [
      "Caturra",
      "Castillo"
     ],
     "masl_low": 1750,
     "producer": null,
     "masl_high": 1750,
     "roast_date": null,
     "density_g_l": null,
     "roast_level": null,
     "process_class": "decaf"
    },
    "dialin": {
     "rpm": 400,
     "burrs": "Core",
     "recipe": "18g → 36g, ~30s total, 400 RPM, no distributor (Core) — SETTLED 9/10",
     "microns": 125,
     "settled": true
    },
    "opened": "2026-08-31",
    "process": "Colombia Valle del Cauca, Castillo/Caturra, sugarcane (EA) decaf",
    "roaster": "Push Pull"
   },
   "shots": 6,
   "last_shot": {
    "id": 19,
    "shot_at": "2026-09-10T12:18:00-07:00",
    "burrs": "Core",
    "microns": 125,
    "rpm": 400,
    "dose_g": 18,
    "yield_g": 35.71,
    "time_s": 30.3,
    "ratio": 1.98,
    "taste": "way better than 1000 RPM",
    "verdict": "SETTLED — decaf lives at 400 RPM",
    "next_change": "per-bean RPM confirmed",
    "by_whom": null
   },
   "queued": null,
   "queue": []
  }
 ],
 "shots": [
  {
   "id": 118,
   "shot_at": "2026-12-30 13:17:28.286019-08:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "queued",
   "burrs": "SSP Lab Sweet",
   "microns": 150,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "150 µm, 18 g → 37 g, cut at 34. Ghost Rider needs 150 now on the Lab Sweet burrs. 1200 is the house rule for this bag. Replaces the 205 plan from 2026-11-11.",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 117,
   "shot_at": "2026-12-30 13:17:28.052303-08:00",
   "bag": "Kuma Chuito",
   "method": "espresso",
   "status": "queued",
   "burrs": "SSP Lab Sweet",
   "microns": 150,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "150 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. Replaces the 110 plan, which was wrong: Kuma Bear Claus (same roaster, same roast date) ran 50.1 s at 120 @ 1200 on 2026-12-30, and Kuma bags have run at about Ghost Rider's setting twice before (Gotiti on Core, Hunapu on Lab Sweet). Ghost Rider is at 150 now. Over 38 s → 160; under 25 s → 135.",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 116,
   "shot_at": "2026-12-30 13:17:27.813970-08:00",
   "bag": "Kuma Bear Claus",
   "method": "espresso",
   "status": "queued",
   "burrs": "SSP Lab Sweet",
   "microns": 150,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "150 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. 120 @ 1200 ran 50.1 s (2026-12-30). 150 is the number: where Ghost Rider is now. Kuma bags have run at about Ghost Rider's setting twice before (Gotiti, Hunapu). Over 38 s → 160; under 25 s → 140.",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 115,
   "shot_at": "2026-12-30 13:15:34.818362-08:00",
   "bag": "Kuma Bear Claus",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 120,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "36.96",
   "time_s": "50.1",
   "ratio": "2.05",
   "taste": null,
   "verdict": "slow, about 15 s over the 30-35 s window; first shot on the bag. The 120 start was Claude's estimate and was too fine",
   "next_change": "→ 150 @ 1200 (probably closer to 150, where Ghost Rider is now)",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 112,
   "shot_at": "2026-12-30 08:15:39.696364-08:00",
   "bag": "Gloom Huver Castillo",
   "method": "espresso",
   "status": "queued",
   "burrs": "SSP Lab Sweet",
   "microns": 110,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "110 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. 130 @ 1200 ran 17.3 s (2026-12-30). A 20 µm step, not 10: this far from the window 10 µm has bought only about 1–3 s. Under 25 s → 100; 25–29 s → 105; over 38 s → 118. Burrs still seasoning and the zero is suspect, so this plans the next shot only.",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 111,
   "shot_at": "2026-12-30 08:15:39.571448-08:00",
   "bag": "Gloom Huver Castillo",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 130,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "38.45",
   "time_s": "17.3",
   "ratio": "2.14",
   "taste": null,
   "verdict": "fast, about 13 s short of the 30-35 s window; first shot on the bag",
   "next_change": "→ 110 @ 1200",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 109,
   "shot_at": "2026-12-29 15:11:25.961591-08:00",
   "bag": "Gloom Go To Bed",
   "method": "espresso",
   "status": "queued",
   "burrs": "SSP Lab Sweet",
   "microns": 120,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "120 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim 30–35 s total. 140 @ 1200 ran 18.6 s (2026-12-29). Still under 25 s → 110; over 38 s → 130. Grind first at 1200; once the time is in the window, try 400 rpm (the decaf rule). Burrs still seasoning and the zero is suspect, so this plans the next shot only.",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 108,
   "shot_at": "2026-12-29 15:11:25.840035-08:00",
   "bag": "Gloom Go To Bed",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 140,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "38",
   "time_s": "18.6",
   "ratio": "2.11",
   "taste": null,
   "verdict": "fast, about 12 s short of the 30-35 s window; first shot on the bag",
   "next_change": "→ 120 @ 1200",
   "by_whom": null,
   "data": {
    "dose_note": "dose not stated; 18 g house law"
   }
  },
  {
   "id": 107,
   "shot_at": "2026-12-28 12:42:43.697680-08:00",
   "bag": "River Phin Mystic Mountain",
   "method": "espresso",
   "status": "queued",
   "burrs": "SSP Lab Sweet",
   "microns": 105,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "105 µm @ 1200 rpm, 18 g → 37 g, cut at 34, aim about 22 s total (the time of the favorite cup, not the 30–35 s house window). 95 @ 1200 ran 27.1 s and was bitter (2026-12-28). Still bitter → 115; sour or thin → 100.",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 106,
   "shot_at": "2026-12-28 12:42:43.569248-08:00",
   "bag": "River Phin Mystic Mountain",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 95,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "35.8",
   "time_s": "27.1",
   "ratio": "1.99",
   "taste": "very intense, a little bitter. favorite so far was a 22 s shot at 1200 rpm a few days ago (no 22 s shot is in the log)",
   "verdict": "bitter and intense at 27.1 s; pulled at 1200 rpm instead of the planned 400",
   "next_change": "→ 105 @ 1200, aim about 22 s",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 104,
   "shot_at": "2026-12-28 07:51:13.801657-08:00",
   "bag": "River Phin Mystic Mountain",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 105,
   "rpm": 400,
   "dose_g": "18",
   "yield_g": "36.6",
   "time_s": "24.4",
   "ratio": "2.03",
   "taste": null,
   "verdict": "fast, about 6 s short of the 30-35 s window",
   "next_change": "→ 95 @ 400",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 102,
   "shot_at": "2026-12-27 12:58:12.422466-08:00",
   "bag": "River Phin Mystic Mountain",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 125,
   "rpm": 400,
   "dose_g": "17",
   "yield_g": "35.6",
   "time_s": "11.7",
   "ratio": "2.09",
   "taste": null,
   "verdict": "gusher, about a third of the 30-35 s window; dose cut to 17 g, cut at 29 g ran on to 35.6 g",
   "next_change": "→ 100, back to 18 g",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 100,
   "shot_at": "2026-12-26 11:38:36.687011-08:00",
   "bag": "River Phin Mystic Mountain",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": null,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "36.96",
   "time_s": "15.7",
   "ratio": "2.05",
   "taste": null,
   "verdict": "gusher again, about half the 30-35 s window; grind and RPM not stated",
   "next_change": null,
   "by_whom": null,
   "data": {
    "um_note": "grind not stated; queued plan was 130",
    "dose_note": "dose not stated; 18 g house law",
    "rpm_source": "1200 rpm originally"
   }
  },
  {
   "id": 98,
   "shot_at": "2026-12-25 15:15:35.265188-08:00",
   "bag": "River Phin Mystic Mountain",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 145,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "37.48",
   "time_s": "15.7",
   "ratio": "2.08",
   "taste": null,
   "verdict": "gusher, about half the 30-35 s window; first shot on the bag",
   "next_change": "→ 130",
   "by_whom": null,
   "data": {
    "dose_note": "dose not stated; 18 g house law",
    "rpm_source": "1200 rpm originally"
   }
  },
  {
   "id": 97,
   "shot_at": "2026-12-23 09:01:40.940724-08:00",
   "bag": "Luis Aníbal Pink Bourbon",
   "method": "espresso",
   "status": "queued",
   "burrs": "SSP Lab Sweet",
   "microns": 140,
   "rpm": 1200,
   "dose_g": null,
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "140 µm, 1200 RPM, 18 g → 37 g, cut at 34, aim 30–35 s total. 155 ran 16.5 s (2026-12-23). Still under 25 s → 130; over 38 s → 147. Burrs still seasoning and the zero is suspect, so this plans the next shot only.",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 96,
   "shot_at": "2026-12-23 09:01:40.801029-08:00",
   "bag": "Luis Aníbal Pink Bourbon",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 155,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "39",
   "time_s": "16.5",
   "ratio": "2.17",
   "taste": null,
   "verdict": "gusher, about half the 30-35 s window; first shot on the bag",
   "next_change": "→ 140",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 94,
   "shot_at": "2026-11-11 07:40:12.420476-08:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 215,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "39.58",
   "time_s": "16.8",
   "ratio": "2.20",
   "taste": null,
   "verdict": "fast (16.8 s); 215 @ 1000 ran 28.0 s on Nov 7, so the dial has moved while the burrs season",
   "next_change": "→ 205 @ 1200",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 93,
   "shot_at": "2026-11-10 13:54:46.506005-08:00",
   "bag": "Kuma Hunapu",
   "method": "espresso",
   "status": "queued",
   "burrs": "SSP Lab Sweet",
   "microns": 198,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "197.5 @ 1000: time is in window, so bracket RPM per the house rule. 37 g out, 30–32 s. If it runs fast, step ~5 µm finer.",
   "by_whom": null,
   "data": {
    "microns_exact": 197.5
   }
  },
  {
   "id": 92,
   "shot_at": "2026-11-10 13:54:46.389042-08:00",
   "bag": "Kuma Hunapu",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 198,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "37.7",
   "time_s": "30.4",
   "ratio": "2.09",
   "taste": "pretty harsh, almost a little acrid",
   "verdict": "time in window, taste off",
   "next_change": "→ 197.5 @ 1000 (time in window → bracket RPM)",
   "by_whom": null,
   "data": {
    "microns_exact": 197.5
   }
  },
  {
   "id": 90,
   "shot_at": "2026-11-10 08:34:22.086937-08:00",
   "bag": "Kuma Hunapu",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 203,
   "rpm": 1400,
   "dose_g": "18",
   "yield_g": "37",
   "time_s": "26",
   "ratio": "2.06",
   "taste": null,
   "verdict": "fast (26 s); RPM set to 1400 by mistake (meant 1200)",
   "next_change": "→ 197.5 @ 1200",
   "by_whom": null,
   "data": {
    "grinder": "Zerno Z2",
    "microns_exact": 202.5
   }
  },
  {
   "id": 88,
   "shot_at": "2026-11-09 13:29:25.691884-08:00",
   "bag": "Kuma Hunapu",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 208,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "38.5",
   "time_s": "25.4",
   "ratio": "2.14",
   "taste": null,
   "verdict": "fast (25.4 s): started nice and slow, sped up; needs a little finer",
   "next_change": "→ 200 @ 1200",
   "by_whom": null,
   "data": {
    "grinder": "Zerno Z2",
    "microns_exact": 207.5
   }
  },
  {
   "id": 87,
   "shot_at": "2026-11-09 07:43:27.024842-08:00",
   "bag": "Kuma Hunapu",
   "method": "pourover",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 600,
   "rpm": 600,
   "dose_g": null,
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": null,
   "by_whom": null,
   "data": {
    "grinder": "Zerno Z2"
   }
  },
  {
   "id": 85,
   "shot_at": "2026-11-07 11:48:11.876930-08:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 220,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "37.63",
   "time_s": "20.1",
   "ratio": "2.09",
   "taste": "don't hate it; would not call it bitter",
   "verdict": "fast (20.1 s) — went coarser by accident instead of finer",
   "next_change": "→ 220 @ 1200 (RPM read at this grind)",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 83,
   "shot_at": "2026-11-07 08:48:10.254995-08:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 215,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "37.27",
   "time_s": "28",
   "ratio": "2.07",
   "taste": "really clean, not overly acidic, a good cup; got kind of lost in the milk",
   "verdict": "liked it straight; a touch fast (28.0 s); thin in milk",
   "next_change": "hold 215 @ 1000, taste decides: sour → 205, right → stay",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 81,
   "shot_at": "2026-11-07 08:40:20.081740-08:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "SSP Lab Sweet",
   "microns": 175,
   "rpm": null,
   "dose_g": "18",
   "yield_g": "0",
   "time_s": null,
   "ratio": "0.00",
   "taste": null,
   "verdict": "choked — nothing came out (first shot on SSP Lab Sweet)",
   "next_change": "→ 200",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 78,
   "shot_at": "2026-11-02 13:46:17.287175-08:00",
   "bag": "Perdido Felipe Estela",
   "method": "espresso",
   "status": "queued",
   "burrs": "Core",
   "microns": 150,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "150 @ 1000, 18g → 40g, cut 34, target 30–35 s. 160 repeated at 23.8 s so the grind moves.",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 77,
   "shot_at": "2026-11-02 13:46:17.161143-08:00",
   "bag": "Perdido Felipe Estela",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 160,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "40",
   "time_s": "23.8",
   "ratio": "2.22",
   "taste": null,
   "verdict": "fast; under 27 s on a repeat at 160",
   "next_change": "→ 150",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 75,
   "shot_at": "2026-11-01 13:08:12.361427-08:00",
   "bag": "Perdido Felipe Estela",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 160,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "41.2",
   "time_s": "17.6",
   "ratio": "2.29",
   "taste": "a lot of spray",
   "verdict": "faster than 168 despite finer grind + spray = channeling",
   "next_change": "fix prep, repeat 160",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 73,
   "shot_at": "2026-11-01 11:05:54.333663-08:00",
   "bag": "Perdido Felipe Estela",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 168,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "38.4",
   "time_s": "20.1",
   "ratio": "2.13",
   "taste": null,
   "verdict": "fast (target 30-32 s)",
   "next_change": "→ 160",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 72,
   "shot_at": "2026-10-30 07:00:10.719365-07:00",
   "bag": "GR/Hyacinth 50:50",
   "method": "espresso",
   "status": "queued",
   "burrs": "Core",
   "microns": 165,
   "rpm": 1200,
   "dose_g": null,
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "18 g in (9 g each), cut at 34, aim 30–32 s total. 165 @ 1200 is the right zone. If fast → 160; if slow → 170.",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 70,
   "shot_at": "2026-10-30 06:49:24.898864-07:00",
   "bag": "Dak Booze Cruise",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 133,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "37",
   "time_s": "29.4",
   "ratio": "2.06",
   "taste": null,
   "verdict": "in window (29.4 s total), a hair under the 30–32 aim; 133 landed where the bracket predicted",
   "next_change": "hold 133 @ 1000; taste decides (sour → 130, bitter → 136)",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 68,
   "shot_at": "2026-10-29 14:32:11.357851-07:00",
   "bag": "Dak Booze Cruise",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 125,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "37.2",
   "time_s": "39.8",
   "ratio": "2.07",
   "taste": null,
   "verdict": "slow (39.8 s total); 15 µm finer bought +14.5 s = 9.7 s/10 µm — steep part of the curve",
   "next_change": "→ 133 @ 1000",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 66,
   "shot_at": "2026-10-29 10:10:05.366009-07:00",
   "bag": "Dak Booze Cruise",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 140,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "37.1",
   "time_s": "25.3",
   "ratio": "2.06",
   "taste": "tasted best (with the 155 @ 1200 shot)",
   "verdict": "still fast (25.3 s total); 15 µm finer + RPM 1200→1000 net +1.8 s",
   "next_change": "RPM up or grind down — see queue",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 64,
   "shot_at": "2026-10-28 13:45:59.021307-07:00",
   "bag": "Dak Booze Cruise",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 155,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "38.1",
   "time_s": "23.5",
   "ratio": "2.12",
   "taste": "tasted best (with the 140 @ 1000 shot)",
   "verdict": "still fast (23.5 s total); 25 µm bought ~8 s",
   "next_change": "→ 140 @ 1000 (wants more clarity, drop RPM)",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 62,
   "shot_at": "2026-10-28 08:35:39.380766-07:00",
   "bag": "Dak Booze Cruise",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 180,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "38.3",
   "time_s": "15.6",
   "ratio": "2.13",
   "taste": null,
   "verdict": "gusher — 15.6 s total (~10 s flow), way too fast",
   "next_change": "→ 155 @ 1200",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 58,
   "shot_at": "2026-10-22 09:43:24.709608-07:00",
   "bag": "Kuma Gotiti",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 190,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "36",
   "time_s": "37.8",
   "ratio": "2.00",
   "taste": null,
   "verdict": "slow; puck wobbly, two streams off the portafilter that never converged (channeling)",
   "next_change": "→ 190 @ 1000 (lower RPM, same grind; 10/19 at this setting = 29.4 s)",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 56,
   "shot_at": "2026-10-21 12:51:46.380959-07:00",
   "bag": "Kuma Gotiti",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 185,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "36",
   "time_s": "37",
   "ratio": "2.00",
   "taste": null,
   "verdict": null,
   "next_change": null,
   "by_whom": null,
   "data": {}
  },
  {
   "id": 54,
   "shot_at": "2026-10-19 12:59:42.167376-07:00",
   "bag": "Kuma Gotiti",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 190,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "37.24",
   "time_s": "29.4",
   "ratio": "2.07",
   "taste": "not far off, a little bitter",
   "verdict": "in window, fast edge",
   "next_change": "→ 185 (bitter rule says coarser)",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 53,
   "shot_at": "2026-10-19 11:35:02.894286-07:00",
   "bag": "Kuma Gotiti",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 180,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "36.2",
   "time_s": "44.6",
   "ratio": "2.01",
   "taste": null,
   "verdict": "slow (target 30–35 s total)",
   "next_change": "→ 190 @ 1000",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 52,
   "shot_at": "2026-10-18 08:52:35.224046-07:00",
   "bag": "Creature Friend Blend",
   "method": "espresso",
   "status": "queued",
   "burrs": "Core",
   "microns": 160,
   "rpm": 1200,
   "dose_g": null,
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": null,
   "verdict": null,
   "next_change": "18 g in, cut at 34; aim 30–32 s total; a full 10 µm step this time",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 51,
   "shot_at": "2026-10-18 08:52:35.104143-07:00",
   "bag": "Creature Friend Blend",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 169,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "36.58",
   "time_s": "27",
   "ratio": "2.03",
   "taste": null,
   "verdict": "still fast; 3.5 µm finer moved nothing",
   "next_change": "→ 160 @ 1200",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 49,
   "shot_at": "2026-10-18 08:46:45.998980-07:00",
   "bag": "Creature Friend Blend",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 172,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "37",
   "time_s": "27.4",
   "ratio": "2.06",
   "taste": null,
   "verdict": "a little fast",
   "next_change": "→ 165 @ 1200",
   "by_whom": null,
   "data": {
    "note": "dial set at 172.5; --um is integer-only",
    "microns_exact": 172.5
   }
  },
  {
   "id": 47,
   "shot_at": "2026-10-18 08:43:08.987901-07:00",
   "bag": "Creature Friend Blend",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 180,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "37.1",
   "time_s": "19.7",
   "ratio": "2.06",
   "taste": null,
   "verdict": "way fast",
   "next_change": "→ 165",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 44,
   "shot_at": "2026-10-14 13:38:00-07:00",
   "bag": "Luna Victor Florez",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 140,
   "rpm": 600,
   "dose_g": "18",
   "yield_g": "36.9",
   "time_s": "32.8",
   "ratio": "2.05",
   "taste": "huge body, well balanced; delicious with milk",
   "verdict": "in window — almost perfect",
   "next_change": "hold 140 @ 600; settle candidate",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 42,
   "shot_at": "2026-10-14 13:17:57.517380-07:00",
   "bag": "Luna Victor Florez",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 150,
   "rpm": 600,
   "dose_g": "18",
   "yield_g": "37.8",
   "time_s": "24.4",
   "ratio": "2.10",
   "taste": null,
   "verdict": "still fast; 15 µm finer bought 4.5 s (19.9 → 24.4)",
   "next_change": "→ 140 @ 600 per plan (<28 s rule)",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 40,
   "shot_at": "2026-10-14 08:32:16.336560-07:00",
   "bag": "Luna Victor Florez",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 165,
   "rpm": 600,
   "dose_g": "18",
   "yield_g": "37.3",
   "time_s": "19.9",
   "ratio": "2.07",
   "taste": null,
   "verdict": "still way too fast; 10 µm finer moved time 0.9 s (19.0 → 19.9)",
   "next_change": "→ 150 @ 600 (15 µm step since 165 did nothing)",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 38,
   "shot_at": "2026-10-13 09:10:04.320685-07:00",
   "bag": "Luna Victor Florez",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 175,
   "rpm": 600,
   "dose_g": "18",
   "yield_g": "35.6",
   "time_s": "19",
   "ratio": "1.98",
   "taste": "over-acidic note gone; held up better in the cappuccino; a bit under-extracted",
   "verdict": "fast — 600 rpm took 13 s off at the same grind; RPM A/B: 600 wins on flavour, grind must follow",
   "next_change": "→ 165 @ 600 (finer ~10); if still under 28 s go 155",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 36,
   "shot_at": "2026-10-13 08:19:54.814452-07:00",
   "bag": "Luna Victor Florez",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 175,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "35.8",
   "time_s": "32.4",
   "ratio": "1.99",
   "taste": "really good; slightly acidic; washed out by the milk in a cappuccino",
   "verdict": "in window first shot — time on the money",
   "next_change": "A/B RPM: same 175, drop to 600; for bolder + clarity. House rule predicts fewer fines → faster + cleaner but thinner; if it thins, go 170 @ 1000 and cut at 32 for milk",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 34,
   "shot_at": "2026-10-13 07:23:14.529235-07:00",
   "bag": "Luna Victor Florez",
   "method": "pourover",
   "status": "pulled",
   "burrs": null,
   "microns": null,
   "rpm": null,
   "dose_g": null,
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": "delicious",
   "verdict": "worked well — pourover setting found first try",
   "next_change": null,
   "by_whom": null,
   "data": {
    "brewer": "Kinto",
    "scoops": 2.0,
    "grind_setting": "4.2"
   }
  },
  {
   "id": 32,
   "shot_at": "2026-10-11 12:40:01.116268-07:00",
   "bag": "Makeworth Danche",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 200,
   "rpm": 600,
   "dose_g": "18",
   "yield_g": "38",
   "time_s": "23.4",
   "ratio": "2.11",
   "taste": null,
   "verdict": "still fast (23.4 s total incl. 5 s pre-brew = ~18 s flow)",
   "next_change": "→ 190 at 600 RPM; want 30–32 s total",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 29,
   "shot_at": "2026-10-10 15:09:47.429041-07:00",
   "bag": "Hyacinth Decaf",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 155,
   "rpm": 500,
   "dose_g": "18",
   "yield_g": "35.3",
   "time_s": "29.8",
   "ratio": "1.96",
   "taste": "good crema; a little bitter straight, should be great with milk",
   "verdict": "in window, first shot",
   "next_change": "160 µm, or stay at 155 and drop to 400 rpm, for drinking it straight; for milk hold 155 @ 500",
   "by_whom": null,
   "data": {}
  },
  {
   "id": 25,
   "shot_at": "2026-10-10 12:24:00-07:00",
   "bag": "Makeworth Danche",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 225,
   "rpm": 600,
   "dose_g": "18",
   "yield_g": "38",
   "time_s": "18.4",
   "ratio": "2.11",
   "taste": null,
   "verdict": "spray much reduced — too fast",
   "next_change": "→ 200 at 600 RPM; if <22s go 190",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 26,
    "sheet_ratio": "2.11"
   }
  },
  {
   "id": 24,
   "shot_at": "2026-10-10 12:23:00-07:00",
   "bag": "Makeworth Danche",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 225,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "37.8",
   "time_s": "28.1",
   "ratio": "2.10",
   "taste": null,
   "verdict": "in window, tons of spray (taller glass to contain)",
   "next_change": "drop RPM 1000 → 600, same µm (fewer fines, less static)",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 25,
    "sheet_ratio": "2.1"
   }
  },
  {
   "id": 23,
   "shot_at": "2026-10-09 12:22:00-07:00",
   "bag": "Makeworth Danche",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 225,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": "good-looking stream; heavy spray reset the scale",
   "verdict": "poured — fresh bag (<10d), choked at 160",
   "next_change": "fresh light roast runs tight; expect to walk finer as it degasses. Spray + group seal issue → silicone gasket",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 24,
    "sheet_ratio": ""
   }
  },
  {
   "id": 22,
   "shot_at": "2026-10-09 12:21:00-07:00",
   "bag": "Makeworth Danche",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 160,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "0",
   "time_s": "12",
   "ratio": "0.00",
   "taste": "nothing came out",
   "verdict": "choked — bean runs much finer than GR at same µm",
   "next_change": "→ 195 (big bracket); if it gushes <25s, bisect to ~178",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 23,
    "sheet_ratio": ""
   }
  },
  {
   "id": 20,
   "shot_at": "2026-09-11 12:19:00-07:00",
   "bag": "Oaxaca (D. Garcia)",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 180,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "38",
   "time_s": "19.7",
   "ratio": "2.11",
   "taste": "pretty sour — as the 19.7s predicted",
   "verdict": "gusher — bean denser/lighter-roasted than GR",
   "next_change": "→ 167; roast-level prior would have called this",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 21,
    "sheet_ratio": ""
   }
  },
  {
   "id": 19,
   "shot_at": "2026-09-10 12:18:00-07:00",
   "bag": "VdC Decaf",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 125,
   "rpm": 400,
   "dose_g": "18",
   "yield_g": "35.71",
   "time_s": "30.3",
   "ratio": "1.98",
   "taste": "way better than 1000 RPM",
   "verdict": "SETTLED — decaf lives at 400 RPM",
   "next_change": "per-bean RPM confirmed",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 20,
    "sheet_ratio": ""
   }
  },
  {
   "id": 18,
   "shot_at": "2026-09-10 12:17:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 180,
   "rpm": 1200,
   "dose_g": "18",
   "yield_g": "37",
   "time_s": "35.4",
   "ratio": "2.06",
   "taste": "a lot more balance, real depth",
   "verdict": "1200 RPM SETTLED for GR",
   "next_change": "cut 33.5 on slow shots (longer drip)",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 19,
    "sheet_ratio": ""
   }
  },
  {
   "id": 17,
   "shot_at": "2026-09-10 12:16:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 170,
   "rpm": 800,
   "dose_g": "18",
   "yield_g": "37.38",
   "time_s": "34.9",
   "ratio": "2.08",
   "taste": "bitter — do not love",
   "verdict": "800 RPM loses to 1000 on taste for GR",
   "next_change": "back to 1000; 1200 test still pending",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 18,
    "sheet_ratio": ""
   }
  },
  {
   "id": 16,
   "shot_at": "2026-09-10 12:15:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 170,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "37",
   "time_s": "37",
   "ratio": "2.06",
   "taste": "closer, still slow vs 33s target",
   "verdict": null,
   "next_change": "next: hold 170, drop to 800 RPM (lower RPM = faster) — else one tick coarser",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 17,
    "sheet_ratio": ""
   }
  },
  {
   "id": 15,
   "shot_at": "2026-09-10 12:14:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 165,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "36.5",
   "time_s": "42",
   "ratio": "2.03",
   "taste": null,
   "verdict": "too slow — overshot the finer step",
   "next_change": "→ 170",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 16,
    "sheet_ratio": ""
   }
  },
  {
   "id": 14,
   "shot_at": "2026-09-09 12:13:00-07:00",
   "bag": "VdC Decaf",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 148,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "35.4",
   "time_s": "33.9",
   "ratio": "1.97",
   "taste": "hollow — bitter + acidic, no sweetness; really not bad",
   "verdict": "time target hit; taste at its 1000-RPM ceiling?",
   "next_change": "next decaf: 400 RPM @ 125 (day-one smooth shot) — test bean-specific RPM",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 15,
    "sheet_ratio": ""
   }
  },
  {
   "id": 13,
   "shot_at": "2026-09-09 12:12:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 177,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "38.4",
   "time_s": "27.7",
   "ratio": "2.13",
   "taste": "good, a little muted; milk verdict pending",
   "verdict": "NO DISTRIBUTOR: −4s vs same setting with it; headspace clean (no imprint)",
   "next_change": "bald spot gone? → if yes, distributor leaves the chain. GR → 165 for ~33s",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 14,
    "sheet_ratio": ""
   }
  },
  {
   "id": 12,
   "shot_at": "2026-09-09 12:11:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 177,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "38",
   "time_s": "31.7",
   "ratio": "2.11",
   "taste": "a little more sour; liked it straight; 175 was better for milk",
   "verdict": "good straight",
   "next_change": "bald middle → check headspace imprint, consider puck screen, A/B without distributor",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 13,
    "sheet_ratio": ""
   }
  },
  {
   "id": 11,
   "shot_at": "2026-09-09 12:10:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 175,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "36.73",
   "time_s": "39.4",
   "ratio": "2.04",
   "taste": "one of the better-balanced ones; spray reduced",
   "verdict": "good — slow per the clock, great per the cup",
   "next_change": "taste > window noted",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 12,
    "sheet_ratio": ""
   }
  },
  {
   "id": 10,
   "shot_at": "2026-09-02 12:09:00-07:00",
   "bag": "GR/VdC 50:50",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 168,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "36.1",
   "time_s": "30.3",
   "ratio": "2.01",
   "taste": "passable; a little sour + bitter, leaning bitter; not very sweet",
   "verdict": "good enough for a half-caf",
   "next_change": "optional: 172 next to shave the decaf bitterness",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 11,
    "sheet_ratio": ""
   }
  },
  {
   "id": 28,
   "shot_at": "2026-09-02 09:01:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 185,
   "rpm": null,
   "dose_g": null,
   "yield_g": "38.4",
   "time_s": "26.7",
   "ratio": null,
   "taste": "Emily made it; looked textbook if dose ~18g (~1:2.1). ALSO sprayed, less than the 180 shot — same puck prep both. Spray at two settings w/ identical prep = prep/seasoning, not the dial (coarser sprays less only because puck resistance drops).",
   "verdict": null,
   "next_change": null,
   "by_whom": "Emily",
   "data": {
    "source": "kv zerno-dialin",
    "bag_assumed": "Ghost Rider — bag not recorded in kv; the bag in use on 9/2"
   }
  },
  {
   "id": 27,
   "shot_at": "2026-09-02 09:00:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 180,
   "rpm": null,
   "dose_g": null,
   "yield_g": null,
   "time_s": "33.7",
   "ratio": null,
   "taste": "tons of spraying (channeling); TOO SOUR — but sour-while-channeling is a prep verdict, not a dial verdict",
   "verdict": null,
   "next_change": null,
   "by_whom": null,
   "data": {
    "source": "kv zerno-dialin",
    "bag_assumed": "Ghost Rider — bag not recorded in kv; the bag in use on 9/2"
   }
  },
  {
   "id": 9,
   "shot_at": "2026-09-01 12:08:00-07:00",
   "bag": "VdC Decaf",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 145,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "35.8",
   "time_s": "38.5",
   "ratio": "1.99",
   "taste": "a little bitter",
   "verdict": "slow — too fine at 1000",
   "next_change": "→ 155; cut-at-34 confirmed (~1.8g lag). Decaf RPM offset runs bigger than GR's",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 10,
    "sheet_ratio": ""
   }
  },
  {
   "id": 8,
   "shot_at": "2026-09-01 12:07:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 180,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "39.1",
   "time_s": "31.5",
   "ratio": "2.17",
   "taste": "pretty good, a little bitter",
   "verdict": "close",
   "next_change": "cut at 34g → land ~36; if still bitter at 36, coarsen ~5µm or temp down",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 9,
    "sheet_ratio": ""
   }
  },
  {
   "id": 7,
   "shot_at": "2026-09-01 12:06:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 180,
   "rpm": 1000,
   "dose_g": "18",
   "yield_g": "39",
   "time_s": "30.7",
   "ratio": "2.17",
   "taste": "sprayed a lot (channeling)",
   "verdict": "in window, messy",
   "next_change": "RDT 1–2 sprays + WDT next; trim yield toward 36",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 8,
    "sheet_ratio": ""
   }
  },
  {
   "id": 6,
   "shot_at": "2026-08-31 12:05:00-07:00",
   "bag": "VdC Decaf",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 125,
   "rpm": 400,
   "dose_g": "18",
   "yield_g": "37.5",
   "time_s": "32.1",
   "ratio": "2.08",
   "taste": "pretty smooth",
   "verdict": "DIALED ✅",
   "next_change": "settled — time incl. 3s pre-soak",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 7,
    "sheet_ratio": ""
   }
  },
  {
   "id": 5,
   "shot_at": "2026-08-31 12:04:00-07:00",
   "bag": "VdC Decaf",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 140,
   "rpm": 400,
   "dose_g": "18",
   "yield_g": "38",
   "time_s": "22",
   "ratio": "2.11",
   "taste": "still fast — barely moved vs 160",
   "verdict": "too coarse",
   "next_change": "→ 130",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 6,
    "sheet_ratio": ""
   }
  },
  {
   "id": 4,
   "shot_at": "2026-08-31 12:03:00-07:00",
   "bag": "VdC Decaf",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 160,
   "rpm": 400,
   "dose_g": "18",
   "yield_g": "40",
   "time_s": "21",
   "ratio": "2.22",
   "taste": "gushed — 40g in 21s",
   "verdict": "way too coarse",
   "next_change": "big step finer → try ~135",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 5,
    "sheet_ratio": ""
   }
  },
  {
   "id": 3,
   "shot_at": "2026-08-31 12:02:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 160,
   "rpm": 400,
   "dose_g": "18",
   "yield_g": "37",
   "time_s": "27",
   "ratio": "2.06",
   "taste": null,
   "verdict": "DIALED ✅",
   "next_change": "retro: 27s incl. 5s pre-brew = ~22s pressure, fast — try 155",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 4,
    "sheet_ratio": ""
   }
  },
  {
   "id": 2,
   "shot_at": "2026-08-31 12:01:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 125,
   "rpm": 400,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": "barely poured — choked",
   "verdict": "way too fine",
   "next_change": "back coarser",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 3,
    "sheet_ratio": ""
   }
  },
  {
   "id": 1,
   "shot_at": "2026-08-31 12:00:00-07:00",
   "bag": "Ghost Rider",
   "method": "espresso",
   "status": "pulled",
   "burrs": "Core",
   "microns": 165,
   "rpm": 400,
   "dose_g": "18",
   "yield_g": null,
   "time_s": null,
   "ratio": null,
   "taste": "a little sour",
   "verdict": "close",
   "next_change": "went finer",
   "by_whom": null,
   "data": {
    "source": "sheet import",
    "sheet_row": 2,
    "sheet_ratio": "#REF!"
   }
  }
 ],
 "experiments": [
  {
   "id": 7,
   "run_on": "2026-10-10",
   "method": "espresso",
   "variable": "GR RPM rematch: 1000 vs 1200 at the same grind",
   "held_constant": "Ghost Rider, Core, 180 µm, 18 g in, cut at 34, 3+2 pre-brew, back to back",
   "option_a": "1000 rpm",
   "option_b": "1200 rpm",
   "winner": "",
   "notes": "QUEUED 10/10: the 9/10 bracket crowned 1200 on one shot pulled while 1000 was being tested at 165–170 µm, never the same grind. Rematch settles the house recipe."
  },
  {
   "id": 6,
   "run_on": "2026-09-10",
   "method": "Espresso",
   "variable": "GR RPM: 800 vs 1000",
   "held_constant": "Ghost Rider, Core, 170µm, no distributor",
   "option_a": "800: 37.38g/34.9s — bitter",
   "option_b": "1000 @ 177.5 (9/9): balanced, good",
   "winner": "1000 RPM",
   "notes": "RESOLVED 9/10: bracket complete — 800 bitter, 1000 good, 1200 balanced + depth. GR = 180µm @ 1200 RPM"
  },
  {
   "id": 4,
   "run_on": "2026-09-09",
   "method": "Espresso",
   "variable": "Distributor: with vs without",
   "held_constant": "Ghost Rider, Core, 177.5µm, 1000 RPM, 18g",
   "option_a": "with: 31.7s, bald middle",
   "option_b": "without: 27.7s, good flavor (slightly muted)",
   "winner": "WITHOUT — bald spot gone",
   "notes": "distributor RETIRED 9/9: compacted the puck (+4s) and caused the edge-favoring flow/bald middle. Chain is now: weigh → RDT → shake → grind → orbital raker → tamp (twist at top)"
  },
  {
   "id": 3,
   "run_on": "2026-09-01",
   "method": "Espresso",
   "variable": "Dose delivery: weigh loaded PF vs 18.0g in",
   "held_constant": "RDT on, same prep",
   "option_a": "@ 1000 RPM: ___ g of 18.0",
   "option_b": "@ 400 RPM: ___ g of 18.0",
   "winner": "",
   "notes": "quantifies Z2 retention + chute-spray loss; if actual dose <18, ratios have been computed against a phantom dose"
  },
  {
   "id": 2,
   "run_on": "2026-09-01",
   "method": "Espresso",
   "variable": "Spray fix at 1000 RPM",
   "held_constant": "Ghost Rider, Core, 18g, kill at ~36g, same puck prep (orbital WDT + distributor + 25lb tamp)",
   "option_a": "RDT + orbital WDT @ 1000/180 → still sprays",
   "option_b": "Weber blind shaker @ 1000/180: clumpy with RDT (damp grounds re-clump) — BENCHED, back to orbital raker chain",
   "winner": "",
   "notes": "yield overshoot is the live issue: paddle lag ~2g+; cutting at 34g next. Bitterness likely partly the long 39g tail — judge again at a true 36"
  },
  {
   "id": 1,
   "run_on": "2026-09-01",
   "method": "Espresso",
   "variable": "RPM: 400 vs 1000",
   "held_constant": "Ghost Rider, Core, 160µm, 18g → ~36g, 3+2 pre-brew",
   "option_a": "400 RPM (37g/27s)",
   "option_b": "1000 RPM",
   "winner": "1000 RPM (taste)",
   "notes": "RESULT 9/1: at 1000 RPM needed 180µm to hit 30.7s where 400 RPM ran 160µm fast → ~20µm finer-per-micron offset at high RPM. Taste verdict pending; sprayed (static/channeling) at 1000."
  },
  {
   "id": 8,
   "run_on": null,
   "method": "espresso",
   "variable": "RPM: 1000 vs 600 (Luna Victor Florez, Chiroso washed)",
   "held_constant": "175 µm, 18 g, Core burrs, cut 34, cappuccino",
   "option_a": "1000 rpm: 35.8 g / 32.4 s — really good, slightly acidic, washed out by milk",
   "option_b": "600 rpm: 19 s — acidity gone, held up better in milk, under-extracted",
   "winner": "600 rpm on flavour; grind must go ~10 finer to recover time",
   "notes": "600 took 13 s off the shot at the same grind — far more than the 'few seconds' predicted; low RPM = fewer fines = faster flow, confirmed for a light washed Colombian. The milk-drink read: lower RPM, then finer."
  },
  {
   "id": 5,
   "run_on": null,
   "method": "Espresso",
   "variable": "Decaf RPM: 1000 vs 400",
   "held_constant": "VdC Decaf, Core, no distributor, 18g",
   "option_a": "1000 RPM @ 148: hollow (33.9s)",
   "option_b": "400 RPM @ 125: day-one was smoothest decaf yet",
   "winner": "400 RPM",
   "notes": "RESOLVED 9/10: 125 @ 400 = way better (35.71g/30.3s) vs hollow at 1000. PER-BEAN RPM RULE: brittle sugarcane decaf → 400 (fines-averse); GR → 1200 (fines-friendly). RPM is a per-bag variable, dial it with the bag"
  }
 ],
 "health": {
  "last_shot_at": "2026-12-30 13:15:34.818362-08:00",
  "shots_7d": 7,
  "shots_30d": 9,
  "shots_total": 66,
  "queued": 11,
  "bags_settled": 2,
  "bags_dialing": 18,
  "backflush": {
   "last": "2026-12-21",
   "cadence_days": 90,
   "days_ago": 12
  },
  "machine_shots_7d": 33,
  "machine_telemetry_at": "2027-01-01T14:16:10+00:00"
 },
 "origin": {
  "provenance": [
   {
    "bag": "Kuma Bear Claus",
    "offering_id": 52629,
    "title": "Bear Claus Holiday Blend *NEW*",
    "url": "https://kumacoffee.com/products/bear-claus-holiday-blend",
    "roaster": "Kuma Coffee",
    "roaster_city": "Seattle, WA",
    "roaster_country": "USA",
    "lat": 47.6062,
    "lng": -122.3321,
    "website": "https://kumacoffee.com",
    "producer_id": null,
    "producer": null,
    "producer_country": null,
    "producer_region": null,
    "also_roasted_by": null,
    "origin": {}
   },
   {
    "bag": "Kuma Chuito",
    "offering_id": 40357,
    "title": "Guatemala Chuito *New*",
    "url": "https://kumacoffee.com/products/guatemala-chuito-new",
    "roaster": "Kuma Coffee",
    "roaster_city": "Seattle, WA",
    "roaster_country": "USA",
    "lat": 47.6062,
    "lng": -122.3321,
    "website": "https://kumacoffee.com",
    "producer_id": 36162,
    "producer": "Chuito *New*",
    "producer_country": "Guatemala",
    "producer_region": null,
    "also_roasted_by": null,
    "origin": {
     "country": "Guatemala",
     "farm": "Chuito *New*"
    }
   },
   {
    "bag": "Kuma Hunapu",
    "offering_id": 916,
    "title": "Guatemala Hunapu",
    "url": "https://kumacoffee.com/products/guatemala-hunapu-duenas-new",
    "roaster": "Kuma Coffee",
    "roaster_city": "Seattle, WA",
    "roaster_country": "USA",
    "lat": 47.6062,
    "lng": -122.3321,
    "website": "https://kumacoffee.com",
    "producer_id": 5095,
    "producer": "Hunapu",
    "producer_country": "Guatemala",
    "producer_region": null,
    "also_roasted_by": null,
    "origin": {
     "country": "Guatemala",
     "farm": "Hunapu"
    }
   },
   {
    "bag": "Luna Victor Florez",
    "offering_id": 27675,
    "title": "Victor Florez (Washed Chiroso) | Urrao, Colombia",
    "url": "https://enjoylunacoffee.com/products/victor-florez-washed-chiroso-urrao-colombia",
    "roaster": "Luna Coffee",
    "roaster_city": "just outside Vancouver, BC",
    "roaster_country": "Canada",
    "lat": null,
    "lng": null,
    "website": "https://enjoylunacoffee.com",
    "producer_id": 24914,
    "producer": "Victor Florez",
    "producer_country": "Colombia",
    "producer_region": "Urrao",
    "also_roasted_by": null,
    "origin": {
     "country": "Colombia",
     "region": "Urrao",
     "producer": "Victor Florez",
     "process": "Washed",
     "variety": "Chiroso"
    }
   },
   {
    "bag": "Luna Kii AA",
    "offering_id": 27680,
    "title": "Kii AA (Field Blend Washed) | Kirinyaga, Kenya",
    "url": "https://enjoylunacoffee.com/products/kii-aa-field-blend-washed-kirinyaga-kenya",
    "roaster": "Luna Coffee",
    "roaster_city": "just outside Vancouver, BC",
    "roaster_country": "Canada",
    "lat": null,
    "lng": null,
    "website": "https://enjoylunacoffee.com",
    "producer_id": 5160,
    "producer": "Kii",
    "producer_country": "Kenya",
    "producer_region": "Kirinyaga",
    "also_roasted_by": [
     "Botz Coffee",
     "Coffee Collective",
     "Friedhats",
     "Sweven Coffee"
    ],
    "origin": {
     "country": "Kenya",
     "region": "Kirinyaga",
     "process": "Washed",
     "variety": "Field Blend"
    }
   },
   {
    "bag": "Makeworth Danche",
    "offering_id": 23941,
    "title": "Ethiopia • Habtamu Danche",
    "url": "https://makeworthcoffee.com/products/ethiopia-habtamu-danche",
    "roaster": "Makeworth Coffee",
    "roaster_city": "Bellingham, WA",
    "roaster_country": "USA",
    "lat": 48.7519,
    "lng": -122.4787,
    "website": "https://makeworthcoffee.com",
    "producer_id": 4397,
    "producer": "Danche",
    "producer_country": "Ethiopia",
    "producer_region": "Gedeo, Gedeb",
    "also_roasted_by": [
     "Friedhats",
     "Hoppenworth & Ploch",
     "Luna Coffee",
     "Offshoot Coffee",
     "September Coffee",
     "SEY"
    ],
    "origin": {
     "country": "Ethiopia",
     "region": "Yirgacheffe",
     "process": "Washed",
     "variety": "74110, 74112",
     "elevation": "2,200 masl"
    }
   },
   {
    "bag": "Ghost Rider",
    "offering_id": 2296,
    "title": "Ghost Rider Blend",
    "url": "https://proudmarycoffee.com/products/ghost-rider",
    "roaster": "Proud Mary Coffee",
    "roaster_city": "Portland, OR (ex-Melbourne)",
    "roaster_country": "USA",
    "lat": 45.5202,
    "lng": -122.6742,
    "website": "https://proudmarycoffee.com",
    "producer_id": null,
    "producer": null,
    "producer_country": null,
    "producer_region": null,
    "also_roasted_by": null,
    "origin": {
     "country": "Brazil",
     "process": "Natural"
    }
   },
   {
    "bag": "VdC Decaf",
    "offering_id": 943,
    "title": "DECAF! COLOMBIA VALLE DE CAUCA EA DECAF",
    "url": "https://www.pushxpullcoffee.com/products/decaf-colombia-valle-de-cauca-ea-decaf",
    "roaster": "Push x Pull",
    "roaster_city": "Seattle, WA",
    "roaster_country": "USA",
    "lat": 47.6062,
    "lng": -122.3321,
    "website": "https://www.pushxpullcoffee.com",
    "producer_id": 5109,
    "producer": "Various smallholders",
    "producer_country": "Colombia",
    "producer_region": "Valle de Cauca",
    "also_roasted_by": null,
    "origin": {
     "country": "Colombia",
     "region": "Valle de Cauca",
     "farm": "Various smallholders",
     "process": "EA sugarcane decaf",
     "variety": "Caturra, castillo",
     "elevation": "1750 MASL",
     "importer": "Genuine Origin"
    }
   }
  ],
  "roasters": [
   {
    "name": "Proud Mary Coffee",
    "city": "Portland, OR (ex-Melbourne)",
    "country": "USA",
    "lat": 45.5202,
    "lng": -122.6742,
    "website": "https://proudmarycoffee.com",
    "offerings": 33,
    "producers": 16,
    "in_my_bags": true
   },
   {
    "name": "Kuma Coffee",
    "city": "Seattle, WA",
    "country": "USA",
    "lat": 47.6062,
    "lng": -122.3321,
    "website": "https://kumacoffee.com",
    "offerings": 20,
    "producers": 7,
    "in_my_bags": true
   },
   {
    "name": "Push x Pull",
    "city": "Seattle, WA",
    "country": "USA",
    "lat": 47.6062,
    "lng": -122.3321,
    "website": "https://www.pushxpullcoffee.com",
    "offerings": 17,
    "producers": 15,
    "in_my_bags": true
   },
   {
    "name": "Makeworth Coffee",
    "city": "Bellingham, WA",
    "country": "USA",
    "lat": 48.7519,
    "lng": -122.4787,
    "website": "https://makeworthcoffee.com",
    "offerings": 8,
    "producers": 2,
    "in_my_bags": true
   },
   {
    "name": "Luna Coffee",
    "city": "just outside Vancouver, BC",
    "country": "Canada",
    "lat": null,
    "lng": null,
    "website": "https://enjoylunacoffee.com",
    "offerings": 0,
    "producers": 0,
    "in_my_bags": true
   },
   {
    "name": "Archers Coffee",
    "city": "Dubai",
    "country": "UAE",
    "lat": 25.2048,
    "lng": 55.2708,
    "website": "https://archerscoffee.com",
    "offerings": 242,
    "producers": 106,
    "in_my_bags": false
   },
   {
    "name": "Onyx Coffee Lab",
    "city": "Rogers, AR",
    "country": "USA",
    "lat": 36.332,
    "lng": -94.1185,
    "website": "https://onyxcoffeelab.com",
    "offerings": 128,
    "producers": 23,
    "in_my_bags": false
   },
   {
    "name": "Coffee Collective",
    "city": "Copenhagen",
    "country": "Denmark",
    "lat": 55.6828,
    "lng": 12.5357,
    "website": "https://coffeecollective.dk",
    "offerings": 63,
    "producers": 41,
    "in_my_bags": false
   },
   {
    "name": "Barrett's Coffee",
    "city": "Austin, TX",
    "country": "USA",
    "lat": 30.2672,
    "lng": -97.7431,
    "website": "https://www.barrettscoffee.com",
    "offerings": 42,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "Assembly Coffee",
    "city": "London",
    "country": "UK",
    "lat": 51.4613,
    "lng": -0.1156,
    "website": "https://assemblycoffee.co.uk",
    "offerings": 40,
    "producers": 31,
    "in_my_bags": false
   },
   {
    "name": "Offshoot Coffee",
    "city": "Melbourne",
    "country": "Australia",
    "lat": -37.8136,
    "lng": 144.9631,
    "website": "https://www.offshootcoffee.com.au",
    "offerings": 31,
    "producers": 12,
    "in_my_bags": false
   },
   {
    "name": "April Coffee Roasters",
    "city": "Copenhagen",
    "country": "Denmark",
    "lat": 55.6867,
    "lng": 12.57,
    "website": "https://aprilcoffeeroasters.com",
    "offerings": 27,
    "producers": 5,
    "in_my_bags": false
   },
   {
    "name": "POMA Coffee Research Lab",
    "city": "Copenhagen",
    "country": "Denmark",
    "lat": 55.6761,
    "lng": 12.5683,
    "website": "https://www.pomacoffee.com",
    "offerings": 23,
    "producers": 1,
    "in_my_bags": false
   },
   {
    "name": "Devoción",
    "city": "Brooklyn, NY",
    "country": "USA",
    "lat": 40.7176,
    "lng": -73.9629,
    "website": "https://devocion.com",
    "offerings": 23,
    "producers": 18,
    "in_my_bags": false
   },
   {
    "name": "Tim Wendelboe",
    "city": "Oslo",
    "country": "Norway",
    "lat": 59.9227,
    "lng": 10.7527,
    "website": "https://timwendelboe.no",
    "offerings": 22,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "NATIVE Coffee Co.",
    "city": "Dallas, TX",
    "country": "USA",
    "lat": 32.9334,
    "lng": -96.8354,
    "website": "https://www.thenativecoffeecompany.com",
    "offerings": 18,
    "producers": 5,
    "in_my_bags": false
   },
   {
    "name": "Bows & Arrows",
    "city": "Victoria, BC",
    "country": "Canada",
    "lat": 48.4284,
    "lng": -123.3656,
    "website": "https://bowsandarrowscoffee.com",
    "offerings": 18,
    "producers": 6,
    "in_my_bags": false
   },
   {
    "name": "Black & White Coffee Roasters",
    "city": "Wake Forest, NC",
    "country": "USA",
    "lat": 35.9799,
    "lng": -78.5097,
    "website": "https://www.blackwhiteroasters.com",
    "offerings": 17,
    "producers": 13,
    "in_my_bags": false
   },
   {
    "name": "Hydrangea Coffee Roasters",
    "city": "Petaluma, CA",
    "country": "USA",
    "lat": 38.2324,
    "lng": -122.6367,
    "website": "https://hydrangea.coffee",
    "offerings": 15,
    "producers": 10,
    "in_my_bags": false
   },
   {
    "name": "September Coffee",
    "city": "Stittsville (Ottawa), ON",
    "country": "Canada",
    "lat": 45.2743576,
    "lng": -75.9019097,
    "website": "https://september.coffee",
    "offerings": 15,
    "producers": 3,
    "in_my_bags": false
   },
   {
    "name": "Merit Coffee",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": 29.4195,
    "lng": -98.4906,
    "website": "https://meritcoffee.com",
    "offerings": 13,
    "producers": 4,
    "in_my_bags": false
   },
   {
    "name": "Friedhats",
    "city": "Amsterdam",
    "country": "Netherlands",
    "lat": 52.3676,
    "lng": 4.9041,
    "website": "https://www.friedhats.com",
    "offerings": 12,
    "producers": 11,
    "in_my_bags": false
   },
   {
    "name": "Prolog Coffee",
    "city": "Copenhagen",
    "country": "Denmark",
    "lat": 55.669,
    "lng": 12.5586,
    "website": "https://prologcoffee.com",
    "offerings": 12,
    "producers": 12,
    "in_my_bags": false
   },
   {
    "name": "Sweven Coffee",
    "city": "Bristol",
    "country": "UK",
    "lat": 51.4545,
    "lng": -2.5879,
    "website": "https://www.swevencoffee.co.uk",
    "offerings": 11,
    "producers": 10,
    "in_my_bags": false
   },
   {
    "name": "Heart Coffee Roasters",
    "city": "Portland, OR",
    "country": "USA",
    "lat": 45.5231,
    "lng": -122.6765,
    "website": "https://www.heartroasters.com",
    "offerings": 11,
    "producers": 6,
    "in_my_bags": false
   },
   {
    "name": "Hoppenworth & Ploch",
    "city": "Frankfurt",
    "country": "Germany",
    "lat": 50.1236,
    "lng": 8.6948,
    "website": "https://www.hoppenworth-ploch.de",
    "offerings": 9,
    "producers": 7,
    "in_my_bags": false
   },
   {
    "name": "La Cabra",
    "city": "Copenhagen (HQ Aarhus) + NYC",
    "country": "Denmark",
    "lat": 56.1572,
    "lng": 10.2107,
    "website": "https://www.lacabra.dk",
    "offerings": 9,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "SEY",
    "city": "Brooklyn, NY",
    "country": "USA",
    "lat": 40.7057,
    "lng": -73.9204,
    "website": "https://www.seycoffee.com",
    "offerings": 8,
    "producers": 7,
    "in_my_bags": false
   },
   {
    "name": "Proud Hound Coffee",
    "city": "Cincinnati, OH",
    "country": "USA",
    "lat": 39.1946,
    "lng": -84.4119,
    "website": "https://proudhoundcoffee.com",
    "offerings": 7,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "Mural Roasters",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": 29.4241,
    "lng": -98.5193,
    "website": "https://www.muralroasters.com",
    "offerings": 4,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "Pulp Coffee Roasters",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": 29.4225,
    "lng": -98.4782,
    "website": "https://pulp.coffee",
    "offerings": 4,
    "producers": 2,
    "in_my_bags": false
   },
   {
    "name": "Weathered Hands Coffee",
    "city": "Texas Hill Country",
    "country": "USA",
    "lat": 30.1902,
    "lng": -98.0867,
    "website": "https://www.weatheredhandscoffee.com",
    "offerings": 3,
    "producers": 3,
    "in_my_bags": false
   },
   {
    "name": "Cuvée Coffee",
    "city": "Austin, TX",
    "country": "USA",
    "lat": null,
    "lng": null,
    "website": "https://cuveecoffee.com",
    "offerings": 0,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "Úniko Coffee (ex Ferra)",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": null,
    "lng": null,
    "website": null,
    "offerings": 0,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "What's Brewing Coffee Roasters",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": null,
    "lng": null,
    "website": "https://www.sacoffeeroasters.com",
    "offerings": 0,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "Perdido Coffee",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": null,
    "lng": null,
    "website": null,
    "offerings": 0,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "Estate Coffee Company",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": null,
    "lng": null,
    "website": "https://www.estatecoffeecompany.com",
    "offerings": 0,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "Botz Coffee",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": 29.4241,
    "lng": -98.4936,
    "website": "https://botz-coffee.com",
    "offerings": 0,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "Akhanay Coffee Roasters",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": null,
    "lng": null,
    "website": null,
    "offerings": 0,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "NoFi Slow Bar",
    "city": "San Antonio, TX",
    "country": "USA",
    "lat": null,
    "lng": null,
    "website": null,
    "offerings": 0,
    "producers": 0,
    "in_my_bags": false
   },
   {
    "name": "Coffee Project NY",
    "city": "New York, NY",
    "country": "USA",
    "lat": 40.7264,
    "lng": -73.9878,
    "website": "https://coffeeprojectny.com",
    "offerings": 0,
    "producers": 0,
    "in_my_bags": false
   }
  ],
  "countries": [
   {
    "country": "Colombia",
    "producers": 79,
    "roasters": 18,
    "offerings": 98,
    "my_bags": 0
   },
   {
    "country": "Panama",
    "producers": 65,
    "roasters": 7,
    "offerings": 132,
    "my_bags": 0
   },
   {
    "country": "Ethiopia",
    "producers": 63,
    "roasters": 17,
    "offerings": 99,
    "my_bags": 0
   },
   {
    "country": "Guatemala",
    "producers": 31,
    "roasters": 12,
    "offerings": 33,
    "my_bags": 2
   },
   {
    "country": "Kenya",
    "producers": 23,
    "roasters": 13,
    "offerings": 32,
    "my_bags": 0
   },
   {
    "country": "Peru",
    "producers": 18,
    "roasters": 6,
    "offerings": 23,
    "my_bags": 0
   },
   {
    "country": "Costa Rica",
    "producers": 14,
    "roasters": 7,
    "offerings": 18,
    "my_bags": 0
   },
   {
    "country": "Honduras",
    "producers": 13,
    "roasters": 8,
    "offerings": 13,
    "my_bags": 0
   },
   {
    "country": "Brazil",
    "producers": 9,
    "roasters": 4,
    "offerings": 12,
    "my_bags": 0
   },
   {
    "country": "Mexico",
    "producers": 9,
    "roasters": 7,
    "offerings": 9,
    "my_bags": 0
   },
   {
    "country": "El Salvador",
    "producers": 8,
    "roasters": 7,
    "offerings": 9,
    "my_bags": 0
   },
   {
    "country": "Ecuador",
    "producers": 6,
    "roasters": 5,
    "offerings": 7,
    "my_bags": 0
   },
   {
    "country": "Rwanda",
    "producers": 5,
    "roasters": 4,
    "offerings": 5,
    "my_bags": 0
   },
   {
    "country": "Burundi",
    "producers": 4,
    "roasters": 4,
    "offerings": 4,
    "my_bags": 0
   },
   {
    "country": "Nicaragua",
    "producers": 3,
    "roasters": 3,
    "offerings": 4,
    "my_bags": 0
   },
   {
    "country": "Tanzania",
    "producers": 2,
    "roasters": 1,
    "offerings": 2,
    "my_bags": 0
   },
   {
    "country": "China",
    "producers": 2,
    "roasters": 2,
    "offerings": 2,
    "my_bags": 0
   },
   {
    "country": "DR Congo",
    "producers": 2,
    "roasters": 1,
    "offerings": 2,
    "my_bags": 0
   },
   {
    "country": "Uganda",
    "producers": 2,
    "roasters": 2,
    "offerings": 2,
    "my_bags": 0
   },
   {
    "country": "Yemen",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   },
   {
    "country": "Bolivia",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   },
   {
    "country": "Coffee Discovery Set",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   },
   {
    "country": "Denmark",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   },
   {
    "country": "Drip Coffee Bags",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   },
   {
    "country": "Finca",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   },
   {
    "country": "Indonesia",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   },
   {
    "country": "Kayon Mountain",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   },
   {
    "country": "Sumatra",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   },
   {
    "country": "Assembly Decaf",
    "producers": 1,
    "roasters": 1,
    "offerings": 1,
    "my_bags": 0
   }
  ],
  "counter_countries": [
   "Brazil",
   "Colombia",
   "Ethiopia",
   "Guatemala",
   "Kenya",
   "Mexico"
  ],
  "shared_producers": [
   {
    "name": "Finca El Paraíso (Bermúdez)",
    "country": "Colombia",
    "region": null,
    "roasters": 8,
    "offerings": 54,
    "roasted_by": [
     "Archers Coffee",
     "Black & White Coffee Roasters",
     "Botz Coffee",
     "Hydrangea Coffee Roasters",
     "NATIVE Coffee Co.",
     "Offshoot Coffee",
     "Onyx Coffee Lab",
     "September Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Danche",
    "country": "Ethiopia",
    "region": "Gedeo, Gedeb",
    "roasters": 7,
    "offerings": 13,
    "roasted_by": [
     "Friedhats",
     "Hoppenworth & Ploch",
     "Luna Coffee",
     "Makeworth Coffee",
     "Offshoot Coffee",
     "September Coffee",
     "SEY"
    ],
    "in_my_bags": true
   },
   {
    "name": "Hacienda La Esmeralda",
    "country": "Panama",
    "region": "Jaramillo",
    "roasters": 6,
    "offerings": 26,
    "roasted_by": [
     "Black & White Coffee Roasters",
     "Hydrangea Coffee Roasters",
     "Offshoot Coffee",
     "Onyx Coffee Lab",
     "Proud Mary Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Hachi Project",
    "country": "Panama",
    "region": "Chiriquí",
    "roasters": 6,
    "offerings": 22,
    "roasted_by": [
     "Archers Coffee",
     "Hydrangea Coffee Roasters",
     "NATIVE Coffee Co.",
     "Offshoot Coffee",
     "Onyx Coffee Lab",
     "September Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Chelbesa",
    "country": "Ethiopia",
    "region": "Gedeb",
    "roasters": 6,
    "offerings": 11,
    "roasted_by": [
     "Friedhats",
     "Hydrangea Coffee Roasters",
     "Luna Coffee",
     "Onyx Coffee Lab",
     "September Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Gesha Village",
    "country": "Ethiopia",
    "region": "Bench Maji, Ethiopia",
    "roasters": 6,
    "offerings": 11,
    "roasted_by": [
     "April Coffee Roasters",
     "Black & White Coffee Roasters",
     "Friedhats",
     "Offshoot Coffee",
     "Onyx Coffee Lab",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Finca Soledad",
    "country": "Ecuador",
    "region": "Imababura",
    "roasters": 5,
    "offerings": 30,
    "roasted_by": [
     "Archers Coffee",
     "Black & White Coffee Roasters",
     "Hydrangea Coffee Roasters",
     "Proud Mary Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Elida Estate",
    "country": "Panama",
    "region": "Falda",
    "roasters": 5,
    "offerings": 23,
    "roasted_by": [
     "Archers Coffee",
     "Black & White Coffee Roasters",
     "Onyx Coffee Lab",
     "Proud Mary Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Kii",
    "country": "Kenya",
    "region": "Kirinyaga",
    "roasters": 5,
    "offerings": 8,
    "roasted_by": [
     "Botz Coffee",
     "Coffee Collective",
     "Friedhats",
     "Luna Coffee",
     "Sweven Coffee"
    ],
    "in_my_bags": true
   },
   {
    "name": "El Vergel",
    "country": "Colombia",
    "region": "Tolima",
    "roasters": 5,
    "offerings": 8,
    "roasted_by": [
     "Archers Coffee",
     "Black & White Coffee Roasters",
     "Hydrangea Coffee Roasters",
     "Onyx Coffee Lab",
     "Weathered Hands Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Keramo",
    "country": "Ethiopia",
    "region": null,
    "roasters": 4,
    "offerings": 10,
    "roasted_by": [
     "Botz Coffee",
     "Onyx Coffee Lab",
     "September Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Habtamu Fikadu",
    "country": "Ethiopia",
    "region": "Gedeb",
    "roasters": 4,
    "offerings": 5,
    "roasted_by": [
     "Botz Coffee",
     "Heart Coffee Roasters",
     "Luna Coffee",
     "September Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Nestor Lasso",
    "country": "Colombia",
    "region": "Pitalito, Huila",
    "roasters": 4,
    "offerings": 5,
    "roasted_by": [
     "Black & White Coffee Roasters",
     "Luna Coffee",
     "Offshoot Coffee",
     "September Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Gatomboya",
    "country": "Kenya",
    "region": null,
    "roasters": 4,
    "offerings": 4,
    "roasted_by": [
     "Assembly Coffee",
     "Botz Coffee",
     "Kuma Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Finca Hartmann",
    "country": "Panama",
    "region": "Santa Clara, Renacimiento, Chiriquí",
    "roasters": 3,
    "offerings": 46,
    "roasted_by": [
     "Archers Coffee",
     "Hydrangea Coffee Roasters",
     "Proud Mary Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Finca Nuguo (Gallardo)",
    "country": "Panama",
    "region": null,
    "roasters": 3,
    "offerings": 18,
    "roasted_by": [
     "Archers Coffee",
     "Hydrangea Coffee Roasters",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "El Mirador",
    "country": "Colombia",
    "region": "Palestina, Huila",
    "roasters": 3,
    "offerings": 18,
    "roasted_by": [
     "Offshoot Coffee",
     "Push x Pull",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Diego Horta",
    "country": "Colombia",
    "region": null,
    "roasters": 3,
    "offerings": 12,
    "roasted_by": [
     "Black & White Coffee Roasters",
     "Friedhats",
     "Onyx Coffee Lab"
    ],
    "in_my_bags": false
   },
   {
    "name": "La Esperanza",
    "country": "Colombia",
    "region": "Valle del Cauca",
    "roasters": 3,
    "offerings": 12,
    "roasted_by": [
     "Archers Coffee",
     "Hydrangea Coffee Roasters",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "El Placer",
    "country": "Colombia",
    "region": "Calarcá, Quindío",
    "roasters": 3,
    "offerings": 11,
    "roasted_by": [
     "Offshoot Coffee",
     "Push x Pull",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Jairo Arcila",
    "country": "Colombia",
    "region": "Villarazo, Quindío",
    "roasters": 3,
    "offerings": 10,
    "roasted_by": [
     "Friedhats",
     "Offshoot Coffee",
     "Proud Mary Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "El Diviso",
    "country": "Colombia",
    "region": "Huila",
    "roasters": 3,
    "offerings": 9,
    "roasted_by": [
     "Black & White Coffee Roasters",
     "SEY",
     "Sweven Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Buku Sayisa",
    "country": "Ethiopia",
    "region": "West Guji",
    "roasters": 3,
    "offerings": 8,
    "roasted_by": [
     "Friedhats",
     "Hydrangea Coffee Roasters",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Finca Sophia",
    "country": "Panama",
    "region": "Neuva Suiza, Panama",
    "roasters": 3,
    "offerings": 8,
    "roasted_by": [
     "Archers Coffee",
     "Proud Mary Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Las Lajas",
    "country": "Costa Rica",
    "region": "Finca San Isidro",
    "roasters": 3,
    "offerings": 8,
    "roasted_by": [
     "Offshoot Coffee",
     "Onyx Coffee Lab",
     "Proud Mary Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Kibingo",
    "country": "Burundi",
    "region": "Kayanza",
    "roasters": 3,
    "offerings": 7,
    "roasted_by": [
     "Offshoot Coffee",
     "Proud Mary Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Hacienda La Papaya",
    "country": "Ecuador",
    "region": "Loja",
    "roasters": 3,
    "offerings": 7,
    "roasted_by": [
     "Black & White Coffee Roasters",
     "Hydrangea Coffee Roasters",
     "Onyx Coffee Lab"
    ],
    "in_my_bags": false
   },
   {
    "name": "Mullugeta Muntasha",
    "country": "Ethiopia",
    "region": "Arbegona, Sidama",
    "roasters": 3,
    "offerings": 6,
    "roasted_by": [
     "Black & White Coffee Roasters",
     "Onyx Coffee Lab",
     "September Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Bookkisa",
    "country": "Ethiopia",
    "region": null,
    "roasters": 3,
    "offerings": 6,
    "roasted_by": [
     "Friedhats",
     "Kuma Coffee",
     "September Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Bumba Hill",
    "country": "Burundi",
    "region": "Kayanza",
    "roasters": 3,
    "offerings": 6,
    "roasted_by": [
     "Offshoot Coffee",
     "September Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Mil Cumbres",
    "country": "Panama",
    "region": "Volcan, Chiriqui",
    "roasters": 3,
    "offerings": 6,
    "roasted_by": [
     "Archers Coffee",
     "Friedhats",
     "Offshoot Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "La Muralla",
    "country": "Colombia",
    "region": null,
    "roasters": 3,
    "offerings": 5,
    "roasted_by": [
     "Friedhats",
     "September Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Chelchele",
    "country": "Ethiopia",
    "region": null,
    "roasters": 3,
    "offerings": 4,
    "roasted_by": [
     "Friedhats",
     "Proud Mary Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Las Margaritas",
    "country": "Colombia",
    "region": "Valle del Cauca",
    "roasters": 3,
    "offerings": 4,
    "roasted_by": [
     "Archers Coffee",
     "Hydrangea Coffee Roasters",
     "Offshoot Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Habtamu Fekadu Aga",
    "country": "Ethiopia",
    "region": "Yirgacheffe",
    "roasters": 3,
    "offerings": 4,
    "roasted_by": [
     "Hydrangea Coffee Roasters",
     "Onyx Coffee Lab",
     "September Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Bombe",
    "country": "Ethiopia",
    "region": null,
    "roasters": 3,
    "offerings": 4,
    "roasted_by": [
     "Friedhats",
     "Onyx Coffee Lab",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Iris Estate",
    "country": "Panama",
    "region": "Volcán, Chiriqui",
    "roasters": 3,
    "offerings": 4,
    "roasted_by": [
     "Archers Coffee",
     "Black & White Coffee Roasters",
     "Offshoot Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Karimikui",
    "country": "Kenya",
    "region": "Embu, Mt. Kenya",
    "roasters": 3,
    "offerings": 4,
    "roasted_by": [
     "Friedhats",
     "Luna Coffee",
     "Offshoot Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Las Perlitas",
    "country": "Colombia",
    "region": null,
    "roasters": 3,
    "offerings": 3,
    "roasted_by": [
     "Botz Coffee",
     "September Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Nemba",
    "country": "Burundi",
    "region": "Kayanza",
    "roasters": 3,
    "offerings": 3,
    "roasted_by": [
     "Offshoot Coffee",
     "Proud Mary Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Gahahe",
    "country": "Burundi",
    "region": "Gahahe, Kayanza",
    "roasters": 3,
    "offerings": 3,
    "roasted_by": [
     "Offshoot Coffee",
     "Proud Mary Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Duwancho",
    "country": "Ethiopia",
    "region": "Sidama",
    "roasters": 3,
    "offerings": 3,
    "roasted_by": [
     "Assembly Coffee",
     "Offshoot Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Villa Betulia",
    "country": "Colombia",
    "region": "Acevedo, Huila Colombia",
    "roasters": 3,
    "offerings": 3,
    "roasted_by": [
     "Black & White Coffee Roasters",
     "Friedhats",
     "Hoppenworth & Ploch"
    ],
    "in_my_bags": false
   },
   {
    "name": "Kiamugumo",
    "country": "Kenya",
    "region": "Kirinyaga",
    "roasters": 3,
    "offerings": 3,
    "roasted_by": [
     "Friedhats",
     "Merit Coffee",
     "Offshoot Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "El Encanto",
    "country": "Colombia",
    "region": "Pitalito, Huila",
    "roasters": 3,
    "offerings": 3,
    "roasted_by": [
     "Black & White Coffee Roasters",
     "Offshoot Coffee",
     "Sweven Coffee"
    ],
    "in_my_bags": false
   },
   {
    "name": "Halo Beriti",
    "country": "Ethiopia",
    "region": "Worka, Gedeb, Yirgacheffe",
    "roasters": 3,
    "offerings": 3,
    "roasted_by": [
     "Friedhats",
     "Offshoot Coffee",
     "SEY"
    ],
    "in_my_bags": false
   },
   {
    "name": "Hamasho",
    "country": "Ethiopia",
    "region": "Sidama",
    "roasters": 3,
    "offerings": 3,
    "roasted_by": [
     "Luna Coffee",
     "Onyx Coffee Lab",
     "SEY"
    ],
    "in_my_bags": false
   }
  ],
  "totals": {
   "roasters": 41,
   "producers": 2374,
   "offerings": 4992,
   "offerings_available": 905,
   "offerings_with_producer": 516,
   "last_release": "2026-12-30 15:34:34-08:00"
  },
  "last_scrape": {
   "fired_at": "2027-01-01 06:42:51.476632-08:00",
   "status": "ok",
   "summary": "refresh complete 2027-01-01T06:44"
  }
 }
};
