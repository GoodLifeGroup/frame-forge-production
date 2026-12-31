# Produce a local master

Preview the extracted folder in a desktop browser first. Playback depends on the device. For delivery, render every frame offline. Keep projects, sources and validation logs. Leave the out directory out of Git.

## Illustrated story

Run in the repository root. Use Node 20 or newer with npm, a system font, and FFmpeg plus ffprobe with libx264, AAC and ebur128 available. Dependency installation needs a package source or a populated local cache. Review package-lock.json. Native optional binaries must match the machine.

~~~sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run demo
npm run wide
npm run short
~~~

Each render prints a new output folder containing film.mp4 and expected.json. Use **node verify.cjs "out/ACTUAL-DIRECTORY"** on each folder, substituting the printed location. The last two scripts draw at 1.5× each dimension, then downsample to 1920×1080 and 1080×1920. The vertical layout is redrawn. The draft tests motion and timing. A fast browser preview can skip frames on a busy system.

For an older film run **node render.cjs films/ember.json tall hd --ss=1.5** or change the project and format.

See [chapter instructions](STORY.md) for your own films. The gallery is source-only and creates previews locally. No rendered media is bundled.

## Style Lab

```sh
node stylelab/render.cjs render examples/styles/paper-collage.json draft
```

## Blender (optional)

Original scene scripts generate geometry locally. If Blender is installed, use:

```sh
blender -b --factory-startup --python-exit-code 1 -P extras/postboat.py -- proof
blender -b --factory-startup --python-exit-code 1 -P extras/postboat.py -- film
```

Inspect the generated scene and frames. No saved .blend or MP4 is bundled. See [scene direction](../skills/scene-direction/SKILL.md).

## Verification

Run `python3 tools/preflight.py` for core, style, audio planning and release integrity checks. Optional renderer-specific tests: `npm run raster` and `npm run exports`. Verify and watch the exact encoded deliverable, including speech, captions and cuts. Technical passes do not equal creative acceptance.
