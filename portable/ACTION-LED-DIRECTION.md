# Action-led visual direction and picture/audio integration

**Short direction standard 1.1. Required default for new original short-form productions; historical jobs remain reproducible.** This adds editorial evidence and review gates, not a new caption renderer, fixed visual template or claim of proven retention.

## Director brain: principles that travel across styles

- Start with what the audience wants resolved, not a heading. First image should contain a readable situation, question, tension, unusual contrast or relevant unresolved evidence. Consider at least two substantively different openings. Choose against the actual audio and audience, not by arbitrary cuts per minute.
- Direct visible change: what was true before the shot, what happens, what changes, and what the viewer expects next. Every cut earns its place through new information, emotion, perspective, cause, consequence, contrast, or necessary reading time. A title, icon bounce, zoom, transition or color change alone is not a new event.
- Plan a payoff in advance; do not promise outcomes you cannot show. Use physical action, resistance, transformation, reactions, visual metaphors or genuine evidence when appropriate. A quiet factual comparison can use a single deliberate hold. Avoid premature explanation, empty suspense, irrelevant shocks, and motion fatigue.
- Maintain a living world: consistent subject, props, setting, camera geography, scale and material. Vary actual staging and depth rather than remaking the same card with new text. Avoid a fixed headline / subheader / centered illustration stack. Let the full vertical frame serve the shot; compose around the established subtitle lane. Keep essential evidence text, units, necessary disclosures and labels.
- Transfer reference mechanics, not another creator's assets, identity, script, distinctive artwork, music or exact sequence. With an authorized local reference, watch with sound and mute, segment meaningful cuts, identify why each visual entered, and map that reason to the corresponding semantic event in the new narration. Measure timing, scale, caption coverage and movement as observations, not quotas. A reference's second 14 is not a target's second 14. When formats are unfamiliar, design a new per-project procedure from these principles, test the uncertain mechanism on a short excerpt, and record what worked.
- Use the smallest useful pre-render sample to qualify difficult depth, masking, character continuity, typography, simulated mechanisms and product truth. Use native source tools already available; don't regenerate helper scripts or install large external kits by default. Keep project-specific rules private; promote generic validated learning only after comparing baseline versus candidate.
- For micro-dramas, an original character has a want, obstacle, decision and consequence; lock character and prop continuity. The product may enter only at a meaningful and substantiated moment, not as a fake testimonial, invented transformation or implied request for contact. No manufactured humiliation or shame as a default. Fictional dramatizations stay recognizable as such.
- Keep an approved subtitle preset, voice and timing independent of picture. For the same recording, verify caption file hashes before and after and inspect encoded glyphs at actual onsets. For new narration, align words anew with the approved preset. Do not silently change font, placement, grouping, size, emphasis or motion. Recompose picture first. If only an approximate preset is available, mark it unverified and request the actual approved source/reference if needed.

## Meaning-led route selection (not a fixed skill router)

| Communication problem | Consider | Why / test |
|---|---|---|
| A hidden process | Original technical cutaway, cross-section or 3D object | The viewer sees the constraint, movement and result; don't imply actual product internals without proof. |
| Two choices / costs | Matched framing, spatial comparison, visible consequence | Common scale and assumptions; hold for reading. |
| Presenter carries the insight | Presenter-first, selective behind-subject annotation, split reaction then return to face | Preserve natural speech and expression; don't cover eyes or duplicate subtitles. |
| A place matters | Tracked scene-integrated labels and environmental reveal | Check attachment on adjacent frames; use stable overlay when tracking fails. |
| A concept is hard to visualize | Hand-drawn marks, tactile collage, object metaphor, paper reveal | Draw the mechanism only when words require it; rest the frame at the strongest line. |
| An investigation / explainer | Evidence-led documentary, map, screen capture, graphic proof | Separate original illustration from actual evidence; verify rights and claims. |
| A story or fictional scenario | Character action, causal micro-drama, point of view, escalating stakes, earned payoff | Track physical continuity; no fake customer story or deceptive product outcome. |
| A brand motion moment | Motif, contrast, material change, controlled kinetic type | Purposeful rhythm, identifiable graphic language, not gratuitous decorative movement. |

