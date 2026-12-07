import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {MeshoptDecoder} from './vendor/addons/libs/meshopt_decoder.module.js';
import {createFinishLibrary,applyP5CadFinishes} from './p5-finishes.js';
import {createStudioEnvironment} from './studio-lighting.js';
export class EngineeringViewer{
  constructor(host,onFocus){this.host=host;this.onFocus=onFocus;this.nodes=new Map();this.urls=[];this.ready=false;}
  async load(doc,localIndex,modelUrl='./assets/P5.gltf',onProgress=()=>{}){
    const started=performance.now();
    this.renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});this.renderer.setPixelRatio(Math.min(devicePixelRatio,2));this.renderer.setClearColor(0xf1f1f1,1);this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=.95;
    const canvas=this.renderer.domElement;canvas.tabIndex=0;canvas.setAttribute('aria-label','P5 3D model. Drag to rotate; use plus and minus to zoom.');this.host.append(canvas);
    this.scene=new T.Scene();const pmrem=new T.PMREMGenerator(this.renderer),studio=createStudioEnvironment(T);this.environment=pmrem.fromScene(studio.scene,.025);this.scene.environment=this.environment.texture;this.scene.environmentIntensity=1;this.studioInfo=studio.metadata;studio.dispose();pmrem.dispose();
    this.scene.add(new T.HemisphereLight(0xfffcf5,0x777f78,.35));const key=new T.DirectionalLight(0xfffaf3,1.75);key.position.set(-2,5,3);this.scene.add(key);const rim=new T.DirectionalLight(0xe5eeff,.5);rim.position.set(3,3,-4);this.scene.add(rim);
    this.camera=new T.PerspectiveCamera(36,1,.02,100);this.controls=new OrbitControls(this.camera,canvas);this.controls.enableDamping=true;this.controls.enableZoom=false;this.controls.touches.ONE=T.TOUCH.ROTATE;this.controls.touches.TWO=T.TOUCH.DOLLY_ROTATE;this.controls.dampingFactor=.09;this.controls.enablePan=false;this.controls.minDistance=.2;this.controls.maxDistance=20;this.controls.maxPolarAngle=Math.PI*.49;this.controls.addEventListener('start',()=>this.transition=null);this.controls.addEventListener('change',()=>this.needsRender=true);
    const manager=new T.LoadingManager(),decoderPath=new URL('./vendor/addons/libs/draco/gltf/',import.meta.url).href;
    if(localIndex)manager.setURLModifier(uri=>{
      if(uri.startsWith(decoderPath)||uri.startsWith('blob:')||uri.startsWith('data:'))return uri;
      const file=localIndex.find(uri);if(!file)throw new Error('缺少本地资源：'+uri);
      const url=URL.createObjectURL(file);this.urls.push(url);return url;
    });
    this.draco=new DRACOLoader(manager).setDecoderPath(decoderPath).setWorkerLimit(2);
    const loader=new GLTFLoader(manager).setDRACOLoader(this.draco).setMeshoptDecoder(MeshoptDecoder);
    let gltf;
    if(localIndex)gltf=await loader.parseAsync(JSON.stringify(doc),'');
    else {
      this.abortController=new AbortController();
      let timer=setTimeout(()=>this.abortController.abort(),45000);
      try {
        const response=await fetch(modelUrl,{signal:this.abortController.signal});
        if(!response.ok)throw Error('Model request failed: '+response.status);
        const total=Number(response.headers.get('content-length'))||0,reader=response.body?.getReader(),chunks=[];let received=0;
        if(reader){while(true){const {done,value}=await reader.read();if(done)break;chunks.push(value);received+=value.length;clearTimeout(timer);timer=setTimeout(()=>this.abortController.abort(),45000);onProgress({phase:'download',loaded:received,total});}}
        else {const value=new Uint8Array(await response.arrayBuffer());chunks.push(value);received=value.length;}
        clearTimeout(timer);onProgress({phase:'prepare',loaded:received,total:received});
        const bytes=new Uint8Array(received);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}chunks.length=0;
        gltf=await loader.parseAsync(bytes.buffer,new URL('.',modelUrl).href);
      } finally {clearTimeout(timer);}
    }
    onProgress({phase:'finish'});
    gltf.scene.traverse(object=>{const index=Number.isInteger(object.userData.p5NodeIndex)?object.userData.p5NodeIndex:gltf.parser.associations.get(object)?.nodes;if(Number.isInteger(index))this.nodes.set(index,object);});
    const expectedNodes=doc.nodes?.length??doc.expectedNodeCount;
    if(this.nodes.size!==expectedNodes)throw new Error('原始组件映射不完整，请检查网页模型');
    this.materialCorrections=[];this.finishLibrary=await createFinishLibrary();this.finishTrace=applyP5CadFinishes(gltf.scene,this.nodes,this.finishLibrary);
    const wrapper=new T.Group();wrapper.add(gltf.scene);wrapper.updateMatrixWorld(true);let bounds=new T.Box3().setFromObject(wrapper),size=bounds.getSize(new T.Vector3());
    if(bounds.isEmpty()||size.length()===0||!Number.isFinite(size.length()))throw new Error('P5 没有可显示的几何体');
    wrapper.scale.setScalar(3.15/Math.max(size.x,size.y,size.z));wrapper.updateMatrixWorld(true);bounds=new T.Box3().setFromObject(wrapper);const center=bounds.getCenter(new T.Vector3());wrapper.position.set(-center.x,-bounds.min.y,-center.z);this.model=wrapper;this.scene.add(wrapper);wrapper.updateMatrixWorld(true);
    this.bounds=new T.Box3().setFromObject(wrapper);this.nodeBounds=new Map();for(const [index,object]of this.nodes)this.nodeBounds.set(index,new T.Box3().setFromObject(object));
    this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(this.host);this.resize();this.overview(false);
    canvas.addEventListener('keydown',event=>{if(['+','=','-','Home','ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();if(event.key==='Home')this.overview();else if(event.key==='+'||event.key==='=')this.zoom(.85);else if(event.key==='-')this.zoom(1.17);else{this.transition=null;const delta=this.camera.position.clone().sub(this.controls.target),s=new T.Spherical().setFromVector3(delta);s.theta+=event.key==='ArrowLeft'?.12:-.12;this.camera.position.copy(this.controls.target).add(new T.Vector3().setFromSpherical(s));this.controls.update();}}});
    this.needsRender=true;this.renderer.setAnimationLoop(time=>{if(this.paused||document.hidden)return;if(this.transition){const t=Math.min(1,(time-this.transition.start)/780),e=t*t*(3-2*t);this.camera.position.lerpVectors(this.transition.fromPosition,this.transition.position,e);this.controls.target.lerpVectors(this.transition.fromTarget,this.transition.target,e);this.needsRender=true;if(t===1)this.transition=null;}this.controls.update();if(this.needsRender){this.renderer.render(this.scene,this.camera);this.needsRender=false;}});
    this.loadMilliseconds=Math.round(performance.now()-started);this.ready=true;this.hasMappedNode=index=>this.nodes.has(index);
  }
  resize(){const w=this.host.clientWidth,h=this.host.clientHeight;if(w&&h){this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);this.needsRender=true;}}
  move(position,target,animate=true){if(!animate||matchMedia('(prefers-reduced-motion:reduce)').matches){this.camera.position.copy(position);this.controls.target.copy(target);this.controls.update();return;}this.transition={fromPosition:this.camera.position.clone(),fromTarget:this.controls.target.clone(),position,target,start:performance.now()};}
  fit(bounds,animate=true){const target=bounds.getCenter(new T.Vector3()),direction=new T.Vector3(.56,.22,1).normalize(),right=new T.Vector3(direction.z,0,-direction.x).normalize(),up=new T.Vector3().crossVectors(direction,right);const tanV=Math.tan(T.MathUtils.degToRad(this.camera.fov/2)),tanH=tanV*this.camera.aspect;let distance=.4;for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const d=new T.Vector3(x,y,z).sub(target);distance=Math.max(distance,Math.abs(d.dot(right))/tanH+d.dot(direction),Math.abs(d.dot(up))/tanV+d.dot(direction));}this.move(target.clone().addScaledVector(direction,distance*1.1),target,animate);}
  overview(animate=true){this.fit(this.bounds,animate);this.onFocus('整车视角');}
  focus(index){const bounds=this.nodeBounds.get(index);if(!bounds||bounds.isEmpty())return false;this.fit(bounds);return true;}
  visible(index,value){const object=this.nodes.get(index);if(object){object.visible=value;this.needsRender=true;}}
  isolate(index){const object=this.nodes.get(index);if(!object)return;const ancestor=(a,b)=>{for(let p=b;p;p=p.parent)if(p===a)return true;return false;};for(const node of this.nodes.values())node.visible=ancestor(node,object)||ancestor(object,node);this.focus(index);}
  showAll(){for(const object of this.nodes.values())object.visible=true;this.needsRender=true;this.overview();}
  zoom(factor){const target=this.controls.target.clone(),delta=this.camera.position.clone().sub(target);delta.setLength(T.MathUtils.clamp(delta.length()*factor,.2,20));this.move(target.clone().add(delta),target);}
  inspect(){return {ready:this.ready,mappedNodes:this.nodes.size,hiddenNodes:[...this.nodes].filter(([,o])=>!o.visible).map(([id])=>id),camera:this.camera.position.toArray(),target:this.controls.target.toArray(),loadMilliseconds:this.loadMilliseconds,renderedTriangles:this.renderer.info.render.triangles,drawCalls:this.renderer.info.render.calls,materialCorrections:this.materialCorrections};}
  dispose(){this.abortController?.abort();this.ready=false;this.renderer?.setAnimationLoop(null);this.resizeObserver?.disconnect();this.controls?.dispose();this.draco?.dispose();const textures=new Set(),materials=new Set(),geometries=new Set();this.scene?.traverse(o=>{if(o.geometry)geometries.add(o.geometry);for(const material of [].concat(o.material||[])){materials.add(material);for(const value of Object.values(material))if(value?.isTexture)textures.add(value);}});textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());this.environment?.dispose();this.renderer?.dispose();this.urls.forEach(URL.revokeObjectURL);this.host.replaceChildren();}
}
