# Primus X · 3D ship study

An interactive reconstruction of Yana Vaseva’s *Void ship* broadside, with a Minecraft build study and schematic export. The Ship view uses the revision-27 exterior. Blocks, Layers, the schematic, and the materials list use the earlier Minecraft geometry.

## Run locally

Build with Python 3.9 or later, then serve the static files.

```sh
python3 tools/build.py
python3 -m http.server 8000 --directory dist
```

Open <http://localhost:8000/> in a browser. To make one file that opens offline, run `python3 tools/build.py --standalone Primus-X.html`.

## Source and artwork

Edit the reconstruction in `src/geometry/`. The stern engine bank is in `drives.js`. The camera, section controls, alternate hull studies and Minecraft tools are in `src/`. Rebuild after editing.

`assets/art/` holds the original sheet, repaired broadside and two small static view sheets. Detail comparisons crop those shared references. Losslessly packed model inputs live in `assets/model/`. The viewer requests the saved survival block volume when it is needed. Generated builds are excluded from Git.

[Original artwork by Yana Vaseva](https://yanavaseva.artstation.com/projects/qmZL2)
