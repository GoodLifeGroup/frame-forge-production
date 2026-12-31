# From a brief to a portable release

## The reference project

Keep a pristine archive. Open index.html, play One seat over the Channel and scrub to the cargo reveal. Choose the target ratio before editing. **Open JSON** loads a project in films/ or templates/. **Apply edits** rebuilds the shot list. **Save JSON** writes a new file. Switching projects loses unsaved changes. Check Sound to preview the effects.

| Frames at 30 fps, inclusive | Camera purpose | Readable action |
|---|---|---|
| 0–134 | Establish the Channel | One passenger, dated opening |
| 135–254 | Favour the London endpoint | Take off after the departure card |
| 255–389 | Widen toward mid-route | Identify the reporter |
| 390–539 | Cross the water | Name the cargo |
| 540–659 | Favour Le Bourget | Reach the arrival pin |
| 660–824 | Pull back | Contrast an earlier flight with the daily timetable |

Use **12-frame sheet** to sample timing before rendering. For six shots the sheet pairs early and settled poses. Other projects sample the full timeline uniformly. The **Frame review** panel saves an exact project snapshot and notes with normalized positions. Pause, click the problem in the picture, type the correction and log it. Save review JSON before closing the tab. A point of (0.5, 0.5) is the centre. Use the matching entry in projects[version] for any repair. Save images or fonts separately. Keep review exports private if they contain unreleased copy.

## Fit a real voice

Run the four-word test without any install.

~~~sh
node tools/desk.cjs examples/clock/project.json - examples/clock/words.json
~~~

At 30 fps the second “Go” arrives on frame 58. Shot two begins at 52. The sequence ends before 127. The raw WAV should begin at local time zero, without manually adding the four-frame lead. The encoded CLI voice gets the lead once. No voice recording accompanies the test. Compare the output with examples/clock. For a real project, transcribe offline, proofread and supply word-level times in seconds. Use the same spelling and word boundaries, including hyphens, across narration fields and timed words.

~~~sh
node tools/desk.cjs films/channel.json tools/publication.json private/words.json
node render.cjs out/desk-ABC123/retimed.json wide hd --voice=assets/read.wav
~~~

Replace the example directory name with the printed one. The engine enforces a minimum second per shot and 2.5 seconds for a race. Combine close beats or trim pauses at the source. A long recording with a trailing silence beyond the last word plus 1.3 seconds must be trimmed or the final hold extended. planned.srt uses shot boundaries. aligned.srt uses word times, grouping by shot, silence, length and duration. Both need human review. Record sound permissions, listen for clipped consonants and leave room for final captions.

## Assemble existing local footage

The separate assembly command makes a silent picture cut. It omits **all** source audio. It accepts up to 32 approved square-pixel clips, normalizes fps, fits or crops to one ratio and makes hard cuts. Source frame numbers refer to the normalized rate, starting at zero. Use stop as the first excluded frame. Keep lip sync or recorded dialogue in your primary editor.

~~~sh
node tools/assemble.cjs examples/assembly.json
~~~

The dry run needs only Node. Its three intervals total 295 frames. To reproduce it with real images, render films/channel.json wide hd with render.cjs, then put a copy of that specific film.mp4 in assets/channel.mp4. The fixture authorizes that demo only. For another source, update the evidence, permission, reason, fit and timing. Set approved only after review.

~~~sh
node tools/assemble.cjs examples/assembly.json --render
~~~

FFmpeg writes a new out/assembly-* folder. Review plan.json, probe.json and picture-only.mp4. A mismatch leaves the partial file unapproved. Inspect both frames on either side of each cut. Use contain to preserve edges with bars or cover to crop from the centre. A wrong crop needs a reframed source. Finish with separately cleared sound and accurate captions after the picture is locked.

## Real 3D with Blender

~~~sh
blender --background --factory-startup --python-exit-code 1 --python extras/iris.py -- proof save
blender --background --factory-startup --python-exit-code 1 --python extras/iris.py -- proof tall
blender --background --factory-startup --python-exit-code 1 --python extras/iris.py -- film save
~~~

Iris models an invented control with eight parts and keyed camera animation. Check the eight proof frames, part clearance, glass-like highlight, seam and tall crop before a 144-frame run. A numbered PNG sequence, timings and optionally the editable .blend go to a fresh folder. Select the Iris 07 scene if needed. Encode from the film folder with FFmpeg.

~~~sh
ffmpeg -n -framerate 24 -start_number 0 -i frame-%04d.png -frames:v 144 -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart iris.mp4
~~~

Audition at the target size. Scale back optional fine detail if there is shimmer. Re-render the same checkpoints and compare. For the Helix variant and other encoding recipes see [FINISH.md](FINISH.md).

## Optional offline timing draft

If [faster-whisper](https://github.com/SYSTRAN/faster-whisper) and a complete, authorized CTranslate2 model are already available, run **python extras/words.py assets/read.wav models/whisper private/words.json**. The helper requires a local model directory and tokenizer, sets offline mode and does not install dependencies. It is optional. Check output against the WAV. Resolve zero-length or overlapping tokens and any merged punctuation. An alternative with a local FFmpeg build is to log quiet intervals.

~~~sh
ffmpeg -hide_banner -i assets/read.wav -af silencedetect=noise=-35dB:d=0.15 -f null -
~~~

Use the gaps to locate likely pauses, then place word boundaries by listening and inspecting the waveform. Silence detection alone cannot tell which word was spoken. No speech or music service is required.
