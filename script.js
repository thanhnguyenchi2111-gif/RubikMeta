const C={R:0xd7263d,L:0xff7a1a,U:0xf4f6fa,D:0xffd21f,F:0x16a34a,B:0x2563eb},K=0x12141b,geo=new THREE.BoxGeometry(.98,.98,.98);
function rr(w,r){const s=new THREE.Shape(),h=w/2;s.moveTo(-h+r,-h);s.lineTo(h-r,-h);s.quadraticCurveTo(h,-h,h,-h+r);s.lineTo(h,h-r);s.quadraticCurveTo(h,h,h-r,h);s.lineTo(-h+r,h);s.quadraticCurveTo(-h,h,-h,h-r);s.lineTo(-h,-h+r);s.quadraticCurveTo(-h,-h,-h+r,-h);return new THREE.ShapeGeometry(s)}
const sgeo=rr(.84,.12),bodyMat=new THREE.MeshStandardMaterial({color:K,roughness:.4,metalness:.1}),smat={};
const sm=c=>smat[c]||(smat[c]=new THREE.MeshStandardMaterial({color:c,roughness:.32,metalness:.05}));
let gen=0,GT='3',GN=3,GM='solo',BD=1;
const BOTS=[['Chậm',120,180,'2 – 3 phút'],['Vừa',50,90,'50 giây – 1p30'],['Nhanh',15,30,'15 – 30 giây'],['Siêu nhanh',6,10,'dưới 10 giây']],bot={on:false,ready:false,done:false,t0:0,cum:[],toks:[],tot:0};
function CAMD(){return GT==='pyra'?9.5:GT==='skewb'?10:GT==='mirror'?10.5:GN*3.4}
const wrap=document.getElementById('cv');
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.1,100);
const ren=new THREE.WebGLRenderer({antialias:true,alpha:true});
ren.setPixelRatio(Math.min(devicePixelRatio,2));wrap.appendChild(ren.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x2a2f45,.9));
const dl=new THREE.DirectionalLight(0xffffff,.9);dl.position.set(5,9,7);scene.add(dl);
const dl2=new THREE.DirectionalLight(0x9db4ff,.35);dl2.position.set(-6,-3,-5);scene.add(dl2);
function resize(){const pe=ren.domElement.parentNode,w=pe.clientWidth,h=pe.clientHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();bcResize()}
addEventListener('resize',resize);
let camQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.5,-.7,0,'YXZ'));const camT=camQ.clone();
function placeCam(){camQ.slerp(camT,.28);cam.position.set(0,0,CAMD()).applyQuaternion(camQ);cam.up.set(0,1,0).applyQuaternion(camQ);cam.lookAt(0,0,0)}
let dragging=false,lx=0,ly=0,sx=0,sy=0,mode='orbit',hit=null,viewOnly=false;
const ray=new THREE.Raycaster(),V=THREE.Vector3,AX=[new V(1,0,0),new V(0,1,0),new V(0,0,1)];
wrap.addEventListener('pointerdown',e=>{
  dragging=true;lx=sx=e.clientX;ly=sy=e.clientY;hit=null;mode='orbit';wrap.setPointerCapture(e.pointerId);
  if(busy||queue.length||st==='scrambling'||viewOnly||e.button===2||e.shiftKey)return;
  const r=wrap.getBoundingClientRect();
  ray.setFromCamera({x:((e.clientX-r.left)/r.width)*2-1,y:-((e.clientY-r.top)/r.height)*2+1},cam);
  const h=ray.intersectObjects(cubies,true)[0];
  if(h){
    const n=h.face.normal.clone().transformDirection(h.object.matrixWorld);
    n.set(Math.round(n.x),Math.round(n.y),Math.round(n.z));
    let o=h.object;while(o&&o.parent!==cube)o=o.parent;
    if(o&&o.userData.st){hit={p:h.point.clone(),n,obj:o};mode='turn'}
  }
});
wrap.addEventListener('pointerup',()=>{dragging=false;mode='orbit'});
wrap.addEventListener('pointermove',e=>{
  if(!dragging||mode==='done')return;
  if(mode==='turn'){
    const dx=e.clientX-sx,dy=e.clientY-sy;
    if(Math.hypot(dx,dy)<14)return;
    dragTurn(dx,dy);mode='done';return;
  }
  const u=new V(0,1,0).applyQuaternion(camT),rt=new V(1,0,0).applyQuaternion(camT);
  camT.premultiply(new THREE.Quaternion().setFromAxisAngle(u,-(e.clientX-lx)*.01));
  camT.premultiply(new THREE.Quaternion().setFromAxisAngle(rt,-(e.clientY-ly)*.01)).normalize();
  lx=e.clientX;ly=e.clientY;
});
function dragTurn(dx,dy){if(GT==='pyra'||GT==='skewb')dragVec(dx,dy);else dragTurnCube(dx,dy)}
function dragVec(dx,dy){
  const w=wrap.clientWidth,h=wrap.clientHeight,scr=v=>{const q=v.clone().project(cam);return [q.x*w/2,-q.y*h/2]},p0=scr(hit.p);
  const cd=hit.obj.userData.dir.clone().applyQuaternion(hit.obj.quaternion),isTip=hit.obj.userData.type==='t';
  const L=GT==='skewb'?SKW:PYR_U;let best=null;
  L.forEach((vec,i)=>{
    let sig=1;
    if(GT==='skewb')sig=cd.dot(vec)>0?1:-1;
    else if(cd.dot(vec)<=(isTip?PY.t1:PY.t2))return;
    for(const s of [1,-1]){
      const om=vec.clone().multiplyScalar(sig*s),p1=scr(hit.p.clone().add(new V().crossVectors(om,hit.p).multiplyScalar(.15)));
      const vx=p1[0]-p0[0],vy=p1[1]-p0[1],sc=(vx*dx+vy*dy)/(Math.hypot(vx,vy)||1);
      if(!best||sc>best.sc)best={sc,i,s,sig};
    }
  });
  if(best)turnVec(best.i,best.s,isTip,best.sig);
}
function dragTurnCube(dx,dy){
  const w=wrap.clientWidth,h=wrap.clientHeight;
  const scr=v=>{const q=v.clone().project(cam);return [q.x*w/2,-q.y*h/2]};
  const p0=scr(hit.p);let best=null;
  for(const a of AX){
    if(Math.abs(a.dot(hit.n))>.5)continue;
    const p1=scr(hit.p.clone().add(a));const vx=p1[0]-p0[0],vy=p1[1]-p0[1];
    const s=(vx*dx+vy*dy)/Math.hypot(vx,vy);
    if(!best||Math.abs(s)>Math.abs(best.s))best={a,s};
  }
  const r=new V().crossVectors(hit.n,best.a);
  const ax=Math.abs(r.x)>.5?'x':Math.abs(r.y)>.5?'y':'z';
  const sign=(best.s>0?1:-1)*(r[ax]>0?1:-1);
  userTurn(ax,Math.round(hit.obj.position[ax]*2)/2,sign);
}

let cube=new THREE.Group();scene.add(cube);
let cubies=[];
const D6=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].map(a=>new THREE.Vector3(...a));
const AXV={x:new V(1,0,0),y:new V(0,1,0),z:new V(0,0,1)},r2=v=>Math.round(v*2)/2;
const SKW=[[1,1,1],[1,-1,1],[-1,-1,1],[1,1,-1]].map(a=>new V(...a).normalize());
const PYK=1.2,PYQ=new THREE.Quaternion().setFromUnitVectors(new V(1,1,1).normalize(),new V(0,1,0));
const PYV=[[1,1,1],[1,-1,-1],[-1,1,-1],[-1,-1,1]].map(a=>new V(...a).applyQuaternion(PYQ).multiplyScalar(PYK));
const PYR_U=PYV.map(v=>v.clone().normalize());
const PY={};{const pv=PYV[0].length(),H=pv*4/3;PY.t1=pv-H/3;PY.t2=pv-2*H/3}
const MT=[.62,1,1.38],PYC=[C.F,C.R,C.B,C.D];
const bodyMat2=bodyMat.clone();bodyMat2.side=THREE.DoubleSide;
const mmat={},mm=c=>mmat[c]||(mmat[c]=new THREE.MeshStandardMaterial({color:c,roughness:.2,metalness:.45}));
const rrc={},sgeoFor=z=>{const k=z.toFixed(2);return rrc[k]||(rrc[k]=rr(z,z*.14))};
function mkPiece(type){const g=new THREE.Group();g.userData={st:[],cents:[],type};return g}
function finPiece(g){const c=new V();g.userData.cents.forEach(p=>c.add(p));g.userData.dir=c.multiplyScalar(1/g.userData.cents.length);cube.add(g);cubies.push(g)}
function addPoly(g,pts,n,col,off,k){
  const c=new V();pts.forEach(p=>c.add(p));c.multiplyScalar(1/pts.length);
  const P=pts.map(p=>p.clone().sub(c).multiplyScalar(k).add(c).addScaledVector(n,off));
  if(new V().crossVectors(P[1].clone().sub(P[0]),P[2].clone().sub(P[0])).dot(n)<0)P.reverse();
  const pos=[];for(let i=1;i<P.length-1;i++)pos.push(P[0].x,P[0].y,P[0].z,P[i].x,P[i].y,P[i].z,P[i+1].x,P[i+1].y,P[i+1].z);
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.computeVertexNormals();
  g.add(new THREE.Mesh(ge,sm(col)));g.userData.st.push({n:n.clone(),col});g.userData.cents.push(c);
}
function mkTetra(p,sc){const q=p.map(v=>v.clone().multiplyScalar(sc)),pos=[];
  [[0,1,2],[0,1,3],[0,2,3],[1,2,3]].forEach(f=>f.forEach(i=>pos.push(q[i].x,q[i].y,q[i].z)));
  const ge=new THREE.BufferGeometry();ge.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));ge.computeVertexNormals();return new THREE.Mesh(ge,bodyMat2)}
