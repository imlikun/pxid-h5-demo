// Reflection-only studio. Baked once into PMREM, never added to the vehicle scene.
// Fixed world-space softboxes create genuine view-dependent PBR reflections.
export function createStudioEnvironment(T){
  const scene=new T.Scene();scene.background=new T.Color(0x454545);
  const geometry=new T.PlaneGeometry(1,1),target=new T.Vector3(0,1.15,0);
  const panels=[
    {name:'key-softbox',position:[-4,1.8,5],width:3.6,height:4.2,intensity:6,color:0xfffaf4},
    {name:'rear-softbox',position:[4,1.8,-5],width:3.6,height:4.2,intensity:5,color:0xffffff},
    {name:'right-strip',position:[6,1.8,1],width:1.3,height:5,intensity:8,color:0xf5f8ff},
    {name:'left-strip',position:[-6,1.8,-1],width:1.3,height:5,intensity:7,color:0xffffff},
    {name:'front-fill',position:[0,3.5,6],width:6,height:2.5,intensity:2.2,color:0xffffff},
    {name:'ceiling-strip',position:[0,7,0],width:7,height:3,intensity:5,color:0xffffff},
  ];
  const material=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide,toneMapped:false});
  function card(name,position,width,height,color){
    const mesh=new T.Mesh(geometry,material(color));mesh.name=name;mesh.position.set(...position);mesh.scale.set(width,height,1);mesh.lookAt(target);scene.add(mesh);return mesh;
  }
  for(const panel of panels)card(panel.name,panel.position,panel.width,panel.height,new T.Color(panel.color).multiplyScalar(panel.intensity));
  // Negative fill separates the broad white reflection bands from the dark gaps.
  card('front-negative-fill',[2.8,1.7,5.8],.6,4,new T.Color(0x080808));
  card('rear-negative-fill',[-2.8,1.7,-5.8],.6,4,new T.Color(0x080808));
  const floor=new T.Mesh(geometry,material(new T.Color(0x717171)));floor.name='studio-grey-floor';floor.rotation.x=-Math.PI/2;floor.position.y=-.3;floor.scale.set(30,30,1);scene.add(floor);
  const metadata={type:'softbox-studio',reflectionSpace:'world',panelNames:panels.map(p=>p.name),resolution:256};
  return {scene,metadata,dispose(){geometry.dispose();scene.traverse(o=>{if(o.isMesh)o.material.dispose();});}};
}
