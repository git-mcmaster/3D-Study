# Primus X · reconstruction brief

## From Elijah

I want Primus X to read as the same ship Yana Vaseva drew. Put the model beside her broadside and the differences are plain. Some structures seem to have been added without a reason I can find in the drawing. Others sit roughly where they belong, but their proportions, connections, or apparent function are wrong.

The surface treatment has been especially frustrating. A painted line can suggest the edge of a gallery from the side, then turn out to be a mark on a wall when the ship rotates. We tried building some of that detail in relief. Too often the result follows the shapes of the brushstrokes and still misses the architecture they describe. I want a gallery to have a floor, an opening, and something carrying the deck above it. The gilding can follow once the structure makes sense.

There’s good work here. I particularly liked the aft armor, and the section viewer lets us examine the ship closely. I want a fresh judgment about what deserves to stay, what should come off, and what needs rebuilding. I’ve dropped the Minecraft project. The ship itself is the entire commission.

## Begin with the drawing

1. Open [Vaseva’s original sheet](assets/art/original.jpg) at full size. The main elevation puts the stern on the left. The smaller labeled cutaway in the upper right helps identify functions. For example, the plasma drive and the warp engine occupy different positions. The augur array and the bridge are labeled separately. An interior compartment label alone leaves its exterior shape open.
2. Open the [revision 27 comparison](review/broadside-and-form.webp). The first three panels register the artist’s elevation, the current model, and its neutral-material mesh at the same scale. The elevation was isolated from the original sheet. The aft-quarter pair uses the same camera and triangles in both panels. The neutral pass removes artwork color, vertex color, and texture cutouts and lights the actual faces. Relief already built into the mesh remains visible.
3. Use the [repaired broadside](assets/art/repaired-broadside.webp) to follow detail across the hull. It is a later working reconstruction. Resolve discrepancies against the artist’s sheet. Earlier concerns included a stretched stern and the gallery course beneath the forward gun platforms.

Start the review under the long gold-edged armor return. The outline is recognizable in broadside. Inside it, the model presents a run of framed grilles and panels. Compare their spacing and depth with the openings and framing in the drawing. This is one concrete place to test whether the problem comes from the shape, the material, or both.

## What I want back first

Show me the two or three discrepancies that most change the identity of the ship. Mark the corresponding places on the original and the model. For each, tell me what the drawing establishes, what the model currently builds, and what you would keep, remove, or reshape. If the side view admits two materially different interpretations, show me what each would look like from the angle that separates them.

Then recommend one section for the first correction and show a simple neutral-material study in context. Match the original broadside camera and add the head-on, stern, or underside view that tests your interpretation. A proposed correction should restore a recognizable outline, explain how the part connects to the hull, and hold together as the camera turns. I welcome a different first priority if the images warrant it.

## Earlier direction to carry forward

| Area | Elijah’s direction and open questions |
|---|---|
| Stern | Three circular exhausts with depth. One large central bell, with a smaller bell on each side set lower. Keep the inward taper, a flanged guard, and the short return into the casing legible from a stern quarter. The three-bell layout is my design direction. The broadside alone cannot establish it. |
| Armor | The aft armor plating was one of the stronger results. Use it as a starting point. Inspect the mounts, return edges, and clearance around the bells before replacing it. |
| Upperworks | Read the bridge deck and its overhang, the square projection adjoining the dome, and the neighboring spire as separate forms. Trace them back to their deck levels. Check the aft gun and dish in the rear view. |
| Bow | The gravity sails should form a crown around the prow, with slender roots. Inspect the head-on view for the enclosure and the side view for rake and spacing. Keep the main assemblies mirrored across port and starboard. |
| Lower hull | The cutaway places the repair deck, assault boat hold and lighter bay, and main cargo hold. Check where the external hull actually opens, projects, or steps down before adding another enclosure. |

## Working source

The [pre-handoff baseline](https://github.com/git-mcmaster/3D-Study/commit/6654db950bc2874f7b6224a07f09d8caaba2497b) reproduces the revision 27 exterior. Its selected configuration is Cathedral breadth, middle beam, early-turn cheeks, beveled stern, shoulder bays, and projecting aft armor. These settings identify the model being critiqued.

- Build and open the viewer using the [README](README.md). Choose **Explore ship → Ship → Whole ship → Broadside · original side**. Section isolation, free orbit, and the exploded view are useful for tracing mounts and overlaps.
- Start in `src/ship-view.js`. `finGetModel(false)` assembles the Ship exterior. `src/studies.js` supplies underlying hull geometry and the renderer. Section names in `src/sections.js` are the reconstruction’s working labels.
- The stern assembly lives in `src/geometry/drives.js`. The bridge and dome are in `bridge.js`. The hull, prow, and sail builders span `hull-and-prow.js`, `ship-and-sails.js`, and `sail-contours.js`, all in that same directory.
- For the painted appearance, inspect `finArtFinish` in `src/geometry/surface-details.js` and `finReliefField` and `finSculptArtwork` in `src/geometry/surface-relief.js`. The current mesh uses both texture sampling and colors baked into vertices. Image-derived displacement can survive a material change.
- To repeat the comparison after an edit, use `finCamera` and `unSoftware` on the Ship mesh. The broadside targets `[960, 275, 0]` at yaw 0°, pitch 0°, with a frame width of 1920 and a 1440 × 480 render. The aft quarter targets `[410, 300, 0]` at yaw −43°, pitch 10°, with a frame width of 1220 and a 900 × 480 render. Both use orthographic scale `sx = 2 / frameWidth` and `sy = sx * width / height`.
- Historical block tools remain in the reproducible viewer. Block scale, palettes, survival planning, schematics, and exports have no role in the design brief. Work from the individual source modules and open the references as images. Keep generated HTML and packed model data on disk when inspecting the project.
