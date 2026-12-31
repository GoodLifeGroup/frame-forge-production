---
name: paper-atlas
description: Build a continuous editorial map and check labels, claims and motion in four layouts.
---

# paper atlas

Start with films/channel.json for Hounslow to Le Bourget. Use templates/postcard.json for the short cut. A camera triple means centre longitude, latitude, zoom. A via pair means start and end on one quadratic path. Set the next start equal to the previous end.

1. Make a source table with each claim, primary record, what it supports, and what to leave out. Record the map data license and whether pins are exact. Tie one visible action to a word that matters.
2. Work in one coordinate system. Keep land, route and endpoint markers in map space. Offset labels in screen pixels. Pick the first held frame before adding motion. Pair a broad composition with one close geographic question.
3. Use a maximum of two headline lines, one fact and a short cut-paper word. Keep each visible until its own shot ends. Hold the title through a silent read. Reserve the bottom for any separately enabled captions.
4. For a new location replace coastVertices, the two ports, names, projection reference latitude, bounds, camera scale and tests in engine.js and tools/check-v2.cjs. Extend polygon closures beyond view. Plot actual data. Never reuse Channel geometry under a different name.
5. Run npm test. Review a 12-frame sheet in each ratio, the first and last frame around each cut and the most extreme zoom. Check for false shores, crop, shimmer and note collisions.

Return project, script, per-claim references, coordinates with uncertainty, checkpoint sheets and a render. Identify diagrams as illustrations.
