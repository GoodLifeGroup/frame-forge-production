# Direct an illustrated short

[Play wide](../gallery.html#mail) · [Play tall](../gallery.html#mail-short) · [Edit](../index.html#mail)

The courier carries one envelope. The viewer can see where it came from and guess who will open it. The last burst of spray resolves the letter’s heart-shaped seal. This story needs neither captions nor a narrator to work. A voice is optional.

## Read the action

Frames are zero-based and inclusive. The route and islands are imaginary. Every time below is a picture cut at 30 fps.

| Frames | Beat | Direct the eye | Check the cut |
|---|---|---|---|
| 0–74 | harbour | The periscope and round lens turn machinery into a character. Let the envelope clear the swell. | Can you find the seal on a phone? |
| 75–155 | chart | Carry that seal across the engraved route. Use the curve to predict the dive. | Keep departure and destination distinct. |
| 156–230 | dive | Turn the horizon into layers of light. Pitch the hull, then let the beam find open water. | Keep the foreground kelp clear of the lens. |
| 231–332 | bloom | Let one large jellyfish drift slowly while a fast school changes direction. | Take out a fish if the lamp gets lost. |
| 333–416 | eye | Brake before the sleeping giant. Give the knocks and answering blink different weights. | Hide the full body for one more cut. |
| 417–512 | deliver | Watch the seal leave the hull. The eye follows the letter. | The old attachment must be empty after release. |
| 513–593 | reveal | Pull back to read the scale difference. The silhouette finally explains the eye. | Check the gap between whale and courier in portrait. |
| 594–719 | reply | Bring back the lighthouse and the warm sky. Let a heart answer the seal. | Watch through the last sample. Leave room above the spray. |

## Author another route

1. Save [the project](../films/mail.json) under a fresh name. A shot with mode **post** takes a beat from the table. Its title, note and tag describe the cut outside the picture. The same beat draws different compositions for a tall or a wide canvas. Change **sec** in whole frames divided by 30.
2. For a different paint job add **"hull": "#c53835"** to each shot. This changes the primary enamel and seal. Preserve the established highlight and shadow relationship. Check continuity on both sides of the chart.
3. The chart accepts four normalized coordinate pairs, from .12 through .88 on both axes. The first and last points set the endpoints. The middle two pull the curve toward themselves. For an S bend, try **"route": [[0.18,0.38],[0.39,0.79],[0.53,0.18],[0.80,0.58]]**. Check both crops. The map is a stage for the story. A real voyage needs sourced coordinates and documented projection.
4. For a genuinely new story, change what travels, what gets in the way and what the reply means. In [engine.js](../engine.js) search for the post scene's hull declaration and its beat branches. Replace the passenger shape at both scales. Add a new beat to the validator and renderer together. A title edit alone will leave the action unchanged.
5. Import JSON in the studio and export a new sheet. Test the frame before and after each cut and the middle of each gesture. Review without sound first. Then check the action sounds. See [the renderer](RENDER.md) and [word cues](WORKBENCH.md).

### Try a sequel

A seed in a glass bottle replaces the envelope. A reef appears to have no room for it. When the courier switches off the lamp, a small anemone opens to reveal exactly one empty spot. End on that spot after a new shoot has grown. Reuse the red hull, preserve the letter’s diagonal path for the floating seed, redraw the reef and replace the reply with a slow unfurl. Test whether the audience recognizes the empty spot before the courier does.

## Move into 3D

Porthole is a separate four-second prop study. Its single camera move establishes the silhouette, then shows how the fittings sit in depth. The outer envelope, large lens and propeller make it recognizable from the drawing. The [scene builder](../extras/postboat.py) constructs all geometry locally. Do not loop the continuous camera move as though its endpoints match. For a cut to the illustration, match the circular lens and the direction of the nose.
