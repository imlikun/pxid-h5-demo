import * as Three from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/addons/libs/meshopt_decoder.module.js';

const framePaint = {
  P2:{material:'paint',colors:{white:'#e6e7e3',gray:'#4b5256',red:'#ba3d34'}},
  P9:{material:'车架 · 缎面金黄',colors:{black:'#292c2b',white:'#e6e5de',olive:'#677461'}}
};

export class VehicleViewer {
  constructor(host,model) {
    this.host = host;
    this.model = model;
  }

  async init() {
    const path = new URL(`./assets/vehicles/${this.model}.glb`,import.meta.url).href;
    const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(path);
    this.bike = gltf.scene;
    this.bounds = new Three.Box3().setFromObject(this.bike);
    const size = this.bounds.getSize(new Three.Vector3());
    if (size.length()===0) throw new Error('车辆模型没有几何体');
    const scale = 3.1/Math.max(size.x,size.y,size.z);
    this.bike.scale.multiplyScalar(scale);
    this.bounds.setFromObject(this.bike);
    const center = this.bounds.getCenter(new Three.Vector3());
    this.bike.position.add(new Three.Vector3(-center.x,-this.bounds.min.y,-center.z));
    this.bounds.setFromObject(this.bike);

    const scene = this.scene = new Three.Scene();
    const renderer = this.renderer = new Three.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.setClearColor(0x000000,0);
    renderer.toneMapping = Three.ACESFilmicToneMapping;
    renderer.toneMappingExposure = .95;
    this.host.append(renderer.domElement);

    const room = new RoomEnvironment();
    const pmrem = new Three.PMREMGenerator(renderer);
    this.environment = pmrem.fromScene(room,.035);
    scene.environment = this.environment.texture;
    room.dispose();
    pmrem.dispose();
    scene.add(new Three.HemisphereLight(0xffffff,0x7b8188,.55));
    const key = new Three.DirectionalLight(0xfffaf0,1.8);
    key.position.set(-3,6,4);
    scene.add(key,this.bike);

    this.camera = new Three.PerspectiveCamera(36,1,.02,50);
    this.controls = new OrbitControls(this.camera,renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.enablePan = false;
    this.controls.enableZoom = true;
    this.controls.minDistance = .5;
    this.controls.maxDistance = 18;
    this.controls.maxPolarAngle = Math.PI*.5;
    this.controls.addEventListener('change',()=>{this.needsRender=true;});
    renderer.domElement.tabIndex = 0;
    renderer.domElement.addEventListener('keydown',event=>{
      if (!['ArrowLeft','ArrowRight','Home'].includes(event.key)) return;
      event.preventDefault();
      if (event.key==='Home') this.overview();
      else {
        const orbit = new Three.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target));
        orbit.theta += event.key==='ArrowLeft'?.12:-.12;
        this.camera.position.copy(this.controls.target).add(new Three.Vector3().setFromSpherical(orbit));
        this.controls.update();
      }
    });
    this.statePaint = new Map();
    this.bike.traverse(object=>{
      const name = framePaint[this.model]?.material;
      for (const material of [].concat(object.material || [])) {
        if (material.name===name && material.color) {
          this.statePaint.set(material,material.color.clone());
        }
      }
    });
    this.resizeObserver = new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(this.host);
    this.resize();
    this.overview();
    renderer.setAnimationLoop(()=>{
      if (this.paused || document.hidden) return;
      this.controls.update();
      if (this.needsRender) {
        renderer.render(scene,this.camera);
        this.needsRender = false;
      }
    });
  }

  resize() {
    const {clientWidth:width,clientHeight:height} = this.host;
    if (!width || !height) return;
    this.renderer.setSize(width,height,false);
    this.camera.aspect = width/height;
    this.camera.updateProjectionMatrix();
    this.needsRender = true;
  }

  overview(side=1) {
    const target = this.bounds.getCenter(new Three.Vector3());
    const extent = this.bounds.getSize(new Three.Vector3());
    const direction = (extent.x>=extent.z
      ? new Three.Vector3(.42,.19,side)
      : new Three.Vector3(side,.19,.42)).normalize();
    const right = new Three.Vector3(direction.z,0,-direction.x).normalize();
    const up = new Three.Vector3().crossVectors(direction,right);
    const tanV = Math.tan(Three.MathUtils.degToRad(this.camera.fov/2));
    const tanH = tanV*this.camera.aspect;
    let distance = .8;
    const {min,max} = this.bounds;
    for (const x of [min.x,max.x]) {
      for (const y of [min.y,max.y]) {
        for (const z of [min.z,max.z]) {
          const point = new Three.Vector3(x,y,z).sub(target);
          distance = Math.max(distance,point.dot(direction)+Math.abs(point.dot(up))/tanV,
                                        point.dot(direction)+Math.abs(point.dot(right))/tanH);
        }
      }
    }
    this.camera.position.copy(target.clone().addScaledVector(direction,distance*1.02));
    this.controls.target.copy(target);
    this.controls.update();
    this.needsRender = true;
  }

  setFinish(finish) {
    const color = framePaint[this.model]?.colors[finish];
    for (const [material,original] of this.statePaint) {
      material.color.copy(original);
      if (color) material.color.set(color);
    }
    this.needsRender = true;
  }

  dispose() {
    this.renderer?.setAnimationLoop(null);
    this.resizeObserver?.disconnect();
    this.controls?.dispose();
    this.environment?.dispose();
    const resources = new Set();
    this.bike?.traverse(node=>{
      if (node.geometry) resources.add(node.geometry);
      for (const material of [].concat(node.material || [])) {
        resources.add(material);
        for (const value of Object.values(material)) if (value?.isTexture) resources.add(value);
      }
    });
    for (const resource of resources) resource.dispose();
    this.renderer?.dispose();
    this.host.replaceChildren();
  }
}
