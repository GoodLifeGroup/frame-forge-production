---
name: word-conform
description: Turn a checked transcript and time-aligned recording into frame-level cuts and caption drafts.
---

# word conform

Use the owner's exact transcript, WAV and an ordered array of word, start and end in seconds since the WAV starts. Keep display punctuation with its token. Preserve the language and number spellings. Skip retiming when audio is absent.

1. Put a voice field on each shot. Use one breath or idea per shot. Split long sections and allow enough time to read short ones.
2. Run node tools/desk.cjs films/channel.json tools/publication.json private/words.json with your actual paths. Each word must match in sequence. Fix a mismatch at the first divergent token. Never throw words away to make a test pass.
3. Read word-frames.json. Select a token by its occurrence n. Its frame already includes four frames of silence. Add an effect relative to this frame only once. The next shot normally starts six frames before its first word. The first stays at zero. Hold 1.3 seconds after the last word.
4. Open retimed.json in the studio, then render it with --voice=assets/read.wav. Check audio and picture on the first plosive, middle stress and final word. For the browser preview, speech is absent.
5. Read aligned.srt against the recording. Rebreak at grammatical boundaries, allow time to read, identify speakers and meaningful effects. Compare wording and punctuation with the approved script.

Return audio use permissions, aligned cues, the corrected sidecar, the retimed project and three measured sync offsets. Keep private voice files out of published source.

For a phrase-based edit, use [the timing exercise](../../docs/WORKBENCH.md) and [the anchor compiler](../../tools/align.cjs). Verify the repeated-word occurrence and delay in report.json. For a draft without a recording, leave any rehearsal times labeled synthetic. Render real voice only from a reviewed local source.
