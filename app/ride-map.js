(() => {
  'use strict';

  const source = window.PXIDMap;
  const {find,pointAt} = window.PXIDRideData;

  customElements.define('pxid-ride-map', class extends HTMLElement {
    connectedCallback() {
      this.ride = find(this.dataset.rideId);
      if (!this.ride) return;
      const interactive = this.hasAttribute('data-interactive');
      this.innerHTML = `
        <div class="ride-map__view"${interactive ? ' role="region" aria-label="骑行轨迹地图"' : ' aria-hidden="true"'}></div>
        <span class="ride-map__status" role="status">正在加载地图</span>
        <a class="ride-map__credit" href="https://www.openstreetmap.org/copyright"
          target="_blank" rel="noopener" aria-label="OpenStreetMap 地图来源">© OpenStreetMap</a>`;
      const view = this.firstElementChild;
      if (interactive) {
        this.draw(view,true);
        return;
      }
      this.visible = new IntersectionObserver(([entry])=>{
        if (!entry.isIntersecting) return;
        this.visible.disconnect();
        this.draw(view,false);
      });
      this.visible.observe(view);
    }

    async draw(view, interactive) {
      const status = view.nextElementSibling;
      const L = await source.load().catch(()=>null);
      if (!view.isConnected) return;
      if (!L) {
        status.textContent = '地图暂时无法加载';
        return;
      }
      const map = L.map(view,{
        zoomControl:false,attributionControl:false,zoomAnimation:false,zoomSnap:.25,
        dragging:interactive,doubleClickZoom:interactive,touchZoom:interactive,boxZoom:interactive,
        keyboard:interactive,scrollWheelZoom:false,minZoom:4,maxZoom:19,
      });
      this.map = map;
      const track = this.ride.track.coordinates;
      const width = interactive ? 4 : 3;
      const red = getComputedStyle(this).getPropertyValue('--pxid-color-brand-red').trim();
      const casing = {interactive:false,color:'#fff',weight:width + 2,opacity:.94};
      const line = L.polyline(track,{interactive:false,className:'ride-map__track',color:red,weight:width,opacity:1});
      const ready = () => { status.hidden = true; };
      source.streetFallback(L,map).on('load',ready).addTo(map);
      source.streetTiles(L).on('tileload',ready).addTo(map);
      L.polyline(track,casing).addTo(map);
      line.addTo(map);
      const marker = (point,kind)=>L.marker(point,{
        icon:L.divIcon({className:'ride-map__marker ride-map__marker--' + kind,iconSize:kind === 'current' ? [12,12] : [8,8]}),
        interactive:false,keyboard:false,zIndexOffset:kind === 'current' ? 100 : 0,
      }).addTo(map);
      const start = track[0];
      const finish = track.at(-1);
      marker(start,'start');
      if (start.some((coordinate,index)=>coordinate !== finish[index])) marker(finish,'finish');
      if (interactive) {
        this.travelled = L.polyline([],{interactive:false,className:'ride-map__travelled',color:red,weight:width}).addTo(map);
        this.current = marker(start,'current');
        this.drawProgress();
        L.control.zoom({position:'topright',zoomInTitle:'放大地图',zoomOutTitle:'缩小地图'}).addTo(map);
      }
      const padding = interactive ? {paddingTopLeft:[18,18],paddingBottomRight:[55,18]} : {padding:[10,10]};
      map.fitBounds(line.getBounds(),{...padding,maxZoom:17,animate:false});
    }

    set progress(value) {
      this.position = value;
      this.drawProgress();
    }

    drawProgress() {
      if (!this.current) return;
      const active = this.position != null;
      this.toggleAttribute('data-previewing',active);
      if (!active) return;
      const track = this.ride.track;
      const point = pointAt(track,this.position);
      const distance = this.position * track.meters.at(-1);
      const next = track.meters.findIndex(meters=>meters > distance);
      this.travelled.setLatLngs(next < 0 ? track.coordinates : [...track.coordinates.slice(0,next),point]);
      this.current.setLatLng(point);
    }

    disconnectedCallback() {
      this.visible?.disconnect();
      this.map?.remove();
      this.current = this.travelled = this.map = null;
    }
  });
})();
