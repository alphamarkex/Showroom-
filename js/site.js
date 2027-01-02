/* Cam Wood — shared script for every page. Each block runs only when its elements are on the page. */
{
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[m]);
const G={membrane:"Membrane Doors",texture:"Texture Doors",double:"Double Doors",digital:"Digital Doors",glass:"Glass Doors",window:"Solid Wood Windows",jali:"Jali & Glass Windows",plain:"Single Doors – Plain Panel",carved:"Single Doors – Carved & Designer",god:"Single Doors – God Designs",plank:"Plank Doors","pvc-doors-with-frame":"PVC Doors with Frame","fiber-window-sets-frb":"Fiber Window Sets (FRB)","fiber-windows-frb":"Fiber Windows (FRB)","sagwan-doors":"Sagwan Doors","cnc-sagwan-doors":"CNC Sagwan Doors","membrane-glass-doors":"Membrane Glass Doors","membrane-double-jali-doors":"Membrane Double Jali Doors","plywood":"Plywood"};
const GD={membrane:"Pure in look and feel, with smooth, clean surfaces pressed with elegant carved patterns.",texture:"Deep, tactile grain textures in rich tones, from honey teak to dark wenge.",double:"Grand twin-leaf entrances for main doors, pooja rooms and wide openings.",digital:"Vivid printed designs, from florals and abstracts to devotional art, sealed under a lasting finish.",glass:"Wooden doors with frosted glass panels that let soft light flow between rooms.",window:"Solid wood window frames in classic and arched styles.",jali:"Windows and doors combining fine jali mesh with glass for light, air and privacy.",plain:"Clean single-door designs with simple, elegant panel detailing.",carved:"Decorative single doors with carved and designer patterns.",god:"Single-door designs featuring devotional artwork.",plank:"Classic plank-style doors.","pvc-doors-with-frame":"PVC doors with matching frames in wood-grain and decorative finishes.","fiber-window-sets-frb":"Complete FRB fibre window sets in coordinated styles.","fiber-windows-frb":"Individual FRB fibre window designs and matching panels.","sagwan-doors":"Carved and classic Sagwan wooden door designs.","cnc-sagwan-doors":"Precision CNC-cut Sagwan door designs.","membrane-glass-doors":"Membrane-finish doors with decorative glass details.","membrane-double-jali-doors":"Membrane doors with double jali detailing.","plywood":"Plywood and board products."};
const SPEC={membrane:[["Material","100% seasoned, treated wood"],["Surface","Membrane pressed"],["Sizes","Made to measure"]],texture:[["Material","100% seasoned, treated wood"],["Surface","Textured grain finish"],["Sizes","Made to measure"]],double:[["Leaves","Twin"],["Material","Seasoned, treated wood"],["Use","Main doors, pooja rooms"]],digital:[["Print","High-definition digital"],["Finish","Sealed, lasting coat"],["Sizes","Made to measure"]],glass:[["Glass","Frosted panels"],["Frame","Solid wood"],["Sizes","Made to measure"]],window:[["Frame","Solid wood"],["Styles","Classic and arched"],["Sizes","Made to measure"]],jali:[["Panel","Jali mesh with glass"],["Frame","Solid wood"],["Sizes","Made to measure"]],plain:[["Type","Single door"],["Design","Plain panel"],["Sizes","Made to measure"]],carved:[["Type","Single door"],["Design","Carved / designer"],["Sizes","Made to measure"]],god:[["Type","Single door"],["Design","Devotional artwork"],["Sizes","Made to measure"]],plank:[["Type","Plank door"],["Sizes","Made to measure"]]};
const FAMS=[
 ["plain",G.plain,"Single Door 03","single-doors-plain-panel"],
 ["carved",G.carved,"Single Door 47","single-doors-carved-designer"],
 ["god",G.god,"Single Door 25","single-doors-god-designs"],
 ["double",G.double,"Double Door 05","double-doors"],
 ["plank",G.plank,"Plank Door 01","plank-doors"],
 ["membrane",G.membrane,"CW-002",""],
 ["texture",G.texture,"CW-073",""],
 ["digital",G.digital,"KD-05",""],
 ["glass",G.glass,"W-06",""],
 ["windows","Windows & Jali Glass","W-13",""],
 ["pvc-doors-with-frame",G["pvc-doors-with-frame"],"Greenply Commandoo Mahogany Wood 108",""],
 ["fiber-window-sets-frb",G["fiber-window-sets-frb"],"Blue Glass Set of Three",""],
 ["fiber-windows-frb",G["fiber-windows-frb"],"Blue Glass Arch Left",""],
 ["sagwan-doors",G["sagwan-doors"],"Ganesh Carved",""],
 ["cnc-sagwan-doors",G["cnc-sagwan-doors"],"Sunburst Carved",""],
 ["membrane-glass-doors",G["membrane-glass-doors"],"Pooja Om Swastik Kalash",""],
 ["membrane-double-jali-doors",G["membrane-double-jali-doors"],"Wood Finish Jali Window",""],
 ["plywood",G.plywood,"Cam Wood Marine BWP",""]
];
const STATIC=window.CW_ITEMS||[];
const EXTRA=window.CW_EXTRA_ITEMS||[];
let items=STATIC.map(([c,g])=>({c,g,n:"",d:"",img:`img/cat/${c}.jpg`})).concat(EXTRA);
const famOf=f=>f==='windows'?['window','jali']:[f];
const countOf=f=>items.filter(x=>famOf(f).includes(x.g)).length;
const imageCard=(src,alt,variant="")=>`<span class="door-box${variant?` ${variant}`:""}">${src?`<img src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async">`:``}</span>`;
const familyLabel=g=>G[g]||(g==="window"||g==="jali"?"Windows & Jali Glass":String(g||"").replace(/^./,s=>s.toUpperCase()));
const categorySlug=v=>String(v||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
let liveDone=null;
const live=()=>liveDone||(liveDone=Promise.all([
 fetch('api/products.php',{cache:'no-store'}).then(r=>r.ok?r.json():null).catch(()=>null),
 fetch('products.json',{cache:'no-store'}).then(r=>r.ok?r.json():[]).catch(()=>[])
]).then(([d,products])=>{
  if(d&&Array.isArray(d.products)&&d.products.length)items=d.products.filter(p=>G[p.family]).map(p=>({c:String(p.code),g:p.family,n:String(p.name||''),d:String(p.description||''),img:String(p.image||'')})).concat(EXTRA);
  const added=(Array.isArray(products)?products:[]).map((p,i)=>({c:"NEW-"+String(i+1).padStart(3,"0"),g:categorySlug(p.category),n:String(p.name||""),d:"",img:String(p.image||""),catalogueOnly:true}));
  items=items.concat(added);
  return items
}));
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const codeRe=/^[A-Z0-9][A-Z0-9-]{0,39}$/;

/* ---------- menu ---------- */
const nav=$('nav'),links=$('links'),menu=$('menu');
if(menu){menu.onclick=()=>{const o=links.classList.toggle('open');menu.setAttribute('aria-expanded',o)};
 links.addEventListener('click',()=>{links.classList.remove('open');menu.setAttribute('aria-expanded','false')})}

/* ---------- reveal on scroll ---------- */
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{threshold:.12});
const watch=()=>document.querySelectorAll('.rv:not(.in)').forEach(el=>io.observe(el));watch();

