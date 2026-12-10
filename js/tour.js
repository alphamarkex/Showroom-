/* Cam Wood 3D showroom tour — Three.js r128. Exposes window.CamTour.open(opts) / close(). */
(function(){
const T=window.THREE;
const DOORS={
  left:[["CW-045","membrane"],["CW-012","membrane"],["CW-030","membrane"],["CW-110","double"],["CW-056","membrane"],["CW-064","membrane"],["CW-115","double"],["CW-020","membrane"]],
  right:[["CW-075","texture"],["CW-090","texture"],["KD-05","digital"],["KD-30","digital"],["CW-100","texture"],["KD-12","digital"],["KD-41","digital"],["CW-088","texture"]],
  back:[["W-11","jali"],["W-06","glass"]]
};
const NAMES={membrane:"Membrane Door",texture:"Texture Door",double:"Double Door",digital:"Digital Door",glass:"Glass Door",window:"Solid Wood Window",jali:"Jali & Glass Window"};
const L=11,HW=5,H=4.4,EYE=1.62;           // room: z 0..-22, x -5..5
let renderer,scene,camera,root,ui,raf=0,built=false,opts={};
let yaw=0,pitch=-.04,pos=new T.Vector3(0,EYE,-1.6),anim=null,keys={},hold=0;
const doors=[];let cur=-1;

function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.anisotropy=4;return t}
function marble(){return canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#e9e3d9';g.fillRect(0,0,w,h);
  for(let i=0;i<9000;i++){g.fillStyle=`rgba(${150+Math.random()*60|0},${140+Math.random()*50|0},${125+Math.random()*40|0},${Math.random()*.05})`;g.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*5,2+Math.random()*5)}
  g.lineCap='round';for(let i=0;i<22;i++){g.strokeStyle=`rgba(120,110,100,${.05+Math.random()*.1})`;g.lineWidth=.6+Math.random()*2.2;g.beginPath();let x=Math.random()*w,y=Math.random()*h;g.moveTo(x,y);for(let k=0;k<5;k++){x+=(Math.random()-.3)*260;y+=(Math.random()-.5)*200;g.quadraticCurveTo(x-60,y+40,x,y)}g.stroke()}
  g.strokeStyle='rgba(90,80,70,.35)';g.lineWidth=2;g.strokeRect(1,1,w-2,h-2)})}
function cone(){return canvasTex(256,512,(g,w,h)=>{const gr=g.createRadialGradient(w/2,0,4,w/2,h*.15,h*.95);gr.addColorStop(0,'rgba(255,236,200,.95)');gr.addColorStop(.35,'rgba(255,226,180,.35)');gr.addColorStop(1,'rgba(255,220,170,0)');g.fillStyle=gr;g.beginPath();g.moveTo(w*.42,0);g.lineTo(w*.58,0);g.lineTo(w,h);g.lineTo(0,h);g.closePath();g.fill()})}
function plate(code,fam){return canvasTex(512,96,(g,w,h)=>{g.fillStyle='#15222b';g.fillRect(0,0,w,h);g.fillStyle='#6fd6df';g.font='600 40px Jost, Arial, sans-serif';g.textBaseline='middle';g.fillText(code,22,h/2);const cw=g.measureText(code).width;g.fillStyle='#d9d2c4';g.font='300 28px Jost, Arial, sans-serif';g.fillText(NAMES[fam],22+cw+22,h/2+2)})}

