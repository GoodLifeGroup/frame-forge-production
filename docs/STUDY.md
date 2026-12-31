# First production study

## Learn from the picture

1. Open inspect.html. Use a video you control, under ten minutes, that your browser can seek. MP4 with H.264 is a practical starting point. The inspection tool uses a browser decoder, local object URL and canvas. No uploads. Choose a trusted local file. Select **Scan**. Use 2 samples per second for a rough pass, 6 for default or 12 for brisk cuts.
2. The detector reduces samples to 48 × 27 luma values and measures the mean absolute per-pixel change divided by 255. It picks local peaks at or above the threshold. Stronger changes win within 0.45 seconds. There is no model or audio analysis. The default is 3% for sparse graphics. Increase it for handheld material and camera movement. Similar-looking cuts, motion, flashes, fades, rotation, exposure and compression can mislead it. Very short shots need manual attention.
3. Review the candidate times. A detection is the first changed **sample**, so the actual cut may be earlier. At six samples per second each sample spans roughly 167 ms. Step through the source in an editor before finalizing. Adjust the threshold and press Suggest cuts to replace proposals. Or type seconds separated by commas, add playhead positions and choose Rebuild sheet. Leave the field empty for one shot.
4. Each proof page covers up to 12 shots, sampled at their midpoint. Inspect the source before and after every cut. Notes persist across pages. Save the review before rescanning or changing boundaries, which can invalidate notes. Select Sheet PNG on each page. Use VIDEO.md for human-readable observations and Review JSON for scores and raw timings. This is an original Markdown layout. No compatibility with third-party VIDEO.md parsers is claimed.
5. Draft edit list exports at 30 fps with picture-only audio policy and unapproved rights. It is limited to 32 intervals. For more shots, choose a smaller study. Use a local basename allowed by tools/assemble.cjs. Verify first and stop on the output clock. Mark approval only for genuinely cleared footage. See [assembly directions](WORKFLOW.md). If only studying a reference, leave the media out of the project.

## Make an original technical short

Use films/linkage.json. The question is why a steadily rotating wheel can produce a back-and-forth movement that pauses at both ends. Inspect the three beats in order, first at normal speed, then frame by frame.

| Beat | Frames | Evidence in the picture |
|---|---|---|
| Two motions | 0–134 | The crank pin travels around the wheel and the piston pin stays on one horizontal line. |
| Travel | 135–269 | The distance between the extremes is twice the 142-unit crank radius. |
| Reversal | 270–449 | The scrolling position trace flattens twice per revolution. A flatter trace means lower speed. |

The ideal slider-crank uses a 405-unit rigid rod. If the crank pin is at (x, y), the right pin is at (x + √(405² − y²), 0). The positive root keeps the slider on the right. Speed comes from the derivative of that position. The reference is kinematics only. No dimensions, friction, inertia or performance are asserted for a commercial mechanism.

Test the hardest frame before rendering a long sequence. Change the subject colors through the project palette. Mechanical materials and bearing dimensions are in linkage() in engine.js. The time axis is shared between shots. Keep the trace and drawing on the same function. If changing the radius or rod, also adjust rails, limits, labels and tests. Review for contact and compare both endpoints.

## First reusable advertising test

Start with templates/proof.json. Replace the invented dimmer with an actual authorized product. Use one demonstrable difference and keep evidence in view.

| Element | Cut A | Cut B |
|---|---|---|
| Opening question | Can you find the control in the dark? | Which control changes the light? |
| Picture | Same close view in both | Same close view in both |
| Proof | One uninterrupted, approved demonstration | Same demonstration and timing |
| End | Show how to try it | Same action |

The sample drawing is an illustration. Never present it as a working product test. A version using real footage needs that evidence and the right to distribute it. Keep the rest fixed. Compare how many eligible viewers reach the proof frame and whether the opening is understood. Track predeclared traffic sources and review periods. Keep the weaker cut as a comparison. More guidance is in VIDEO-SEO.md.

## Selected influences

Qualify external approaches by license, provenance and a small controlled proof; do not copy their assets or implementation.