/* ---------- loading screen (home) ---------- */
if($('pre')){const bar=$('barI'),srcs=['img/file_0000000052389210a9a7b5a2d4d1a56a.png','img/file_0000000069d09210a4e568c5bc2a7303.png'];let got=0;const t0=Date.now();
 const finish=()=>{bar.style.width='100%';setTimeout(()=>$('pre').classList.add('done'),450)};
 const step=()=>{got++;bar.style.width=(got/(srcs.length+1)*100)+'%';if(got===srcs.length+1)setTimeout(finish,Math.max(0,1400-(Date.now()-t0)))};
 srcs.forEach(u=>{const im=new Image();im.onload=im.onerror=()=>(im.decode?im.decode().catch(()=>{}):Promise.resolve()).then(step);im.src=u});
 (document.fonts?document.fonts.ready:Promise.resolve()).then(step,step);setTimeout(finish,7000)}

/* ---------- scroll effects: fly-through, parallax, solid menu ---------- */
const cl=x=>Math.max(0,Math.min(1,x)),seg=(p,a,b)=>cl((p-a)/(b-a)),ease=t=>t*t*(3-2*t);
const fly=$('top')&&$('top').classList.contains('fly')?$('top'):null;
const ext=$('lyExt'),door=$('lyDoor'),cream=$('cream'),tx=[1,2,3,4].map(i=>$('t'+i)),cue=$('cue');
const hero=document.querySelector('.phero,.tourS');
let cur=0,first=true;
const frame=()=>{
 if(fly){const r=fly.getBoundingClientRect(),target=cl(-r.top/(r.height-innerHeight));const zk=innerWidth<innerHeight?1.15:1;
  cur=first||still?target:cur+(target-cur)*.09;first=false;if(Math.abs(target-cur)<.0004)cur=target;const p=cur;
  ext.style.transform=`translate3d(0,0,0) scale(${1+1.9*zk*ease(seg(p,0,.5))})`;ext.style.opacity=1-ease(seg(p,.4,.52));
  door.style.opacity=ease(seg(p,.4,.52));door.style.transform=`translate3d(0,0,0) scale(${1+(zk>1?1.1:.75)*ease(seg(p,.42,1))})`;
  cream.style.opacity=ease(seg(p,.92,1));
  tx[0].style.opacity=1-ease(seg(p,0,.1));tx[0].style.transform=`translate3d(0,${-seg(p,0,.1)*60}px,0)`;
  [[1,.1,.17,.3,.36],[2,.48,.54,.64,.7],[3,.76,.82,.9,.94]].forEach(([k,a,b,c,d])=>{const o=ease(seg(p,a,b))-ease(seg(p,c,d));tx[k].style.opacity=o;tx[k].style.transform=`translate3d(0,${(1-seg(p,a,b))*30-seg(p,c,d)*30}px,0) scale(${.96+.04*seg(p,a,b)})`});
  cue.style.opacity=.8-seg(p,0,.05);nav.classList.toggle('solid',r.bottom<80)}
 else nav.classList.toggle('solid',hero?hero.getBoundingClientRect().bottom<90:scrollY>40);
 /* Product-card images stay static: no parallax or zoom that can clip door edges. */
};
let lenis=null;
try{if(window.Lenis&&!still)lenis=window._lenis=new Lenis({duration:1.25,easing:x=>Math.min(1,1.001-Math.pow(2,-10*x)),smoothWheel:true,touchMultiplier:1.4})}catch(e){lenis=null}
const loop=tm=>{if(lenis)lenis.raf(tm);frame();requestAnimationFrame(loop)};requestAnimationFrame(loop);
const goTo=el=>{if(!el)return;if(lenis)lenis.scrollTo(el,{offset:-70,duration:1.6});else el.scrollIntoView({behavior:still?'auto':'smooth'})};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="#"]');if(!a||a.getAttribute('href').length<2)return;const el=document.querySelector(a.getAttribute('href'));if(!el)return;e.preventDefault();goTo(el)});