Existing 46 executable starters, 39 planning formats and ten audio-first routes remain available. These communication jobs are suggestions for scene construction, not new qualified engines. Originality, rights and the actual project determine the best route.

## Required new-short workflow

1. Use the existing voiceover planner; listen and align. Read this standard before authoring a new short.
2. Initialize a shot-direction record in private work, then fill two openings, chosen reason, exact content-frame boundary, shots, semantic triggers, visible state changes, payoff shot/frame, and planned holds. Declare essential evidence and how it survives the clean-picture review. Use stable underlying source/setup IDs and optional scoped history. Reference mappings are optional and must map observed reasons to target narration, not replicate timestamps.
3. Validate before production; address misleading plans, review flags, rights and evidence. A structural pass means ready to draft, not creative quality. Continue using the existing optional beat companion and shot-reuse tools for finer timing and media QA.
4. Build original picture and sound. Export a clean picture review pass with narration muted and non-essential headline/subtitle layers suppressed, keeping authentic evidence and labels. Separately export normal captioned master. Review both at actual speed: would a viewer anticipate what comes next, understand the visual change, and feel rewarded? Review meaningful quiet moments, not just speed. Compare the weakest interval before/after with the same audio/clock and caption treatment. Use a human reviewer or owner for creative acceptance.
5. Fill the review receipt with actual local deliverables, honest PASS/FAIL/BLOCKED/NOT_RUN observations, review role and flag dispositions. Bind exact direction revision and evidence hashes; existing media decode, audio and caption QA remain mandatory. Never self-authorize publication or batch work. Correct mistakes in the reusable standard only when a real regression/acceptance example supports them.

```sh
mkdir -p private
python3 tools/direct_short.py init private/direction.json
# Fill the record using examples/short-direction/action-led.json as a shape, not a visual template.
python3 tools/direct_short.py plan private/direction.json
# Same audio and timeline only; this checks exact independent caption files.
python3 tools/direct_short.py captions private/approved-caption-files private/candidate-caption-files
# Copy portable/SHORT-DIRECTION-REVIEW.json to private/review.json and fill actual evidence.
python3 tools/direct_short.py review private/direction.json private/review.json --root private
```

For plan_sha256, hash the UTF-8 JSON object with sorted keys, no whitespace around separators, and ensure_ascii=False, as in the tool. Review checks are human declarations and file-integrity bindings, not proof of visual quality. The actual encoded master still requires the existing finish and validation steps. No new media is bundled by this candidate.

An offline authoring and regression comparison is included: action-led parcel staging vs four repetitive title cards, plus an intentionally quiet comparison (three metadata-only fixtures). They test plan behavior, not finished artistic outcomes. Run `python3 -m unittest discover -s tests -p test_direct_short.py`. A production account must render a matched real pilot with existing approved subtitles and conduct actual clean/normal playback before adopting the candidate as a qualified release.


## Direct an outcome, not a succession of titles

Use the supplied subject and audience to make the first image pose a clear question and the last unbranded image answer it. Show an identifiable subject, constraint, action, resistance, contact or reveal, and visible consequence. A different direction may be more appropriate for quiet, observational or purely graphic work; never add movement merely to satisfy a metric. Make a comparison with consistent scale, units and denominator. Never animate plausible false intermediate numbers. Keep factual evidence distinguishable from illustrative art.

Build a visual anchor across cuts: object, direction, gaze, location, color, or state. Motivate reframing by a new piece of information. Hold when viewers need to read a number, reaction or decision. At portrait phone size establish action and obstacle clearly; compose independently for landscape. Reserve a caption lane that does not hide essential evidence; actual platform controls and encoded frames decide final clearance. Use the real quotation, word onset and action timing as the sound/caption anchor; anticipation can precede speech, its caption cannot.

