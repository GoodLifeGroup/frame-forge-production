# Direct a controlled comparison

Open [takes.html](../takes.html). The left take stays fixed. On the right, light switches between cool twilight and a warm sunset. Try weather, wind and camera individually. The seed fixes houses, mountain ridges and flake positions at each time. Wind affects both snowfall and the hanging cabin. Camera changes tracking and push together. This is a stylized illustration with parallax and a pivot, not a dynamics simulation. The nine-second shot is intentionally silent.

**Try a real decision.** In portrait, step to the final sample at f269. Compare the leading lamp with the right edge. Switch to wide and inspect how far the background travels. During the first half, see whether the cable crosses a window or the treeline hides a passenger. Keep the take with the clearest arrival, and note the weakest frame even if both pass. Try f0, f67, f135, f202 and f269. Play between samples to catch transient overlaps.

1. Start with **Identical**. Confirm you can seek both ends and match the same cabins and stars. Select **Light** and save the proof PNG. Each row has two frames with labels, times and a shared format.
2. Pick a decision and write what to change at which frame. Download the review before changing either input. A review carries both exact JSON projects, samples, mode, format, current frames and notes. Use **Restore review** to inspect it later. The [worked example](../examples/crossing-review.json) contains a camera comparison.
3. Save B as JSON. Open [index.html](../index.html) and load that file to edit or render. Repeat with this file as A to test a second variable. To build all sixteen combinations locally, run `node tools/take-grid.cjs` in an extracted clean copy. It writes projects into a new folder under out, refuses to overwrite it, and never invokes a renderer or network service.
4. For a comparison between different edits, load A first and B second. **Elapsed time** samples B at the last frame starting on or before each A timestamp until either take ends. **Relative progress** pairs the first and last frames of both edits with linear interpolation and nearest-frame rounding between. This second mode deliberately changes apparent playback speed. It is unsuitable for judging lip sync.
5. For a reviewed project saved at the repository root, run `node render.cjs take-B.json wide draft`. Check the actual playback and frame count before committing. Delete unneeded test exports from your own working copy. Keep the two JSON files and the decision with the final master.

Only the crossing scene supports the four named changes. A custom upload uses full Frame Forge JSON with a 1 MB limit per project. Projects with external poster assets belong in the main studio. Reviews are limited to 6 MB. Notes and imported private content stay in your files. Inspect them before sharing. A proof sheet can contain private imagery. No internet connection is required for comparison.

## Editing the drawing

Edit `crossingPose` and `crossing` in engine.js. Express displacement in stage coordinates before the camera transform. Track motion and pendulum swing use distinct inputs. If you alter the track curve, update both the drawn cable and hanger formula together. Keep the foreground clear at frame extremes. A change to variables consumed by a random stream can unexpectedly move all later objects, so keep each layer's stream independent.

## Estimating a larger Blender render

Choose one easy, one typical and one expensive frame at the proposed resolution and samples. Separate scene load from render time. Multiply each timing by the expected count of frames of that class and add setup costs. Record peak memory and bytes per image. Test a short run and a restart in a new output directory before budgeting the entire sequence. The original scripts in extras are separate from the Canvas renderer. See [Blender proof](../skills/blender-proof/SKILL.md).