/* ---------- showroom details from the admin panel ---------- */
fetch('api/settings.php',{cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject()).then(d=>{if(!d||typeof d!=='object')return;
 const set=(id,v)=>{if(v&&$(id))$(id).textContent=v};
 const showroomAddress="Camwood Showroom, S 14/81A, 4-1B, Maldahiya Rd, opposite Singh Medical Hospital, Teliyabag, Varanasi, Uttar Pradesh 221002";
 const showroomHours='Monday – Saturday, 10:00 AM – 9:00 PM';
 const showroomPhone='9580466287';
 set('sAddr',showroomAddress);set('sHours',showroomHours);set('sPhone','9580466287 · 0542-4068679');set('fPhone',showroomPhone);set('fAddr',showroomAddress);
 const tel=String(d.phone||'').replace(/[^\d+]/g,'');if(tel)document.querySelectorAll('[data-tel]').forEach(a=>a.href='tel:'+tel);
 const wa=String(d.whatsapp||'').replace(/\D/g,'');if(wa){document.querySelectorAll('[data-wa]').forEach(a=>{a.href='https://wa.me/'+wa;a.hidden=false});if($('sWaBox'))$('sWaBox').hidden=false;if($('sWa'))$('sWa').href='https://wa.me/'+wa}
 if($('sNote'))$('sNote').hidden=true}).catch(()=>{});

/* ---------- home: family cards ---------- */
if($('fams')){const draw=()=>{
 const active=FAMS.filter(([k])=>countOf(k)>0);
 $('fams').innerHTML=active.map(([k,n,cover])=>{
  const sample=(cover&&items.find(x=>String(x.n||x.c||"").toLowerCase()===cover.toLowerCase()))||items.find(x=>famOf(k).includes(x.g));
  const src=sample?sample.img:'';
  return `<a class="fam rv" href="catalogue.html#${k}">${imageCard(src,n,k==="windows"?"window-cover":"")}<span class="fb"><b>${esc(n)}</b><small>${countOf(k)} designs</small><i aria-hidden="true">→</i></span></a>`;
 }).join('');
 const total=active.reduce((sum,[k])=>sum+countOf(k),0);
 const subtitle=$('collectionSubtitle');
 if(subtitle)subtitle.textContent=active.length===10&&total>300?'Ten families of doors and windows, over 300 designs':`${active.length} families of doors and windows, ${total} designs and counting`;
 watch();
};draw();live().then(draw)}

/* ---------- collection page ---------- */
if($('pcs')){const meta={membrane:[["Finish","Membrane pressed"]],texture:[["Surface","Textured grain"]],double:[["Leaves","Twin"]],digital:[["Print","High-definition"]],glass:[["Glass","Frosted"]],windows:[["Types","Solid wood, jali & glass"]]};
 const draw=()=>{
  const active=FAMS.filter(([k])=>countOf(k)>0);
  $('pcs').innerHTML=active.map(([k,n,cover],i)=>{
   const sample=(cover&&items.find(x=>String(x.n||"").toLowerCase()===cover.toLowerCase()))||items.find(x=>famOf(k).includes(x.g));
   const src=sample?sample.img:'';
   const total=countOf(k);
   return `<article class="pc"><div class="fr rv">${imageCard(src,n,k==="windows"?"window-cover":"")}</div>
    <div class="cap rv"><div class="no">No. ${String(i+1).padStart(2,'0')}</div><h3>${esc(n)}</h3><p>${GD[k==='windows'?'jali':k]}</p><div class="spec"><span>Designs <b>${total}</b></span>${(meta[k]||[]).map(([a,b])=>`<span>${a} <b>${b}</b></span>`).join('')}</div><a class="more" href="catalogue.html#${k}">VIEW ALL DESIGNS →</a></div></article>`;
  }).join('');
  const subtitle=$('collectionSubtitle');
  const total=active.reduce((sum,[k])=>sum+countOf(k),0);
  if(subtitle)subtitle.textContent=active.length===10&&total>300?'Ten families of doors and windows, over 300 designs':`${active.length} families of doors and windows, ${total} designs and counting`;
  watch();
 };
 draw();live().then(draw)}

/* ---------- catalogue page ---------- */
let list=[],li=0;
if($('grid')){
 const F=[["membrane","Membrane"],["texture","Texture"],["plain","Single – Plain Panel"],["carved","Single – Carved & Designer"],["god","Single – God Designs"],["double","Double"],["plank","Plank Doors"],["digital","Digital"],["glass","Glass Doors"],["windows","Windows & Jali"],["pvc-doors-with-frame",G["pvc-doors-with-frame"]],["fiber-window-sets-frb",G["fiber-window-sets-frb"]],["fiber-windows-frb",G["fiber-windows-frb"]],["sagwan-doors",G["sagwan-doors"]],["cnc-sagwan-doors",G["cnc-sagwan-doors"]],["membrane-glass-doors",G["membrane-glass-doors"]],["membrane-double-jali-doors",G["membrane-double-jali-doors"]],["plywood",G.plywood]];
 const inF=(x,f)=>f==='all'||famOf(f).includes(x.g), fromHash=()=>{const h=location.hash.slice(1);return h==='all'||F.some(([k])=>k===h)?h:'all'};
 let flt=fromHash(),shown=24,waNumber="";
 const title=()=>{const f=F.find(([k])=>k===flt);if($('catTitle'))$('catTitle').innerHTML=flt==='all'?'The <span class="scr">Catalogue</span>':esc(f?f[1]:familyLabel(flt))};
 const activeFilters=()=>[["all","All"],...F].filter(([k])=>k==="all"||items.some(x=>inF(x,k)));
 const chips=()=>{$('chips').innerHTML=activeFilters().map(([k,l])=>{const n=k==="all"?items.length:items.filter(x=>inF(x,k)).length;return `<button type="button" data-f="${k}" aria-pressed="${k===flt}">${esc(l)}<small>${n}</small></button>`}).join('')};
 const draw=()=>{list=items.filter(x=>inF(x,flt));$('grid').innerHTML=list.slice(0,shown).map((x,i)=>`<button class="dc" type="button" data-i="${i}" aria-label="View ${esc(x.n||x.c)}">${imageCard(x.img,x.n||x.c,(x.g==="window"||x.g==="jali")?"window-cover":"")}<span class="door-card-caption"><b>${esc(x.n||x.c)}</b><small>${esc(familyLabel(x.g))}</small></span></button>`).join('');$('more').style.display=shown<list.length?'block':'none';$('more').textContent=`LOAD MORE (${list.length-Math.min(shown,list.length)} remaining)`;title()};
 const setF=f=>{flt=f;shown=24;chips();draw();history.replaceState(null,'',f==='all'?location.pathname:'#'+f)};
 $('chips').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setF(b.dataset.f)});
 addEventListener('hashchange',()=>{const f=fromHash();if(f!==flt){flt=f;shown=24;chips();draw()}});
 $('more').onclick=()=>{shown+=24;draw()};chips();draw();live().then(()=>{chips();draw()});
 const lb=$('lb');
 const show=i=>{li=(i+list.length)%list.length;const x=list[li];$('lbi').src=x.img;$('lbi').alt=x.n||x.c;$('lbc').textContent=x.n||x.c;$('lbg').textContent=familyLabel(x.g);$('lbd').textContent=x.d||GD[x.g]||'';$('lbe').href='contact.html#'+encodeURIComponent(x.c);$('lbv').href='product.html#'+encodeURIComponent(x.c);$('lbv').hidden=!!x.catalogueOnly;const wa=$('lbwa');if(wa){wa.href=waNumber?'https://wa.me/'+waNumber+'?text='+encodeURIComponent('Hi, I am interested in '+(x.n||x.c)+' ('+x.c+'). Please share details and pricing.'):'#';wa.hidden=!waNumber}};
 $('grid').addEventListener('click',e=>{const b=e.target.closest('.dc');if(!b)return;show(+b.dataset.i);lb.classList.add('open');if(lenis)lenis.stop();$('lbx').focus()});
 const close=()=>{lb.classList.remove('open');if(lenis)lenis.start()};$('lbx').onclick=close;$('lbp').onclick=()=>show(li-1);$('lbn').onclick=()=>show(li+1);lb.addEventListener('click',e=>{if(e.target===lb)close()});
 document.addEventListener('keydown',e=>{if(!lb.classList.contains('open'))return;if(e.key==='Escape')close();if(e.key==='ArrowRight')show(li+1);if(e.key==='ArrowLeft')show(li-1)});
 fetch('api/settings.php',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{waNumber=String(d&&d.whatsapp||'').replace(/\D/g,'');if(lb.classList.contains('open'))show(li)}).catch(()=>{});
}
/* ---------- product page ---------- */
if($('prod')){const render=()=>{const code=decodeURIComponent(location.hash.slice(1)).toUpperCase();const x=items.find(p=>p.c.toUpperCase()===code);
  if(!x){$('prod').innerHTML=`<div class="pnf"><h1>Design not found</h1><p>${code?esc(code)+' is not in the catalogue right now.':'Choose a design from the catalogue.'}</p><a class="btnx" href="catalogue.html">Browse the catalogue</a></div>`;$('rel').innerHTML='';return}
  document.title=`${x.c} · ${G[x.g]} — Cam Wood`;
  const fam=items.filter(p=>p.g===x.g),k=fam.indexOf(x),prev=fam[(k-1+fam.length)%fam.length],next=fam[(k+1)%fam.length];
  const famKey=(x.g==='window'||x.g==='jali')?'windows':x.g;
  $('crumb').innerHTML=`<a href="index.html">Home</a> / <a href="catalogue.html">Catalogue</a> / <a href="catalogue.html#${famKey}">${esc(G[x.g])}</a> / ${esc(x.c)}`;
  $('prod').innerHTML=`<div class="pimg rv"><img src="${esc(x.img)}" alt="Design ${esc(x.c)}"></div>
  <div class="pinfo rv"><span class="lab">${esc(G[x.g])}</span><h1>${esc(x.c)}</h1>${x.n?`<p class="pname">${esc(x.n)}</p>`:''}<p>${esc(x.d||GD[x.g])}</p>
  <dl>${SPEC[x.g].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}<dt>Design code</dt><dd>${esc(x.c)}</dd></dl>
  <div class="pact"><a class="btnx" href="contact.html#${encodeURIComponent(x.c)}">Enquire about ${esc(x.c)}</a><a class="btnx ghost" data-wa hidden href="#" target="_blank" rel="noopener">WhatsApp us</a><a class="btnx ghost" data-tel href="contact.html">Call the showroom</a></div>
  <div class="pnav"><a href="product.html#${encodeURIComponent(prev.c)}">← ${esc(prev.c)}</a><a href="catalogue.html#${famKey}">All ${esc(G[x.g])}</a><a href="product.html#${encodeURIComponent(next.c)}">${esc(next.c)} →</a></div></div>`;
  const rel=fam.filter(p=>p!==x).slice(Math.max(0,k-4),Math.max(0,k-4)+8);
  $('rel').innerHTML=rel.map(p=>`<a class="dc" href="product.html#${encodeURIComponent(p.c)}"><span class="im"><img src="${esc(p.img)}" alt="Design ${esc(p.c)}" loading="lazy"></span><span>${esc(p.c)}</span></a>`).join('');
  watch();scrollTo(0,0);fetch('api/settings.php').then(r=>r.ok?r.json():null).then(d=>{const wa=String(d&&d.whatsapp||'').replace(/\D/g,'');if(wa)document.querySelectorAll('#prod [data-wa]').forEach(a=>{a.href='https://wa.me/'+wa+'?text='+encodeURIComponent('Hi Cam Wood, I am interested in design '+x.c);a.hidden=false});
   const tel=String(d&&d.phone||'').replace(/[^\d+]/g,'');if(tel)document.querySelectorAll('#prod [data-tel]').forEach(a=>a.href='tel:'+tel)}).catch(()=>{})};
 render();live().then(render);addEventListener('hashchange',render)}

