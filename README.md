# Primus X

A 3D reconstruction of the voidship drawn by Yana Vaseva. The current task is to correct the ship’s silhouette, architecture, and functional relationships from the original artwork. Minecraft planning has been retired.

**Start with [Elijah’s brief for Claude](CLAUDE.md).** It contains the critique, earlier design calls, relevant source files, and the first review Elijah wants. The [visual comparison](review/broadside-and-form.webp) shows the original elevation beside revision 27 in rendered and neutral materials, plus a matched aft-quarter detail.

## Run the current model

Build with Python 3.9 or later, then serve the result from the repository root.

```sh
python3 tools/build.py
python3 -m http.server 8000 --directory dist
```

Open [the local viewer](http://localhost:8000/), select **Explore ship**, and use **Ship** mode. Choose **Whole ship** and **Broadside · original side** for the source angle. The [stern assembly](http://localhost:8000/#thrusters-astern) and [crown head-on](http://localhost:8000/#crown-head-on) also have direct local views. To create a single offline viewer, run `python3 tools/build.py --standalone Primus-X.html`.

## Project files

| Path | Contents |
|---|---|
| `assets/art/original.jpg` | The artist’s full sheet, including the labeled cutaway |
| `assets/art/repaired-broadside.webp` | The repaired working elevation |
| `src/geometry/` | Editable hull, drives, bridge, sails, and surface generation |
| `src/ship-view.js` | Assembly of the current Ship model |
| `assets/model/` | Packed inputs used to reproduce the viewer |
| `review/` | Visual evidence for the design review |

The historical block modes render an earlier mesh. The comparison and the brief use the Ship exterior. The [revision 27 baseline](https://github.com/git-mcmaster/3D-Study/commit/6654db950bc2874f7b6224a07f09d8caaba2497b) is available for comparison.

[Original artwork by Yana Vaseva](https://yanavaseva.artstation.com/projects/qmZL2)
