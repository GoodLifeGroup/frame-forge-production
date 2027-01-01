# Caption selection and acceptance

Choose for the communication job, not a universal trend. A subtitle transcribes speech; headline, evidence label, interface text, speaker identification and CTA serve different functions. Never let a caption duplicate or bury those layers. Use a single burn-in renderer; retain corrected SRT and word-timed JSON for access and later editing. Verify actual platform safe areas, actual font availability, and actual encoded playback.

## Implemented choices

| Profile | Best starting point | Reject if |
|---|---|---|
| phrase-follow | Voice-led illustration, animation, story/explainer; fixed phrase, active warm word | Constant highlights compete with the main action |
| phrase-clean | Premium editorial/VSL or proof-rich speaking segment; stable progressive white phrase, smaller typography | Small text is illegible on phone |
| phrase-keyword | Educational, direct-response or creator explanation; stable progressive phrase, selectively accented already-spoken important words | Overuse of emphasis or emphasis changes the meaning |
| landscape-progressive | Wide documentary, technical explanation, long-form proof | Obstructs lower thirds, charts, or screens |
| editorial-progressive | Short editorial spoken chunks | Reflow or excessive motion distracts |
| editorial-pop | Purposeful high-energy pacing | Every word becomes a competing hero |
| creator-clean | Natural direct-to-camera speech | Looks too polished for the chosen scene |
| center-pop-inspired | Sparse, fast hooks with room in the composition | Covers face or action |
| proof-minimal | Screenshot, offer or demonstration | Speech is not readable at native size |

All three phrase profiles default to strict reveal, not read-ahead: use explicit phrase_id, at most 6 timed words per group, stable lane, no future glyphs, measured audible onset. See [phrase follow configuration](PHRASE-FOLLOW.md). Only phrase-follow accepts explicitly reviewed read-ahead, never for exact no-early-word jobs. For phrase-keyword set emphasis=true only on selected spoken words; accents remain through the phrase. No default changed.

## Art direction beyond speech captions

- Native-looking UGC / talking head: restrained line or word caption, watch for head and hands, do not add animated text simply to emulate a trend.
- Testimonial / interview / podcast: speaker label, clear one- or two-line phrase, no false testimonial or undue emphasis. Distinct speaker labels and boxed two-speaker layouts are design candidates, not currently built-in caption profiles.
- Green screen / software UI: place caption in deliberately empty lane; keep important proof and pointer visible. Use section labels or native overlay if needed, not a second full transcript.
- Scripted skit: setup headline may establish the situation; avoid captioning non-speech as speech. For speech without burned transcript provide reviewed selectable captions where supported.
- Silent demo, photo montage or text-led video: original concise timeable overlays, no fabricated speech transcript. Keep intelligibility without audio; create a transcript/description as appropriate.
- Long-form VSL: restrained stable text, alternate lanes for proof, continuous voice-first mixing, clear before closing if speech has ended. Choose native aspect ratio, do not simply crop a portrait master.

These routes are editorial heuristics, not evidence of higher retention or conversion. Compare a no-burn/accessible sidecar treatment where appropriate, a clean phrase, active-word phrase and selective-keyword phrase with the same original story and audio before choosing a master. Review on a native device at normal speed, mute, audio-only and frame-step onsets; check phrase rhythm, contrast, text collisions, spelling, number/currency accuracy, safe zones and outro. Do not call a design approved based on synthetic tests alone; measure retention and qualified outcomes after actual opt-in release. Preserve the best previous approved master until a candidate passes the same brief and human review.