For a suitable project pick two opening concepts and compare the strongest at matched time. Compare the weakest contact or transition before/after one isolated change. Review at real speed, mute, actual audio, and adjacent frames around events. Use the canonical [quality rubric](QUALITY.md) and the [audio finishing guide](AUDIO-CAPTION-FINISH.md); diagnostics are not viewer metrics or approval.

## Executable local production additions

All paths are checkout-relative. The synthetic example has no brand, real claims, narration or external images.

```sh
python3 tools/validate_beats.py examples/action-study/mailbox.csv examples/action-study/mailbox.beats.json
node examples/action-study/mailbox.cjs test
node examples/action-study/mailbox.cjs png 34 /tmp/mailbox-contact.png
mkdir -p out/action-study
node examples/action-study/mailbox.cjs stream | ffmpeg -nostdin -v error -n -f rawvideo -pix_fmt rgba -s 1080x1920 -r 30 -i - -an -vf 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p' -c:v libx264 -crf 17 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -bsf:v h264_metadata=colour_primaries=1:transfer_characteristics=1:matrix_coefficients=1:video_full_range_flag=0 -movflags +faststart out/action-study/mailbox.mp4
python3 tools/motion_review.py out/action-study/mailbox.mp4 out/action-study/motion-review.json
```

The 180-frame six-second illustration stages a failed attempt, rotation, passage behind a foreground lip and visible confirmation. It is an editable blocking study, not a style requirement. Tests verify deterministic reverse seeks, event frames and held final source frames. The optional beat JSON adds before/action/consequence/decisive frame/continuity anchor/caption clearance/intentional hold/sound rationale to the existing shot CSV. It validates declared intervals and conflicts, not actual pixels or creative meaning.

The motion scan flags approximate low-change spans inside a known CFR master, excluding a separately identified branded tail via `--content-frames N`. Analyze a clean picture pass as well as captioned export. Text motion, grain, camera pans or a cursor can mask a static idea. A deliberate hold is not a defect. Inspect all flagged and unflagged scenes, never use these statistics as targets or retention estimates.

## One measured clock and a clean closing join

Use the existing voiceover planner on the untrimmed speech and verified word/phrase timing. To bridge verified seconds to the finisher's explicit milliseconds:

```sh
python3 tools/clock_bridge.py work/words-seconds.json work/transcript.txt work/words-ms.json --duration-s 30.0 --fps 30
```

Replace example duration/FPS with measured values. The bridge validates exact text and non-overlapping onsets, precision, grouping and frame collisions. It does not transcribe or repair timings. Use `word_time_unit: ms` in the finishing job. Source voice begins at frame zero; account for picture leader separately, never twice. The finisher supports native 9:16 and 16:9. Read [the long-form finishing standard](LONG-FORM-FINISH.md) for the landscape profile, reuse audit, caption clock and matched mixes. The [audio finishing guide](AUDIO-CAPTION-FINISH.md) governs narration, SFX, music, captions, and encoded QA.

For approved brand assets supplied privately, use `clock_bridge.closing_window` to compute an exclusive join following content, complete untrimmed narration, final caption and payoff. It rejects an input already marked as branded. Author missing picture frames before the join. Use the owner-approved private logo, animation, tagline, duration and profiles; no assets or client settings are included here. Use signature_frames for defaults of 5.5 s VSL and 3.5 s short, subject to the brief and private profile. This computes frame boundaries only, not an actual branded render or logo detection.

## Verification

```sh
python3 tools/preflight.py
```

The integrated preflight checks the exact reviewed 39 format and 10 editorial IDs, all Python audio/visual integration regressions, deterministic action-study behavior, existing style and production checks, and the public manifest. The old checkpoint is historical. Fix actual defects before accepting a production; technical tests and an original silent proof do not establish live speech sync or commercial results.
