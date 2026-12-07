import {siteAssets} from './site-assets.js';
import * as T from 'three';
export async function createFinishLibrary(){
 const woodMap=await new T.TextureLoader().loadAsync(siteAssets.woodTexture);woodMap.colorSpace=T.SRGBColorSpace;woodMap.repeat.set(.44,.13);woodMap.offset.set(.14,.53);woodMap.anisotropy=4;
 const material=(color,metalness,roughness,extra={})=>new T.MeshPhysicalMaterial({color,metalness,roughness,...extra});
 const materials={paint:material('#202526',.48,.34,{clearcoat:.55,clearcoatRoughness:.3}),rubber:material('#171918',0,.86),plastic:material('#1a1e1d',0,.63),steel:material('#a8adaf',.92,.3),darkMetal:material('#41474b',.83,.34),leather:material('#925c34',0,.55,{clearcoat:.12,clearcoatRoughness:.5}),wood:material('#ffffff',0,.54,{map:woodMap,clearcoat:.26,clearcoatRoughness:.4}),panelPaint:material('#e3ded3',.22,.32,{clearcoat:.6,clearcoatRoughness:.25}),amber:material('#df860b',0,.28,{clearcoat:1,emissive:'#ab4a00',emissiveIntensity:.08}),red:material('#b8272c',0,.3,{clearcoat:1,emissive:'#8c0a05',emissiveIntensity:.12}),screen:material('#111f21',.1,.28,{clearcoat:1})};
 return {materials,woodMap,paintObjects:[],trace:[]};
}
function projectedUv(object,node){
 object.geometry=object.geometry.clone();const position=object.geometry.getAttribute('position'),uv=new Float32Array(position.count*2),world=new T.Vector3(),points=[];let minU=Infinity,maxU=-Infinity,minV=Infinity,maxV=-Infinity;
 for(let i=0;i<position.count;i++){world.fromBufferAttribute(position,i).applyMatrix4(object.matrixWorld);const u=world.x*.6+world.y*.8,v=world.x*-.8+world.y*.6;uv[i*2]=u;uv[i*2+1]=v;minU=Math.min(minU,u);maxU=Math.max(maxU,u);minV=Math.min(minV,v);maxV=Math.max(maxV,v);}
 for(let i=0;i<position.count;i++){uv[i*2]=(uv[i*2]-minU)/Math.max(.001,maxU-minU);uv[i*2+1]=(uv[i*2+1]-minV)/Math.max(.001,maxV-minV);}object.geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
}
export function applyP5CadFinishes(scene,nodes,library){
 const m=library.materials,woodIds=new Set([25,28,33,91]),steelIds=new Set([95,98,99,100,101,106,129,132,134,136,137,167]),rubberIds=new Set([104,127]);scene.updateMatrixWorld(true);
 const visit=(object,owner,id)=>{
  if(object!==owner&&Number.isInteger(object.userData.p5NodeIndex))return;
  if(object.isLine||object.isLineSegments){object.material=new T.LineBasicMaterial({color:0x252b28});if(id!==143)object.visible=false;object.userData.displayRole='cad-curve';}
  if(object.isMesh){
   const profile=source=>{
    const c=source.color||new T.Color(.1,.1,.1),r=c.r,g=c.g,b=c.b;let result,role='paint';
    if(woodIds.has(id)){result=m.wood;role='finish-panel';}
    else if(id===6){result=m.leather;role='saddle';}
    else if(rubberIds.has(id)){result=m.rubber;role='rubber';}
    else if(id===144){result=m.rubber;role='source-cables';}
    else if([27,61].includes(id)){result=Math.min(r,g,b)>.18?m.steel:m.paint;role='source-emblem';}
    else if([77,78].includes(id)){result=r>g*1.8&&r>b*1.8?m.leather:m.plastic;role='grip';}
    else if([2,115,118,121].includes(id)){result=r>.5&&g>.05&&b<.04?m.amber:r>.3&&r>g*3&&r>b*3?m.red:Math.min(r,g,b)>.5?m.steel:m.plastic;role='reflector';}
    else if(steelIds.has(id)||/螺|螺母|轴|垫片|销|轴承/.test(owner.userData.sourceName||'')){result=m.steel;role='metal';}
    else if([82,80,81].includes(id)){result=m.screen;role='display';}
    else if([87,169,146].includes(id)){result=m.darkMetal;role='metal';}
    else if([13,14,16,17,18,20,21,22,23,30,31,32,35,36,37,38,39,41,42,43,88,114,123,170].includes(id)){result=m.plastic;role='plastic';}
    else result=m.paint;
    object.userData.displayRole=role;return result;
   };
   const originals=Array.isArray(object.material)?object.material:[object.material],replacements=originals.map(profile);object.material=Array.isArray(object.material)?replacements:replacements[0];object.userData.p5OwnerNodeIndex=id;
   if(woodIds.has(id)){projectedUv(object,owner);library.paintObjects.push(object);}library.trace.push({node:id,name:owner.userData.sourceName,role:object.userData.displayRole});
  }
  object.children.forEach(child=>visit(child,owner,id));
 };
 for(const [id,node]of nodes)visit(node,node,id);
 return library.trace;
}
export function applyPanelColor(library,color){library.materials.panelPaint.color.set(color.hex);for(const object of library.paintObjects)object.material=color.id==='walnut'?library.materials.wood:library.materials.panelPaint;}
