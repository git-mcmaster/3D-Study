# Primus X · 3D ship study

An interactive 3D reconstruction of Primus X from Yana Vaseva’s [Void ship](https://yanavaseva.artstation.com/projects/qmZL2) broadside, with a Minecraft build study and schematic export.

## Run locally

From the repository root, serve the `dist` directory with any static web server. For example, with Python 3:

```sh
python3 -m http.server 8000 --directory dist
```

Open <http://localhost:8000/> in a browser. No packages, build step, backend, or API keys are required.

## Edit the viewer

- `dist/index.html` contains the viewer, model geometry, styles, sources, and embedded model and build data.
- The images alongside it are used by the visual comparisons.
- **Ship** shows the current 3D reconstruction, including section isolation, hover labels, the surface audit, and the exploded view.
- **Blocks** and **Layers** use the earlier geometry prepared for the Minecraft plan. Schematic and materials exports are available from the build panel.

This is Revision 27 of the viewer. Artwork attribution and reference links appear in the viewer’s study sections.
