'use strict';

const shipAssets = (() => {
  const files = {
    original: 'assets/art/original.jpg',
    repaired: 'assets/art/repaired-broadside.webp'
  };
  // Each image's footprint in the artist's 1920 × 775 drawing coordinates.
  const bounds = {original: [0, 0, 1920, 775], repaired: [-20, 79, 1956, 627]};
  const imageCache = new Map();
  const cropCache = new Map();
  const requests = new WeakMap();

  function url(path) {
    return window.PRIMUS_FILES?.[path] || path;
  }

  function loadImage(path) {
    if (!imageCache.has(path)) {
      const img = new Image();
      img.src = url(path);
      imageCache.set(path, img.decode().then(() => img).catch(error => {
        imageCache.delete(path);
        throw error;
      }));
    }
    return imageCache.get(path);
  }

  function pngURL(canvas) {
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
      if (blob) resolve(URL.createObjectURL(blob));
      else reject(new Error('Could not render the artwork crop.'));
    }, 'image/png'));
  }

  async function makeCrop(name, rect) {
    const source = await loadImage(files[name]);
    const [left, top, width, height] = bounds[name];
    const [x, y, w, h] = rect;
    const scale = Math.min(1.5, source.naturalWidth / width, 1000 / w, 720 / h);
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(source,
      (left - x) * canvas.width / w, (top - y) * canvas.height / h,
      width * canvas.width / w, height * canvas.height / h);
    return pngURL(canvas);
  }

  function showCrop(element, name, rect) {
    const key = name + '/' + (rect || []).join(',');
    requests.set(element, key);
    if (!rect) { element.src = url(files[name]); return; }
    if (!cropCache.has(key)) cropCache.set(key, makeCrop(name, rect).catch(error => {
      cropCache.delete(key);
      throw error;
    }));
    cropCache.get(key).then(src => {
      if (requests.get(element) === key) element.src = src;
    }).catch(() => {
      if (requests.get(element) === key) element.src = url(files[name]);
    });
  }

  function prepareDocument() {
    for (const element of document.querySelectorAll('[data-art-file]')) {
      const attribute = element.localName === 'image' ? 'href' : 'src';
      element.setAttribute(attribute, url(element.dataset.artFile));
    }
    for (const image of document.querySelectorAll('[data-art-crop]')) {
      showCrop(image, image.dataset.artCrop, image.dataset.rect.split(',').map(Number));
    }
  }

  // The old pixel study uses this crop of the original with its exact silhouette mask.
  async function pixelCutout() {
    const [original, mask] = await Promise.all([
      loadImage(files.original), loadImage('assets/model/pixel-silhouette.png')
    ]);
    const canvas = document.createElement('canvas');
    canvas.width = mask.naturalWidth;
    canvas.height = mask.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(original, -4, -109);
    context.globalCompositeOperation = 'destination-in';
    context.drawImage(mask, 0, 0);
    return pngURL(canvas);
  }

  let fallbackDecoder;
  function loadDecoder() {
    if (!fallbackDecoder) fallbackDecoder = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = url('assets/vendor/pako-inflate.min.js');
      script.onload = () => resolve(window.pako);
      script.onerror = () => { fallbackDecoder = null; reject(new Error('Could not load gzip support.')); };
      document.head.append(script);
    });
    return fallbackDecoder;
  }

  async function modelBuffer(name) {
    const response = await fetch(url('assets/model/' + name));
    if (!response.ok) throw new Error('Could not load ' + name);
    const buffer = await response.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (name.endsWith('.gz') && bytes[0] === 31 && bytes[1] === 139) {
      if (typeof DecompressionStream === 'function') {
        return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      }
      const decoder = await loadDecoder();
      const data = decoder.ungzip(bytes);
      return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
    }
    return buffer;
  }

  return {url, files, bounds, showCrop, prepareDocument, pixelCutout, modelBuffer};
})();