/* ---------- 3D tour ---------- */
if($('tourGo')){const loadJS=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.appendChild(s)});let ready=null;
 $('tourGo').addEventListener('click',async()=>{const b=$('tourGo');b.disabled=true;b.lastChild.textContent='LOADING…';
  try{ready=ready||loadJS('https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js').then(()=>loadJS('js/tour.js'));await ready;if(lenis)lenis.stop();
   CamTour.open({ui:{root:$('tourUI'),stage:$('tStage'),hint:$('tHint'),card:$('tCard'),code:$('tCode'),fam:$('tFam'),fwd:$('tF'),back:$('tB'),next:$('tN'),prev:$('tP'),enq:$('tE'),x:$('tX'),err:$('tErr')},
    onClose:()=>{if(lenis)lenis.start()},onEnquire:c=>{location.href='contact.html#'+encodeURIComponent(c)}})}
  catch(e){b.lastChild.textContent='TOUR UNAVAILABLE — CHECK CONNECTION'}finally{b.disabled=false;if(b.lastChild.textContent==='LOADING…')b.lastChild.textContent='START 3D TOUR'}})}

/* ---------- enquiry form ---------- */
if($('f')){const fi=$('fi');fi.innerHTML=Object.values(G).map(n=>`<option>${n}</option>`).join('')+'<option>A custom door or window</option>';
 const pre=()=>{const h=decodeURIComponent(location.hash.slice(1)).toUpperCase();if(!codeRe.test(h)||h==='ENQUIRE')return;const x=items.find(p=>p.c.toUpperCase()===h);$('fd').value=h;if(x)fi.value=G[x.g];setTimeout(()=>goTo($('enquire')),400)};
 pre();live().then(pre);addEventListener('hashchange',pre);
 $('f').addEventListener('submit',async e=>{e.preventDefault();const n=$('fn'),c=$('fc'),btn=$('f').querySelector('.send');[n,c].forEach(x=>x.style.borderColor='');
  if(!n.value.trim()){n.focus();n.style.borderColor='#d98f7a';return}if(!c.value.trim()){c.focus();c.style.borderColor='#d98f7a';return}
  const body={name:n.value.trim(),contact:c.value.trim(),interest:fi.value,code:$('fd').value.trim(),message:$('fm').value.trim(),website:$('fw').value};
  btn.disabled=true;btn.textContent='SENDING…';let msg='',ok=false;
  try{const r=await fetch('api/enquiry.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>null);
   if(r.ok&&d&&d.ok){ok=true;msg=`Thank you, ${body.name}. Your enquiry about ${body.interest}${body.code?' ('+body.code+')':''} has reached our team. We'll call you back shortly.`}
   else if(d&&d.errors){const k=Object.keys(d.errors)[0];const el=k==='name'?n:c;el.style.borderColor='#d98f7a';el.focus();msg=d.errors[k]}
   else if(d&&d.error)msg=d.error;else throw 0}
  catch(_){msg=`Thank you, ${body.name}. This preview isn't connected to the server, so please call or WhatsApp us to complete your enquiry.`;ok=true}
  btn.disabled=false;btn.textContent='SEND ENQUIRY';$('ok').textContent=msg;$('ok').classList.add('show');if(ok)$('f').style.display='none'})}
}
