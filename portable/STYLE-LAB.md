# Style Lab | 2.8 portable

A real executable starter exists for every registered style. The 46 profiles are original small scenes, not 46 production-grade rendering engines. Select by outcome, audience, evidence and available assets; reuse a technique, then redesign the scene for the actual subject. Reuse does not mean copying another creator's look or assets.

## Start with no account context

Open [the offline Style Lab](../stylelab/index.html) in a modern browser. Select style and format; scrub or play; change seed, length, or supported custom text; export JSON. No network, account, dependencies, model or browser service needed for preview. In local compute, use the existing locked Canvas dependency and FFmpeg.

```sh
npm ci --ignore-scripts --no-audit --no-fund
node stylelab/test.cjs
node stylelab/render.cjs plan examples/styles/paper-collage.json
python3 tools/forge.py plan examples/jobs/style-paper-collage.json
python3 tools/forge.py render examples/jobs/style-paper-collage.json
node stylelab/render.cjs reel wide draft
node stylelab/render.cjs reel tall draft
```

Every render writes a distinct output directory, frame ledger, media hash, engine hash, and exact frame count. Draft feed is 540×676 to satisfy even chroma dimensions; HD feed is 1080×1350. A technical pass is not creative approval. Browser font/raster results can differ from native renders. For portable review, compare encoded files and reference the exact Git revision.

## Choose the visual language

| Outcome / question | Starter families | Alternate depth when justified |
|---|---|---|
| Story, memorable event | Illustrated adventure/chase, cel comedy, comic, pixel, paper collage | Original scene engine for shot continuity; Blender for authored 3D |
| History, geography, documentary | Paper atlas, engraved history, evidence board, archival mosaic, chapter documentary, cinematic title | Original compiled film/FFmpeg assembly; verified real geography and cleared archive |
| Explain a mechanism or compare | Mechanical, math visualization, data story, infographic, whiteboard, isometric | Original linkage film; qualify Manim or Motion Canvas for symbolic or data complexity |
| Sell or demonstrate | Service spot, cutaway, precision 3D, cinematic product, minimal brand, architectural visualization | Real product footage and proof; authored Blender geometry or actual UI capture |
| Audio-locked editorial | Kinetic editorial, motion typography, voice-led explainer | Original alignment/production workflow; qualify Remotion for long narrated/asset-heavy edits |
| Spatial, craft, atmospheric | Stylized/interactive 3D, miniature stop motion, abstract geometric | Blender for actual materials, animations, lighting/physics; qualify Three.js for interactive work |

The full profile list and project paths are in [styles.json](styles.json). All 46 local examples are silent, original drawings or synthetic demonstration data. The map is fictional, archival panels are constructed, and the voice-led scene illustrates cue timing rather than synthesizing speech. Do not present any as real proof or real footage. No fees or external service calls.

## Motion component bank

The local engine integrates deterministic clock/easing, stepped animation, seeded texture, layered depth, type reveals, route tracing, graph growth, callouts, linked cranks, checks, pixel grids, geometric patterns, lighting, cutaways, perspective mesh projection and shading. The original studio adds shot-timed state, moving camera, chapter assembly, visual and audio review, alignment, layered illustration and foley. Use the following as a shot-planning menu, not a default effects stack:

- Entrance / emphasis: fade when the viewer must settle, mask reveal when discovery matters, match-cut when objects correspond, squash/stretch for character intent, scale only when the new focal point warrants it.
- Space / motion: foreground/background parallax, pan/reframe with a motive, orbit only for spatial insight, tracked paths, follow-through, anticipation and reaction, inertial ease.
- Information: causal arrows with direction, truthful data bars with baseline and units, progressive line drawing, equal-scale comparison, cutaway and exploded view with stable reference.
- Craft: paper edge/layer/texture, stepped poses, deliberately imperfect timing, ink hatching, restricted pixel grid, limited color and illustration silhouette.
- Sound and dialogue: approved audio locks the timeline, use real measured word timestamps, J/L cuts when intelligible, silence as contrast, original or cleared sound design. The Style Lab itself outputs silent drafts. Rich narration, actual actor likeness, phoneme matching and real footage require approved inputs and separate qualified workflows; use the existing audio review and alignment route.
- Finish: safe-area and size review in each composition; avoid decorative treatment of disclosures; keep readable hierarchy and proof; use film-grade lighting, materials, detailed art, shot variation and purposeful motion as the brief demands.

## Extend without breaking portability

1. Add a named original scene using the deterministic frame clock and local primitives; do not import fetched assets or use unseeded randomness. Keep each scene's coordinates aspect-aware.
2. Register a starter in styles.json, include an editable JSON project, and specify actual outcome, evidence and primary renderer status. Do not promote a candidate by naming it.
3. Test each format at first, middle, last, seek-back and sampled transition frames. Review actual encoded playback for legibility, audio (if used), narrative intent, and unwanted artifacts. Check proof sheets for clipping and review native export dimensions.
4. Update the release manifest; use additive versioned changes and preserve historical source plus Git history.
5. For external references, document resource qualification and approval. Only import a selected implementation after checking license, provenance, dependencies, security and real comparative proof. Never blindly install all resources or embed their copyrighted assets.

## Boundaries

This is an extensible visual vocabulary, not every conceivable style. The software 3D proof uses indexed meshes, perspective projection, rotation, Lambert light, and face-depth sorting, not a physically based renderer or high-detail sculpting tool. Commercially finished animation, natural UGC actors, cinematic photoreal VFX, bespoke character rigs, accurate product models, actual narrated content, licensed source assets, integration of all candidate engines, and clinical-quality visual verification are **not** delivered by a 2.5-second starter. Existing authored production source is retained. Choose a demanding next film, implement all needed shots, obtain independent creative acceptance, and add new reusable components as they earn their place.

## Expanded visual directions (2.8)

The profiles include watercolor/painterly storybook, wool and crochet, sculpted clay, felt appliqué, origami, chalkboard, wireframe hologram, original rubber-hose motion, fictional retro broadcast, ranking, presenter board, expressive object, stylized skeleton, and hand-drawn notebook. See the profile JSON for editable projects. New entries are procedural approximations of materials, not photographed clay, fiber or high-detail 3D. Use the separate format playbook for real-world production.
