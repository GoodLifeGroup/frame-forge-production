# Shot guide

The unit of editing is a shot. The unit of execution is an integer frame. Each shot owns an inclusive start and exclusive end. Round seconds × fps per shot. A six-second shot at 30 fps owns 180 frames, numbered 0 through 179. Use 24, 25, 30, 50 or 60 fps. A project supports 1 to 120 shots, 1 to 60 seconds each, and up to 10 minutes total. Split long videos into reels.

## Story shots

The shared renderer keeps the series, cut count and timeline bar out of every export. The tag is production metadata except for atlas, where it prints on the map as an editorial label. Do not put a generic disclaimer in titles or notes. Only include context essential to the meaning of the shot. See [Direct a sequence](STORY.md).

* **alpine** uses beat equal to fall, wake, chase, vault, lost, touch, rise or return. The title and note describe the action for the editor. There is no baked text. Change head shape, eye direction, sparks and choreography inside alpine.
* **courier** uses drive, route, time, brake, call or park. Use short titles, one or two lines. The brake beat displays only the first line. Park also displays its note. Change the clock and receiver stamps in courier. Validate every title on your actual output.
* Both modes have a procedural sound design tied to the beat. Any enabled fx value triggers that design. Choose none to silence it.

## Fields

Use name, series, fps, theme, seed and shots. For exact brand colors supply colors as five six-digit hex strings in this order — background, headline, accent, secondary copy, card surface. A global colors array overrides per-shot themes. Check contrast again, especially for selected tiles. Built-in themes are eclipse, carbon, iris, press and pine.

Every shot takes mode, sec, tag, title (one to three strings) and note. Optional fields are theme, voice, fx and the mode-specific keys below. Voice is planned text only. FX choices are tick, brush, thud and none. There is no persistent audio bed. Keep headlines under about 16 letters per line, tags under 24 characters and notes under 75 characters. These short limits improve readability even when the parser accepts more.

| Mode | What to show | Control or reason |
|---|---|---|
| planet | Ringed sphere with rear and front arcs, banding, limb shadow, drifting satellites | Slow reveal, fixed seed. Stylized illustration. |
| debris | Layered ice fragments with depth-dependent parallax | Use a cut from the wide view to reveal structure. |
| orbits | Seven tracers with angular speed proportional to radius raised to −1.5 | Circular-orbit teaching model. Hold at least 4 s to see the inner lap. |
| lens | A machined dial, engraved ticks, radial blades, tinted glass and reflections | Mechanical concept insert. Change the blade count and finish in art(). |
| wave | A family of moving, phase-shifted curves | A metaphor for a signal. It is not a measured waveform. |
| race | Linear, smoothstep and quartic-out timing over 2.4 s | Keep at least 2.5 s. Demonstrates deterministic easing. |
| bars | Two to four pairs such as [["A",4],["B",8]] in rows | Nonnegative numbers. Common zero and within-shot maximum. Include units in tag. |
| tiles | Two to four label and detail pairs in rows | Use select as a zero-based index to emphasize one row. |
| type | A large word with ghost copies | Supply word, preferably two to five characters. |
| poster | One approved still in its original proportions | file is a local basename like hero.png. No URLs, paths or automatic fetching. |

Do not compare bar lengths between shots with different maximum values. The labelled numbers are the evidence. For direct comparisons use one shot with a common scale.

## Add a mode

1. Add a short stable key to modes in engine.js. Validate the new data in compile(). Preserve the pure frame clock. In art() add a branch before the final poster case.
2. The stage origin is its centre. Its virtual dimensions are 1000 × 1000. Keep essential shapes within ±440. Use the supplied painter's rect, line, dot, oval, text, radial and linear helpers. A single scene should own the viewer's attention. Save and restore transforms.
3. t is local seconds, u is local progress in [0,1), clock is total seconds. A cut does not reset clock. Use seeded random values evaluated in the same order per frame. Do not use wall time, network calls, timers or random asset loads inside art().
4. For a loop evaluate the phase as 2π × frame / frameCount. Exclude the duplicated endpoint. For physical motion derive geometry, depth and contact from the model. A camera move should make the subject clearer.
5. Add a tiny JSON fixture and include portrait, square, feed and landscape checks. If the scene uses new Canvas operations, extend the test adapter and render actual frames locally. Rebuild the catalog.

## Framing

Wide uses side-by-side composition. Portrait, square and feed stack type and illustration. Guides are approximate review marks, excluded from exports. Inspect using the destination platform's current UI and leave space for overlays and captions. Body wrapping uses spaces. Test languages without spaces, right-to-left scripts, emoji and any custom font manually.

## Version 2 additions

* ledger and vault are additional themes. The atlas artwork has a fixed paper palette and serif / mono font stacks. A global display font or project colors will not replace these. Atlas keeps tags and notes on paper. See [workflow](WORKFLOW.md) for the actual timing.
* atlas accepts one or two title lines, note up to 78 characters, word up to eight, camera [longitude, latitude, zoom] near the Channel and via [0,1] fractions of its path. Prefer an ascending range. The region is geographically bounded. flightGeometry in engine.js uses smoothstep and interpolates log zoom for 22 frames on twos. Fast travel and plane progress have independent clocks. The collision test covers the included courses. Revalidate custom values.
* platform stages the illustrated station. Use stage equal to found to reveal the bag. evidence displays the corresponding board. Use stage equal to solve to complete the link. Numeric labels are tied to the story in night(). The set is a layered drawing.
* voiceLeadFrames is optional on the project, zero to one second of integer frames. Only the CLI WAV mix uses it. The timing tool writes four.

**linkage** draws an ideal slider-crank. Use stage equal to stroke to show the travel dimension or trace to plot the last three seconds. See [the derivation and shot plan](STUDY.md).

## Dispatch desk

Open [the previous paper exercise](../examples/dispatch-study.json). The dispatch mode uses physical props and the surrounding film typography. Panel names and row counts are checked by compile. Keep the light ticket stock against a dark background. The ticket identifiers and check marks convey a job review only.

| panel | rows | additional fields | use |
|---|---:|---|---|
| queue | 3 | none | Three job tickets, with a label and detail on each |
| ticket | 2 | code | Two short facts circled in sequence |
| week | 5 | code | Day and slot status, animated in order |
| hold | 2 | code, word | Stamp lands after 1.26 seconds. Use a short word and more than two seconds. |
| check | 3 | none | Numbered prompts and explanations |

To change the offer, change the rows, title and note in the JSON. For different paper, ink or stamp movement edit dispatch in engine.js. The timeline uses independent shot lengths. Review new text at the opening, at the stamp contact and at the end. A custom font can change line breaks. Rerun the frame checks after editing.

## Post

The illustrated courier mode uses eight beat names, a hull enamel colour and optional chart control points. See [the complete frame map](OCEAN.md) for both compositions and [the source](../films/mail.json) for a working route. Author poses in the scene drawing. Shot notes live outside the picture.
