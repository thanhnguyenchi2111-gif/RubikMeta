const C={R:0xd7263d,L:0xff7a1a,U:0xf4f6fa,D:0xffd21f,F:0x16a34a,B:0x2563eb},K=0x12141b,geo=new THREE.BoxGeometry(.98,.98,.98);
function rr(w,r){const s=new THREE.Shape(),h=w/2;s.moveTo(-h+r,-h);s.lineTo(h-r,-h);s.quadraticCurveTo(h,-h,h,-h+r);s.lineTo(h,h-r);s.quadraticCurveTo(h,h,h-r,h);s.lineTo(-h+r,h);s.quadraticCurveTo(-h,h,-h,h-r);s.lineTo(-h,-h+r);s.quadraticCurveTo(-h,-h,-h+r,-h);return new THREE.ShapeGeometry(s)}
const sgeo=rr(.84,.12),bodyMat=new THREE.MeshStandardMaterial({color:K,roughness:.4,metalness:.1}),smat={};
const sm=c=>smat[c]||(smat[c]=new THREE.MeshStandardMaterial({color:c,roughness:.32,metalness:.05}));
let gen=0,GT='3',GN=3,GM='solo',BD=1;
const BOTS=[['Dễ',1100],['Vừa',650],['Khó',380],['Siêu',230]],bot={on:false,ready:false,done:false,t0:0,cum:[],toks:[],tot:0};
function CAMD(){return GT==='pyra'?9.5:GT==='skewb'?10:GT==='mirror'?10.5:GN*3.4}
const wrap=document.getElementById('cv');
const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(40,1,.1,100);
const ren=new THREE.WebGLRenderer({antialias:true,alpha:true});
ren.setPixelRatio(Math.min(devicePixelRatio,2));wrap.appendChild(ren.domElement);
scene.add(new THREE.HemisphereLight(0xffffff,0x2a2f45,.9));
const dl=new THREE.DirectionalLight(0xffffff,.9);dl.position.set(5,9,7);scene.add(dl);
const dl2=new THREE.DirectionalLight(0x9db4ff,.35);dl2.position.set(-6,-3,-5);scene.add(dl2);
function resize(){const pe=ren.domElement.parentNode,w=pe.clientWidth,h=pe.clientHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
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

const cube=new THREE.Group();scene.add(cube);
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
function setState(s,msg){st=s;$('state').textContent=msg}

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
function finish(){
  finalMs=performance.now()-tStart;setState('done','🎉 Hoàn thành! '+moves+' bước');
  $('time').textContent=fmt(finalMs);$('time').className='done';botResult();if(!(GM==='bot'&&bot.done))confetti(innerWidth/2,innerHeight*.4);
  solves.push({t:finalMs,p:GT});solves=solves.slice(-300);try{localStorage.setItem('rubikSolves',JSON.stringify(solves))}catch(e){}showBest();
}
function tick(){
  requestAnimationFrame(tick);botTick(performance.now());if($('game').style.display==='flex'||demoOn){placeCam();ren.render(scene,cam)}
  const now=performance.now();
  if(st==='inspect'){
    const left=insEnd-now;
    if(left<=0){tStart=now;setState('solve','Hết giờ quan sát — đang giải...');$('time').className='';startBot()}
    else $('time').textContent=Math.ceil(left/1000);
  }else if(st==='solve')$('time').textContent=fmt(now-tStart);
}
$('bScr').onclick=scramble;
$('bRst').onclick=()=>{bot.on=false;bot.ready=false;$('botp').style.display='none';queue=[];build();moves=0;$('mv').textContent=0;setState('idle','Đã đặt lại');$('time').className='';$('time').textContent='0.00'};
addEventListener('keydown',e=>{const k=e.key.toUpperCase();if(e.target.tagName!=='INPUT'&&$('game').style.display==='flex'&&GT!=='pyra'&&GT!=='skewb'&&DEF[k]&&!e.ctrlKey&&!e.metaKey){userMove(k+(e.shiftKey?"'":''))}});
wrap.addEventListener('contextmenu',e=>e.preventDefault());
let practice=false;
function enter(p){
  practice=p;$('lobby').style.display='none';$('game').style.display='flex';
  ['time','hist'].forEach(i=>$(i).style.display=p?'none':'');
  document.querySelector('.stats').style.display=p?'none':'';
  bot.on=false;bot.ready=false;$('botp').style.display='none';$('gt').textContent='🧊 '+(PNAME[GT]||'Rubik')+(GM==='bot'?' · Solo với bot':'');
  $('bRst').onclick();showBest();resize();
}
$('cTimer').onclick=enterT;
const PUZ=[['2','2x2','🧊'],['3','3x3','🧊'],['4','4x4','🧊'],['5','5x5','🧊'],['6','6x6','🧊'],['7','7x7','🧊'],['pyra','Pyraminx','🔺'],['skewb','Skewb','💠'],['mirror','Mirror','🪞']],PNAME={};
PUZ.forEach(p=>PNAME[p[0]]=p[1]);
PUZ.forEach(([k,n,ic])=>{const b=document.createElement('button');b.className='card pk';b.innerHTML='<span class="ic">'+ic+'</span>'+n;
  b.onclick=()=>{GT=k;GN=/^\d$/.test(k)?+k:3;$('mpT').textContent='Chọn chế độ — '+PNAME[k];$('pick').style.display='none';$('modep').style.display='flex'};$('pickGrid').appendChild(b)});
$('cPrac').onclick=()=>{$('lobby').style.display='none';$('pick').style.display='flex'};
const inv1=t=>t.endsWith("'")?t.slice(0,-1):t.endsWith('2')?t:t+"'";
function botPrep(T){
  const toks=T.slice().reverse().map(inv1),dt=BOTS[BD][1];let c=0;
  bot.cum=toks.map(()=>{c+=dt*(.7+Math.random()*.6);return c});
  bot.toks=toks;bot.tot=c+dt*2;bot.on=false;bot.done=false;bot.ready=true;
  $('botp').style.display='flex';$('bn').textContent='🤖 Bot '+BOTS[BD][0];$('bt').textContent='0.00';$('bbar').style.width='0%';$('bmv').textContent='Bot đang quan sát cube...';
}
function startBot(){if(GM!=='bot'||!bot.ready)return;bot.on=true;bot.t0=performance.now();bot.ready=false}
function botTick(now){
  if(!bot.on)return;
  const e=now-bot.t0;
  if(e>=bot.tot){bot.on=false;bot.done=true;$('bt').textContent=fmt(bot.tot);$('bbar').style.width='100%';$('bmv').textContent='Bot đã giải xong!';
    if(st==='solve')setState('solve','🤖 Bot thắng! Bạn vẫn có thể giải tiếp...');return}
  let k=0;while(k<bot.cum.length&&bot.cum[k]<=e)k++;
  $('bt').textContent=fmt(e);$('bbar').style.width=(100*e/bot.tot)+'%';
  $('bmv').textContent=k<bot.toks.length?'Đang làm: '+bot.toks[k]+'  ('+k+'/'+bot.toks.length+')':'Bot đang kiểm tra lại...';
}
function botResult(){
  if(GM!=='bot')return;
  if(bot.done)setState('done','🤖 Bot thắng ('+fmt(bot.tot)+'). Bạn: '+fmt(finalMs));
  else{const e=performance.now()-bot.t0,p=Math.min(99,Math.round(100*e/bot.tot));bot.on=false;
    setState('done','🏆 Bạn thắng! '+fmt(finalMs)+' — bot mới được '+p+'%');$('bbar').style.width=p+'%'}
}
BOTS.forEach(([n],i)=>{const b=document.createElement('button');b.textContent=n;if(i===BD)b.classList.add('on');
  b.onclick=()=>{BD=i;[...$('mDiff').children].forEach((x,j)=>x.classList.toggle('on',j===i))};$('mDiff').appendChild(b)});
$('mSolo').onclick=()=>{GM='solo';$('modep').style.display='none';enter(false)};
$('mBot').onclick=()=>{GM='bot';$('modep').style.display='none';enter(false)};
$('mpBack').onclick=()=>{$('modep').style.display='none';$('pick').style.display='flex'};
$('pkBack').onclick=()=>{$('pick').style.display='none';$('lobby').style.display='flex'};
$('bPick').onclick=()=>{queue=[];$('game').style.display='none';$('pick').style.display='flex'};
$('bBack').onclick=()=>{queue=[];$('game').style.display='none';$('lobby').style.display='flex';updLobby()};

/* ---- Timer mode (cube thật) ---- */
let tSolves=[];try{tSolves=JSON.parse(localStorage.getItem('rubikT')||'[]')}catch(e){}
let SES=[{id:'s0',name:'Phiên 1'}],curSes='s0',lastSolve=null;
try{const a=JSON.parse(localStorage.getItem('rubikSes')||'null');if(a&&a.length)SES=a;curSes=localStorage.getItem('rubikSesCur')||SES[0].id;if(!SES.some(x=>x.id===curSes))curSes=SES[0].id}catch(e){}
if(tSolves.some(x=>!x.ses)){tSolves.forEach(x=>{if(!x.ses)x.ses='s0'});tSave()}
function sesSave(){try{localStorage.setItem('rubikSes',JSON.stringify(SES));localStorage.setItem('rubikSesCur',curSes)}catch(e){}}
const inSes=x=>(x.n||3)===tN&&x.ses===curSes;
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
const T=()=>tSolves.filter(inSes).map(x=>x.t);
function aoAt(a,i,n){if(i+1<n)return null;const w=a.slice(i-n+1,i+1).sort((x,y)=>x-y);let sum=0;for(let k=1;k<n-1;k++)sum+=w[k];return sum/(n-2)}
function updLobby(){const a=T(),v=aoAt(a,a.length-1,5);$('lAo5').textContent='AO5 '+(v==null?'--':fmt(v))}
function drawSpark(a){
  const c=$('spark'),g=c.getContext('2d'),W=c.width,H=c.height;g.clearRect(0,0,W,H);
  const d=a.slice(-15);
  if(d.length<2){g.fillStyle='rgba(255,255,255,.4)';g.font='13px system-ui';g.textAlign='center';g.fillText('Cần ít nhất 2 lần giải',W/2,H/2);return}
  const mn=Math.min(...d),mx=Math.max(...d),pad=12,rg=(mx-mn)||1,X=i=>pad+i*(W-2*pad)/(d.length-1),Y=v=>pad+(1-(v-mn)/rg)*(H-2*pad-4);
  const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(232,192,103,.38)');gr.addColorStop(1,'rgba(232,192,103,0)');
  g.beginPath();d.forEach((v,i)=>i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v)));g.lineTo(X(d.length-1),H);g.lineTo(X(0),H);g.closePath();g.fillStyle=gr;g.fill();
  g.beginPath();d.forEach((v,i)=>i?g.lineTo(X(i),Y(v)):g.moveTo(X(i),Y(v)));g.strokeStyle='#e8c067';g.lineWidth=2;g.lineJoin='round';g.stroke();
  d.forEach((v,i)=>{g.beginPath();g.arc(X(i),Y(v),i===d.length-1?4.5:2.5,0,7);g.fillStyle=v===mn?'#22c55e':'#e8c067';g.fill()});
}
function renderSes(){
  const box=$('tSes');box.innerHTML='';
  SES.forEach(x=>{const n=tSolves.filter(y=>(y.n||3)===tN&&y.ses===x.id).length,b=document.createElement('button'),sm=document.createElement('small');
    b.className='chip'+(x.id===curSes?' on':'');b.append(x.name+' ');sm.textContent=n;b.appendChild(sm);
    b.onclick=()=>{curSes=x.id;sesSave();tRender()};box.appendChild(b)});
  $('tSesDel').style.display=SES.length>1?'':'none';
}
function tRender(){
  const E=[];tSolves.forEach((x,i)=>{if(inSes(x))E.push({t:x.t,i})});
  const a=E.map(e=>e.t),L=a.length,f=v=>v==null?'—':fmt(v),pb=L?Math.min(...a):null;
  const pbAo=n=>{let b=null;for(let i=0;i<L;i++){const v=aoAt(a,i,n);if(v!=null&&(b==null||v<b))b=v}return b};
  const vals=[['pb',pb],['worst',L?Math.max(...a):null],['avg',L?a.reduce((x,y)=>x+y,0)/L:null],['ao5',aoAt(a,L-1,5)],['ao12',aoAt(a,L-1,12)],['ao5pb',pbAo(5)],['ao12pb',pbAo(12)]];
  $('tStats').innerHTML=vals.map(([k,v])=>'<div class="sc"><span>'+k+'</span><b>'+f(v)+'</b></div>').join('');
  $('tList').innerHTML=L?E.map((e,k)=>'<div class="sr'+(e.t===pb?' pb':'')+'"><span class="ix">'+(k+1)+'</span><b>'+fmt(e.t)+(e.t===pb?'<i>★ PB</i>':'')+'</b><button class="dx" data-i="'+e.i+'" aria-label="Xoá lần này">✕</button></div>').reverse().join(''):'<div class="empty">🧊<br>Chưa có lần giải nào<br><small>Giữ phím cách để bắt đầu</small></div>';
  renderSes();drawSpark(a);updLobby();
}
function tSave(){try{localStorage.setItem('rubikT',JSON.stringify(tSolves))}catch(e){}}
function tDown(e){
  if(e&&e.target&&e.target.closest&&e.target.closest('button'))return;
  if(ts==='run'){tStop();return}
  if(tHold)return;tHold=true;tHoldAt=performance.now();$('tUndo').style.display='none';
}
function tUp(){
  if(!tHold)return;tHold=false;
  const now=performance.now();if(now-tHoldAt<250)return;
  if(ts==='idle'&&tIns){ts='inspect';tInsEnd=now+15000}else{ts='run';tStartT=now}
}
function tStop(){
  const t=performance.now()-tStartT;ts='idle';tHold=false;const pv0=T(),isPB=pv0.length>0&&t<Math.min(...pv0);
  lastSolve={t,s:tSeq.join(' '),n:tN,ses:curSes};tSolves.push(lastSolve);tSolves=tSolves.slice(-500);tSave();
  $('tTime').textContent=fmt(t);newScr();tRender();$('tUndo').style.display='';if(isPB)confetti(innerWidth/2,innerHeight*.38);
}
function tTick(){
  requestAnimationFrame(tTick);
  if($('tview').style.display!=='flex')return;
  const el=$('tTime'),now=performance.now();
  if(ts==='run'){el.textContent=fmt(now-tStartT);$('tHint').textContent='Chạm hoặc nhấn phím bất kỳ để dừng'}
  else if(ts==='inspect'){el.textContent=Math.max(0,Math.ceil((tInsEnd-now)/1000));$('tHint').textContent='Quan sát: giữ ≥250ms rồi thả để bắt đầu giải'}
  else $('tHint').textContent=tIns?'Giữ ≥250ms rồi thả để bắt đầu quan sát':'Giữ ≥250ms rồi thả để bắt đầu';
  el.className=tHold?(now-tHoldAt>=250?'ready':'hold'):(ts==='inspect'?'ins':(ts==='run'?'run':''));
}
function enterT(){$('lobby').style.display='none';$('tview').style.display='flex';ts='idle';tHold=false;$('tTime').textContent='0.00';newScr();tRender()}
$('tBack').onclick=()=>{ts='idle';tHold=false;$('tview').style.display='none';$('lobby').style.display='flex';updLobby()};
$('tIns').onclick=()=>{tIns=!tIns;$('tIns').textContent='Inspection: '+(tIns?'ON':'OFF')};
$('tNew').onclick=newScr;
$('tSize').onchange=e=>{tN=+e.target.value;ts='idle';tHold=false;$('tTime').textContent='0.00';newScr();tRender()};
$('tReset').onclick=function(){
  if(this.dataset.c){tSolves=tSolves.filter(x=>!inSes(x));tSave();tRender();this.textContent='Reset All';delete this.dataset.c}
  else{this.dataset.c=1;this.textContent='Nhấn lại để xoá';setTimeout(()=>{this.textContent='Reset All';delete this.dataset.c},3000)}
};
$('tList').onclick=e=>{const b=e.target.closest('.dx');if(!b)return;tSolves.splice(+b.dataset.i,1);tSave();tRender()};
$('tUndo').onclick=()=>{const i=tSolves.indexOf(lastSolve);if(i>=0){tSolves.splice(i,1);tSave();tRender()}$('tUndo').style.display='none';$('tTime').textContent='0.00'};
$('tPlus').onclick=()=>{const b=$('tNewSes');b.style.display=b.style.display==='none'?'flex':'none';if(b.style.display==='flex')$('tSesName').focus()};
function makeSes(){const nm=$('tSesName').value.trim().slice(0,20)||('Phiên '+(SES.length+1)),id='s'+Date.now();
  SES.push({id,name:nm});curSes=id;$('tSesName').value='';$('tNewSes').style.display='none';sesSave();tRender()}
