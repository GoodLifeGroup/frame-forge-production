# Audio-first finishing: direction, sound design, and speech-locked captions

Status: tested candidate pipeline, not a production-accepted video. Applies to all narrated films and shorts, not just Vox-like editorial visuals. A good picture-only render is an intermediate, never a finished deliverable.

## Required production sequence (no extra user uploads required)
1. Preserve the attached narration bytes. Listen to the actual audio, transcribe verbatim including repairs/disfluencies if spoken, then run the repository's local word aligner (see extras/words.py and word-conform skill). Correct the word list by listening against the waveform and checking each audible initial consonant/vowel. Timestamps are milliseconds, not guessed script intervals. Do not invent speech or retime the narration to force a design.
2. Build an audio-locked editorial beat sheet with actual word/phrase onset, hook, meaningful visual action, semantic sound cue, subtitle location, and intended silence. Plan picture to audio; do not assign an identical pop to every visual. Keep first-frame hook, readable proof and closing CTA distinct. Export silent CFR native portrait or landscape picture including approved brand outro and sufficient tail. Avoid pre-existing subtitle pixels (no double captions).
3. Audition a quiet full-length instrumental bed that supports the message and has no competing lyrics, heavy lead, copyrighted hook or recognizable borrowed music. Use original generated music (Sound when available, or the explicitly chosen original local composition workflow when appropriate) or rights-cleared local files. Make the edit long enough for the complete video, with planned fade-in/out and an intentional brand close. Never fetch or reconstruct protected tracks. If music actively harms the result, record an intentional exception rather than silently omit it.
4. Make local SFX from the factory below or use authorized sound assets with verified commercial use rights. Choose by sound/timbre, not filename; listen before placing. Build tension with a quiet rise, legibility with a tactile tick, proof with a precise reveal, decision with a restrained punctuation. Set each event at the visual/narrative anchor minus the measured offset from effect start to the perceptually relevant transient. The default factory offset is the maximum absolute sample; change this after audition if the perceived peak differs.
5. Choose caption preset per actual video. Avoid obstructing screenshots, faces, CTA, and platform controls. Keep language intact, show words no earlier than the audible onset, visually park between words if appropriate, clear before the outro when appropriate. Never use word timing estimated by token count as final timing.
6. Run the rendering layer, revise, then watch the actual encoded result and re-listen over headphones and phone speaker (including mono). Compare the first 2s, transition anchors, all caption onsets, readable proof and the final brand beat. Listen audio-only: narration should be effortlessly intelligible, music should support instead of compete, effects should be natural on the intended actions. Watch mute: meaning remains legible. Review once normal speed, once frame step around every onset and transient. Test in a platform-safe phone view. Fix all failures before delivery; do not call a draft 100/100.

## Local commands
Requires Python 3, FFmpeg with libass, ffprobe, libx264/AAC, and an installed font. Run from checkout root:

```sh
python tools/sfx_factory.py --out work/sfx
python -m unittest discover -s tests -p test_finish_av.py
python tools/finish_av.py work/job.json --out work/finish-v001
python tools/finish_av.py work/job.json --out work/finish-v002 --render
```

Use portable/av-finish.example.json as schema, not a real job. Put paths relative to the job location, and use assets.json from the factory to pick effect offsets/duration. Provide script.txt containing the exact spoken text and words.json containing ordered objects e.g. [{"word":"First","start_ms":210,"end_ms":490},{"word":"second","start_ms":910,"end_ms":1310}]. The job requires explicit ms units and rights/rights_reference per local music/effect asset. The job owner checks source rights; the code does not verify a license. No third-party assets or music are bundled. Factory generates twelve original nonmusical effects locally without external downloads; they are starters, not a universal creative prescription.

