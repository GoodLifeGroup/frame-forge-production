# Local finishing recipes

Run from the extracted folder. Use a new output name on each pass. Inspect files before execution. No external generation service is involved.

## Browser export to MP4

The studio builds Motion JPEG frames and PCM at 48 kHz in a RIFF AVI, in order, without capturing the screen. Run this conversion with your actual downloaded filename. Use even dimensions and inspect the resulting color on the destination display.

~~~sh
ffmpeg -n -i film-wide.avi -c:v libx264 -crf 17 -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -movflags +faststart wide.mp4
ffprobe -v error -show_streams -show_format wide.mp4
ffmpeg -v error -xerror -i wide.mp4 -f null -
ffmpeg -hide_banner -nostats -i wide.mp4 -vn -af ebur128=peak=true -f null -
~~~

For editable, high-resolution output, render the original JSON through render.cjs. Avoid scaling up a proof.

## 3D without video generation services

The extra helix.py is an original Blender scene. It constructs 33 hollow machined plates from vertices and faces, animates their twist with a traveling phase, uses a four-light studio, and moves an orthographic camera on a loop. It needs no textures, models or UI interaction. Both Helix and Iris were tested under Blender 4.3.2 with Cycles. See [native render guidance](RENDER.md) for the 1080p examples and the checked encoder. Use the lacquer flag for a graphic finish. The commands below make the metallic alternative. Start with four 50% proof PNGs. The full 120-frame CPU render can be slow.

~~~sh
blender --background --factory-startup --python-exit-code 1 --python extras/helix.py -- proof
blender --background --factory-startup --python-exit-code 1 --python extras/helix.py -- film
ffmpeg -n -framerate 24 -start_number 0 -i out/helix-wide-film/frame-%04d.png -frames:v 120 -c:v libx264 -crf 16 -pix_fmt yuv420p -movflags +faststart helix.mp4
~~~

Add tall after proof or film and change wide to tall in the image path. Inspect shadows, metallic reflections, edges, loop closure, and sample noise. At 24 fps the sequence is five seconds. A completed PNG is skipped on resume. Move the old output directory first when changing the script, Blender build, camera or colors. The simple end-marker check cannot guarantee complete PNG integrity. Use a local image viewer to inspect the proof frames. Full-frame procedural 3D is separate from the studio timeline. Use a PNG as a poster if desired.

## Narration, captions and quality

- Optional speech comes from a cleared local WAV, beginning at zero. In the CLI, include pauses and align the JSON to the take. Recheck mixed timing and peak. The browser AVI always uses effects only.
- For an offline transcript draft, use the official whisper.cpp project and a locally available model. Follow the project's installation and rights instructions. One common workflow is shown below. Verify tool options against your chosen release. Correct all words and meaningful effects manually.
- Optional local speech synthesis requires checking each voice model separately. This kit provides no voice, imitation or music. For the cleanest result, record your own performance.

~~~sh
ffmpeg -n -i assets/read.wav -ar 16000 -ac 1 -c:a pcm_s16le speech16.wav
whisper-cli -m models/ggml-base.en.bin -f speech16.wav -osrt
ffmpeg -n -i film.mp4 -i corrected.srt -map 0:v -map 0:a? -map 1:s -c:v copy -c:a copy -c:s mov_text -movflags +faststart subtitled.mp4
~~~

Quote wildcard arguments where your shell requires it. MP4 timed text may be lost on upload. Provide corrected sidecars as well. Check the resulting file in a player and on the destination platform.


For the additional keyed mechanism, optional local draft word timing and approved footage cut see [WORKFLOW.md](WORKFLOW.md).
