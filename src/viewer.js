'use strict';

async function startViewer() {
  shipAssets.prepareDocument();
  const modelData = {};
  await Promise.all([
    'prow-height', 'minecraft-texture', 'detail-rgb', 'lion-paint',
    'drive-brass', 'drive-well', 'drive-tooth'
  ].map(async name => {
    modelData[name] = new Uint8Array(await shipAssets.modelBuffer(name + '.bin.gz'));
  }));
{{include:src/studies.js}}
{{include:src/geometry/drives.js}}
{{include:src/geometry/sail-contours.js}}
{{include:src/geometry/ship-and-sails.js}}
{{include:src/geometry/bridge.js}}
{{include:src/geometry/hull-and-prow.js}}
{{include:src/build/minecraft.js}}
{{include:src/sections.js}}
{{include:src/geometry/surface-details.js}}
{{include:src/geometry/surface-relief.js}}
{{include:src/ship-view.js}}
{{include:src/inspection.js}}
{{include:src/comparisons-and-controls.js}}
}

startViewer().catch(error => {
  console.error(error);
  const stage = document.getElementById('finStage');
  const message = document.createElement('p');
  message.setAttribute('role', 'alert');
  message.textContent = 'Could not load the ship data. Reload the viewer or serve the dist folder over HTTP.';
  stage.prepend(message);
});
