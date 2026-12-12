import * as T from '../vendor/three.module.min.js';
import {dragon} from './model.js';
import {world} from './world.js';
import {storm,thunder} from './storm.js';

const $=id=>document.getElementById(id);
const canvas=$('view'), gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
if(!gl){
  $('label').textContent='Нужен WebGL 2';
  throw new Error('WebGL 2 unavailable');
}
const renderer=new T.WebGLRenderer({canvas,context:gl});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
const scene=new T.Scene(), camera=new T.PerspectiveCamera(55,1,.2,2600);
const player=new T.Group();scene.add(player);
const animateDragon=dragon(player), islands=world(scene),animateStorm=storm(scene);
camera.layers.enable(1);
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const pos=player.position, clamp=T.MathUtils.clamp, damp=T.MathUtils.damp;
const route=[[0,60,139],[0,60,43],[61,94,-63],[215,108,-126],[309,105,2],[231,83,193],[46,54,280],[-104,44,202],[-209,86,63],[-125,110,-45],[-55,104,-22],[4,58,128]];
const targets=route.map(([x,y,z])=>new T.Vector3(x,Math.max(y,islands.floor(x,z)+5),z));
const ring=new T.Group();scene.add(ring);
for(const [size,color,alpha] of [[.43,0xffb12d,1],[.17,0xfff5a4,1],[.91,0xffcb53,.22]]){
  const hoop=new T.Mesh(new T.TorusGeometry(10,size,8,72),new T.MeshBasicMaterial({color,transparent:alpha<1,opacity:alpha}));
  if(size===.17)hoop.scale.setScalar(.945);
  ring.add(hoop);
}
const sparks=new T.Group();ring.add(sparks);
const gem=new T.OctahedronGeometry(.55), glow=new T.MeshBasicMaterial({color:0xfff6af});
for(let i=0;i<16;i++){
  const spark=new T.Mesh(gem,glow),a=i*Math.PI/8;
  spark.position.set(11.7*Math.cos(a),11.7*Math.sin(a),0);sparks.add(spark);
}
const keys=new Set(), stick=new T.Vector2();
let state='title',pitch=0,bank=0,heading=0,speed=23,boost=false,stickId=null;
let time=0,elapsed=0,index=0,noticeEnd=0,scale=1,follow=0,range=0;
let charge=0,dash=-1,cooldown=0;
let look=0,orbitId=null,previousX=0;
let audio,wind,master,rumble,enabled=false;
function volume(){
  if(wind&&enabled)wind.gain.setTargetAtTime(.08+speed*.0028,audio.currentTime,.1);
}
$('sound').onclick=()=>{
  if(!audio){
    audio=new AudioContext();
    const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate), data=buffer.getChannelData(0);
    rumble=buffer;master=audio.createGain();master.connect(audio.destination);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const noise=audio.createBufferSource(),filter=audio.createBiquadFilter();
    filter.frequency.value=470;noise.buffer=buffer;noise.loop=true;
    wind=audio.createGain();wind.gain.value=0;
    noise.connect(filter).connect(wind).connect(master); noise.start();
  }
  enabled=!enabled;
  master.gain.value=enabled&&state==='playing'?1:0;
  if(enabled)audio.resume();
  $('sound').setAttribute('aria-pressed',enabled);
  $('sound').setAttribute('aria-label',enabled?'Выключить звук':'Включить звук');volume();
};
function chime(){
  if(!enabled)return;
  for(const [delay,hz] of [[0,660],[.11,990]]){
    const tone=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime+delay;
    tone.frequency.value=hz;gain.gain.setValueAtTime(.075,t);gain.gain.exponentialRampToValueAtTime(.001,t+.58);
    tone.connect(gain).connect(master);tone.start(t);tone.stop(t+.59);
  }
}
function setState(next){
  state=next;document.body.dataset.state=state;
  if(master)master.gain.value=enabled&&next==='playing'?1:0;
  keys.clear();release();boost=false;volume();orbitId=null;
  $('label').textContent=next==='paused'?'Продолжить':'Начать полёт';
  ring.visible=state!=='title'&&index<targets.length;
  $('course').hidden=index===targets.length;
}
function notice(text,seconds){$('message').textContent=text;noticeEnd=elapsed+seconds;}
function reset(){
  pos.set(0,60,222);bank=pitch=heading=elapsed=index=follow=0;speed=23;
  charge=cooldown=look=0;dash=-1;
  setState('title');notice('',0);
}
function start(){setState('playing');}
function restart(){reset();start();}
function pause(){if(state==='playing')setState('paused');}
$('start').onclick=start;$('pause').onclick=pause;$('again').onclick=restart;
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{$('full').hidden=true;}
};
document.onfullscreenchange=()=>$('full').setAttribute('aria-label',document.fullscreenElement?'Выйти из полноэкранного режима':'На весь экран');
document.onvisibilitychange=()=>{if(document.hidden)pause()};window.onblur=pause;
window.onkeydown=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code.startsWith('Arrow'))e.preventDefault();
  keys.add(e.code);
  if(e.repeat)return;
  if(e.code==='KeyR')restart();
  if(e.code==='Escape'||e.code==='KeyP')state==='paused'?start():pause();
  if((e.code==='Enter'||e.code==='Space')&&e.target===document.body&&state!=='playing')start();
};
window.onkeyup=e=>keys.delete(e.code);
const pad=$('pad'),thumb=$('thumb');
function steer(e){
  if(stickId!==e.pointerId)return;
  const box=pad.getBoundingClientRect(),r=box.width*.5;
  stick.set(e.clientX-box.left-r,box.top+r-e.clientY).divideScalar(r*.62).clampLength(0,1);
  thumb.style.transform=`translate(${stick.x*r*.59}px,${-stick.y*r*.59}px)`;
}
function release(){stickId=null;stick.set(0,0);thumb.style.transform='';}
pad.onpointerdown=e=>{stickId=e.pointerId;pad.setPointerCapture(e.pointerId);steer(e);};
pad.onpointermove=steer;
pad.onlostpointercapture=e=>{if(stickId===e.pointerId)release()};
$('boost').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);boost=true;};
$('boost').onlostpointercapture=()=>boost=false;
canvas.onpointerdown=e=>{
  if(e.button!==0||orbitId!==null||state==='paused')return;
  orbitId=e.pointerId;previousX=e.clientX;canvas.setPointerCapture(orbitId);
};
canvas.onpointermove=e=>{
  if(e.pointerId!==orbitId)return;
  look+=(e.clientX-previousX)*Math.PI*2/innerWidth;previousX=e.clientX;
};
canvas.onlostpointercapture=()=>orbitId=null;

