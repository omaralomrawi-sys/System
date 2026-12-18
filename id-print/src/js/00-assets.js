/* Asset loader: heavy third-party files (OpenCV, Tesseract, language data, PDF worker) are either embedded as
   <script type="text/plain" data-asset="name"> base64 blocks (standalone single-file build, works from file://)
   or fetched from vendor/<name> (web/dev build served over http). Nothing is ever fetched from the internet. */
const Assets = (() => {
  const bytesCache = new Map(), urlCache = new Map();
  async function bytes(name) {
    if (bytesCache.has(name)) return bytesCache.get(name);
    const el = document.querySelector(`script[data-asset="${name}"]`);
    let buf;
    if (el) { buf = new Uint8Array(await (await fetch('data:application/octet-stream;base64,' + el.textContent.trim())).arrayBuffer()); }
    else { const r = await fetch('vendor/' + name); if (!r.ok) throw new Error('missing asset ' + name); buf = new Uint8Array(await r.arrayBuffer()); }
    bytesCache.set(name, buf); return buf;
  }
  async function text(name) { return new TextDecoder().decode(await bytes(name)); }
  async function blobURL(name, type) {
    const k = name + '|' + type; if (urlCache.has(k)) return urlCache.get(k);
    const u = URL.createObjectURL(new Blob([await bytes(name)], { type: type || 'application/octet-stream' })); urlCache.set(k, u); return u;
  }
  function release(name) { bytesCache.delete(name); }
  return { bytes, text, blobURL, release };
})();
const DATA = (name) => { const el = document.querySelector(`script[data-data="${name}"]`); return el ? JSON.parse(el.textContent) : null; };
