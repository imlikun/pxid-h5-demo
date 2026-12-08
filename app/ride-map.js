(() => {
  'use strict';

  const source = window.PXIDMap;
  const { find, pointAt } = window.PXIDRideData;
  const { trackSlice, speedSections } = window.PXIDRideAnalysis;
  const media = new URL('./media/', document.currentScript.src);
  const previewBasemap = new URL('ride-preview-basemap.svg?v=1', media).href;
  // Geographic extent of the route-list basemap, from its SVG metadata.
  const previewBounds = {west:119.039,south:33.544,east:119.170,north:33.654};

  customElements.define('pxid-ride-preview', class extends HTMLElement {
    connectedCallback() {
      const ride = find(this.dataset.rideId);
      if (!ride) return;
      const width = 134;
      const height = 100;
      const {west,south,east,north} = previewBounds;
      const points = ride.track.coordinates.map(([lat,lon])=>[(lon - west) / (east - west),(north - lat) / (north - south)]);
      const xs = points.map(([x])=>x);
      const ys = points.map(([,y])=>y);
      const [left,right] = [Math.min(...xs),Math.max(...xs)];
      const [top,bottom] = [Math.min(...ys),Math.max(...ys)];
      const scale = Math.min((width - 46) / Math.max(.06,right - left),(height - 30) / Math.max(.06,bottom - top));
      const offsetX = width / 2 - (left + right) / 2 * scale;
      const offsetY = height / 2 - (top + bottom) / 2 * scale;
      const route = points.map(([x,y])=>[(x * scale + offsetX).toFixed(2),(y * scale + offsetY).toFixed(2)]);
      const line = route.map(point=>point.join(',')).join(' ');
      const start = route[0];
      const finish = route.at(-1);
      const marker = ([x,y],type)=>`<circle class="ride-preview__${type}" cx="${x}" cy="${y}" r="3.4"/>`;
      this.innerHTML = `<svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <image href="${previewBasemap}" x="${offsetX}" y="${offsetY}" width="${scale}" height="${scale}"/>
        <polyline class="ride-preview__casing" points="${line}"/>
        <polyline class="ride-preview__route" points="${line}"/>
        ${start.some((value,axis)=>value !== finish[axis]) ? marker(finish,'finish') : ''}${marker(start,'start')}
      </svg>`;
    }
  });

  function bearingAt(track, position) {
    const span = 18 / track.meters.at(-1);
    const from = pointAt(track, Math.max(0, position - span));
    const to = pointAt(track, Math.min(1, position + span));
    const east = (to[1] - from[1]) * Math.cos((from[0] + to[0]) * Math.PI / 360);
    return Math.atan2(east, to[0] - from[0]) * 180 / Math.PI;
  }

  customElements.define('pxid-ride-map', class extends HTMLElement {
    connectedCallback() {
      this.ride = find(this.dataset.rideId);
      if (!this.ride) return;
      this.innerHTML = `
        <div class="ride-map__plane">
          <div class="ride-map__view" role="region" aria-label="骑行轨迹地图"></div>
        </div>
        <span class="ride-map__status" role="status">正在加载地图</span>
        <a class="ride-map__credit" href="https://www.openstreetmap.org/copyright"
          target="_blank" rel="noopener" aria-label="OpenStreetMap 地图来源">© OpenStreetMap</a>
        <div class="ride-map__controls" role="group" aria-label="地图操作">
          <div class="ride-map__zoom">
            <button type="button" data-map-zoom="1" aria-label="放大地图" disabled>+</button>
            <button type="button" data-map-zoom="-1" aria-label="缩小地图" disabled>−</button>
          </div>
          <button type="button" data-map-camera aria-label="2.5D 跟车视角" aria-pressed="false" disabled>2.5D</button>
        </div>`;
      this.draw(this.querySelector('.ride-map__view'));
    }

    async draw(view) {
      const status = this.querySelector('.ride-map__status');
      const L = await source.load().catch(()=>null);
      if (!view.isConnected) return;
      if (!L) {
        status.textContent = '地图暂时无法加载';
        return;
      }
      const map = L.map(view,{
        zoomControl:false,attributionControl:false,zoomAnimation:false,zoomSnap:.25,
        dragging:true,doubleClickZoom:true,touchZoom:true,boxZoom:true,keyboard:true,
        scrollWheelZoom:false,minZoom:4,maxZoom:19,
      });
      this.map = map;
      const track = this.ride.track.coordinates;
      const width = 4.5;
      const red = getComputedStyle(this).getPropertyValue('--pxid-color-brand-red').trim();
      const casing = {interactive:false,color:'#fff',weight:width + 2,opacity:.94};
      const line = L.polyline(track,{interactive:false,className:'ride-map__track',color:red,weight:width,opacity:1});
      const ready = () => { status.hidden = true; };
      const fallback = source.streetFallback(L,map).on('load',ready).addTo(map);
      this.fallbackBounds = fallback.getBounds();
      source.streetTiles(L).on('tileload',ready).once('tileload',()=>{ this.hasStreetTiles = true; }).addTo(map);
      L.polyline(track,casing).addTo(map);
      line.addTo(map);
      const marker = (point,kind)=>L.marker(point,{
        icon:L.divIcon({className:'ride-map__marker ride-map__marker--' + kind,iconSize:[9,9]}),
        interactive:false,keyboard:false,
      }).addTo(map);
      const start = track[0];
      const finish = track.at(-1);
      marker(start,'start');
      if (start.some((coordinate,index)=>coordinate !== finish[index])) marker(finish,'finish');
      this.bounds = line.getBounds();
      this.overview();
      this.speedLines = speedSections(this.ride.motion).map(section=>{
        const points = trackSlice(this.ride.track,section.start,section.end);
        const layer = L.polyline(points,{interactive:false,className:'ride-map__pace ride-map__pace--' + section.band.key,color:red,weight:width}).addTo(map);
        return {...section,points,layer,rendered:section.end};
      });
      const model = this.ride.vehicle === 'Light P4' ? 'p4' : 'p5';
      const sprite = new URL(model + '-ride-marker.webp',media).href;
      this.current = L.marker(start,{
        icon:L.divIcon({className:'ride-map__vehicle',iconSize:[50,50],
          html:`<span class="ride-map__vehicle-heading" aria-hidden="true"><img src="${sprite}" alt="" decoding="async"></span>`}),
        interactive:false,keyboard:false,zIndexOffset:1000,
      }).addTo(map);
      this.vehicleHeading = this.current.getElement().firstElementChild;
      this.setupControls();
      this.showFollow(this.following ?? false);
    }

    overview() {
      this.map.fitBounds(this.bounds,{paddingTopLeft:[24,24],paddingBottomRight:[60,69],maxZoom:17,animate:false});
      if (!this.hasStreetTiles) this.map.panInsideBounds(this.fallbackBounds,{animate:false});
    }

    setupControls() {
      const map = this.map;
      const zoomButtons = [...this.querySelectorAll('[data-map-zoom]')];
      const updateButtons = () => {
        zoomButtons[0].disabled = map.getZoom() >= map.getMaxZoom();
        zoomButtons[1].disabled = map.getZoom() <= map.getMinZoom();
      };
      for (const button of zoomButtons) {
        button.addEventListener('click',()=>map.setZoom(map.getZoom() + Number(button.dataset.mapZoom),{animate:false}));
      }
      map.on('zoomstart',()=>{ this.zooming = true; });
      map.on('zoomend',()=>{
        this.zooming = false;
        if (this.following) this.followZoom = map.getZoom();
        updateButtons();
      });
      updateButtons();
      this.camera = this.querySelector('[data-map-camera]');
      this.camera.disabled = false;
      this.camera.addEventListener('click',()=>{
        this.cameraSelected = true;
        this.showFollow(!this.following);
      });
    }

    startPlayback() {
      if (this.cameraSelected) return;
      this.cameraSelected = true;
      this.showFollow(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    showFollow(follow) {
      this.following = follow;
      const map = this.map;
      if (!map || !this.camera) return;
      this.toggleAttribute('data-following',follow);
      this.camera.setAttribute('aria-pressed',String(follow));
      for (const handler of [map.dragging,map.boxZoom,map.keyboard]) {
        if (follow) handler.disable();
        else handler.enable();
      }
      map.options.touchZoom = map.options.doubleClickZoom = follow ? 'center' : true;
      map.invalidateSize({pan:false,animate:false});
      if (follow) {
        const point = pointAt(this.ride.track,this.position ?? 0);
        map.setView(point,this.followZoom ?? 14,{animate:false});
      } else {
        this.overview();
      }
      this.drawProgress();
    }

    set progress(value) {
      this.position = value;
      this.drawProgress();
    }

    drawProgress() {
      if (!this.current) return;
      const active = this.position != null;
      this.toggleAttribute('data-previewing',active);
      if (!active && !this.following) return;
      const track = this.ride.track;
      const position = this.position ?? 0;
      const point = pointAt(track,position);
      for (const section of this.speedLines) {
        const extent = Math.max(section.start,Math.min(active ? position : 1,section.end));
        if (extent === section.rendered) continue;
        const points = extent <= section.start ? [] : extent >= section.end ? section.points : trackSlice(track,section.start,extent);
        section.layer.setLatLngs(points);
        section.rendered = extent;
      }
      this.current.setLatLng(point);
      this.vehicleHeading.style.rotate = bearingAt(track,position) + 'deg';
      if (this.following && !this.zooming) {
        const map = this.map;
        if (map.latLngToContainerPoint(point).distanceTo(map.getSize().divideBy(2)) >= 2) map.panTo(point,{animate:false});
      }
    }

    disconnectedCallback() {
      this.map?.remove();
      this.camera = this.current = this.speedLines = this.map = null;
    }
  });
})();
