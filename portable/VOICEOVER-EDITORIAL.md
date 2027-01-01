# Audio-first editorial production extension

This is a portable original production direction layer for narrated short films. Ten purpose-first recipes compose the existing 46 executable starters. They are not ten new rendering engines, commercial films, or replicas of named publishers. Reuse original motion-design principles, not protected artwork, exact graphics packages, music or sequences. The native engine remains unchanged; the reviewed registry now contains 39 production-format recipes, while the historical checkpoint preserves 26.

## First use

```sh
python3 tools/voiceover_plan.py list
python3 tools/voiceover_plan.py plan --intent compare --audio private/voiceover.wav
python3 tests/voiceover_plan.py
```

The local FFprobe/FFmpeg route validates a single narration stream, decodes the audio completely, reports duration, SHA-256, sample rate, channels, loudness, true peak, and quiet intervals. Quiet intervals do **not** identify words. The report cannot verify what the voice says or prove ownership. It never creates video, mutates the audio, downloads models, sends media, or authorizes publication. Audio must fit the mastered timeline exactly; ceiling frames at the chosen frame rate are a **minimum**, not creative timing. A high source true peak is a reversible mixing warning, not authority to rewrite or replace the narration.

If you have a reviewed text script and word timings as an array of {word,start,end} in seconds, supply both with `--transcript private/script.txt --words private/words.json`. Structural timing match is only a first gate. Listen to the actual recording and independently validate the boundaries; if tools cannot hear or transcribe speech, report that hold. Use the existing `tools/desk.cjs` / `docs/WORKFLOW.md` for compatible compiled projects; account explicitly for its four-frame voice lead and ending hold. Do not claim sample-accurate word sync from silence detection or guessed timestamps. For custom films choose an equally reproducible local edit clock.

## Direct the film, not the template

1. Select one narrative question, exact supplied voiceover, one payoff and the strongest visual treatment. Choose the final shot first, then two distinct opening still hypotheses.
2. Route by meaning using editorial-recipes.json: comparison, evidence, data, mechanism, geography, story, screen, principle, product, tactile. Each route lists existing starter IDs and anti-patterns. Pick one dominant art direction; combine techniques only when they clarify the idea.
3. Lock brand system, typography, asset rights and factual assertions. For fictional examples use deliberately illustrative visuals; any real product, data or customer claim needs approved proof.
4. Verify transcript and actual word clocks. Design each beat from the audio, not uniform durations. Set meaningful visual changes on actual stressed words, editable layered geometry, selective headline typography and deliberate pauses. Use concise captions independently from headline design.
5. Compose portrait natively. Conservative starting safe area for 1080×1920: left 90 px, right 150 px, top 170 px, bottom 340 px; adjust to actual destination overlays. Keep critical information readable at a small phone size. This is a design default, not a guarantee of platform UI coverage.
6. Render one low-cost draft; listen and inspect actual encoded footage at 1×, every boundary and worst transition. Compare the two opening hypotheses, revise weak visual storytelling, and render full native resolution. Do not present a silent style starter, animatic, contact sheet or automated QA as finished video.
7. Deliver native source, editable scenes, asset rights/evidence, exact commands, aligned captions, full MP4, probe/verify receipt and owner review gate. No fabricated engagement or performance data. Audio source is private; do not commit voiceover, scripts, assets or client data without explicit authorization.

## Batch policy

One owner-approved production is the qualification gate. Treat any supplied collection of files as an inventory, not one generic style; after approval plan a second content-diverse trial in a small batch, then scale in reviewed waves. Preserve per-film audio hashes, words, editorial route, source revision, frame count, review changes and status. Reuse reusable components, never duplicate whole films with substituted captions. Return only sanitized, independently reusable code, tests and design knowledge to the repository with rights review. Record failed attempts and unresolved issues rather than inflating scores.

See [Style Lab](STYLE-LAB.md), [format playbooks](FORMAT-PLAYBOOK.md), [quality rubric](QUALITY.md), and [native audio workflow](../docs/WORKFLOW.md). The pilot remains required for production creative acceptance.
