(() => {
  'use strict';

  const source = window.PXIDMap;
  const { find, pointAt } = window.PXIDRideData;
  const media = new URL('./media/', document.currentScript.src);

  function bearingAt(track, position) {
    const span = 18 / track.meters.at(-1);
    const from = pointAt(track, Math.max(0, position - span));
    const to = pointAt(track, Math.min(1, position + span));
    const east = (to[1] - from[1]) * Math.cos((from[0] + to[0]) * Math.PI / 360);
    return Math.atan2(east, to[0] - from[0]) * 180 / Math.PI;
  }

  function trackSlice(track, start, end) {
    const length = track.meters.at(-1);
    const startDistance = start * length;
    const endDistance = end * length;
    return [pointAt(track,start), ...track.coordinates.filter((_,i)=>track.meters[i] > startDistance && track.meters[i] < endDistance), pointAt(track,end)];
  }

  function speedSections(motion) {
    const sections = [];
    const intervals = motion.speeds.length - 1;
    for (let i=0;i<intervals;i++) {
      const speed = (motion.speeds[i] + motion.speeds[i + 1]) / 2;
      const band = speed >= 22 ? 'fast' : speed >= 13 ? 'cruise' : 'slow';
      const end = motion.distanceAtTime((i + 1) / intervals);
      const previous = sections.at(-1);
      if (previous?.band === band) previous.end = end;
      else sections.push({band,start:previous?.end ?? 0,end});
    }
    return sections;
  }

  customElements.define('pxid-ride-map', class extends HTMLElement {
    connectedCallback() {
      this.ride = find(this.dataset.rideId);
      if (!this.ride) return;
      const interactive = this.hasAttribute('data-interactive');
      this.innerHTML = `
        <div class="ride-map__plane">
          <div class="ride-map__view"${interactive ? ' role="region" aria-label="骑行轨迹地图"' : ' aria-hidden="true"'}></div>
        </div>
        <span class="ride-map__status" role="status">正在加载地图</span>
        <a class="ride-map__credit" href="https://www.openstreetmap.org/copyright"
          target="_blank" rel="noopener" aria-label="OpenStreetMap 地图来源">© OpenStreetMap</a>
        ${interactive ? `<div class="ride-map__controls" role="group" aria-label="地图操作">
          <div class="ride-map__zoom">
            <button type="button" data-map-zoom="1" aria-label="放大地图" disabled>+</button>
            <button type="button" data-map-zoom="-1" aria-label="缩小地图" disabled>−</button>
          </div>
          <button type="button" data-map-camera aria-label="2.5D 跟车视角" aria-pressed="false" disabled>2.5D</button>
        </div>` : ''}`;
      const view = this.querySelector('.ride-map__view');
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
      const status = this.querySelector('.ride-map__status');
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
      const width = interactive ? 4.5 : 3;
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
      if (interactive) {
        this.speedLines = speedSections(this.ride.motion).map(section=>{
          const points = trackSlice(this.ride.track,section.start,section.end);
          const layer = L.polyline(points,{interactive:false,className:'ride-map__pace ride-map__pace--' + section.band,color:red,weight:width}).addTo(map);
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
    }

    overview() {
      const interactive = this.hasAttribute('data-interactive');
      const padding = interactive ?
        {paddingTopLeft:[24,24],paddingBottomRight:[60,69]} : {padding:[10,10]};
      this.map.fitBounds(this.bounds,{...padding,maxZoom:17,animate:false});
      if (interactive && !this.hasStreetTiles) this.map.panInsideBounds(this.fallbackBounds,{animate:false});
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
      this.visible?.disconnect();
      this.map?.remove();
      this.camera = this.current = this.speedLines = this.map = null;
    }
  });
})();