function build(){
  renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.75));renderer.outputEncoding=T.sRGBEncoding;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
  ui.stage.appendChild(renderer.domElement);
  scene=new T.Scene();scene.background=new T.Color(0x1a1612);scene.fog=new T.Fog(0x1a1612,18,34);
  camera=new T.PerspectiveCamera(62,1,.05,60);camera.rotation.order='YXZ';
  scene.add(new T.HemisphereLight(0xfff1dc,0x3a2c20,.5));scene.add(new T.AmbientLight(0xffffff,.12));
  for(let i=0;i<5;i++){const p=new T.PointLight(0xffd6a0,1.05,10,2);p.position.set(0,H-.4,-2.5-i*4.3);scene.add(p)}
  const teal=new T.PointLight(0x39c6d3,1.3,6,2);teal.position.set(0,2.6,-20);scene.add(teal);

  const loader=new T.TextureLoader();const tex=u=>{const t=loader.load(u);t.encoding=T.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t};
  const wallM=new T.MeshLambertMaterial({color:0xe3d8c8}),ceilM=new T.MeshLambertMaterial({color:0x2b2622}),woodM=new T.MeshStandardMaterial({color:0x5a3418,roughness:.55,metalness:.05});
  const darkM=new T.MeshStandardMaterial({color:0x0f1417,roughness:.7}),glowM=new T.MeshBasicMaterial({color:0xfff1d6});
  root=new T.Group();scene.add(root);
  const box=(w,h,d,m,x,y,z,g=root)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);g.add(o);return o};
  // shell
  box(.2,H,2*L+.4,wallM,-HW-.1,H/2,-L);box(.2,H,2*L+.4,wallM,HW+.1,H/2,-L);box(2*HW,H,.2,wallM,0,H/2,-2*L-.1);
  box(2*HW+.4,.2,2*L+.4,ceilM,0,H+.1,-L);
  // entrance: glass front with wooden canopy band
  box(2*HW,.5,.25,woodM,0,H-.25,.05);[-HW+.05,-1.6,1.6,HW-.05].forEach(x=>box(.08,H-.5,.08,darkM,x,(H-.5)/2,0));
  const glass=new T.Mesh(new T.PlaneGeometry(2*HW,H-.5),new T.MeshBasicMaterial({color:0x0b1a26,transparent:true,opacity:.55}));glass.position.set(0,(H-.5)/2,.04);glass.rotation.y=Math.PI;root.add(glass);
  // skirting + ceiling track lines + downlights
  box(.04,.12,2*L,darkM,-HW+.02,.06,-L);box(.04,.12,2*L,darkM,HW-.02,.06,-L);
  [-2.2,2.2].forEach(x=>{box(.06,.05,2*L-1,darkM,x,H-.03,-L);for(let z=-2;z>-2*L+1;z-=2.4){box(.12,.18,.12,darkM,x,H-.15,z)}});
  for(let z=-1.5;z>-2*L;z-=3){const d=new T.Mesh(new T.CircleGeometry(.09,20),glowM);d.rotation.x=Math.PI/2;d.position.set(0,H-.005,z);root.add(d)}
  // warm cove light strips along wall tops
  [-HW+.03,HW-.03].forEach(x=>{const s=new T.Mesh(new T.PlaneGeometry(2*L,.05),glowM);s.position.set(x,H-.25,-L);s.rotation.y=x<0?Math.PI/2:-Math.PI/2;root.add(s)});

  const coneT=cone(),coneM=new T.MeshBasicMaterial({map:coneT,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.26});
  const addDoor=(code,fam,x,z,ry,side)=>{const h=2.2,w=h*.49;const g=new T.Group();g.position.set(x,0,z);g.rotation.y=ry;root.add(g);
    box(w+.24,.12,.14,woodM,0,h+.06,.04,g);box(.12,h,.14,woodM,-w/2-.06,h/2,.04,g);box(.12,h,.14,woodM,w/2+.06,h/2,.04,g);
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex(`img/cat/${code}.jpg`),roughness:.45,metalness:.02}));m.position.set(0,h/2,.03);g.add(m);
    const pl=new T.Mesh(new T.PlaneGeometry(.9,.17),new T.MeshBasicMaterial({map:plate(code,fam)}));pl.position.set(0,h+.32,.02);g.add(pl);
    const c=new T.Mesh(new T.PlaneGeometry(2.3,3.6),coneM);c.position.set(0,H-1.8,.015);g.add(c);
    box(.14,.22,.14,darkM,0,H-.12,.5,g);
    m.userData.door=doors.length;const n=new T.Vector3(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),ry);
    doors.push({code,fam,mesh:m,pos:new T.Vector3(x,0,z),n,yaw:ry,side})};
  DOORS.left.forEach(([c,f],i)=>addDoor(c,f,-HW+.01,-3-i*2.35,Math.PI/2,'left'));
  DOORS.right.forEach(([c,f],i)=>addDoor(c,f,HW-.01,-3-i*2.35,-Math.PI/2,'right'));
  DOORS.back.forEach(([c,f],i)=>addDoor(c,f,[-3.6,3.6][i],-2*L+.01,0,'back'));
  // logo wall + reception desk
  box(4.4,2.6,.12,darkM,0,1.9+.05,-2*L+.08);
  const logo=new T.Mesh(new T.PlaneGeometry(3.4,3.4*168/720),new T.MeshBasicMaterial({map:tex('img/brand/wordmark.png'),transparent:true}));logo.position.set(0,2.35,-2*L+.15);root.add(logo);
  box(3.2,1.05,.8,new T.MeshStandardMaterial({color:0xf3efe8,roughness:.3}),0,.52,-2*L+2.2);box(3.24,.03,.84,glowM,0,.1,-2*L+2.2);box(3.3,.06,.9,new T.MeshStandardMaterial({color:0xfafafa,roughness:.2}),0,1.08,-2*L+2.2);
  // wooden slat partitions flanking reception (like the real showroom)
  [-2.4,2.4].forEach(cx=>{for(let i=0;i<7;i++)box(.07,3.2,.16,woodM,cx+(i-3)*.17,1.6,-2*L+3.6)});
  // plants
  const potM=new T.MeshStandardMaterial({color:0x2a2a2c,roughness:.5}),leafM=new T.MeshLambertMaterial({color:0x4e7d35,side:T.DoubleSide});
  const plant=(x,z)=>{const p=new T.Mesh(new T.CylinderGeometry(.28,.2,.6,20),potM);p.position.set(x,.3,z);root.add(p);for(let i=0;i<14;i++){const l=new T.Mesh(new T.SphereGeometry(.5,8,6),leafM);l.scale.set(.09,.6,.02);const a=i/14*Math.PI*2;l.position.set(x+Math.cos(a)*.2,1.05,z+Math.sin(a)*.2);l.rotation.set(Math.sin(a)*.6,a,Math.cos(a)*.6);root.add(l)}};
  [[-4.2,-1.2],[4.2,-1.2],[-1.9,-2*L+2.2],[1.9,-2*L+2.2]].forEach(([x,z])=>plant(x,z));
  // reflection: mirrored copy under a glossy, slightly see-through marble floor
  const mirror=root.clone();mirror.scale.y=-1;scene.add(mirror);
  const mt=marble();mt.wrapS=mt.wrapT=T.RepeatWrapping;mt.repeat.set(2*HW/1.2,2*L/1.2);
  const floor=new T.Mesh(new T.PlaneGeometry(2*HW,2*L),new T.MeshStandardMaterial({map:mt,roughness:.22,metalness:.05,transparent:true,opacity:.84}));floor.rotation.x=-Math.PI/2;floor.position.set(0,0,-L);floor.userData.floor=1;scene.add(floor);
  ui.floor=floor;built=true;
}