function pyBody(i,tip){const f=tip?1/3:2/3,A=PYV[i],pts=[A.clone()];PYV.forEach((B,j)=>{if(j!==i)pts.push(A.clone().add(B.clone().sub(A).multiplyScalar(f)))});return mkTetra(pts,.99)}
function buildPyra(){
  cube.add(mkTetra(PYV,.985));
  const P={},get=(key,t)=>P[key]||(P[key]=mkPiece(t));
  for(let f=0;f<4;f++){
    const vi=[0,1,2,3].filter(x=>x!==f),n=PYR_U[f].clone().negate(),col=PYC[f];
    const pt=(a,b,c)=>PYV[vi[0]].clone().multiplyScalar(a).addScaledVector(PYV[vi[1]],b).addScaledVector(PYV[vi[2]],c).multiplyScalar(1/3);
    for(let a=0;a<=2;a++)for(let b=0;b<=2-a;b++){
      const c=2-a-b,comp=[a,b,c],w=comp.indexOf(2);let key,t;
      if(w>=0){key='t'+vi[w];t='t'}else{const z=comp.indexOf(0),e=vi.filter((_,k)=>k!==z);key='e'+e[0]+e[1];t='e'}
      addPoly(get(key,t),[pt(a+1,b,c),pt(a,b+1,c),pt(a,b,c+1)],n,col,.006,.86);
    }
    for(let a=0;a<=1;a++)for(let b=0;b<=1-a;b++){
      const c=1-a-b,w=[a,b,c].indexOf(1);
      addPoly(get('a'+vi[w],'a'),[pt(a,b+1,c+1),pt(a+1,b,c+1),pt(a+1,b+1,c)],n,col,.006,.86);
    }
  }
  Object.values(P).forEach(finPiece);
}
function buildSkewb(){
  const K=1.5,A=[new V(1,0,0),new V(0,1,0),new V(0,0,1)],FC=[C.R,C.L,C.U,C.D,C.F,C.B],corners={};
  [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]].forEach(([ai,sg],fi)=>{
    const n=A[ai].clone().multiplyScalar(sg),a=A[(ai+1)%3],b=A[(ai+2)%3],col=FC[fi],O=n.clone().multiplyScalar(K);
    const cen=mkPiece('c');
    addPoly(cen,[O.clone().addScaledVector(a,K),O.clone().addScaledVector(b,K),O.clone().addScaledVector(a,-K),O.clone().addScaledVector(b,-K)],n,col,.006,.9);
    finPiece(cen);
    [1,-1].forEach(sa=>[1,-1].forEach(sb=>{
      const v=n.clone().addScaledVector(a,sa).addScaledVector(b,sb),key=v.x+','+v.y+','+v.z;
      let cp=corners[key];
      if(!cp){cp=corners[key]=mkPiece('k');const bd=new THREE.Mesh(new THREE.BoxGeometry(K*.98,K*.98,K*.98),bodyMat);bd.position.copy(v).multiplyScalar(K/2);cp.add(bd)}
      addPoly(cp,[v.clone().multiplyScalar(K),O.clone().addScaledVector(a,sa*K),O.clone().addScaledVector(b,sb*K)],n,col,.006,.86);
    }));
  });
  Object.values(corners).forEach(finPiece);
}
function buildCube(){
  const N=GN,h=(N-1)/2,M=GT==='mirror';
  if(M){cube.position.set(-.38,-.38,-.38);cube.add(new THREE.Mesh(new THREE.BoxGeometry(1.6,1.6,1.6),bodyMat))}
  else cube.add(new THREE.Mesh(new THREE.BoxGeometry(N-.2,N-.2,N-.2),bodyMat));
  for(let i=0;i<N;i++)for(let j=0;j<N;j++)for(let k=0;k<N;k++){
    if(i&&j&&k&&i<N-1&&j<N-1&&k<N-1)continue;
    const g=[i-h,j-h,k-h],m=new THREE.Group(),dm=[1,1,1],of=[0,0,0];m.userData.st=[];
    if(M)for(let a=0;a<3;a++){const c=g[a],lo=c<0?-.5-MT[0]:(c>0?.5:-.5),hi=c<0?-.5:(c>0?.5+MT[2]:.5);dm[a]=hi-lo;of[a]=(lo+hi)/2-c}
    const bm=new THREE.Mesh(M?new THREE.BoxGeometry(dm[0]*.98,dm[1]*.98,dm[2]*.98):geo,bodyMat);bm.position.set(of[0],of[1],of[2]);m.add(bm);
    const type=g.filter(c=>Math.abs(c)===h).length;
    for(let a=0;a<3;a++){
      if(Math.abs(g[a])!==h)continue;
      const sg=Math.sign(g[a]),n=new V(0,0,0);n.setComponent(a,sg);
      const col=M?(type===3?0xe8c067:type===2?0xd6dbe8:0xaab4d0):[[C.R,C.L],[C.U,C.D],[C.F,C.B]][a][sg>0?0:1];
      const z=Math.min(...dm.filter((_,t)=>t!==a))*.84,sMesh=new THREE.Mesh(M?sgeoFor(z):sgeo,M?mm(col):sm(col));
      sMesh.position.set(of[0],of[1],of[2]);sMesh.position.addScaledVector(n,dm[a]*.98/2+.001);
      sMesh.quaternion.setFromUnitVectors(new V(0,0,1),n);m.add(sMesh);m.userData.st.push({n,col});
    }
    m.userData.home=new V(g[0],g[1],g[2]);m.userData.dims=new V(dm[0],dm[1],dm[2]);
    m.position.set(g[0],g[1],g[2]);cube.add(m);cubies.push(m);
  }
}
function build(){
  gen++;cubies.forEach(c=>cube.remove(c));cubies=[];
  while(cube.children.length)cube.remove(cube.children[0]);
  cube.position.set(0,0,0);
  if(GT==='pyra')buildPyra();else if(GT==='skewb')buildSkewb();else buildCube();
}
build();

