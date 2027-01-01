# Action-led visual direction and picture/audio integration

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