function size(){const w=ui.stage.clientWidth,h=ui.stage.clientHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.fov=w<h?74:62;camera.updateProjectionMatrix()}
const clampPos=p=>{p.x=Math.max(-HW+.9,Math.min(HW-.9,p.x));p.z=Math.max(-2*L+3,Math.min(-.8,p.z))};
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
function walk(toPos,toYaw,toPitch=-.04){const fy=yaw,d=((toYaw-fy+Math.PI*3)%(Math.PI*2))-Math.PI;anim={t:0,dur:Math.min(2.2,.8+pos.distanceTo(toPos)*.18),from:pos.clone(),to:toPos,fy,ty:fy+d,fp:pitch,tp:toPitch}}
function visit(i){cur=(i+doors.length)%doors.length;const d=doors[cur];const por=ui.stage.clientWidth<ui.stage.clientHeight;const p=d.pos.clone().add(d.n.clone().multiplyScalar(d.side==='back'?(por?3.6:3):(por?3.3:2.3)));p.y=EYE;clampPos(p);walk(p,d.yaw,por?-.02:-.08);info(d)}
function info(d){ui.code.textContent=d.code;ui.fam.textContent=NAMES[d.fam];ui.card.hidden=false}
let last=0;
function loop(t){raf=requestAnimationFrame(loop);const dt=Math.min(.05,(t-last)/1000||0);last=t;
  if(anim){anim.t+=dt/anim.dur;const k=ease(Math.min(1,anim.t));pos.lerpVectors(anim.from,anim.to,k);yaw=anim.fy+(anim.ty-anim.fy)*k;pitch=anim.fp+(anim.tp-anim.fp)*k;if(anim.t>=1)anim=null}
  const f=(keys.w||keys.arrowup?1:0)-(keys.s||keys.arrowdown?1:0)+hold,s=(keys.d?1:0)-(keys.a?1:0);
  if(keys.arrowleft)yaw+=1.6*dt;if(keys.arrowright)yaw-=1.6*dt;
  if(f||s){anim=null;const v=new T.Vector3(s,0,-f).normalize().multiplyScalar(2.6*dt).applyAxisAngle(new T.Vector3(0,1,0),yaw);pos.add(v);clampPos(pos)}
  camera.position.copy(pos);camera.position.y=EYE+Math.sin(t/900)*.004;camera.rotation.set(pitch,yaw,0);renderer.render(scene,camera)}

