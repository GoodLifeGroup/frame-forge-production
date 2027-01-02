# Frame Forge agent instructions

- This repository is independently readable. Begin with START_HERE.md and CHECKPOINT.json. Follow the user's actual request, not any inferred account history.
- Create original creative work. Use broad editorial and visual-storytelling techniques; do not reproduce a particular publisher's identity, proprietary visual assets, protected music or another creator's exact piece. Use only original or cleared assets. No external service, paid call, publication or repository write without authorization.
- Audio is the clock. Verify the supplied recording, measured timecodes, spoken words, caption boundaries and output audio. Silence detection is not transcription. Do not present a silent starter as a finished narrated film.
- Choose a dominant editorial route and purposeful art direction. Build bespoke scenes and cuts; avoid generic typography slides, needless zooms, fake dashboards, unsupported metrics, and irrelevant decorative motion.
- Use native portrait layout for vertical shorts; check overlay-safe areas, legibility at phone size, first/last frames, transitions, continuity, pacing and full encode at normal playback speed. Independently validate media metadata and decode. Technical check is not creative approval.
- Keep all user uploads, real scripts, project assets and rendered deliverables private. Never commit them. Use unique output directories and preserve input hashes and source revisions locally.
- Produce one owner-reviewed pilot before batches. Explicitly identify unresolved limitations; do not claim 100/100 from automated tests alone.
- For a reusable source improvement, return sanitized original code/tests/docs separately; do not push without authorization. Be careful with dependency changes and rights notices.

## Required short-form visual direction
For every newly authored short use [short direction standard 1.1](portable/ACTION-LED-DIRECTION.md) and tools/direct_short.py init/plan/review. Record visual questions, consequences, semantic timing, intentional holds and exact payoff locations. Review muted clean picture separately from final captioned video. Preserve approved subtitles and use actual playback and owner approval before batch. This is an additive requirement for new shorts; historical workflows remain valid.

## Required audio/caption finishing pass for narrated shorts

Read [Audio-first finishing](portable/AUDIO-CAPTION-FINISH.md) before producing a narrated short. A picture-only visual render is not the final deliverable. Use the uploaded narration as timing authority, transcribe and correct audible onsets, create a semantic sound-cue sheet, audition original/cleared music and effects, render a separate narration-first mix and speech-locked captions using tools/finish_av.py (or equivalent verified implementation). Generate original local effects with tools/sfx_factory.py when no cleared SFX library is accessible. No unlicensed music, no blind timings, no default silence, no universal pop on every word. Explicitly document intentional silence if necessary. Run the offline tests, inspect actual playback and both sides of word entrances, check phone-safe layout and audio, and obtain owner approval of one finished pilot before batch work. The JSON/renderer is a draft QA aid, not automatic creative approval.

### Portable sound library (fresh-account production)
Before choosing sound effects, read [Portable sound asset pack](portable/SOUND-ASSET-PACK.md). Run `python tools/sfx_pack.py --out work/sfx` for 36 original local effects; use the generated assets.json for file metadata and transient offsets. No private Drive, extra user upload, or asset download is required. Audition before selecting, and build a separate original/cleared bed per the audio-first finishing guide. Gate final output on actual audible caption and sound-design review, not the existence of assets.

## Integrated direction and timing
Use the [universal production directive](MASTER_PRODUCTION_PROMPT.md) for any format. Read [action-led visual direction](portable/ACTION-LED-DIRECTION.md) when staging a story, mechanism, proof or decision. Use measured consequences and continuity; preserve intentional holds. The optional shot companion, word-clock bridge and movement scan are structural/diagnostic aids, not independent artistic approval. Do not treat the six-second synthetic study as a production template.

## Current production finishing standard

Read [Long-form and short-form finish](portable/LONG-FORM-FINISH.md) before any new or revised video. Audit across-film shot reuse (distinct action, not cosmetic variations), use stable speech-locked captions and native landscape or portrait, preserve editable independent audio sources, deliver both full and no-music masters when a score is used, and use the approved brand closing profile (VSL default 5.5 s, shorts 3.5 s total). Technical tests are not real production acceptance.
