# Long-form and short-form production finish

This standard applies to narrated sales films, explainers, educational films, shorts, and other code-based work. It is not a client-specific style or proof of retention.

## A living visual world, not reused filler

Define a repeatable art direction (characters, objects, palette, spatial geography, camera language), not a repeatable shot. For each chapter create distinct observable actions and environments suited to its narration. Establishing shot, close detail, over-shoulder, moving subject, interior, alternative angle, meaningful status change, and consequence are different story beats when individually authored. Make recurring actors, locations, icons and motifs consistent; vary staging, activity, scale, framing, time of day or narrative state purposefully. A recolor, crop, mirrored image, text swap or different speed does not by itself create a new shot.

- Assign a stable source/setup ID and family to every shot, not a new ID for a superficial variation. Map the narrative purpose and explicit return/callback reason.
- Default to using an exact shot or animation once. Two or three appearances can work when a meaningful callback, necessary comparison, or continuity bridge earns it. Four or more is a review flag, not a blanket ban. Avoid obvious repeats in adjacent chapters, especially repeated wide/city/neighborhood/stock B-roll, generic calculators, checklists, or interchangeable interface reveals.
- Conduct an across-film repeat audit, not merely a chapter-local check. Inspect representative contact sheets across the full cut and cut-boundary stills, clean picture without captions, and full normal-speed viewing. Compare near-identical compositions by eye even if IDs differ. Replace redundant scenes with purpose-built visual information; do not randomly recolor or regenerate filler.
- Keep intentional repeated motifs and true evidence consistent. Let a visual world evolve toward the ending. Never add gratuitous motion or disruptive cuts merely to pass a metric. A long proof hold is not a duplicate cut.

The optional executable metadata audit accepts a JSON ledger with fps and shots where each shot has shot_id, source_id, family, purpose, start_frame, end_exclusive, and optional callback_reason. Run:

    python3 tools/shot_reuse.py work/shot-reuse.json work/shot-reuse-review.json

It flags a fourth exact appearance, returns less than 90 seconds apart or without rationale, and families with four or more appearances. These thresholds are conservative review prompts, not scientific quotas. Report accepted exceptions with reason; compare against encoded pixels. The tool cannot infer perceptual similarity or quality from declared metadata.

## Audio master, alternate, editable source

When music is used, deliver matched picture with two complete listening versions: full approved mix and **no background music** (original narration, dialogue, SFX/foley and intentional room tone retained). Never eliminate music from an already mixed soundtrack by subtraction, filtering, or speech extraction when original stems exist. Build from the same untrimmed voice and separate synchronized buses. Keep the original voice, unmixed effects and music/edit or stem, cue sheet, gain/ducking/limiter decisions, and clean code/picture route. Never bake a unique music bed into the only master. Use the Sound plugin for original music by default when available or the established original local composition path; use authorized local music only. Avoid protected hooks and third-party reconstruction.

Both deliveries have identical picture/caption frames and duration; the no-music export may differ in limiter behavior/loudness and must be independently metered and reviewed. It must not contain musical stings from the bed disguised as effects. Export separate dry voice or effects as requested; if isolated inputs are missing, report the blocker instead of pretending a filter is a clean stem. Deliberately speech-only or music-free jobs need only one master. The native finisher now produces finished-no-music.mp4 and mix-no-music.wav when a bed exists; its source files and cue plan are still needed for full remixability. A custom production route must meet the same contract. Watch with both audio mixes.

## Stable captions, long clocks and actual player clearance

Choose one reliably readable home lane and consistent base typography, mixed case, contrast, line spacing, and entrance behavior. Reserve space before building art. Move the picture first if it conflicts with captions; if that is not possible, use another lane for a whole phrase/passage with a recorded reason and switch at phrase boundaries. Reserve space for faces, hands/products, chart values/units/conditions, CTA and player chrome. Check real rendered glyphs, plates, animations and font fallback, not just declared boxes. Keep earlier spoken words fixed as a phrase builds; only emphasize meaningful pivots. For long films, one or two controlled lines, little or no bouncing, and sensible phrase groups are preferred; vertical short treatments can be more compact and expressive. Reject hidden proof, incorrect, early or stale words, glitches and dense reading overload. Review tight fragments and every uncertain onset against the actual untrimmed voice. Never change speech pace merely to pass a heuristic.

Native widescreen jobs use landscape-progressive (default for 16:9). It anchors phrases of up to 10 explicitly grouped words, lays out a fixed-size phrase with as-yet-unspoken glyphs transparent, and clears stale text through long pauses; a two-line break is attempted if needed. This is a generic starter, not the exact look of a private example. Rebreak manually, review actual rendered text bounds and use a quiet contrast plate or custom renderer where necessary. The five prior portrait styles still work. clock_bridge.py --landscape --duration-s ... --fps ... supports absolute source seconds through four hours, with no arbitrary 10-minute slicing or rounding. Reject overlapping words or same-frame onset collisions rather than silently shifting speech. The optional shot companion supports per-shot caption_lane_overrides with half-open frame intervals, top, bottom_exclusive, and a reason; it checks declared bounds, not pixels. Supply closing_start_frame to the finisher if there is a separately timed outro; captions must clear at or before it.

The guarded ASS filter samples one-third ms into the already-quantized exposure, then restores the exact CFR frame clock. This corrects a libass/FFmpeg boundary delay on affected builds, not acoustic alignment. Use with frame-quantized discrete events, and verify hybrid animation/renderer differences. The synthetic test includes 7.400s, >600s, rational frame rates, and adjacent marker frames. Recheck actual glyph pixels at the previous, intended, and next encoded frame around word entrances and lane changes, including late-film examples. Test the busiest scene on a phone and actual player. Separate accessible SRT and editable word timing remain required; prevent duplicated caption tracks. Full real-time human viewing, acoustic alignment, device review, and owner approval cannot be replaced by synthetic tests.

## Brand signature

When branding is requested and the owner supplies an approved signature, default to the following total lengths (inclusive of reveal; not extra seconds on top):
- Long-form VSL/sales explainer: **5.5 s** (5–6 s range; 165 frames at 30 fps).
- Short-form: **3.5 s** (3–4 s range; 105 frames at 30 fps).

Retain the approved reveal exactly; add time to the fully settled mark, not to the animation. Use the approved logo and tagline only; do not double prior end cards or cut voice, final reading hold or payoff. Use the correct private wide/portrait asset and native composition. Do not automatically add a logo to formats that require a different close, such as seamless loops or creator-led organic content. Owner preferences, ad caps, and CTA needs can override defaults. Let audio resolve smoothly, no distracting loop or unexplained sound after the payoff. Keep the brand fully legible for the intended hold. Use clock_bridge.signature_frames and closing_window, both structural helpers, then inspect the encoded join and last frame.

## Acceptance

One actual project must pass owner review before batch. Report repeat flags and exceptions, caption clock and layout, with-music and no-music meter and full decode, claim evidence, source reproducibility, and exact closing timing. Never call code or tests a 100/100 production. Keep business facts, logo, original narration, proprietary examples, music, and rendered files private.