function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.7,Math.sqrt(2100000/(innerWidth*innerHeight))));
  renderer.setSize(innerWidth,innerHeight,false);
  if(state==='paused')render();
}
window.onresize=resize;resize();
const held=(a,b)=>Number(keys.has(a)||keys.has(b));
function update(dt){
  elapsed+=dt;
  const turn=held('KeyD','ArrowRight')-held('KeyA','ArrowLeft')+stick.x;
  const lift=held('KeyW','ArrowUp')-held('KeyS','ArrowDown')+stick.y;
  bank=damp(bank,clamp(turn,-1,1),6,dt);pitch=damp(pitch,clamp(lift,-1,1)*.79,5,dt);
  const accelerating=boost||held('ShiftLeft','ShiftRight');
  cooldown=Math.max(0,cooldown-dt);
  if(dash>=0){
    dash+=dt;
    if(dash>=1.65){dash=-1;cooldown=4;}
  }else if(accelerating&&cooldown===0){
    charge+=speed*dt/65;
    if(charge>=1){
      charge=0;dash=0;
      if(enabled)thunder(audio,rumble,master);
    }
  }else charge=0;
  speed=damp(speed,dash>=0?118:accelerating?51:23,dash>=0?10:3,dt);
  heading+=bank*dt*1.44;
  const step=speed*dt*Math.cos(pitch);
  pos.x+=Math.sin(heading)*step;pos.z-=Math.cos(heading)*step;
  const radius=Math.hypot(pos.x,pos.z);
  if(radius>775&&pos.x*Math.sin(heading)-pos.z*Math.cos(heading)>0){
    const home=Math.atan2(-pos.x,pos.z)-heading;
    heading+=Math.sign(Math.sin(home)||1)*2.5*dt;
    notice('Возвращаемся к островам',1);
  }
  pos.y=clamp(pos.y+Math.sin(pitch)*speed*dt,islands.floor(pos.x,pos.z),310);
  if(elapsed>noticeEnd&&$('message').textContent)notice('',0);
  if(index<targets.length&&pos.distanceTo(targets[index])<10){
    index++;chime();
    if(index===targets.length){
      ring.visible=false;$('course').hidden=true;
      let best=elapsed;
      try{best=Math.min(Number(localStorage.skyfjordBest)||Infinity,elapsed);localStorage.skyfjordBest=best;}catch{}
      notice(`Круг за ${elapsed.toFixed(1)} с · Рекорд ${best.toFixed(1)} с`,8);
    }else notice(`Кольцо ${index} из ${targets.length}`,.95);
  }
  follow=damp(follow,1,2.2,dt);
}
function render(){
  const title=state==='title',fast=clamp((speed-23)/28,0,1),surge=clamp((speed-51)/67,0,1);
  const energy=dash>=0?1:charge;
  player.rotation.y=-heading;
  animateDragon(time,bank,pitch,fast,title,energy,dash>=0);
  animateStorm(camera,energy,dash,time,bank,reduced.matches);
  const fov=55+(reduced.matches?0:fast*3+surge*16);
  if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();}
  const distance=(16.9+follow*1.8+fast*1.5)*Math.max(1,1.31/camera.aspect);
  const elevation=.3+.04*follow-pitch*.6;
  const back=distance*Math.cos(elevation),azimuth=heading+look;
  camera.position.set(pos.x-Math.sin(azimuth)*back,pos.y+distance*Math.sin(elevation),pos.z+Math.cos(azimuth)*back);
  camera.position.y=Math.max(camera.position.y,islands.floor(camera.position.x,camera.position.z)-1);
  const tilt=Math.atan2(camera.position.y-pos.y,back);
  camera.rotation.set(-tilt+.06+follow*.072,-azimuth,reduced.matches?0:-bank*.085,'YXZ');
  if(!title){
    $('storm').hidden=!energy&&!cooldown;
    $('stormLabel').textContent=dash>=0?'Громовой рывок':cooldown>0?`Перезарядка · ${Math.ceil(cooldown)} с`:'Заряд молнии';
    $('bar').style.transform=`scaleX(${cooldown>0?1-cooldown/4:energy})`;
    $('velocity').textContent=Math.round(speed*3.6);$('altitude').textContent=Math.round(pos.y);
    if(ring.visible){
      ring.position.copy(targets[index]);ring.lookAt(pos);
      sparks.rotation.z=time*.36;
      const dx=ring.position.x-pos.x,dz=ring.position.z-pos.z,dy=ring.position.y-pos.y;
      range=pos.distanceTo(ring.position);
      $('distance').textContent=`${Math.round(range)} м${Math.abs(dy)>7?(dy>0?' ↑':' ↓'):''}`;
      $('bearing').style.transform=`rotate(${Math.atan2(dx,-dz)-azimuth-Math.PI/2}rad)`;
      $('score').textContent=`${index} / ${targets.length}`;
    }
    volume();
  }
  islands.animate(time,camera,renderer);renderer.render(scene,camera);
}
let last=performance.now();
function frame(now){
  const dt=clamp((now-last)/1000,0,.05);last=now;
  if(state!=='paused'){
    if(orbitId===null&&state==='playing')look=damp(Math.atan2(Math.sin(look),Math.cos(look)),0,7,dt);
    if(state==='playing')for(let i=0;i<scale;i++)update(dt);
    if(!reduced.matches||state==='playing')time+=dt;
    render();
  }
  requestAnimationFrame(frame);
}
reset();render();$('start').disabled=false;requestAnimationFrame(frame);
window.__game={get state(){return state},get score(){return index},get elapsed(){return elapsed},get position(){return pos.toArray()},get invisible(){return !player.children[0].visible},start,reset,setTimeScale(v){scale=clamp(Math.round(v)||1,1,20)}};
