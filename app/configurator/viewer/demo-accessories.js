import * as T from 'three';
export function createDemoAccessories(materials,cad={}){
 const dark=materials.paint,metal=materials.steel,cloth=new T.MeshStandardMaterial({color:0x454b40,roughness:.95}),strap=new T.MeshStandardMaterial({color:0x242922,roughness:.85}),screen=materials.screen,groups={};
 const group=(id,node,anchor)=>{const g=new T.Group();g.name='Accessory / '+id;g.userData={demoAccessory:true,engineeringValidated:false,mountedTo:node,anchor};groups[id]=g;return g;};
 const box=(parent,size,pos,material=dark)=>{const o=new T.Mesh(new T.BoxGeometry(...size),material);o.position.set(...pos);parent.add(o);return o;};
 const tube=(parent,points,r=.004,material=dark)=>{const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),o=new T.Mesh(new T.TubeGeometry(curve,Math.max(12,points.length*5),r,8,false),material);parent.add(o);return o;};
 const cylinder=(parent,r,height,pos,material=dark)=>{const o=new T.Mesh(new T.CylinderGeometry(r,r,height,20),material);o.position.set(...pos);parent.add(o);return o;};
 const clamp=(parent,pos,r=.014)=>{const o=new T.Mesh(new T.TorusGeometry(r,.003,8,24),strap);o.position.set(...pos);parent.add(o);return o;};
 const center=(id,fallback)=>cad[id]?.getCenter(new T.Vector3()).toArray()||fallback;
 const rear=center(127,[-1.19,0,0]),post=cad[7],deck=cad[117]?.max.y??.41,radius=cad[127]?(cad[127].max.y-cad[127].min.y)/2:.381;

 // Open horseshoe around the rear tyre: no closing bar through the wheel.
 const lockX=rear[0]+.22,tyreTop=rear[1]+Math.sqrt(radius*radius-.22*.22),lockBottom=tyreTop-.045,lockTop=tyreTop+.085;
 const lock=group('frame-lock',169,[lockX,lockBottom,0]);
 tube(lock,[[lockX,lockBottom,-.068],[lockX,lockTop-.03,-.072],[lockX,lockTop,0],[lockX,lockTop-.03,.072],[lockX,lockBottom,.068]],.009);
 for(const z of [-.069,.069]){box(lock,[.035,.045,.026],[lockX,lockBottom,z]);tube(lock,[[lockX,lockBottom-.02,z],[lockX-.015,.18,z]],.0045,metal);}
 box(lock,[.008,.012,.012],[lockX+.02,lockBottom,-.069],metal);

 // The alarm is strapped to the actual seatpost, rather than floating by the frame.
 const alarmY=(post?.getCenter(new T.Vector3()).y??.391)-.026,postFraction=post?(alarmY-post.min.y)/(post.max.y-post.min.y):.4,alarmX=post?T.MathUtils.lerp(post.max.x-.018,post.min.x+.018,postFraction):-.81;
 const alarm=group('alarm',7,[alarmX,alarmY,.03]);box(alarm,[.052,.027,.035],[alarmX,alarmY,.065]);
 tube(alarm,[[alarmX-.025,alarmY,-.032],[alarmX+.025,alarmY,-.032],[alarmX+.025,alarmY,.035],[alarmX-.025,alarmY,.035],[alarmX-.025,alarmY,-.032]],.004,strap);box(alarm,[.026,.019,.025],[alarmX,alarmY,.041]);
 for(let i=0;i<4;i++)box(alarm,[.024,.0015,.002],[alarmX,alarmY+.014,.053+i*.007],metal);cylinder(alarm,.0028,.002,[alarmX+.019,alarmY+.016,.075],materials.red);

 const front=group('front-carrier',105,[-.16,.34,0]);
 for(const z of [-.14,.14])tube(front,[[-.16,.34,z*.5],[.08,.50,z],[.30,.50,z]],.006);
 tube(front,[[.30,.50,-.14],[.32,.50,0],[.30,.50,.14]],.006);tube(front,[[.02,.50,-.14],[0,.50,0],[.02,.50,.14]],.006);
 for(let i=0;i<5;i++)tube(front,[[.025+i*.066,.50,-.13],[.025+i*.066,.50,.13]],.0035);
 for(const z of [-.08,.08]){tube(front,[[-.18,.40,z],[.11,.49,z]],.004);box(front,[.025,.035,.018],[-.16,.34,z*.875]);}

 // The hooks meet the measured top of the original CAD carrier.
 const rackCenter=center(117,[-1.2326,.194,0]),bagX=rackCenter[0],bag=group('side-bag',117,[bagX,deck,0]);
 for(const [name,z]of [['left',-.16],['right',.16]]){
  const one=new T.Group();one.name=name;one.position.y=deck-.32;bag.add(one);const sign=Math.sign(z);
  box(one,[.29,.25,.10],[bagX,.15,z],cloth);box(one,[.30,.035,.108],[bagX,.286,z],cloth);
  for(const x of [bagX-.09,bagX+.09]){box(one,[.017,.23,.006],[x,.16,z+sign*.054],strap);box(one,[.037,.026,.008],[x,.235,z+sign*.058],metal);tube(one,[[x,.32,sign*.067],[x,.32,sign*.092],[x,.287,sign*.112]],.005,strap);}
  tube(one,[[bagX-.06,.3,z],[bagX-.06,.326,z],[bagX+.06,.326,z],[bagX+.06,.3,z]],.004,strap);
 }

 const display=center(80,[-.241,.725,0]),phoneX=display[0]-.004,phoneY=display[1],phoneZ=.09,phone=group('phone-mount',80,[phoneX,phoneY,phoneZ]);
 clamp(phone,[phoneX,phoneY,phoneZ]);cylinder(phone,.012,.045,[phoneX,phoneY+.026,phoneZ]);box(phone,[.012,.10,.065],[phoneX,phoneY+.095,phoneZ]);box(phone,[.002,.084,.053],[phoneX-.007,phoneY+.097,phoneZ],screen);box(phone,[.004,.025,.078],[phoneX+.003,phoneY+.078,phoneZ],strap);

 // Frame mount is ray-cast against the actual right-hand panel in P5Viewer.
 const mount=cad.frameMount||[-.49,.31,.055],bx=mount[0],by=mount[1],bz=mount[2]+.055,bottle=group('bottle-kit',25,mount);
 const bottleMaterial=new T.MeshPhysicalMaterial({color:0xaaa99f,metalness:.65,roughness:.38});cylinder(bottle,.029,.17,[bx,by,bz],bottleMaterial);cylinder(bottle,.021,.024,[bx,by+.097,bz],strap);
 box(bottle,[.034,.105,.006],[bx,by,mount[2]+.008],strap);for(const offset of [-.035,.035]){const bolt=cylinder(bottle,.005,.026,[bx,by+offset,mount[2]+.016],metal);bolt.rotation.x=Math.PI/2;}
 for(const x of [bx-.024,bx+.024])tube(bottle,[[x,by-.085,mount[2]+.012],[x,by-.085,bz+.035],[x,by+.035,bz+.035]],.0035);
 tube(bottle,[[bx-.024,by-.035,bz],[bx,by-.048,bz+.035],[bx+.024,by-.035,bz]],.0035);

 const mirror=group('mirror-set','77 / 78','Inner edge of both grips');
 for(const [id,sign]of [[77,-1],[78,1]]){const grip=center(id,[-.285,.714,sign*.305]),z=sign*(Math.abs(grip[2])-.076),x=grip[0],y=grip[1]+.005;clamp(mirror,[x,y,z]);tube(mirror,[[x,y,z],[x-.015,y+.115,sign*.33],[x+.035,y+.175,sign*.41]],.0035);const glass=new T.Mesh(new T.SphereGeometry(1,20,12),new T.MeshPhysicalMaterial({color:0x8a959a,metalness:1,roughness:.09}));glass.position.set(x+.035,y+.175,sign*.41);glass.scale.set(.007,.036,.052);mirror.add(glass);}
 return groups;
}
