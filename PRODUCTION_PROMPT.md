# Reusable pilot prompt

Use the supplied public Frame Forge Production repository and the directly attached voiceover as the only starting inputs. Read README.md, AGENTS.md, START_HERE.md, portable/VOICEOVER-EDITORIAL.md, portable/editorial-recipes.json, portable/styles.json and portable/QUALITY.md. Work locally in an isolated directory. This is a finished video production request, not a request for a storyboard or a template.

Analyze the actual narration: listen to and/or accurately transcribe it, verify words and timing against the source, and identify the audience, promise, emotional arc, main visual thesis and meaningful beat boundaries. Do not invent missing brand details, metrics or product proof. Ask only for an indispensable missing input.

Choose a distinctive original editorial style based on what the narration needs to communicate. Favor visual journalism: thoughtful composition, tactile editorial illustration where useful, clearly staged comparisons, evidence and annotation when substantiated, restrained kinetic typography, visually coherent motion. Do not copy a named publisher or another existing video. Build bespoke original visual scenes, not a sequence of generic title cards. Use multiple techniques only when they clarify the same story. Develop two opening hypotheses, select the strongest and build a memorable ending. Let the actual words drive the edit.

For a social short, default to 1080×1920 at 30 fps unless the brief warrants a different delivery. Preserve the supplied voiceover; use verified word timecodes and readable captions. Use deliberate sound design only when it improves the film and is original or cleared; do not add protected music. No paid tools, external service uploads, unapproved assets, fake UI, invented claims, or artificial testimonials.

Render a draft, inspect the encoded playback and audio end-to-end, check critical frames and transitions, correct all consequential issues, and render the native-resolution master. Verify full decode, frame count, duration, dimensions, audio stream, caption sync, overlay safety, source provenance and rights. Assess impact and clarity separately from technical correctness. Do not use a numerical quality claim as a substitute for review.

Deliver one actual MP4 with native editable project source, aligned captions, exact render commands, media validation, limitations and a concise review note. If execution or audio access is blocked, state precisely what failed; never simulate a completed video. Stop after the single finished pilot for my approval. Only then plan reviewed batches, using the best visual direction for each narration. Return independently reusable sanitized source improvements separately. Do not publish, push, or expose any client audio, script, data or private output.

## Required audio/caption finishing pass for narrated shorts

Read [Audio-first finishing](portable/AUDIO-CAPTION-FINISH.md) before producing a narrated short. A picture-only visual render is not the final deliverable. Use the uploaded narration as timing authority, transcribe and correct audible onsets, create a semantic sound-cue sheet, audition original/cleared music and effects, render a separate narration-first mix and speech-locked captions using tools/finish_av.py (or equivalent verified implementation). Generate original local effects with tools/sfx_factory.py when no cleared SFX library is accessible. No unlicensed music, no blind timings, no default silence, no universal pop on every word. Explicitly document intentional silence if necessary. Run the offline tests, inspect actual playback and both sides of word entrances, check phone-safe layout and audio, and obtain owner approval of one finished pilot before batch work. The JSON/renderer is a draft QA aid, not automatic creative approval.

### Portable sound library (fresh-account production)
Before choosing sound effects, read [Portable sound asset pack](portable/SOUND-ASSET-PACK.md). Run `python tools/sfx_pack.py --out work/sfx` for 36 original local effects; use the generated assets.json for file metadata and transient offsets. No private Drive, extra user upload, or asset download is required. Audition before selecting, and build a separate original/cleared bed per the audio-first finishing guide. Gate final output on actual audible caption and sound-design review, not the existence of assets.

## Universal direction
For any video or no-voiceover format, use [MASTER_PRODUCTION_PROMPT.md](MASTER_PRODUCTION_PROMPT.md) as the baseline and append the specific brief. Apply [action-led direction](portable/ACTION-LED-DIRECTION.md) and the audio finishing workflow when appropriate.

## Current production finishing standard

Read [Long-form and short-form finish](portable/LONG-FORM-FINISH.md) before any new or revised video. Audit across-film shot reuse (distinct action, not cosmetic variations), use stable speech-locked captions and native landscape or portrait, preserve editable independent audio sources, deliver both full and no-music masters when a score is used, and use the approved brand closing profile (VSL default 5.5 s, shorts 3.5 s total). Technical tests are not real production acceptance.