$('tSesOk').onclick=makeSes;
$('tSesName').addEventListener('keydown',e=>{if(e.key==='Enter')makeSes()});
$('tSesDel').onclick=function(){
  if(SES.length<2)return;
  if(this.dataset.c){tSolves=tSolves.filter(x=>x.ses!==curSes);SES=SES.filter(x=>x.id!==curSes);curSes=SES[0].id;sesSave();tSave();tRender();delete this.dataset.c;this.textContent='🗑 Xoá mục này'}
  else{this.dataset.c=1;this.textContent='Nhấn lại để xoá mục và toàn bộ solve';setTimeout(()=>{this.textContent='🗑 Xoá mục này';delete this.dataset.c},3000)}
};
$('tpanel').addEventListener('pointerdown',tDown);
addEventListener('pointerup',tUp);
addEventListener('keydown',e=>{if($('tview').style.display!=='flex'||(e.target&&e.target.tagName==='INPUT'))return;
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
  LIB[k].forEach((c,i)=>{const d=document.createElement('div');d.className='cs';d.style.setProperty('--i',Math.min(i,24));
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
/* ---- PLL Time Attack (cube thật) ---- */
const PT={sel:0,ord:[],mode:0,round:{},log:[],run:false,hold:false,hAt:0,t0:0};
const PT_ORD=['A → Z','Ngẫu nhiên','Chậm nhất trước','Chưa làm trước'];
try{PT.log=JSON.parse(localStorage.getItem('rubikPllLog')||'[]')}catch(e){}
function ptSort(){
  const nm=LIB.PLL.map(c=>c[0]),ix=nm.map((_,i)=>i),av=n=>{const a=PT.log.filter(x=>x.n===n).map(x=>x.t);return a.length?a.reduce((x,y)=>x+y,0)/a.length:-1};
  if(PT.mode===1){for(let i=ix.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ix[i],ix[j]]=[ix[j],ix[i]]}}
  else if(PT.mode===2)ix.sort((a,b)=>av(nm[b])-av(nm[a])||a-b);
  else if(PT.mode===3)ix.sort((a,b)=>((PT.round[nm[a]]!=null)-(PT.round[nm[b]]!=null))||a-b);
  PT.ord=ix;
}
function ptStats(){
  const l=PT.log.map(x=>x.t);
  $('ptDone').textContent=Object.keys(PT.round).length;
  $('ptBest').textContent=l.length?fmt(Math.min(...l)):'–';
  $('ptAo5').textContent=l.length>=5?fmt(aoAt(l,l.length-1,5)):'–';
}
function ptSel(){const c=LIB.PLL[PT.ord[PT.sel]];$('ptSetup').textContent='Case '+c[0]+' · setup: '+((c[4]?c[4]+' ':'')+invAlg(c[1]))}
function ptRender(){
  const g=$('ptGrid');g.innerHTML='';
  PT.ord.forEach((ci,k)=>{
    const c=LIB.PLL[ci],dv=document.createElement('div'),cv=document.createElement('canvas'),nm=document.createElement('b'),tm=document.createElement('small'),t=PT.round[c[0]];
    dv.className='ptc'+(k===PT.sel?' sel':'')+(t!=null?' done':'');dv.style.setProperty('--i',Math.min(k,24));
    cv.width=cv.height=200;drawTop(cv,c[2],false,c[3]);nm.textContent=c[0];tm.textContent=t!=null?fmt(t):'–';
    dv.append(cv,nm,tm);dv.onclick=()=>{if(PT.run)return;PT.sel=k;ptRender();ptSel()};g.appendChild(dv);
  });
  ptStats();
}
function ptDown(e){
  if(e&&e.target&&e.target.closest&&e.target.closest('button'))return;
  if(PT.run){ptStop();return}
  if(PT.hold)return;PT.hold=true;PT.hAt=performance.now();
}
function ptUp(){if(!PT.hold)return;PT.hold=false;if(performance.now()-PT.hAt<250)return;PT.run=true;PT.t0=performance.now()}
function ptStop(){
  const t=performance.now()-PT.t0,c=LIB.PLL[PT.ord[PT.sel]];PT.run=false;PT.hold=false;
  PT.round[c[0]]=t;PT.log.push({n:c[0],t});PT.log=PT.log.slice(-300);
  try{localStorage.setItem('rubikPllLog',JSON.stringify(PT.log))}catch(e){}
  $('ptTime').textContent=fmt(t);
  for(let k=1;k<=PT.ord.length;k++){const j=(PT.sel+k)%PT.ord.length;if(PT.round[LIB.PLL[PT.ord[j]][0]]==null){PT.sel=j;break}}
  ptRender();ptSel();
  if(Object.keys(PT.round).length===LIB.PLL.length){
    const tot=Object.values(PT.round).reduce((a,b)=>a+b,0);
    $('ptHint').dataset.msg='🎉 Hoàn thành '+LIB.PLL.length+'/'+LIB.PLL.length+'! Tổng '+fmt(tot);confetti(innerWidth/2,innerHeight*.3);
  }
}
function ptTick(){
  requestAnimationFrame(ptTick);
  if($('ptv').style.display!=='flex')return;
  const el=$('ptTime'),now=performance.now();
  if(PT.run)el.textContent=fmt(now-PT.t0);
  el.className=PT.hold?(now-PT.hAt>=250?'ready':'hold'):(PT.run?'run':'');
  $('ptHint').textContent=PT.run?'Chạm hoặc nhấn phím bất kỳ để dừng':($('ptHint').dataset.msg||'Giữ ≥250ms rồi thả để bắt đầu, làm công thức PLL trên cube thật');
}
function ptTimes(){
  const L=$('ptML');L.innerHTML='';
  const ent=LIB.PLL.map(c=>[c[0],PT.round[c[0]]]).filter(x=>x[1]!=null);
  if(!ent.length)L.innerHTML='<div class="empty">Chưa có thời gian nào<br><small>Giữ phím cách để bắt đầu</small></div>';
  else{ent.forEach(([n,t])=>{const r=document.createElement('div');r.className='sr';r.innerHTML='<b></b><span></span>';r.firstChild.textContent=n;r.lastChild.textContent=fmt(t);L.appendChild(r)});
    const tot=ent.reduce((a,x)=>a+x[1],0),r=document.createElement('div');r.className='atsum';r.style.marginTop='10px';
    r.innerHTML='<b></b><span></span>';r.firstChild.textContent='Tổng: '+fmt(tot);r.lastChild.textContent='TB: '+fmt(tot/ent.length)+'/case';L.appendChild(r)}
  $('ptM').style.display='flex';
}
function ptNewRound(){PT.round={};PT.sel=0;ptSort();$('ptTime').textContent='0.00';$('ptHint').dataset.msg='';ptRender();ptSel()}
$('mdPll').onclick=()=>{$('modes').style.display='none';$('ptv').style.display='flex';ptNewRound()};
$('ptBack').onclick=()=>{PT.run=false;PT.hold=false;$('ptv').style.display='none';$('modes').style.display='flex'};
$('ptTimes').onclick=ptTimes;
$('ptOrder').onclick=()=>{PT.mode=(PT.mode+1)%4;$('ptOrdT').textContent=PT_ORD[PT.mode];PT.sel=0;ptSort();ptRender();ptSel()};
$('ptMx').onclick=()=>$('ptM').style.display='none';
$('ptMr').onclick=()=>{$('ptM').style.display='none';ptNewRound()};
$('ptM').addEventListener('pointerdown',e=>{if(e.target===$('ptM'))$('ptM').style.display='none'});
$('ptpanel').addEventListener('pointerdown',ptDown);
addEventListener('pointerup',ptUp);
addEventListener('keydown',e=>{if($('ptv').style.display!=='flex')return;if(e.code==='Space'){e.preventDefault();if(!e.repeat)ptDown()}else if(PT.run&&!e.repeat)ptStop()});
addEventListener('keyup',e=>{if($('ptv').style.display==='flex'&&e.code==='Space')ptUp()});
$('navMode').onclick=()=>{$('lobby').style.display='none';$('modes').style.display='flex'};
$('mdBack').onclick=()=>{$('modes').style.display='none';$('lobby').style.display='flex'};
ptTick();
/* ---- hiệu ứng nền & pháo giấy ---- */
const fx=$('fx'),fg=fx.getContext('2d'),fxc=$('fxc'),fgc=fxc.getContext('2d'),FXC=['#d7263d','#ff7a1a','#ffd21f','#16a34a','#2563eb','#f4f6fa'];
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
let fxP=[],fxC=[],fxW=0,fxH=0;
function fxSize(){fxW=fx.width=fxc.width=innerWidth;fxH=fx.height=fxc.height=innerHeight}
function fxInit(){fxP=Array.from({length:RM?0:28},()=>({x:Math.random()*fxW,y:Math.random()*fxH,s:8+Math.random()*18,v:.15+Math.random()*.4,r:Math.random()*6,w:(Math.random()-.5)*.012,dx:(Math.random()-.5)*.25,c:FXC[Math.floor(Math.random()*6)],a:.07+Math.random()*.13}))}
function confetti(x,y){if(RM)return;for(let i=0;i<110;i++){const a=Math.random()*Math.PI*2,sp=3+Math.random()*8;fxC.push({x,y,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp-5,s:6+Math.random()*7,r:Math.random()*6,w:(Math.random()-.5)*.4,c:FXC[Math.floor(Math.random()*6)],l:1})}}
function fxLoop(){
  requestAnimationFrame(fxLoop);
  if(document.hidden)return;
  fg.clearRect(0,0,fxW,fxH);
  if($('game').style.display!=='flex')fxP.forEach(p=>{
    p.y-=p.v;p.x+=p.dx;p.r+=p.w;if(p.y<-40){p.y=fxH+40;p.x=Math.random()*fxW}
    fg.save();fg.translate(p.x,p.y);fg.rotate(p.r);fg.globalAlpha=p.a;fg.fillStyle=p.c;
    fg.beginPath();if(fg.roundRect)fg.roundRect(-p.s/2,-p.s/2,p.s,p.s,p.s*.22);else fg.rect(-p.s/2,-p.s/2,p.s,p.s);fg.fill();fg.restore()});
  if(fxC.length||fxc._d){fgc.clearRect(0,0,fxW,fxH);fxc._d=fxC.length>0;
    fxC=fxC.filter(p=>p.l>0&&p.y<fxH+40);
    fxC.forEach(p=>{p.vy+=.24;p.vx*=.99;p.x+=p.vx;p.y+=p.vy;p.r+=p.w;p.l-=.01;
      fgc.save();fgc.translate(p.x,p.y);fgc.rotate(p.r);fgc.globalAlpha=Math.max(0,Math.min(1,p.l*1.4));fgc.fillStyle=p.c;fgc.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);fgc.restore()})}
}
addEventListener('resize',fxSize);
fxSize();fxInit();fxLoop();
/* ---- Mở đầu: cube lấp lánh (chặn thao tác trong lúc chạy) ---- */
(function(){
  const ov=$('intro');if(!ov)return;
  const blk=e=>{e.preventDefault();e.stopPropagation()};
  addEventListener('keydown',blk,true);addEventListener('keyup',blk,true);
  let done=false;
  const end=()=>{if(done)return;done=true;removeEventListener('keydown',blk,true);removeEventListener('keyup',blk,true);ov.remove()};
  if(RM){setTimeout(end,500);return}
  const cols=['#16a34a','#2563eb','#d7263d','#ff7a1a','#ffd21f','#f4f6fa'],tr=['translateZ(75px)','rotateY(180deg) translateZ(75px)','rotateY(90deg) translateZ(75px)','rotateY(-90deg) translateZ(75px)','rotateX(90deg) translateZ(75px)','rotateX(-90deg) translateZ(75px)'];
  const cu=$('icube');
  cols.forEach((c,k)=>{const f=document.createElement('div');f.className='ifc';f.style.transform=tr[k];f.style.setProperty('--c',c);for(let i=0;i<9;i++)f.appendChild(document.createElement('i'));cu.appendChild(f)});
  const cv=$('introfx'),g=cv.getContext('2d');let W=cv.width=innerWidth,H=cv.height=innerHeight;const P=[],t0=performance.now();
  const star=(x,y,r,al,col)=>{g.save();g.translate(x,y);g.globalAlpha=al;g.fillStyle=col;g.beginPath();g.moveTo(0,-r);g.quadraticCurveTo(r*.12,-r*.12,r,0);g.quadraticCurveTo(r*.12,r*.12,0,r);g.quadraticCurveTo(-r*.12,r*.12,-r,0);g.quadraticCurveTo(-r*.12,-r*.12,0,-r);g.fill();g.restore()};
  const spawn=n=>{for(let i=0;i<n;i++){const a=Math.random()*6.283,d=70+Math.random()*Math.min(W,H)*.34;P.push({x:W/2+Math.cos(a)*d,y:H/2+Math.sin(a)*d*.8,r:4+Math.random()*11,l:0,ml:.7+Math.random()*.9,c:Math.random()<.35?'#ffe08a':'#ffffff'})}};
  let b1=false,b2=false;
  (function loop(){
    if(done)return;requestAnimationFrame(loop);
    const t=(performance.now()-t0)/1000;g.clearRect(0,0,W,H);
    if(t<2.9)spawn(t>.5?2:1);
    if(!b1&&t>1.5){b1=true;spawn(45)}
    if(!b2&&t>2.0){b2=true;spawn(35)}
    g.globalCompositeOperation='lighter';
    for(let i=P.length-1;i>=0;i--){const p=P[i];p.l+=1/60;if(p.l>=p.ml){P.splice(i,1);continue}
      const k=p.l/p.ml,al=Math.sin(k*Math.PI);star(p.x,p.y,p.r*(.6+.6*al),al,p.c)}
    g.globalCompositeOperation='source-over';
  })();
  setTimeout(end,3700);
})();
updLobby();tTick();
resize();tick();