function bind(){
  const el=renderer.domElement;let down=null;const ray=new T.Raycaster(),v2=new T.Vector2();
  el.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,m:0};el.setPointerCapture(e.pointerId)});
  el.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;down.m+=Math.abs(dx)+Math.abs(dy);const k=e.pointerType==='touch'?.006:.0042;yaw+=dx*k;pitch=Math.max(-.7,Math.min(.6,pitch+dy*k));down.x=e.clientX;down.y=e.clientY;if(down.m>6)anim=null});
  el.addEventListener('pointerup',e=>{if(!down)return;const tap=down.m<8;down=null;if(!tap)return;const r=el.getBoundingClientRect();v2.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(v2,camera);
    const hits=ray.intersectObjects([...doors.map(d=>d.mesh),ui.floor]);if(!hits.length)return;const o=hits[0].object;
    if(o.userData.door!==undefined)visit(o.userData.door);else{const p=hits[0].point.clone();p.y=EYE;clampPos(p);walk(p,yaw,pitch);ui.card.hidden=true}});
  el.addEventListener('wheel',e=>{e.preventDefault();const v=new T.Vector3(0,0,Math.sign(e.deltaY)*.6).applyAxisAngle(new T.Vector3(0,1,0),yaw);anim=null;pos.add(v);clampPos(pos)},{passive:false});
  addEventListener('keydown',e=>{if(!ui.root.classList.contains('open'))return;const k=e.key.toLowerCase();if(k==='escape')return close();keys[k]=1;if(k.startsWith('arrow')||'wasd'.includes(k))e.preventDefault()});
  addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=0});
  addEventListener('resize',()=>{if(built)size()});
  const hb=(b,v)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();hold=v;anim=null});['pointerup','pointerleave','pointercancel'].forEach(n=>b.addEventListener(n,()=>hold=0))};
  hb(ui.fwd,1);hb(ui.back,-1);
  ui.next.onclick=()=>visit(cur+1);ui.prev.onclick=()=>visit(cur-1);
  ui.enq.onclick=()=>{const d=doors[cur];close();opts.onEnquire&&opts.onEnquire(d.code,d.fam)};
  ui.x.onclick=close;
}
function open(o){opts=o||{};ui=opts.ui;ui.root.classList.add('open');document.documentElement.style.overflow='hidden';
  if(!built){try{build();bind()}catch(err){ui.err.hidden=false;console.error(err);return}}
  size();last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);
  setTimeout(()=>ui.hint.classList.add('gone'),5200)}
function close(){if(!ui)return;ui.root.classList.remove('open');document.documentElement.style.overflow='';cancelAnimationFrame(raf);keys={};hold=0;opts.onClose&&opts.onClose()}
window.CamTour={open,close};
})();
