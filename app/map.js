(() => {
  'use strict';

  const leafletDirectory = new URL('./vendor/leaflet/',document.currentScript.src);
  const tileUrl = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
  let engine;

  function load() {
    if (engine) return engine;
    const stylesheet = document.createElement('link');
    stylesheet.rel = 'stylesheet';
    stylesheet.href = new URL('leaflet.css',leafletDirectory);
    const script = document.createElement('script');
    script.src = new URL('leaflet.js',leafletDirectory);
    engine = Promise.all([stylesheet,script].map(element=>new Promise((resolve,reject)=>{
      element.onload = resolve;
      element.onerror = reject;
      document.head.append(element);
    }))).then(()=>window.L).catch(error=>{
      stylesheet.remove();
      script.remove();
      engine = undefined;
      throw error;
    });
    return engine;
  }

  function streetTiles(L, maxZoom=19) {
    return L.tileLayer(tileUrl,{
      maxNativeZoom:19,maxZoom,noWrap:true,keepBuffer:1,
      updateWhenIdle:true,updateWhenZooming:false,referrerPolicy:'strict-origin-when-cross-origin',
    });
  }

  window.PXIDMap = { load, streetTiles };
})();
