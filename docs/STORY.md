# Direct a sequence

Start with [Borrowed Light](../gallery.html#ember) or [The fit check](../gallery.html#fit). The first is a character film told without words. The second is a service spot in which the vehicle, route and telephone do the explaining. Neither has a narration track. Their planned SRT files describe timing for editors. Do not turn the stage directions into viewer captions.

## Make a new cut in the browser

1. Open [Studio](../index.html#ember). Click the chase shot and turn on Sound. Play until the leap, then scrub back through the take. Switch to the vertical frame and compare the path of the light to the fox’s eyeline.
2. Select a shot in the panel. Set seconds, then **Update shot**. Try 2.6 seconds on the leap, then Undo. Watch how the same arc changes weight. A change affects the shot's internal clock. A real recording will need its own retiming.
3. Choose a shot from the library. **Insert after** copies its JSON into the current timeline. Use Earlier, Later, Duplicate, Remove and Undo to assemble variations. The destination supplies frame rate, seed and global color overrides. A shot keeps its own theme. Inspect continuity when moving a map beat that depends on an earlier camera position.
4. Change wording in JSON, Apply edits, and **Save JSON** before switching. Scene edits keep up to 40 undo steps. Loading or applying a JSON project starts a fresh stack. Play still works without sound. The effect WAV and the preview use the same synthesis. Use the gallery for full-speed MP4 review on slower hardware.
5. Save a variant into films under a new lowercase filename. Run node catalog.cjs to refresh the menu. Render from the JSON at delivery resolution, then inspect the actual encoded file. For square and feed, check the compositions again before release.

### The cut as a set of decisions

| Shot | Seconds | What the audience knows | Where to direct attention |
|---|---:|---|---|
| fall | 0–3 | A light has left the sky | Let the cable establish a diagonal, then break it with a faster, brighter streak. |
| wake | 3–5.6 | Someone saw it | Show a closed eyelid first. Move the ear and change the head angle before the chase. |
| chase | 5.6–9.2 | The fox wants to catch it | Keep travel to the right. Foreground trunks briefly hide the runner. Vary the background speeds. |
| vault | 9.2–11 | They might meet | Clear the forest. Cross the moon at the top of the jump. Put the reflection below the ice line. |
| lost | 11–13.7 | The light is fading | Decay the bounce height and glow. Hold a little empty ground between them. |
| touch | 13.7–17.7 | The fox is being careful | Cut in to the nose. Let the eyes close before contact. Put the sharp transient on contact. |
| rise | 17.7–20.1 | The sky has changed | Reverse the scale of the fox as the light climbs. Reveal the aurora. |
| return | 20.1–25 | The journey left a trace | Draw the second fox as a constellation. Let the audience find the silhouette before cutting. |

The sky animal is an original design. This is a story, with no astronomical claim. The 9-second [cable car](../films/crossing.json) still works as a standalone establishing shot.

## Change the artwork without losing the movement

The frame clock, drawing functions and procedural sound are in [engine.js](../engine.js). Search for the names below. Save your first successful shot as a fixture before making a new rig.

| Direction | Starting point | Change first | Check |
|---|---|---|---|
| Illustrated animal story | alpine, head, tail, running | Draw a different ear and tail silhouette. Keep head coordinates relative to the nose pivot. Update the sky outline too. | Scrub paw contacts, the blink, the exact nose touch and mirrored water. |
| Alpine travel | crossing, crossingPose | Use Compare takes to change one camera or weather variable. | Hanger stays attached at the tangent. Both horizons have a foreground. |
| Graphic advertising | courier, coast, van, wheel | Replace the service emblem, load, destination and question. Change the object that interrupts the route. | First request, real constraint and final decision remain readable on mute. |
| Paper documentary | atlas, flightGeometry | Replace geography, labels and sourced claims together. | Relocate the actual route. Correct place names alone cannot repair wrong geometry. |
| Noir mystery | platform and evidence | Plant a clue visible before its meaning is revealed. | The solution must be discoverable on the first viewing. |
| Mechanism or science | linkage, planet, orbits | Replace mechanism dimensions or the teaching model. | Verify invariants on the exact same clock used by the artwork. |
| Reflective product | [iris.py](../extras/iris.py) | Replace the radial profiles and rest heights. Update the close camera target on the new rim. | Four setups, hard cuts, moving speculars, no hovering contact or unintended clipping. |
| Graphic 3D | [helix.py](../extras/helix.py) with lacquer | Change the view-angle palette in coat and the travelling phase in pose. | Check silhouettes near the largest bank angle. Omit lacquer for the metallic treatment. |

The story modes draw their own colors. The global palette controls the generic diagram and title modes. For a new story mode, register the mode and allowed beat names, validate its JSON, draw through the same frame function and add audio handling. Make time a function of the requested frame. Never advance a mutable particle simulation each time the viewer scrubs.

## Build a series or a long episode

A Canvas project contains up to 120 shots or ten minutes, whichever comes first. Work in chapters so a revision to one drawing can be rendered separately. Start a series folder per episode. Keep the seed, style definitions, recurring character proportions, source IDs and approved pronunciations with it. Give each chapter a one-sentence question and one visible answer.

The chapter compiler (tools/chapters.py) assembles approved local MP4 inputs. No pre-rendered clips are included. Prepare a local recipe, following the compiler's schema, with approved MP4s in assets, and set every title, file and rights entry. Each file needs a matching delivery shape, square pixels, constant rate, SDR BT.709 and at most one mixed soundtrack. Use simple filenames. Render a portrait version from its scene source before building a vertical episode. The compiler refuses to stretch or upscale. Output rates are 24, 25, 30, 50 and 60 fps. Prefer matching rates to avoid cadence conversion.

Each entry can have optional first and stop integers in **output** frames. Stop is exclusive. With fps set to 30, first 15 and stop 75 retain exactly two seconds starting half a second in. Leave out both for the complete clip. The compiler processes one chapter at a time, re-encodes the pictures at CRF 14, pads short audio to length, and encodes a continuous stereo AAC track. Longer audio is trimmed at the picture cut. It preserves hard edits, not arbitrary source metadata or subtitles. Check the joins for clipped words and visible cadence changes.

The output directory contains timeline.json, episode.mp4 and verified.json. Budget scratch disk for intermediate video and uncompressed stereo sound, about 11.5 MB of PCM per minute, plus the final film. No source master is overwritten. A failing verification leaves a partial for diagnosis. Keep a table of dialogue, factual sources, unresolved cuts and chapter names outside the frame.

### One practical eight-minute structure

| Span | Editorial job | Production choice |
|---|---|---|
| 0:00–0:25 | Open a question | Show the fox short once, without explaining it first. |
| 0:25–1:30 | Explain the geography | Separate the valley into sky, cable, cabin, ridge and trees. Change just the near-tree speed. |
| 1:30–3:00 | Show intent | Animate the ear alone, then add the head and eye. Ask which version reads as curiosity. |
| 3:00–4:40 | Explain weight | Plot the leap, reflection and paw contacts. Compare two airtimes against the same moon. |
| 4:40–6:05 | Make the cut legible | Remove the tree occlusion and restore it. Compare the horizontal and vertical staging side by side. |
| 6:05–7:20 | Demonstrate sound | Alternate silent, effects only and a cleared narration mix. Retain the pause before contact. |
| 7:20–8:00 | Resolve the question | Reveal the constellation geometry and give one reproducible challenge for the next episode. |

This last table is an editorial template. Render and verify your own chapters using [verification instructions](RENDER.md).
