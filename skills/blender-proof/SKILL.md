---
name: blender-proof
description: Prepare low-cost Blender tests and estimate the full sequence before committing to a render.
---

# blender proof

Use extras/iris.py for an exploded object with keyed parts, or extras/helix.py for a machined spiral. Run from the root in background mode, using the proof argument. Inspect code before execution.

1. Choose an establishing silhouette, one detail and the widest position. Lock axis, origin, units and camera target. Write how the viewer will tell whether the movement succeeded.
2. Render selected proof frames first. On Iris, compare 0, 35, 72, 112 and 143. Inspect the seam, closest approach of rings, specular clipping, crop and noise. Preserve the original scene and the corrected version separately.
3. Benchmark three representative full-quality frames with the intended device and resolution before extrapolating. Multiply median seconds by remaining frames for a midpoint and max seconds by remaining frames for a cautious estimate. Reserve additional time for compositing, encoding and one repair. Disk estimate uses the largest observed PNG times the frame count plus space for the final movie.
4. If slow, shorten a low-information hold or simplify unseen geometry first. Change one variable and rerender the same benchmark. Compare at full size.
5. Render numbered frames, then encode once. Preserve the script, optional keyed scene, tool version, proof sheet, timing samples and exact command. Test the loop across the seam three times.

Do not claim a visual test on the basis of Python syntax or file existence.
