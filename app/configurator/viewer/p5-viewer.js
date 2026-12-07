import {siteAssets} from './site-assets.js';
import * as T from 'three';
import {EngineeringViewer} from './viewer-core.js?v=p5-business-3';
import {createDemoAccessories} from './demo-accessories.js?v=6';
import {applyPanelColor} from './p5-finishes.js';
import {catalog} from './business-catalog.js?v=6';
import {prepareBusinessFinishes,applyBusinessFinishes} from './business-finishes.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/addons/libs/meshopt_decoder.module.js';
export class P5Viewer extends EngineeringViewer{
 async init(state,onProgress){
  await super.load({expectedNodeCount:siteAssets.nodeCount},undefined,siteAssets.model,onProgress);
  const inverse=this.model.matrixWorld.clone().invert(),cad={};for(const id of [7,25,77,78,80,105,117,127,169])cad[id]=this.nodeBounds.get(id).clone().applyMatrix4(inverse);
  const ray=new T.Raycaster();for(const [x,y]of [[-.51,.28],[-.49,.31],[-.47,.33]]){ray.set(new T.Vector3(x,y,.5).applyMatrix4(this.model.matrixWorld),new T.Vector3(0,0,-1));const hit=ray.intersectObject(this.nodes.get(25),true)[0];if(hit){cad.frameMount=hit.point.clone().applyMatrix4(inverse).toArray();break;}}
  this.sourceRevision='1206-P5 3C';this.groups=createDemoAccessories(this.finishLibrary.materials,cad);this.demoSpace=new T.Group();this.demoSpace.name='Accessory options';this.mountReport=Object.fromEntries(Object.entries(this.groups).map(([id,g])=>[id,{node:g.userData.mountedTo,anchor:g.userData.anchor}]));this.mountReport['rear-carrier']={node:117,originalCAD:true};this.mountReport.carrierDeckY=cad[117].max.y;this.mountReport.bagHookY=cad[117].max.y;
  this.mountReport.frameMountRaycast=!!cad.frameMount;
  // A formal catalog may point an item to an existing CAD node or a separate GLB.
  for(const product of catalog.products){if(product.source==='cad'){const object=this.nodes.get(product.nodeId);if(!object)throw Error(product.chineseName+'组件映射缺失');this.groups[product.id]=object;}else if(product.modelUrl){const loader=new GLTFLoader().setDRACOLoader(this.draco).setMeshoptDecoder(MeshoptDecoder),asset=await loader.loadAsync(product.modelUrl),object=asset.scene,transform=product.transform||{};if(transform.position)object.position.fromArray(transform.position);if(transform.rotation)object.rotation.fromArray(transform.rotation);if(transform.scale)object.scale.fromArray(transform.scale);this.groups[product.id]=object;}}
  for(const product of catalog.products)if(product.source!=='cad'&&this.groups[product.id])this.demoSpace.add(this.groups[product.id]);this.model.add(this.demoSpace);
  this.model.updateMatrixWorld(true);this.productBounds={};for(const [id,group]of Object.entries(this.groups))this.productBounds[id]=new T.Box3().setFromObject(group);
  this.addContactShadows();prepareBusinessFinishes(this);this.setConfig(state);this.overview(false);this.needsRender=true;return this;
 }
 addContactShadows(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const c=canvas.getContext('2d'),gradient=c.createRadialGradient(64,64,5,64,64,64);gradient.addColorStop(0,'rgba(32,32,32,.23)');gradient.addColorStop(.35,'rgba(32,32,32,.12)');gradient.addColorStop(1,'rgba(32,32,32,0)');c.fillStyle=gradient;c.fillRect(0,0,128,128);const texture=new T.CanvasTexture(canvas);
  for(const id of [104,127]){const bounds=this.nodeBounds.get(id),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()),shadow=new T.Mesh(new T.PlaneGeometry(size.x*.95,size.z*5),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.set(center.x,-.002,center.z);this.scene.add(shadow);}
 }
 setConfig(state){
  this.configuration=JSON.parse(JSON.stringify(state));applyPanelColor(this.finishLibrary,catalog.colors.find(c=>c.id===state.color));for(const [id,group]of Object.entries(this.groups))group.visible=state.selected.includes(id);
  const bag=this.groups['side-bag'];if(bag)for(const child of bag.children)if(['left','right'].includes(child.name))child.visible=state.bagSide==='both'||state.bagSide===child.name;
  if(this.finishLibrary.wheelMaterials)applyBusinessFinishes(this,state);this.needsRender=true;
 }
 // Automatic selections retain context; only the explicit Details view zooms in.
 focusOption(id){if(!this.productBounds[id])return;if(id==='side-bag'&&this.configuration.bagSide==='left')this.showSide(-1);else this.overview();}
 resize(){const width=this.host.clientWidth,height=this.host.clientHeight,changed=width!==this.lastWidth||height!==this.lastHeight;super.resize();this.lastWidth=width;this.lastHeight=height;if(changed&&this.groups)this.overview(false);}
 focusBounds(bounds){const target=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3()).length(),sign=this.camera.position.z>=this.controls.target.z?1:-1,direction=new T.Vector3(.52,.32,sign).normalize();this.move(target.clone().addScaledVector(direction,Math.max(.9,size*1.8)),target);}
 focusBattery(){this.focusBounds(this.nodeBounds.get(170));}
 focusMotor(){this.focusBounds(this.nodeBounds.get(100).clone().translate(this.nodeBounds.get(127).getCenter(new T.Vector3()).sub(this.nodeBounds.get(104).getCenter(new T.Vector3()))));}
 focusWheels(){this.focusBounds(this.nodeBounds.get(104));}
 focusTrim(){this.focusBounds(this.nodeBounds.get(6));}
 capturePreview(){this.renderer.render(this.scene,this.camera);return this.renderer.domElement.toDataURL('image/jpeg',.84);}
 captureQuotePreview(){const position=this.camera.position.clone(),target=this.controls.target.clone(),transition=this.transition,ratio=this.renderer.getPixelRatio();try{this.renderer.setPixelRatio(1);this.renderer.setSize(900,540,false);this.camera.aspect=900/540;this.camera.updateProjectionMatrix();this.overview(false);this.controls.update();return this.capturePreview();}finally{this.renderer.setPixelRatio(ratio);this.resize();this.camera.position.copy(position);this.controls.target.copy(target);this.transition=transition;this.controls.update();this.needsRender=true;}}
 focusDetails(){const box=this.nodeBounds.get(12).clone().union(this.nodeBounds.get(144));this.focusBounds(box);}
 showSide(side){const fromPosition=this.camera.position.clone(),fromTarget=this.controls.target.clone();this.overview(false,side);const target=this.controls.target.clone(),position=this.camera.position.clone();this.camera.position.copy(fromPosition);this.controls.target.copy(fromTarget);this.controls.update();this.move(position,target);}
 overview(animate=true,side=(this.configuration?.selected?.includes('side-bag')&&this.configuration.bagSide==='left'?-1:1)){
  if(!this.groups)return super.overview(animate);
  const target=this.bounds.getCenter(new T.Vector3()),direction=new T.Vector3(.56,.22,side).normalize(),right=new T.Vector3(direction.z,0,-direction.x).normalize(),up=new T.Vector3().crossVectors(direction,right),tanV=Math.tan(T.MathUtils.degToRad(this.camera.fov/2)),tanH=tanV*this.camera.aspect;let distance=.5;
  const visit=object=>{if(!object.visible)return;if(object.isMesh){if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();const bounds=object.geometry.boundingBox.clone().applyMatrix4(object.matrixWorld);for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const delta=new T.Vector3(x,y,z).sub(target);distance=Math.max(distance,Math.abs(delta.dot(right))/tanH+delta.dot(direction),Math.abs(delta.dot(up))/tanV+delta.dot(direction));}}object.children.forEach(visit);};this.model.updateMatrixWorld(true);visit(this.model);this.move(target.clone().addScaledVector(direction,distance*1.12),target,animate);this.onFocus('Overview');
 }
 thumbnails(){
  const r=this.renderer,oldRatio=r.getPixelRatio(),oldClearColor=r.getClearColor(new T.Color()),oldClearAlpha=r.getClearAlpha(),scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1.1,.001,20),results={};scene.background=null;scene.environment=this.environment.texture;scene.environmentIntensity=1;scene.add(new T.HemisphereLight(0xffffff,0x7e8875,.6));const light=new T.DirectionalLight(0xfffaf3,2);light.position.set(-2,3,4);scene.add(light);r.setPixelRatio(1);r.setSize(220,200,false);r.setClearColor(0x000000,0);r.domElement.style.opacity='0';
  for(const product of catalog.products){if(product.imageUrl){results[product.id]=product.imageUrl;continue;}const original=this.groups[product.id];if(!original)continue;original.updateWorldMatrix(true,true);const copy=original.clone();copy.traverse(o=>o.visible=true);copy.matrixAutoUpdate=false;copy.matrix.copy(original.matrixWorld);const holder=new T.Group();holder.add(copy);holder.updateMatrixWorld(true);const b=new T.Box3().setFromObject(holder),center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()).length();holder.position.sub(center);scene.add(holder);camera.position.set(size*.95,size*.72,size*1.2);camera.lookAt(0,0,0);camera.near=Math.max(.0001,size*.001);camera.far=Math.max(20,size*10);camera.updateProjectionMatrix();r.render(scene,camera);results[product.id]=r.domElement.toDataURL('image/png');scene.remove(holder);}
  r.setClearColor(oldClearColor,oldClearAlpha);r.setPixelRatio(oldRatio);this.resize();r.domElement.style.opacity='1';r.render(this.scene,this.camera);this.needsRender=true;return results;
 }
 inspect(){const base=super.inspect(),wires=this.nodes.get(144);let triangles=0;wires?.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;});const finish=id=>{let material;this.nodes.get(id)?.traverse(o=>{if(!material&&o.isMesh)material=Array.isArray(o.material)?o.material[0]:o.material;});return material?'#'+material.color.getHexString():null;};return {...base,sourceRevision:this.sourceRevision,sourceFormat:'STEP AP214',sourceNodeCount:175,wireTriangles:triangles,frameNodePresent:!!this.nodes.get(12),realCarrierBound:this.groups?.['rear-carrier']===this.nodes.get(117),visibleAccessories:this.groups?Object.fromEntries(Object.entries(this.groups).map(([id,g])=>[id,g.visible])):{},visibleBagSides:this.groups?.['side-bag']?.visible?this.groups['side-bag'].children.filter(o=>o.visible).map(o=>o.name):[],color:this.configuration?.color,bagSide:this.configuration?.bagSide,finishes:{frame:finish(12),tyre:finish(104),wire:finish(144),saddle:finish(6),panel:finish(25)},finishProfile:'Reference display finishes; original CAD geometry retained',studio:this.studioInfo};}
 dispose(){if(this.finishLibrary){Object.values(this.finishLibrary.materials).forEach(m=>m.dispose());this.finishLibrary.woodMap.dispose();}super.dispose();}
}