Plan output: frame-level caption cue list, sample-accurate pre-mix event starts, source audio hashes, ASS, SRT, standard Remotion Caption JSON (one record per spoken word, leading spaces preserved). Render output: mixed PCM WAV, encoded MP4, a matching voice-and-SFX-only MP4 and WAV when music is used, measured integrated LUFS and decoded true peak in qa.json. The picture is silent before render to prevent double music/VO. Mixing uses separate voice, music, SFX buses; event overlap gain protection, dynamic speech-keyed compression for bed and effects, click-free fades, final limiter. Default bed gain -23 dB, SFX gain -18 dB: these are gains relative to the source, NOT target LUFS or an assurance of perceptual balance. Level assets by ear after audition. Peak gate is <= -1 dBTP measured after encode; aim around -16 to -14 integrated LUFS for a typical spoken social export as a starting target, not a platform guarantee. Re-render if required. Keep the original uploaded audio untouched. No claim that the mixed encoded voice is bit-identical.

## Style routing
| Visual family | Sound direction | Captions |
|---|---|---|
| Editorial / paper / infographic | Dry paper/tactile motion, restrained impact at comparison, subtle pulsing instrumental; no generic trailer wall | editorial-pop or editorial-progressive, tuned positions |
| Product / interface proof | Accurate clicks, panel/scroll textures only when actions occur, modest bed | proof-minimal; reposition around evidence |
| Voiceover-led creator / talking head | Natural voice foreground; minimal ticks/transition cues, low uncluttered bed or justified silence | creator-clean or center-pop-inspired |
| Dramatic problem to decision | Contrasting sparseness, one restrained riser into decision, purposeful release | editorial-pop |
| Branded outro | A restrained final confirmation cue plus bed resolution, brief nonverbal tail | captions clear unless actual speech continues |

Caption styles are original generic interpretations, not exact proprietary or previously approved project-specific caption payloads. For editorial-progressive use explicit phrase_id on neighboring spoken words (max 3); only already-spoken words accumulate. Optional emphasis true accents an editorial word, not every word. Optional caption_y in 1080x1920 design coordinates (350..1450). Check safe areas on actual platforms, not assumed rectangles. Override font only after layout review; an absent font may fall back, so confirm actual chosen font from render logs or font tools. The center-pop-inspired preset expects Inter ExtraBold, not included. The native landscape-progressive profile uses a stable phrase layout (up to ten words) and an optional phrase-level caption_y. The guarded filter restores exact CFR timestamps; check rendered glyphs. No automatic forced alignment or manual validation happens in this script; word timing remains a human/agent-reviewed input. ASS is frame-quantized, cross-check actual encoded frames (first frame at or after acoustic onset, not the nearest earlier frame). Remotion captions JSON retains acoustic timing for use with a custom renderer. Do not burn ASS again if implementing equivalent Remotion captions; use one caption renderer.

## Acceptance worksheet
Score the actual encoded pilot, never the existence of code:
- Hook and pacing 20; coherent visual storytelling and proof 20.
- Caption timing, spelling, readability, typography and motion 20.
- Audio intelligibility, bed fit/continuity and intentional sound effects 25.
- Brand close, export and cross-device playback 15.
Hard fail: early/missing/wrong word, clipped text or overlaps proof, abrupt music seam, major sound-to-action error, masked voice, distorted/peaked output, unauthorized asset, wrong frame count, missing source provenance. No batch until one pilot is reviewed and accepted by the owner. Keep cue sheet, timing correction history, render settings, output QA and useful approved learning for the next run. Zero claims of guaranteed virality or approval from view counts alone.

### Portable sound library (fresh-account production)
Before choosing sound effects, read [Portable sound asset pack](SOUND-ASSET-PACK.md). Run `python tools/sfx_pack.py --out work/sfx` for 36 original local effects; use the generated assets.json for file metadata and transient offsets. No private Drive, extra user upload, or asset download is required. Audition before selecting, and build a separate original/cleared bed per the audio-first finishing guide. Gate final output on actual audible caption and sound-design review, not the existence of assets.

For the complete current policy and long-form workflow, read [Long-form and short-form finish](LONG-FORM-FINISH.md). Output sources remain local; the finisher does not export independent processed stems, so retain the separate source voice, music, cue assets and plan. Check both output mixes independently.

For the three new opt-in phrase treatments, read [Caption router](CAPTION-ROUTER.md) and [phrase-follow](PHRASE-FOLLOW.md). The established presets remain intact; review variants before using them in production.
