# Phrase-follow caption candidate

A new opt-in, original typography treatment for both native 16:9 and 9:16. Keep existing default, the approved account-specific pop master, and landscape-progressive unchanged. This is a source-only review candidate, not owner creative acceptance.

## Selection
- **phrase-follow, strict (recommended start):** stable line breaks, fixed font size and position; a warm accent moves to the current spoken word, earlier words are white, later words invisible. Useful for voice-led explainers, story animation and educational shorts requiring visual continuity.
- **phrase-follow, read-ahead:** full compact phrase becomes visible on the first spoken word; highlight follows measured onsets. Use only after deliberate review of early visible text, suspense/spoilers and task-specific policy. This is a different semantic tradeoff, not a replacement for an exact no-early-word preset. Do not use for projects requiring no early words.
- **landscape-progressive:** still preferred for restrained long-form documentary and proof-led VSL where revealing only spoken words matters.
- **editorial-pop / creator-clean / center-pop-inspired / proof-minimal:** choose the established variant when a single word or lower visual load is appropriate. The exact owner-approved pop preset is separate from generic interpretations.

## Configuration
Set "caption_style": "phrase-follow", "caption_read_ahead": false (default). Group contiguous words using explicitly authored phrase_id (up to six individually timed words); assign the same caption_y to every word in each phrase if repositioning around essential content. Use fewer words if the phrase exceeds two safe lines. No automatic timing. For explicit reviewed read-ahead only set both "caption_read_ahead": true and "caption_read_ahead_review": true. The active highlight never lands before the measured onset. SRT remains speech-locked and Remotion timings remain original; only the opt-in burned ASS treatment reads ahead. Preserve source spelling/caps. Test actual installed font, actual platform overlays, screenshot/proof and character occlusion, sound and near-onset frames. Disable or change placement if a caption hides the important visual.

Use the existing finish_av.py job, not a second renderer. Existing audio, frame clock, peak and decode checks apply. Caption timing uses first frame not earlier than word onset, not guessed syllables; genuine pauses are capped at 600 ms for this mode.

## Evidence and acceptance
Previous reference inspection observed a stable phrase, white outlined type, a moving yellow active word and occasional narrative emphasis in a 39.83-second landscape video. That aesthetic informed this generic treatment; no source frames, protected artwork, audio, fonts, scripts or upstream code were incorporated. Source of the reference workflow: [stickman-video-director](https://github.com/doorlessai/stickman-video-director). Repo source is reference only; not installed.

Run python -m unittest discover -s tests -p test_finish_av.py and python -m unittest discover -s tests -p test_phrase_follow.py. Synthetic fixture tests cover both native ratios, strict/read-ahead, active color advance, no caption before first cue, clearing before close, explicit review, lane invariance and accurate frame clock. No actual narration/real-world legibility or retention claim. Full video qualification requires an original approved pilot against the established reference under identical audio, picture and timing.

## Additional strict variants
- **phrase-clean:** smaller stable progressive white text, no changing accent.
- **phrase-keyword:** stable progressive phrase, selectively accent words marked emphasis=true only after onset. Accent persists until the phrase clears.
Both support native 9:16 and 16:9 and use the same phrase grouping and safe lane rules. Read-ahead is forbidden in these two variants. Run python -m unittest discover -s tests -p test_phrase_variants.py for synthetic encoded pixel/position and semantic checks. See [Caption router](CAPTION-ROUTER.md).