// ---- Moves ----
const DEF={R:['x',1,-1],L:['x',-1,1],U:['y',1,-1],D:['y',-1,1],F:['z',1,-1],B:['z',-1,1]};
let queue=[],busy=false;
function push(ax,layer,s,fast,cb,dur){queue.push({ax,layer,s,fast,cb,dur});run()}
function run(){
  if(busy||!queue.length)return;
  const q=queue.shift();busy=true;if(q.cb)q.cb();
  const g=gen;let sel,axV,ang;
  if(q.vec){axV=q.vec;ang=q.ang;sel=cubies.filter(q.sel)}
  else{axV=AXV[q.ax];ang=q.s*Math.PI/2;const L=[].concat(q.layer);sel=cubies.filter(c=>L.some(l=>Math.abs(c.position[q.ax]-l)<.01))}
  const piv=new THREE.Object3D();cube.add(piv);if(q.body)piv.add(q.body);sel.forEach(c=>piv.attach(c));
  const t0=performance.now(),dur=q.dur||(q.fast?55:(q.vec?260:150));
  (function step(t){
    const k=Math.min(1,(t-t0)/dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;piv.quaternion.setFromAxisAngle(axV,ang*e);
    if(k<1){requestAnimationFrame(step);return}
    if(g!==gen){cube.remove(piv);busy=false;run();return}
    sel.forEach(c=>{cube.attach(c);if(q.vec)c.position.set(0,0,0);else c.position.set(r2(c.position.x),r2(c.position.y),r2(c.position.z))});
    cube.remove(piv);busy=false;
    if(st==='solve'&&isSolved())finish();
    run();
  })(performance.now());
}
function pv(i,sig,s,tip,fast){
  const vec=(GT==='skewb'?SKW:PYR_U)[i],dirOf=c=>c.userData.dir.clone().applyQuaternion(c.quaternion);
  const sel=GT==='skewb'?(c=>sig*dirOf(c).dot(vec)>0):(c=>dirOf(c).dot(vec)>(tip?PY.t1:PY.t2));
  queue.push({vec:vec.clone().multiplyScalar(sig),ang:s*2*Math.PI/3,sel,body:GT==='pyra'?pyBody(i,tip):null,fast,dur:fast?45:undefined});run();
}
function isSolved(){
  if(GT==='mirror')return cubies.every(c=>{const h=c.userData.home,D=c.userData.dims;
    if(Math.abs(c.position.x-h.x)>.01||Math.abs(c.position.y-h.y)>.01||Math.abs(c.position.z-h.z)>.01)return false;
    const d=D.clone().applyQuaternion(c.quaternion);return Math.abs(Math.abs(d.x)-D.x)<.01&&Math.abs(Math.abs(d.y)-D.y)<.01&&Math.abs(Math.abs(d.z)-D.z)<.01});
  const map={};
  for(const c of cubies)for(const s of c.userData.st){
    const col=s.col;
    const n=s.n.clone().applyQuaternion(c.quaternion);
    const key=[n.x,n.y,n.z].map(v=>Math.round(v*10)).join();
    if(map[key]===undefined)map[key]=col;else if(map[key]!==col)return false;
  }
  return true;
}

// ---- Game state ----
const $=id=>document.getElementById(id);
let st='idle',moves=0,tStart=0,insEnd=0,finalMs=0,best=null,solves=[];
try{solves=JSON.parse(localStorage.getItem('rubikSolves')||'[]')}catch(e){}
const fmt=ms=>{const s=ms/1000;return s>=60?Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0'):s.toFixed(2)};
function showBest(){
  const m=solves.filter(x=>(x.p||'3')===GT).map(x=>x.t);
  best=m.length?Math.min(...m):null;
  $('best').textContent=best?fmt(best):'--';
  let a=null;
  if(m.length>=5){const l=m.slice(-5).sort((x,y)=>x-y);a=(l[1]+l[2]+l[3])/3}
  $('ao5').textContent=a?fmt(a):'--';
  $('hist').textContent=m.length?'Gần đây: '+m.slice(-5).reverse().map(fmt).join(' · '):'Chưa có lần giải nào';
}showBest();
function setState(s,msg){st=s;$('state').textContent=msg;$('bScr').disabled=GM==='bot'&&(s==='scrambling'||s==='inspect'||s==='solve')}

function scramble(){
  if(st==='scrambling')return;
  queue=[];build();moves=0;$('mv').textContent=0;
  setState('scrambling','Đang xáo trộn...');$('time').className='';$('time').textContent='...';
  const {T,A}=genScr();$('scr').textContent=T.join(' ');A.forEach(f=>f(true));
  const w=setInterval(()=>{if(!busy&&!queue.length){clearInterval(w);if(practice){setState('idle','Xoay tự do — thử giải nhé');return}if(GM==='bot')botPrep(T);insEnd=performance.now()+15000;setState('inspect','Quan sát (look) — xoay lần đầu để bắt đầu bấm giờ');$('time').className='ins'}},50);
}
function genScr(){
  const T=[],A=[];
  if(GT==='skewb'||GT==='pyra'){
    const nm=['U','R','L','B'],n=GT==='skewb'?8:11;let last=-1;
    for(let k=0;k<n;k++){let i;do{i=Math.floor(Math.random()*4)}while(i===last);last=i;const pr=Math.random()<.5;T.push(nm[i]+(pr?"'":''));A.push(f=>pv(i,1,pr?1:-1,false,f))}
    if(GT==='pyra')for(let i=0;i<4;i++){const r=Math.floor(Math.random()*3);if(r){const pr=r===2;T.push(nm[i].toLowerCase()+(pr?"'":''));A.push(f=>pv(i,1,pr?1:-1,true,f))}}
    return {T,A};
  }
  const N=GN,h=(N-1)/2,len=[0,0,10,20,40,60,80,100][N],faces=N===2?'RUF':'RLUDFB',mx=Math.floor(N/2);let last='';
  for(let k=0;k<len;k++){
    let f;do{f=faces[Math.floor(Math.random()*faces.length)]}while(f===last);last=f;
    let d=1,w=false;const r=Math.random();
    if(N>3&&r>.45){d=2+Math.floor(Math.random()*(mx-1));w=r<.75}
    const suf=['',"'",'2'][Math.floor(Math.random()*3)],[ax,side,dr]=DEF[f];
    const Ls=w?Array.from({length:d},(_,i)=>side*(h-i)):[side*(h-(d-1))],s=suf==="'"?-dr:dr,times=suf==='2'?2:1;
    T.push((w?(d>2?d:''):(d>1?d:''))+f+(w?'w':'')+suf);
    A.push(fast=>{for(let t=0;t<times;t++)push(ax,Ls,s,fast,null,N>=5?1:(N===4?25:undefined))});
  }
  return {T,A};
}
function userMove(m){const [ax,l,dr]=DEF[m[0]];userTurn(ax,l*((GN-1)/2),m.includes("'")?-dr:dr)}
function turnVec(i,s,tip,sig){if(userGate())pv(i,sig,s,tip,false)}
function userGate(){
  if(st==='scrambling')return false;
  if(st==='done'||st==='idle')return true;
  if(st==='inspect'){tStart=performance.now();setState('solve','Đang giải...');$('time').className='';startBot()}
  moves++;$('mv').textContent=moves;return true;
}
function userTurn(ax,l,s){if(userGate())push(ax,l,s,false)}
function confetti(n){
  if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  n=n||150;let cv=document.getElementById('fx');
  if(!cv){cv=document.createElement('canvas');cv.id='fx';document.body.appendChild(cv)}
  const g=cv.getContext('2d'),W=cv.width=innerWidth,H=cv.height=innerHeight,cols=['#e8c067','#f4f6fa','#d7263d','#16a34a','#2563eb','#ff7a1a','#ffd21f'];
  const ps=Array.from({length:n},()=>({x:W/2+(Math.random()-.5)*W*.3,y:H*.35,vx:(Math.random()-.5)*15,vy:-Math.random()*15-4,w:6+Math.random()*6,h:4+Math.random()*5,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:cols[Math.random()*cols.length|0],life:0}));
  (function f(){
    g.clearRect(0,0,W,H);let alive=0;
    for(const p of ps){p.vy+=.35;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;p.life++;
      if(p.y<H+20&&p.life<200){alive++;g.save();g.translate(p.x,p.y);g.rotate(p.r);g.globalAlpha=Math.min(1,(200-p.life)/40);g.fillStyle=p.c;g.fillRect(-p.w/2,-p.h/2,p.w,p.h);g.restore()}}
    if(alive)requestAnimationFrame(f);else g.clearRect(0,0,W,H);
  })();
}
function finish(){
  const prevB=solves.filter(x=>(x.p||'3')===GT).map(x=>x.t);
  finalMs=performance.now()-tStart;setState('done','🎉 Hoàn thành! '+moves+' bước');
  $('time').textContent=fmt(finalMs);$('time').className='done';botResult();
  if((prevB.length&&finalMs<Math.min(...prevB))||(GM==='bot'&&!bot.done))confetti();
  solves.push({t:finalMs,p:GT});solves=solves.slice(-300);try{localStorage.setItem('rubikSolves',JSON.stringify(solves))}catch(e){}showBest();
}
function tick(){
  requestAnimationFrame(tick);botTick(performance.now());if($('game').style.display==='flex'||demoOn){placeCam();ren.render(scene,cam)}
  if(BC&&$('game').style.display==='flex'&&$('botp').style.display==='flex'&&bcSupported())BC.ren.render(BC.scn,BC.cam);
  const now=performance.now();
  if(st==='inspect'){
    const left=insEnd-now;
    if(left<=0){tStart=now;setState('solve','Hết giờ quan sát — đang giải...');$('time').className='';startBot()}
    else $('time').textContent=Math.ceil(left/1000);
  }else if(st==='solve')$('time').textContent=fmt(now-tStart);
}
$('bScr').onclick=()=>{if(GM==='bot'&&(st==='scrambling'||st==='inspect'||st==='solve'))return;scramble()};
$('bRst').onclick=()=>{bot.on=false;bot.ready=false;botIdle();queue=[];build();moves=0;$('mv').textContent=0;setState('idle','Đã đặt lại');$('time').className='';$('time').textContent='0.00'};
addEventListener('keydown',e=>{const k=e.key.toUpperCase();if($('game').style.display==='flex'&&GT!=='pyra'&&GT!=='skewb'&&DEF[k]&&!e.ctrlKey&&!e.metaKey){userMove(k+(e.shiftKey?"'":''))}});
wrap.addEventListener('contextmenu',e=>e.preventDefault());
let practice=false;
function enter(p){
  practice=p;$('lobby').style.display='none';$('game').style.display='flex';
  ['time','hist'].forEach(i=>$(i).style.display=p?'none':'');
  document.querySelector('.stats').style.display=p?'none':'';
  bot.on=false;bot.ready=false;$('gt').textContent='🧊 '+(PNAME[GT]||'Rubik')+(GM==='bot'?' · Solo với bot':'');
  $('bRst').onclick();showBest();resize();
}
$('cTimer').onclick=enterT;
/* ===== Icon SVG cho màn hình chọn loại rubik ===== */
function pzIcon(k){
  let s=(k.length*7+k.charCodeAt(0)*13)>>>0;
  const r=()=>(s=(s*1664525+1013904223)>>>0)/4294967296;
  const P=['#f4f6fa','#ffd21f','#16a34a','#2563eb','#d7263d','#ff7a1a'];
  const pick=a=>a[Math.floor(r()*a.length)];
  const pt=a=>a.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' ');
  const poly=(a,c,sw)=>'<polygon points="'+pt(a)+'" fill="'+c+'" stroke="#0b0d14" stroke-width="'+sw+'" stroke-linejoin="round"/>';
  const shade=(a,o)=>o?'<polygon points="'+pt(a)+'" fill="#000" opacity="'+o+'"/>':'';
  const gloss=(a)=>'<polygon points="'+pt(a)+'" fill="url(#gl)"/>';
  const defs='<defs><linearGradient id="gl" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>';
  const wrapSvg=b=>'<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">'+defs+b+'</svg>';
  // 3 mặt của khối lập phương (nhìn góc 3/4)
  const FC=[{o:[12,30],u:[38,-22],v:[38,22],sh:0},{o:[12,30],u:[38,22],v:[0,44],sh:.2},{o:[50,52],u:[38,-22],v:[0,44],sh:.38}];
  const pp=(F,u,v)=>[F.o[0]+u*F.u[0]+v*F.v[0],F.o[1]+u*F.u[1]+v*F.v[1]];
  const quad=(F,u0,v0,u1,v1)=>[pp(F,u0,v0),pp(F,u1,v0),pp(F,u1,v1),pp(F,u0,v1)];
  const hex=[[50,8],[88,30],[88,74],[50,96],[12,74],[12,30]];
  const base='<polygon points="'+pt(hex)+'" fill="#12141b" stroke="#12141b" stroke-width="3" stroke-linejoin="round"/>';
  const faceShape=F=>quad(F,0,0,1,1);
  let b=base;

  if(/^\d$/.test(k)){            // NxN
    const n=+k,sw=n>=6?.7:n>=4?1:1.5;
    FC.forEach(F=>{
      for(let i=0;i<n;i++)for(let j=0;j<n;j++)b+=poly(quad(F,i/n,j/n,(i+1)/n,(j+1)/n),pick(P),sw);
      b+=shade(faceShape(F),F.sh);
    });
    b+=gloss(faceShape(FC[0]));
  }else if(k==='skewb'){
    FC.forEach((F,fi)=>{
      const q=(a,c)=>b+=poly(a.map(p=>pp(F,p[0],p[1])),c,1.6);
      const fc=[P[0],P[2],P[4]][fi];
      q([[0,0],[.5,0],[0,.5]],pick(P));q([[.5,0],[1,0],[1,.5]],pick(P));
      q([[1,.5],[1,1],[.5,1]],pick(P));q([[.5,1],[0,1],[0,.5]],pick(P));
      q([[.5,0],[1,.5],[.5,1],[0,.5]],fc);
      b+=shade(faceShape(F),F.sh);
    });
    b+=gloss(faceShape(FC[0]));
  }else if(k==='mirror'){
    const cuts=[[0,.34,.62,1],[0,.22,.7,1],[0,.4,.55,1]];
    const gold=['#f3d27a','#d9a93f','#e8c067'],silver=['#eef2fa','#b9c2d6','#cfd6e4'];
    FC.forEach((F,fi)=>{
      const cu=cuts[fi],cv=cuts[(fi+1)%3];
      for(let i=0;i<3;i++)for(let j=0;j<3;j++)b+=poly(quad(F,cu[i],cv[j],cu[i+1],cv[j+1]),pick(r()>.45?gold:silver),1.4);
      b+=shade(faceShape(F),F.sh*.8);
    });
    b+=gloss(faceShape(FC[0]));
  }else if(k==='pyra'){
    const A=[50,4],L=[5,72],R=[95,72],M=[50,96];
    const T=[[A,L,M,'#16a34a',0],[A,M,R,'#d7263d',.25]];
    const col=['#ffd21f','#16a34a','#d7263d','#2563eb'];
    b='';
    T.forEach(([p0,p1,p2,fc,sh])=>{
      const g=(i,j)=>[p0[0]+i/3*(p1[0]-p0[0])+j/3*(p2[0]-p0[0]),p0[1]+i/3*(p1[1]-p0[1])+j/3*(p2[1]-p0[1])];
      const c=()=>r()<.7?fc:pick(col);
      for(let i=0;i<3;i++)for(let j=0;i+j<3;j++){
        b+=poly([g(i,j),g(i+1,j),g(i,j+1)],c(),1.4);
        if(i+j<2)b+=poly([g(i+1,j),g(i,j+1),g(i+1,j+1)],c(),1.4);
      }
      b+=shade([p0,p1,p2],sh);
    });
    b+=gloss([A,L,M]);
  }
  return wrapSvg(b);
}

const PUZ=[['2','2x2','🧊'],['3','3x3','🧊'],['4','4x4','🧊'],['5','5x5','🧊'],['6','6x6','🧊'],['7','7x7','🧊'],['pyra','Pyraminx','🔺'],['skewb','Skewb','💠'],['mirror','Mirror','🪞']],PNAME={};
PUZ.forEach(p=>PNAME[p[0]]=p[1]);
PUZ.forEach(([k,n,ic])=>{const b=document.createElement('button');b.className='card pk';b.innerHTML='<span class="ic">'+pzIcon(k)+'</span>'+n;
  b.onclick=()=>{GT=k;GN=/^\d$/.test(k)?+k:3;$('mpT').textContent='Chọn chế độ — '+PNAME[k];$('pick').style.display='none';$('modep').style.display='flex'};$('pickGrid').appendChild(b)});
$('cPrac').onclick=()=>{$('lobby').style.display='none';$('pick').style.display='flex'};
const inv1=t=>t.endsWith("'")?t.slice(0,-1):t.endsWith('2')?t:t+"'";
/* ===== Cube 3D riêng của bot (mọi loại rubik) ===== */
var BC=null;
function bcSupported(){return true}
function bcInit(){
  if(BC)return;
  const scn=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.1,100),ren=new THREE.WebGLRenderer({antialias:true,alpha:true}),grp=new THREE.Group();
  ren.setPixelRatio(Math.min(devicePixelRatio,2));$('bcv').appendChild(ren.domElement);
  scn.add(new THREE.HemisphereLight(0xffffff,0x2a2f45,.9));
  const a=new THREE.DirectionalLight(0xffffff,.9);a.position.set(5,9,7);scn.add(a);
  const b=new THREE.DirectionalLight(0x9db4ff,.35);b.position.set(-6,-3,-5);scn.add(b);
  scn.add(grp);BC={scn,cam,ren,grp,cub:[],q:[],busy:false,gen:0,N:3};
}
function bcResize(){
  if(!BC)return;const p=BC.ren.domElement.parentNode,w=p.clientWidth,h=p.clientHeight;
  if(!w||!h)return;BC.ren.setSize(w,h,false);BC.cam.aspect=w/h;BC.cam.updateProjectionMatrix();
}
function bcBuild(){
  bcInit();BC.gen++;BC.q=[];BC.busy=false;BC.N=GN;
  while(BC.grp.children.length)BC.grp.remove(BC.grp.children[0]);
  BC.cub=[];BC.grp.position.set(0,0,0);
  const sc=cube,su=cubies;cube=BC.grp;cubies=BC.cub;   // dùng lại đúng hàm dựng của cube chính
  try{if(GT==='pyra')buildPyra();else if(GT==='skewb')buildSkewb();else buildCube()}finally{cube=sc;cubies=su}
  const cq=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.5,-.7,0,'YXZ'));
  BC.cam.position.set(0,0,CAMD()).applyQuaternion(cq);BC.cam.up.set(0,1,0).applyQuaternion(cq);BC.cam.lookAt(0,0,0);
  bcResize();
}
function bcParse(t){
  const m=/^(\d*)([RLUDFB])(w?)([2']?)$/.exec(t);if(!m)return null;
  const h=(BC.N-1)/2,[ax,side,dr]=DEF[m[2]],wide=!!m[3],d=m[1]?+m[1]:(wide?2:1);
  return {ax,layers:wide?Array.from({length:d},(_,i)=>side*(h-i)):[side*(h-(d-1))],s:m[4]==="'"?-dr:dr,t:m[4]==='2'?2:1};
}
function bcPv(i,s,tip,dur){
  const vec=(GT==='skewb'?SKW:PYR_U)[i],dirOf=c=>c.userData.dir.clone().applyQuaternion(c.quaternion);
  const sel=GT==='skewb'?(c=>dirOf(c).dot(vec)>0):(c=>dirOf(c).dot(vec)>(tip?PY.t1:PY.t2));
  BC.q.push({vec:vec.clone(),ang:s*2*Math.PI/3,sel,body:GT==='pyra'?pyBody(i,tip):null,dur});bcRun();
}
function bcRun(){
  if(BC.busy||!BC.q.length)return;
  const q=BC.q.shift(),g=BC.gen;BC.busy=true;let axV,ang,sel;
  if(q.vec){axV=q.vec;ang=q.ang;sel=BC.cub.filter(q.sel)}
  else{axV=AXV[q.ax];ang=q.s*q.t*Math.PI/2;sel=BC.cub.filter(c=>q.layers.some(l=>Math.abs(c.position[q.ax]-l)<.01))}
  const piv=new THREE.Object3D();BC.grp.add(piv);if(q.body)piv.add(q.body);sel.forEach(c=>piv.attach(c));
  const t0=performance.now();
  (function step(t){
    const k=q.dur?Math.min(1,(t-t0)/q.dur):1,e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;
    piv.quaternion.setFromAxisAngle(axV,ang*e);
    if(k<1){requestAnimationFrame(step);return}
    if(g!==BC.gen)return;
    sel.forEach(c=>{BC.grp.attach(c);if(q.vec)c.position.set(0,0,0);else c.position.set(r2(c.position.x),r2(c.position.y),r2(c.position.z))});
    BC.grp.remove(piv);BC.busy=false;bcRun();
  })(performance.now());
}
function bcApply(t,dur){
  if(GT==='pyra'||GT==='skewb'){const i=['U','R','L','B'].indexOf(t[0].toUpperCase());if(i>=0)bcPv(i,t.includes("'")?1:-1,t[0]!==t[0].toUpperCase(),dur);return}
  const q=bcParse(t);if(!q)return;q.dur=dur;BC.q.push(q);bcRun();
}
function bcDur(){return bot.dur||150}
function bcFeed(k){while(bot.k<k&&bot.k<bot.toks.length){if(BC)bcApply(bot.toks[bot.k],bcDur());bot.k++}}
function botIdle(){
  const p=$('botp');
  if(GM!=='bot'||practice){p.style.display='none';return}
  p.style.display='flex';$('bn').textContent='🤖 Bot '+BOTS[BD][0];$('bt').textContent='0.00';$('bbar').style.width='0%';
  $('bmv').textContent='Nhấn “Xáo trộn” — bạn và bot nhận cùng 1 scramble';
  const ok=bcSupported();$('bcv').style.display=ok?'':'none';if(ok)bcBuild();
}
function botPrep(T){
  bot.k=0;
  const toks=T.slice().reverse().map(inv1),[,lo,hi]=BOTS[BD],TT=(lo+Math.random()*(hi-lo))*1000,n=toks.length||1;
  const lead=TT*.08,body=TT*.88,w=toks.map(()=>.55+Math.random()*.9),sw=w.reduce((x,y)=>x+y,0);let c=lead;
  bot.cum=w.map(x=>(c+=x/sw*body));bot.dur=Math.max(40,Math.min(450,body/n*.55));
  bot.toks=toks;bot.tot=TT;bot.on=false;bot.done=false;bot.ready=true;
  $('botp').style.display='flex';$('bn').textContent='🤖 Bot '+BOTS[BD][0];$('bt').textContent='0.00';$('bbar').style.width='0%';$('bmv').textContent='Bot đang quan sát cube...';
  if(bcSupported()){$('bcv').style.display='';bcBuild();T.forEach(t=>bcApply(t,0))}else $('bcv').style.display='none';
}
function startBot(){if(GM!=='bot'||!bot.ready)return;bot.on=true;bot.t0=performance.now();bot.ready=false}
function botTick(now){
  if(!bot.on)return;
  const e=now-bot.t0;
  if(e>=bot.tot){bcFeed(bot.toks.length);bot.on=false;bot.done=true;$('bt').textContent=fmt(bot.tot);$('bbar').style.width='100%';$('bmv').textContent='Bot đã giải xong!';
    if(st==='solve')setState('solve','🤖 Bot thắng! Bạn vẫn có thể giải tiếp...');return}
  let k=0;while(k<bot.cum.length&&bot.cum[k]<=e)k++;
  bcFeed(k);
  $('bt').textContent=fmt(e);$('bbar').style.width=(100*e/bot.tot)+'%';
  $('bmv').textContent=k<bot.toks.length?'Đang làm: '+bot.toks[k]+'  ('+k+'/'+bot.toks.length+')':'Bot đang kiểm tra lại...';
}
function botResult(){
  if(GM!=='bot')return;
  if(bot.done)setState('done','🤖 Bot thắng ('+fmt(bot.tot)+'). Bạn: '+fmt(finalMs));
  else{const e=performance.now()-bot.t0,p=Math.min(99,Math.round(100*e/bot.tot));bot.on=false;
    setState('done','🏆 Bạn thắng! '+fmt(finalMs)+' — bot mới được '+p+'%');$('bbar').style.width=p+'%'}
}
BOTS.forEach(([n,,,hh],i)=>{const b=document.createElement('button');b.innerHTML=n+'<br><small style="color:var(--mut)">'+hh+'</small>';if(i===BD)b.classList.add('on');
  b.onclick=()=>{BD=i;[...$('mDiff').children].forEach((x,j)=>x.classList.toggle('on',j===i))};$('mDiff').appendChild(b)});
$('mSolo').onclick=()=>{GM='solo';$('modep').style.display='none';enter(false)};
$('mBot').onclick=()=>{GM='bot';$('modep').style.display='none';enter(false)};
$('mpBack').onclick=()=>{$('modep').style.display='none';$('pick').style.display='flex'};
$('pkBack').onclick=()=>{$('pick').style.display='none';$('lobby').style.display='flex'};
$('bPick').onclick=()=>{queue=[];$('game').style.display='none';$('pick').style.display='flex'};
$('bBack').onclick=()=>{queue=[];$('game').style.display='none';$('lobby').style.display='flex';updLobby()};

/* ---- Timer mode (cube thật) ---- */
let tSolves=[];try{tSolves=JSON.parse(localStorage.getItem('rubikT')||'[]')}catch(e){}
let sess={list:[{id:1,name:'Mục 1'}],cur:1},sDel=0;
try{const q=JSON.parse(localStorage.getItem('rubikSess')||'null');if(q&&q.list&&q.list.length&&q.list.some(x=>x.id===q.cur))sess=q}catch(e){}
function sSave(){try{localStorage.setItem('rubikSess',JSON.stringify(sess))}catch(e){}}
let ts='idle',tHold=false,tHoldAt=0,tIns=false,tInsEnd=0,tStartT=0,tSeq=[],stick=[],tN=3;
const NCOL={'0,1,0':'#ffffff','0,-1,0':'#ffd500','0,0,1':'#1e9e3a','0,0,-1':'#1f5fd6','1,0,0':'#d62d20','-1,0,0':'#ff7a00'};
function stickInit(){stick=[];const M=tN-1,vs=[];for(let i=-M;i<=M;i+=2)vs.push(i);for(const x of vs)for(const y of vs)for(const z of vs){const p=[x,y,z];for(let a=0;a<3;a++)for(const d of [1,-1])if(p[a]===d*M){const n=[0,0,0];n[a]=d;stick.push({p:p.slice(),n,c:NCOL[n.join()]})}}}
function rot(v,ax,s){const [x,y,z]=v;
  if(ax===0)return s>0?[x,-z,y]:[x,z,-y];
  if(ax===1)return s>0?[z,y,-x]:[-z,y,x];
  return s>0?[-y,x,z]:[y,-x,z]}
function applyMove(m){const mm=/^([RLUDFB])(w?)([2']?)$/.exec(m),[an,side,dr]=DEF[mm[1]],ax='xyz'.indexOf(an),w=mm[2]?2:1,s=mm[3]==="'"?-dr:dr,M=tN-1;
  for(let i=0;i<(mm[3]==='2'?2:1);i++)for(const q of stick)if(q.p[ax]*side>=M-2*(w-1)){q.p=rot(q.p,ax,s);q.n=rot(q.n,ax,s)}}
function drawNet(){const N=tN,c=$('net'),g=c.getContext('2d'),S=Math.floor(216/(4*N)),ix=v=>(v+N-1)/2,fl=v=>N-1-ix(v);
  c.width=4*N*S;c.height=3*N*S;
  const OFF={U:[1,0],L:[0,1],F:[1,1],R:[2,1],B:[3,1],D:[1,2]};
  for(const q of stick){const [x,y,z]=q.p,k=q.n.join();let f,col,row;
    if(k==='0,1,0'){f='U';col=ix(x);row=ix(z)}
    else if(k==='0,-1,0'){f='D';col=ix(x);row=fl(z)}
    else if(k==='0,0,1'){f='F';col=ix(x);row=fl(y)}
    else if(k==='0,0,-1'){f='B';col=fl(x);row=fl(y)}
    else if(k==='1,0,0'){f='R';col=fl(z);row=fl(y)}
    else{f='L';col=ix(z);row=fl(y)}
    const X=(OFF[f][0]*N+col)*S,Y=(OFF[f][1]*N+row)*S;
    g.fillStyle='#222';g.fillRect(X,Y,S,S);g.fillStyle=q.c;g.fillRect(X+1,Y+1,S-2,S-2)}}
function newScr(){const N=tN,pool=(N===2?['R','U','F']:['R','L','U','D','F','B']).concat(N===4?['Rw','Uw','Fw']:N===5?['Rw','Lw','Uw','Dw','Fw','Bw']:[]),axOf={R:0,L:0,U:1,D:1,F:2,B:2},len=[0,0,10,20,40,60][N];tSeq=[];
  while(tSeq.length<len){const mm=pool[Math.floor(Math.random()*pool.length)],m=mm[0],n=tSeq.length;
    if(n&&tSeq[n-1][0]===m)continue;
    if(n>1&&axOf[tSeq[n-1][0]]===axOf[m]&&axOf[tSeq[n-2][0]]===axOf[m])continue;
    tSeq.push(mm+['',"'",'2'][Math.floor(Math.random()*3)])}
  stickInit();tSeq.forEach(applyMove);$('tScr').textContent=tSeq.join(' ');drawNet()}
const TS=()=>tSolves.filter(s=>(s.n||3)===tN&&(s.g||1)===sess.cur);const T=()=>TS().map(s=>s.t);
function aoAt(a,i,n){if(i+1<n)return null;const w=a.slice(i-n+1,i+1).sort((x,y)=>x-y);let sum=0;for(let k=1;k<n-1;k++)sum+=w[k];return sum/(n-2)}
function updLobby(){const a=T(),v=aoAt(a,a.length-1,5);$('lAo5').textContent='AO5 '+(v==null?'--':fmt(v))}
function tRender(){const a=T(),L=a.length,f=v=>v==null?'—':fmt(v);
  const pbAo=n=>{let b=null;for(let i=0;i<L;i++){const v=aoAt(a,i,n);if(v!=null&&(b==null||v<b))b=v}return b};
  const vals=[['pb',L?Math.min(...a):null],['worst',L?Math.max(...a):null],['avg',L?a.reduce((x,y)=>x+y,0)/L:null],['ao5',aoAt(a,L-1,5)],['ao12',aoAt(a,L-1,12)],['ao5pb',pbAo(5)],['ao12pb',pbAo(12)]];
  $('tStats').innerHTML=vals.map(([k,v])=>'<div class="sc"><span>'+k+'</span><b>'+f(v)+'</b></div>').join('');
  $('tList').innerHTML=L?TS().map((o,i)=>'<div class="sr"><span>#'+(i+1)+'</span><b>'+fmt(o.t)+'</b><button class="xd" data-i="'+tSolves.indexOf(o)+'" aria-label="Xoá lần giải này" title="Xoá lần giải này">✕</button></div>').reverse().join(''):'Chưa có lần giải nào';
  sRender();
  updLobby()}
function sRender(){$('tSess').innerHTML=sess.list.map(x=>'<span class="ch'+(x.id===sess.cur?' on':'')+'"><button data-s="'+x.id+'">'+x.name+'</button>'+(x.id===sess.cur&&sess.list.length>1?'<button class="cx" data-del="'+x.id+'" aria-label="Xoá mục này" title="Xoá mục này">'+(sDel===x.id?'Xoá?':'✕')+'</button>':'')+'</span>').join('')}
function tSave(){try{localStorage.setItem('rubikT',JSON.stringify(tSolves))}catch(e){}}
function tDown(e){
  if(e&&e.target&&e.target.closest&&e.target.closest('button'))return;
  if(ts==='run'){tStop();return}
  if(tHold)return;tHold=true;tHoldAt=performance.now();
}
function tUp(){
  if(!tHold)return;tHold=false;
  const now=performance.now();if(now-tHoldAt<250)return;
  if(ts==='idle'&&tIns){ts='inspect';tInsEnd=now+15000}else{ts='run';tStartT=now}
}
function tStop(){
  const t=performance.now()-tStartT;ts='idle';tHold=false;const prevT=T(),isPB=prevT.length>0&&t<Math.min(...prevT);
  tSolves.push({t,s:tSeq.join(' '),n:tN,g:sess.cur});tSolves=tSolves.slice(-500);tSave();
  $('tTime').textContent=fmt(t);newScr();tRender();if(isPB)confetti();
}
function tTick(){
  requestAnimationFrame(tTick);
  if($('tview').style.display!=='flex')return;
  const el=$('tTime'),now=performance.now();
  if(ts==='run'){el.textContent=fmt(now-tStartT);$('tHint').textContent='Chạm hoặc nhấn phím bất kỳ để dừng'}
  else if(ts==='inspect'){el.textContent=Math.max(0,Math.ceil((tInsEnd-now)/1000));$('tHint').textContent='Quan sát: giữ ≥250ms rồi thả để bắt đầu giải'}
  else $('tHint').textContent=tIns?'Giữ ≥250ms rồi thả để bắt đầu quan sát':'Giữ ≥250ms rồi thả để bắt đầu';
  el.className=tHold?(now-tHoldAt>=250?'ready':'hold'):(ts==='inspect'?'ins':'');
}
function enterT(){$('lobby').style.display='none';$('tview').style.display='flex';ts='idle';tHold=false;$('tTime').textContent='0.00';newScr();tRender()}
$('tBack').onclick=()=>{ts='idle';tHold=false;$('tview').style.display='none';$('lobby').style.display='flex';updLobby()};
$('tIns').onclick=()=>{tIns=!tIns;$('tIns').textContent='Inspection: '+(tIns?'ON':'OFF')};
$('tNew').onclick=newScr;
$('tSize').onchange=e=>{tN=+e.target.value;ts='idle';tHold=false;$('tTime').textContent='0.00';newScr();tRender()};
$('tReset').onclick=function(){
  if(this.dataset.c){tSolves=tSolves.filter(s=>!((s.n||3)===tN&&(s.g||1)===sess.cur));tSave();tRender();this.textContent='Reset All';delete this.dataset.c}
  else{this.dataset.c=1;this.textContent='Nhấn lại để xoá';setTimeout(()=>{this.textContent='Reset All';delete this.dataset.c},3000)}
};
$('tAdd').onclick=()=>{const id=Math.max(...sess.list.map(x=>x.id))+1;sess.list.push({id,name:'Mục '+id});sess.cur=id;sDel=0;sSave();tRender()};
$('tList').onclick=e=>{const b=e.target.closest('.xd');if(!b)return;const i=+b.dataset.i;if(i>=0&&i<tSolves.length){tSolves.splice(i,1);tSave();tRender()}};
$('tSess').onclick=e=>{
  const d=e.target.closest('[data-del]');
  if(d){const id=+d.dataset.del;
    if(sDel===id){tSolves=tSolves.filter(s=>(s.g||1)!==id);sess.list=sess.list.filter(x=>x.id!==id);sess.cur=sess.list[0].id;sDel=0;tSave();sSave();tRender()}
    else{sDel=id;sRender();setTimeout(()=>{if(sDel===id){sDel=0;sRender()}},3000)}
    return}
  const c=e.target.closest('[data-s]');
  if(c){sess.cur=+c.dataset.s;sDel=0;sSave();tRender()}
};
$('tpanel').addEventListener('pointerdown',tDown);
addEventListener('pointerup',tUp);
addEventListener('keydown',e=>{if($('tview').style.display!=='flex')return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)tDown()}else if(ts==='run'&&!e.repeat)tStop()});
addEventListener('keyup',e=>{if($('tview').style.display==='flex'&&e.code==='Space')tUp()});
/* ---- Cài đặt: mạng & pin ---- */
const cn=()=>navigator.connection||navigator.mozConnection||navigator.webkitConnection;
function netInfo(){
  if(!navigator.onLine)return{bars:0,txt:'Mất mạng',d:'Thiết bị đang offline',col:'#ef4444'};
  const c=cn();
  if(!c||!c.effectiveType)return{bars:3,txt:'Đang online',d:'Trình duyệt này không cho đo tốc độ mạng.',col:'#22c55e'};
  const t=c.effectiveType,rtt=c.rtt,dl=c.downlink;let bars=3;
  if(t==='slow-2g'||t==='2g'||rtt>600||dl<.5)bars=1;else if(t==='3g'||rtt>250||dl<2)bars=2;
  return{bars,txt:['','Yếu','Trung bình','Mạnh'][bars],col:['','#ef4444','#f59e0b','#22c55e'][bars],
    d:'Loại: '+t.toUpperCase()+(dl?' · '+dl+' Mbps':'')+(rtt!=null?' · ping '+rtt+' ms':'')+(c.saveData?' · tiết kiệm dữ liệu':'')};
}
function renderNetwork(){const n=netInfo();
  ['w1','w2','w3'].forEach((id,i)=>$(id).setAttribute('stroke',i<n.bars?n.col:'#4b5368'));
  $('w0').setAttribute('fill',n.bars>0?n.col:'#ef4444');
  $('nw').textContent=n.txt;$('nw').style.color=n.col;$('nwd').textContent=n.d}
let bat=null;
function renderBattery(){
  if(!bat){$('bp').textContent='Không hỗ trợ';$('bpd').textContent='Trình duyệt này không cho đọc pin (thường gặp trên Safari, Firefox và iPhone).';$('bf').setAttribute('width',0);return}
  const p=Math.round(bat.level*100),col=p>40?'#22c55e':p>20?'#f59e0b':'#ef4444';
  $('bf').setAttribute('width',Math.max(1,24.2*bat.level));$('bf').setAttribute('fill',col);
  $('bb').setAttribute('opacity',bat.charging?1:0);
  $('bp').textContent=p+'%'+(bat.charging?' ⚡':'');$('bp').style.color=col;
  $('bpd').textContent=bat.charging?'Đang sạc'+(isFinite(bat.chargingTime)&&bat.chargingTime>0?' · còn khoảng '+Math.ceil(bat.chargingTime/60)+' phút đầy':''):'Đang dùng pin'+(isFinite(bat.dischargingTime)?' · còn khoảng '+Math.floor(bat.dischargingTime/3600)+'g '+Math.floor(bat.dischargingTime%3600/60)+'p':'');
}
renderNetwork();renderBattery();
try{if(navigator.getBattery)navigator.getBattery().then(b=>{bat=b;['levelchange','chargingchange','chargingtimechange','dischargingtimechange'].forEach(ev=>b.addEventListener(ev,renderBattery));renderBattery()}).catch(()=>{})}catch(e){}
addEventListener('online',renderNetwork);addEventListener('offline',renderNetwork);
const cc=cn();if(cc&&cc.addEventListener)cc.addEventListener('change',renderNetwork);
setInterval(renderNetwork,8000);
const togSp=()=>{const s=$('sp').style;s.display=s.display==='block'?'none':'block'};
$('stat').onclick=togSp;
/* ---- Giao diện / hình nền ---- */
const PRE=[['Mặc định',''],
['Aurora','radial-gradient(800px 500px at 20% 10%,rgba(43,108,176,.7),transparent 60%),radial-gradient(700px 500px at 85% 20%,rgba(124,58,237,.65),transparent 60%),linear-gradient(180deg,#070b18,#0b1022)'],
['Hoàng hôn','linear-gradient(160deg,#2b1055,#7b2d6e 50%,#d9653a)'],
['Đại dương','linear-gradient(180deg,#02121f,#0a3a52 60%,#0f6a7a)'],
['Carbon','repeating-linear-gradient(45deg,#101216 0 6px,#161a20 6px 12px)'],
['Rừng đêm','linear-gradient(170deg,#04120c,#0b3a2a 60%,#14573f)'],
['Vàng đen','radial-gradient(circle at 70% 20%,#6b5217,#0b0b0e 62%)']];
const DEFBG='linear-gradient(180deg,#0a0c12,#0d1019)';
let bgSel={t:'pre',i:0};
try{bgSel=JSON.parse(localStorage.getItem('rubikBg')||'null')||bgSel}catch(e){}
function bgCss(){return bgSel.t==='img'?'url("'+bgSel.d+'")':(PRE[bgSel.i]?PRE[bgSel.i][1]:'')}
function saveBg(){try{localStorage.setItem('rubikBg',JSON.stringify(bgSel));return true}catch(e){return false}}
function applyBg(){const css=bgCss(),l=$('bgl');if(css){l.style.display='block';l.style.background=css;l.style.backgroundSize='cover';l.style.backgroundPosition='center'}else l.style.display='none'}
function renderBg(){
  const box=$('gPre');box.innerHTML='';
  PRE.forEach(([n,c],i)=>{const d=document.createElement('div');d.className='gtile'+(bgSel.t==='pre'&&bgSel.i===i?' on':'');
    d.style.background=c||DEFBG;d.innerHTML='<span class="nm">'+n+'</span>';
    d.onclick=()=>{bgSel={t:'pre',i};saveBg();applyBg();renderBg();$('gMsg').textContent=''};box.appendChild(d)});
  const cur=$('curTh');cur.style.background=bgCss()||DEFBG;cur.style.backgroundSize='cover';cur.style.backgroundPosition='center';
}
$('gear').onclick=()=>{$('sp').style.display='none';$('gs').style.display='flex';renderBg()};
$('gx').onclick=()=>$('gs').style.display='none';
$('gs').addEventListener('pointerdown',e=>{if(e.target===$('gs'))$('gs').style.display='none'});
$('gReset').onclick=()=>{bgSel={t:'pre',i:0};saveBg();applyBg();renderBg();$('gMsg').textContent='Đã khôi phục mặc định.'};
$('gFile').onchange=e=>{
  const f=e.target.files[0],m=$('gMsg');e.target.value='';if(!f)return;
  if(!f.type.startsWith('image/')){m.textContent='Vui lòng chọn file ảnh.';return}
  if(f.size>2*1024*1024){m.textContent='Ảnh quá lớn (tối đa 2MB).';return}
  const r=new FileReader();
  r.onload=()=>{const im=new Image();
    im.onload=()=>{const k=Math.min(1,1600/im.width),c=document.createElement('canvas');
      c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
      c.getContext('2d').drawImage(im,0,0,c.width,c.height);
      bgSel={t:'img',d:c.toDataURL('image/jpeg',.85)};
      m.textContent=saveBg()?'Đã áp dụng ảnh nền của bạn.':'Đã áp dụng nhưng không lưu được (ảnh quá nặng cho trình duyệt).';
      applyBg();renderBg()};
    im.onerror=()=>{m.textContent='Không đọc được ảnh này.'};im.src=r.result};
  r.readAsDataURL(f);
};
applyBg();$('spx').onclick=()=>$('sp').style.display='none';
addEventListener('pointerdown',e=>{if(!e.target.closest('#sp,#sysbar'))$('sp').style.display='none'});
/* ---- Luyện tập: F2L / OLL / PLL ---- */
const LIB={"F2L":[["F2L 1","F' U' F","...R....F..DFF.FF.R...RR.RR","Góc và cạnh ở tầng trên"],["F2L 2","F' U F","..R..R......FF.FF..FF.RR.RR","Góc và cạnh ở tầng trên"],["F2L 3","R U2 R'","F..F........FF.FF.....RR.RR","Góc và cạnh ở tầng trên"],["F2L 4","U R U R'","..RF........FF.FF...F.RR.RR","Góc và cạnh ở tầng trên"],["F2L 5","R U R2 F R F'","D....F......FF.FF..R..RR.RR","Góc và cạnh ở tầng trên"],["F2L 6","R U R' F' U' F","D......R..F.FF.FF.....RR.RR","Góc và cạnh ở tầng trên"],["F2L 7","U2 F' U2 F2 R' F' R",".R....D..F..FF.FF.....RR.RR","Góc và cạnh ở tầng trên"],["F2L 8","F' U F U' R U R'",".F....R..D..FF.FF.....RR.RR","Góc và cạnh ở tầng trên"],["F2L 9","F2 U2 R' F R U2 F2","..R....R..F.FF.FF...F.RR.RR","Góc và cạnh ở tầng trên"],["F2L 10","F U2 F2 U' F2 U' F'",".....R..F..DFF.FF.RF..RR.RR","Góc và cạnh ở tầng trên"],["F2L 11","F' U2 F U' R U R'","...F..R..D..FF.FF.....RR.RR","Góc và cạnh ở tầng trên"],["F2L 12","R U2 R' U2 R U' R'","..F....F..R.FF.FF...D.RR.RR","Góc và cạnh ở tầng trên"],["F2L 13","R2 U2 F R' F' U2 R2",".....FF..R..FF.FF..R..RR.RR","Góc và cạnh ở tầng trên"],["F2L 14","U R U2 R2 F R F'",".F......D..RFF.FF.F...RR.RR","Góc và cạnh ở tầng trên"],["F2L 15","U R U R' U2 F' U' F",".R......F..DFF.FF.R...RR.RR","Góc và cạnh ở tầng trên"],["F2L 16","U' R U' R' U R U R'",".....F..R..FFF.FF.DR..RR.RR","Góc và cạnh ở tầng trên"],["F2L 17","U' F2 U' F U' F' U2 F2","..F..R......FF.FF..FD.RR.RR","Góc và cạnh ở tầng trên"],["F2L 18","U R U2 R' U' R U R'",".FD.........FF.FF...R.RR.RR","Góc và cạnh ở tầng trên"],["F2L 19","U2 F2 U2 F U F' U F2",".....R..D..RFF.FF.FF..RR.RR","Góc và cạnh ở tầng trên"],["F2L 20","U R2 U2 R' U' R U' R2","...F..D..F..FF.FF.....RR.RR","Góc và cạnh ở tầng trên"],["F2L 21","U' F2 U2 R' F' R U2 F2","..D..R......FF.FF..FR.RR.RR","Góc và cạnh ở tầng trên"],["F2L 22","U R U' R' U2 F' U' F",".RR.........FF.FF...F.RR.RR","Góc và cạnh ở tầng trên"],["F2L 23","U2 R2 U2 F R2 F' U2 R2","R......R..F.FF.FF.....RR.RR","Góc và cạnh ở tầng trên"],["F2L 24","U F' U F U2 R U R'","..F..F......FF.FF..RD.RR.RR","Góc và cạnh ở tầng trên"],["F2L 25","R U' R' F' U' F",".R..........FF.FFD....RRFRR","Góc trong ô, cạnh ở tầng trên"],["F2L 26","F' U F R U R'","...F........FF.FFR....RRDRR","Góc trong ô, cạnh ở tầng trên"],["F2L 27","R U2 R' F' U2 F",".......R..F.FF.FFR....RRDRR","Góc trong ô, cạnh ở tầng trên"],["F2L 28","R' F R F' R U R'",".F..........FF.FFF....RRRRR","Góc trong ô, cạnh ở tầng trên"],["F2L 29","U' R U' R2 F R F'",".......F..R.FF.FFD....RRFRR","Góc trong ô, cạnh ở tầng trên"],["F2L 30","R U R' U' F' U' F","...R........FF.FFF....RRRRR","Góc trong ô, cạnh ở tầng trên"],["F2L 31","R U' R' F' U2 F","........D..RFFRFF.F..FRR.RR","Cạnh trong ô, góc ở tầng trên"],["F2L 32","R U2 R' U R U R'","..R.........FFFFF...FRRR.RR","Cạnh trong ô, góc ở tầng trên"],["F2L 33","F' U' F U' R U R'","......R..D..FFRFF....FRR.RR","Cạnh trong ô, góc ở tầng trên"],["F2L 34","R U R' U F' U' F","..F.........FFRFF...DFRR.RR","Cạnh trong ô, góc ở tầng trên"],["F2L 35","R U' R' U2 R U' R'","..F.........FFFFF...DRRR.RR","Cạnh trong ô, góc ở tầng trên"],["F2L 36","U R2 U2 R2 U' R2 U' R2","......D..F..FFFFF....RRR.RR","Cạnh trong ô, góc ở tầng trên"],["F2L 37","R U F R U R' U' F' R'","............FFRFFR...FRRDRR","Cả hai nằm trong ô"],["F2L 38","R U2 R U R' U R U2 R2","............FFFFFR...RRRDRR","Cả hai nằm trong ô"],["F2L 39","R U' R U2 F R2 F' U2 R2","............FFRFFF...FRRRRR","Cả hai nằm trong ô"],["F2L 40","R2 U2 R' U' R U' R' U2 R'","............FFFFFD...RRRFRR","Cả hai nằm trong ô"],["F2L 41","R F U R U' R' F' U' R'","............FFRFFD...FRRFRR","Cả hai nằm trong ô"]],"OLL":[["OLL 1","R U2 R2 F R F' U2 R' F R F'","BLFBUFRRRLULFUBUUUUUU"],["OLL 2","r U r' U2 r U2 R' U2 R U' r'","RLLBUFBRBUUURULFUUFUU"],["OLL 3","r' R2 U R' U r U2 r' U M'","FRLBUFULBUUBRUULUFUUR"],["OLL 4","M U' r U2 r' U' R U' R' M'","RLFFUBBRUBUUUULUULRUF"],["OLL 5","r' U2 R U R' U r","RRFBUUBUUUULRFBFUUULL"],["OLL 6","r U2 R' U' R U' r'","FUUFUURRBRBFUULUUBLLU"],["OLL 7","r U R' U R U2 r'","RUFUUFULLUBLBUUFRRUUB"],["OLL 8","r' U' R U' R' U2 r","ULLUUBRUBFUUUFLRRBFUU"],["OLL 9","R U R' U' R' F R2 U R' U' F'","FURUUFBBURRUUULULLBUF"],["OLL 10","R U R' U R' F R F' R U2 R'","BBUUURRUFUULFFURLUBUL"],["OLL 11","r U R' U R' F R F' R U2 r'","BUUUURRFFUBLFUURLUBUL"],["OLL 12","F R U R' U' F' U F R U R' U' F'","LLUFUUFURFULURBUURBBU"],["OLL 13","F U R U2 R' U' R U R' F'","FFRUUUULLUUFBUULRRUBB"],["OLL 14","R' F R U R' F' R F U' F'","RFLUUUBRUBUUUUFULLFBR"],["OLL 15","l' U' l L' U' L U l' U l","UFFUUUBLLFULRUURBUURB"],["OLL 16","r U r' R U R' U' r U' r'","FFUUUURRBRUFUULULBLBU"],["OLL 17","R U R' U R' F R F' U2 R' F R F'","UBFFULFRURUULUBBUURUL"],["OLL 18","r U R' U R U2 r2 U' R U' R' U2 r","ULUBUFLRRBUBUUULUFRUF"],["OLL 19","r' R U R U R' U' M' R' F R F'","ULUFUBFRRBURLUBLUUFUU"],["OLL 20","r U R' U' M2 U R U' R' U' M'","URUBUFULULULRURFUFBUB"],["OLL 21","R U2 R' U' R U R' U' R U' R'","LURUUULURULUUFUBRFBBF"],["OLL 22","R U2 R2 U' R2 U' R2 U2 R","FULUUUBULRLURBUUFUFRB"],["OLL 23","R2 D R' U2 R D' R' U2 R'","UUUUUURUFBBRUFULLBFRL"],["OLL 24","r U R' U' r' F R F'","FUUUUURUUUBLUFFLLBBRR"],["OLL 25","F' r U R' U' r' F R","FUUUUUUUBRBLFFUULLBRR"],["OLL 26","R U2 R' U' R U' R'","FUUUUURUBRRFUFLUBBLLU"],["OLL 27","R U R' U R U2 R'","RUFUUUUULULLBFUFRRUBB"],["OLL 28","r U R' U' r' R U R U' R'","UUUUUFUBUBRBFUFLLLRUR"],["OLL 29","R U R' U' R U' R' F' U' F R U R'","RUUUUFRRUUBLUULFLBBUF"],["OLL 30","F R' F R2 U' R' U' R U R' F2","LULUUFUBUFLBRURURFUUB"],["OLL 31","R' U' F U R U' R' F' R","BUUBUULFUULLUUFRUFBRR"],["OLL 32","R U B' U' R' U R B R'","LBUFUUFUUUUBULLBURRRF"],["OLL 33","R U R' U' R' F R F'","FFUUUURRUUULUUFLLBBBR"],["OLL 34","R U R2 U' R' F R U R U' F'","RFFUUUURUBULLUFULBUBR"],["OLL 35","R U2 R2 F R F' R U2 R'","URRBUUBUULUFUFRFULULB"],["OLL 36","R' U' R U' R' U R U R B' R' B","URLUUBRUULUBULFFFBUUR"],["OLL 37","F R' F' R U R U' R'","UUFUUFBBURRLUUFBLLUUR"],["OLL 38","R U R' U R U' R' U' R' F R F'","RUUUUFURLULBLUFFBBRUU"],["OLL 39","R U R' F' U' F U R U2 R'","BBUUUUULFLUBRUUUFFRRL"],["OLL 40","R' F R U R' U' F' U R","ULBUUUFFURUULUFBBULRR"],["OLL 41","R U R' U R U2 R' F R U R' U' F'","FUFUUFURUULULURLBBRUB"],["OLL 42","R' U' R U' R' U2 R F R U R' U' F'","UFUUURBUBLURULUFBLFUR"],["OLL 43","R' U' F' U F R","UUUUULBRBLBRUUUFFLFUR"],["OLL 44","F U R U' R' F'","UULUUFUBLRRBRUFBLFUUU"],["OLL 45","F R U R' U' F'","RFUUUURRUBULFULULUBBF"],["OLL 46","R' U' R' F R F' U R","UULFULUULRBBRRFBUFUUU"],["OLL 47","F' L' U' L U L' U' L U F","LUBFUULBFULRUURBUFURU"],["OLL 48","F R U R' U' R U R' U' F'","BURUUFFBRLRULUUULUBUF"],["OLL 49","r U' r2 U r2 U r2 U' r","FULBUUBLLRFURUUUUUFRB"],["OLL 50","r' U r2 U' r2 U' r2 U r'","FLLFUUBULRUURBUUUUFRB"],["OLL 51","F U R U' R' U R U' R' F'","LFBUUULRFUURUURBLFUBU"],["OLL 52","R U R' U R U' B U' B' R'","BULLURFULUBBUFFRURUUU"],["OLL 53","r' U' R U' R' U R U' R' U2 r","BRBBUUFUFLURLFRUUUULU"],["OLL 54","r U R' U R U' R' U R U2 r'","BUBFUUFRFLBRLURUUUULU"],["OLL 55","R U2 R2 U' R U' R' U2 F R F'","FUBFURLULRLRBBFUUUUUU"],["OLL 56","r U r' U R U' R' U R U' R' r U' r'","BFBUUUFRFLURLURULUUBU"],["OLL 57","R U R' U' M' U R U' r'","UFUUUUURUBUBFUFLLLRBR"]],"PLL":[["Aa","x R' U R' D2 R U' R' D2 R2","UUUUUUUUURBRFFBBLLFRL",[[2,2,0,0,0],[0,0,2,0,0],[2,0,2,2,0]],"x"],["Ab","x R2 D2 R U R' D2 R U' R","UUUUUUUUUFBLFFRRLLBRB",[[2,0,0,0,0],[2,2,2,0,0],[0,0,2,2,0]],"x"],["E","x' R U' R' D R U R' D' R U R' D R U' R' D'","UUUUUUUUULBRLFRFLBFRB",[[0,0,0,2,1],[2,0,2,2,1]],"x x x"],["F","R' U' F' R U R' U' R' F R2 U' R' U' R U R' U R","UUUUUUUUUBFRFBRLLLFRB",[[1,0,1,2,1],[2,0,2,2,1]],""],["Ga","R2 U R' U R' U' R U' R2 D U' R' U R D' U","UUUUUUUUURLFLFFBRBLBR",[[0,2,0,0,0],[1,0,0,1,0],[2,0,0,2,0],[2,1,1,0,0],[0,0,2,0,0],[0,1,2,1,0]],""],["Gb","R' U' R U D' R2 U R' U R U' R U' R2 D U","UUUUUUUUURBFLRFBFBLLR",[[0,2,0,0,0],[2,1,0,1,0],[2,0,0,2,0],[0,1,1,2,0],[0,0,2,0,0],[1,2,2,1,0]],""],["Gc","R2 U' R U' R U R' U R2 D' U R U' R' D U","UUUUUUUUURFFLRFBLBLBR",[[0,2,0,0,0],[2,0,0,2,0],[2,1,1,0,0],[1,0,1,2,0],[0,0,2,0,0],[1,2,2,1,0]],""],["Gd","R U R' U' D R2 U' R U' R' U R' U R2 D' U","UUUUUUUUURLFLBFBFBLRR",[[0,2,0,0,0],[1,0,0,1,0],[2,0,0,2,0],[1,2,1,0,0],[0,1,1,2,0],[0,0,2,0,0]],""],["H","M2 U M2 U2 M2 U M2","UUUUUUUUUBFBFBFLRLRLR",[[1,0,1,2,1],[0,1,2,1,1]],""],["Ja","R' U L' U2 R U' R' U2 R L U'","UUUUUUUUURLLFFFBBLBRR",[[0,1,1,0,1],[0,0,2,0,1]],""],["Jb","R U R' F' R U R' U' R' F R2 U' R' U'","UUUUUUUUUBBRFRRLLLFFB",[[1,2,2,1,1],[2,0,2,2,1]],""],["Na","R U R' U R U R' F' R U R' U' R' F R2 U' R' U2 R U' R'","UUUUUUUUUBBFBFFLRRLLR",[[0,2,2,0,1],[0,1,2,1,1]],""],["Nb","R' U R U' R' F' U' F R U R' F R' F' R U' R","UUUUUUUUUFBBFFBRRLRLL",[[0,1,2,1,1],[0,0,2,2,1]],""],["Ra","R U' R' U' R U R D R' U' R D' R' U2 R' U'","UUUUUUUUUBLRFFRLBLFRB",[[0,1,1,0,1],[2,0,2,2,1]],""],["Rb","R' U2 R U2 R' F R U R' U' R' F' R2 U'","UUUUUUUUURBLFRFBLLBFR",[[0,0,2,0,1],[1,2,2,1,1]],""],["T","R U R' U' R' F R2 U' R' U' R U R' F'","UUUUUUUUUBBRFFRLRLFLB",[[0,1,2,1,1],[2,0,2,2,1]],""],["Ua","R U' R U R U R U' R' U' R2","UUUUUUUUUBBBFRFLFLRLR",[[2,1,0,1,0],[0,1,1,2,0],[1,2,2,1,0]],""],["Ub","R2 U R U R' U' R' U' R' U R'","UUUUUUUUUBBBFLFLRLRFR",[[1,2,0,1,0],[2,1,1,2,0],[0,1,2,1,0]],""],["V","R' U R' U' y R' F' R2 U' R' U R' F R F","UUUUUUUUUFRBFFBRLLRBL",[[1,0,2,1,1],[0,0,2,2,1]],"y"],["Y","F R U' R' U' R U R' F' R U R' U' R' F R F'","UUUUUUUUUFLBFFBRBLRRL",[[0,1,1,0,1],[0,0,2,2,1]],""],["Z","M' U M2 U M2 U M' U2 M2 U'","UUUUUUUUUBRBFLFLFLRBR",[[0,1,1,2,1],[1,0,2,1,1]],""]]};
const PCOL={U:'#ffd21f',D:'#f4f6fa',F:'#16a34a',B:'#2563eb',R:'#d7263d',L:'#ff7a1a','.':'#59627a'};
function shade(hex,f){const n=parseInt(hex.slice(1),16),m=v=>Math.max(0,Math.min(255,Math.round(v*f)));return 'rgb('+m((n>>16)&255)+','+m((n>>8)&255)+','+m(n&255)+')'}
function gloss(g,col,x0,y0,x1,y1){const gr=g.createLinearGradient(x0,y0,x1,y1);gr.addColorStop(0,'rgba(255,255,255,.38)');gr.addColorStop(.5,'rgba(255,255,255,0)');gr.addColorStop(1,'rgba(0,0,0,.22)');g.fillStyle=gr;g.fill()}
function rrect(g,x,y,w,h,r,col){g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();g.fillStyle=col;g.fill();gloss(g,col,x,y,x+w,y+h)}
function poly(g,pts,col){g.beginPath();pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();g.fillStyle=col;g.fill()}
function tile(g,pts,col,lw){
  const cx=(pts[0][0]+pts[2][0])/2,cy=(pts[0][1]+pts[2][1])/2,k=.8,P=pts.map(q=>[cx+(q[0]-cx)*k,cy+(q[1]-cy)*k]);
  g.beginPath();P.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.closePath();
  g.lineJoin='round';g.lineWidth=lw;g.strokeStyle=col;g.fillStyle=col;g.fill();g.stroke();gloss(g,col,P[0][0],P[0][1],P[2][0],P[2][1]);
}
function drawArrows(g,ar,X,Y,u){
  const hs=u*.22,lw=u*.1;
  ar.forEach(([c0,r0,c1,r1,bi])=>{
    const x0=X+(c0+.5)*u,y0=Y+(r0+.5)*u,x1=X+(c1+.5)*u,y1=Y+(r1+.5)*u,an=Math.atan2(y1-y0,x1-x0),sh=u*.32;
    const sx=x0+Math.cos(an)*sh,sy=y0+Math.sin(an)*sh,ex=x1-Math.cos(an)*sh,ey=y1-Math.sin(an)*sh;
    const head=(x,y,a)=>{g.beginPath();g.moveTo(x+Math.cos(a)*hs,y+Math.sin(a)*hs);g.lineTo(x+Math.cos(a+2.45)*hs,y+Math.sin(a+2.45)*hs);g.lineTo(x+Math.cos(a-2.45)*hs,y+Math.sin(a-2.45)*hs);g.closePath();g.fill()};
    [['rgba(0,0,0,.8)',1.9,1.3],['#ffffff',1,1]].forEach(([col,wk,hk])=>{
      g.strokeStyle=col;g.fillStyle=col;g.lineWidth=lw*wk;g.lineCap='round';g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,ey);g.stroke();
      g.save();g.translate(ex,ey);g.scale(hk,hk);g.translate(-ex,-ey);head(ex,ey,an);g.restore();
      if(bi){g.save();g.translate(sx,sy);g.scale(hk,hk);g.translate(-sx,-sy);head(sx,sy,an+Math.PI);g.restore()}
    });
  });
}
function drawTop(cv,p,oll,ar){
  const g=cv.getContext('2d'),W=cv.width,u=(W-12)/3.64,t=u*.32,X=t+6,Y=t+6;g.clearRect(0,0,W,cv.height);
  g.save();g.shadowColor='rgba(0,0,0,.55)';g.shadowBlur=W*.05;g.shadowOffsetY=W*.02;
  rrect(g,3,3,W-6,W-6,W*.09,'#0c0e14');g.restore();
  const cc=ch=>oll?(ch==='U'?'#ffd21f':'#59627a'):PCOL[ch],r=u*.14;
  const T=(x,y,w,h,ch)=>rrect(g,x,y,w,h,r,cc(ch));
  for(let i=0;i<9;i++)T(X+(i%3)*u+2,Y+Math.floor(i/3)*u+2,u-4,u-4,p[i]);
  for(let i=0;i<3;i++){
    T(X+i*u+2,6,u-4,t-3,p[9+i]);T(X+i*u+2,Y+3*u+3,u-4,t-3,p[12+i]);
    T(6,Y+i*u+2,t-3,u-4,p[15+i]);T(X+3*u+3,Y+i*u+2,t-3,u-4,p[18+i]);
  }
  if(ar)drawArrows(g,ar,X,Y,u);
}
function drawF2L(cv,p){
  const g=cv.getContext('2d'),W=cv.width,S=W/6.5,c=S*.866,s=S*.5,ox=W/2,oy=3*S+W*.05;g.clearRect(0,0,W,cv.height);
  const P=(x,y,z)=>[ox+x*c-z*c,oy+x*s+z*s-y*S];
  g.save();g.shadowColor='rgba(0,0,0,.6)';g.shadowBlur=W*.05;g.shadowOffsetY=W*.03;
  const body='#0c0e14';
  poly(g,[P(0,3,0),P(3,3,0),P(3,3,3),P(0,3,3)],body);poly(g,[P(0,3,3),P(3,3,3),P(3,0,3),P(0,0,3)],body);poly(g,[P(3,3,3),P(3,3,0),P(3,0,0),P(3,0,3)],body);
  g.restore();
  for(let r=0;r<3;r++)for(let q=0;q<3;q++){
    tile(g,[P(q,3,r),P(q+1,3,r),P(q+1,3,r+1),P(q,3,r+1)],shade(PCOL[p[r*3+q]],1),S*.17);
    tile(g,[P(q,3-r,3),P(q+1,3-r,3),P(q+1,2-r,3),P(q,2-r,3)],shade(PCOL[p[9+r*3+q]],.86),S*.17);
    tile(g,[P(3,3-r,3-q),P(3,3-r,2-q),P(3,2-r,2-q),P(3,2-r,3-q)],shade(PCOL[p[18+r*3+q]],.68),S*.17);
  }
}
function drawCase(cv,k,pat,ar){k==='F2L'?drawF2L(cv,pat):drawTop(cv,pat,k==='OLL',ar)}
let pTab='F2L';
function showLib(k){
  pTab=k;document.querySelectorAll('#pTabs button').forEach(b=>b.classList.toggle('on',b.dataset.k===k));
  const gr=$('pGrid');gr.innerHTML='';
  LIB[k].forEach((c,i)=>{const d=document.createElement('div');d.className='cs';
    const cv=document.createElement('canvas');cv.width=cv.height=240;drawCase(cv,k,c[2],k==='PLL'?c[3]:null);
    const b=document.createElement('b');b.textContent=c[0];d.append(cv,b);d.onclick=()=>openCase(k,i);gr.appendChild(d)});
}
function openCase(k,i){
  const c=LIB[k][i];$('cdt').textContent=c[0];curAlg=c[1];curPre=c[4]||'';$('cds').textContent=(curPre?curPre+' ':'')+invAlg(c[1]);$('cdcp2').textContent='Sao chép';$('cda').innerHTML=c[1].split(' ').map((t,j)=>'<span id="tk'+j+'">'+t+'</span>').join(' ');
  $('cdn').textContent=k==='F2L'?c[3]+'. Cặp ở ô trước-phải. Công thức do máy tính tìm (ngắn nhất với R, U, F) nên có thể khác công thức quen thuộc.':'Hình là trạng thái cube trước khi làm công thức (mặt vàng ở trên'+(k==='OLL'?', ô xám là chưa vàng).':').');
  $('cdcp').textContent='Sao chép';$('cd').style.display='flex';openDemo(k);
}
const invAlg=a=>a.split(' ').reverse().map(t=>t.endsWith("'")?t[0]:t.endsWith('2')?t:t+"'").join(' ');
let curPre='',curAlg='',demoOn=false,playTok=null,spd=250,spi=1,oldCamT=null;const SPDS=[['Chậm',450],['Vừa',250],['Nhanh',120]];
function mvTok(t,fast,cb,dur){
  const m=t[0],pr=t[1]==="'",n=t[1]==='2'?2:1;let ax,ly,dr;
  if('RLUDFB'.includes(m)){[ax,ly,dr]=DEF[m]}
  else if('rludfb'.includes(m)){[ax,ly,dr]=DEF[m.toUpperCase()];ly=[ly,0]}
  else if(m==='M'){ax='x';ly=0;dr=1}else if(m==='E'){ax='y';ly=0;dr=1}else if(m==='S'){ax='z';ly=0;dr=-1}
  else{ax=m;ly=[-1,0,1];dr=-1}
  for(let i=0;i<n;i++)push(ax,ly,pr?-dr:dr,fast,i===0?cb:null,dur);
}
let udSw=false;
function swapUD(on){if(on===udSw)return;const a=smat[C.U],b=smat[C.D];if(!a||!b)return;a.color.setHex(on?C.D:C.U);b.color.setHex(on?C.U:C.D);udSw=on}
function hl(i){document.querySelectorAll('#cda span').forEach((s,j)=>s.classList.toggle('cur',j===i))}
let demoReady=false;
function setupDemo(){
  if(playTok){clearInterval(playTok);playTok=null}
  queue=[];build();st='idle';hl(-1);demoReady=true;$('cdp').textContent='▶ Phát';
  if(curPre)curPre.split(' ').forEach(t=>mvTok(t,true,null,1));
  curAlg.split(' ').reverse().forEach(t=>mvTok(t.endsWith("'")?t[0]:t.endsWith('2')?t:t+"'",true,null,1));
}
function playDemo(){
  const go=()=>{demoReady=false;$('cdp').textContent='▶ Phát lại';curAlg.split(' ').forEach((t,i)=>mvTok(t,false,()=>hl(i),spd))};
  if(demoReady){go();return}
  setupDemo();
  playTok=setInterval(()=>{if(!busy&&!queue.length){clearInterval(playTok);playTok=null;setTimeout(()=>{if(demoOn)go()},400)}},30);
}
function openDemo(k){
  GT='3';GN=3;demoOn=true;swapUD(true);oldCamT=camT.clone();
  camT.setFromEuler(k==='F2L'?new THREE.Euler(-.5,.7,0,'YXZ'):new THREE.Euler(-.85,.5,0,'YXZ'));camQ.copy(camT);
  $('cdv').appendChild(ren.domElement);resize();setupDemo();
}
function closeDemo(){
  demoOn=false;swapUD(false);if(playTok){clearInterval(playTok);playTok=null}queue=[];gen++;
  $('cd').style.display='none';wrap.appendChild(ren.domElement);
  if(oldCamT){camT.copy(oldCamT);camQ.copy(oldCamT)}resize();
}
let dd=false,dx0=0,dy0=0;const cv2=$('cdv');
cv2.addEventListener('pointerdown',e=>{dd=true;dx0=e.clientX;dy0=e.clientY;cv2.setPointerCapture(e.pointerId)});
cv2.addEventListener('pointerup',()=>dd=false);
cv2.addEventListener('pointermove',e=>{if(!dd)return;
  const u=new V(0,1,0).applyQuaternion(camT),rt=new V(1,0,0).applyQuaternion(camT);
  camT.premultiply(new THREE.Quaternion().setFromAxisAngle(u,-(e.clientX-dx0)*.01));
  camT.premultiply(new THREE.Quaternion().setFromAxisAngle(rt,-(e.clientY-dy0)*.01)).normalize();
  dx0=e.clientX;dy0=e.clientY});
$('cdp').onclick=playDemo;
$('cdsp').onclick=()=>{spi=(spi+1)%3;spd=SPDS[spi][1];$('cdsp').textContent='Tốc độ: '+SPDS[spi][0]};
$('cLib').onclick=()=>{$('lobby').style.display='none';$('pview').style.display='flex';showLib(pTab)};
$('pBack').onclick=()=>{$('pview').style.display='none';$('lobby').style.display='flex'};
document.querySelectorAll('#pTabs button').forEach(b=>b.onclick=()=>showLib(b.dataset.k));
$('cdx').onclick=closeDemo;
$('cdcp2').onclick=()=>{const t=$('cds').textContent,m='Hãy tự chọn và copy';try{navigator.clipboard.writeText(t).then(()=>$('cdcp2').textContent='Đã chép',()=>$('cdcp2').textContent=m)}catch(e){$('cdcp2').textContent=m}};
$('cd').addEventListener('pointerdown',e=>{if(e.target===$('cd'))closeDemo()});
$('cdcp').onclick=()=>{const t=$('cda').textContent,m='Hãy tự chọn và copy';try{navigator.clipboard.writeText(t).then(()=>$('cdcp').textContent='Đã chép',()=>$('cdcp').textContent=m)}catch(e){$('cdcp').textContent=m}};
updLobby();tTick();
resize();tick();
