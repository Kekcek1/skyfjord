import * as T from '../vendor/three.module.min.js';
import {Model} from './model.js';
import {ocean,grain} from './ocean.js';

let seed=437;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const pick=a=>a[Math.floor(rand()*a.length)], tau=2*Math.PI;
const wood=0x663a27, trim=0xe6ae68, red=0xb43b24;

function house(m,x,y,z,s,roof=red,tower=false){
  const h=tower?2.9:1.1;
  const pos=(a,b,c)=>[x+a*s,y+b*s,z+c*s];
  m.box(pos(0,h/2,0),[1.8*s,h*s,2.55*s],0x885033);
  m.box(pos(0,.09,0),[1.96*s,.18*s,2.71*s],0x595565);
  m.box(pos(-.53,h+.96,-.61),[.34*s,1.2*s,.4*s],0x534754);
  m.box(pos(-.53,h+1.58,-.61),[.41*s,.12*s,.46*s],wood);
  for(let j=0;j<h;j+=.21)m.box(pos(0,j,0),[1.82*s,.034*s,2.58*s],wood);
  for(const sign of [-1,1]){
    m.box(pos(.6*sign,h+.47,0),[1.88*s,.15*s,3.32*s],roof,[0,0,-sign*.83]);
    for(let k=0;k<7;k++)m.box(pos(sign*(.15+k*.17),h+1.11-k*.186,0),[.12*s,.11*s,3.36*s],roof,[0,0,-sign*.83]);
    m.rod(pos(.24*sign,h+1.5,1.65),pos(.32*sign,h+1.83,1.65),.086*s,trim,true);
    m.box(pos(.6*sign,h-.42,1.32),[.33*s,.51*s,.09*s],wood);
    m.box(pos(.6*sign,h-.42,1.38),[.23*s,.39*s,.045*s],0xffc263);
    m.box(pos(.6*sign,h-.42,1.41),[.26*s,.045*s,.025*s],wood);
    m.rod(pos(.8*sign,h-.04,1.32),pos(.23*sign,h+.57,1.32),.05*s,trim);
    m.tri(pos(-1,h,sign*1.28),pos(1,h,sign*1.28),pos(0,h+1.16,sign*1.28),wood);
    for(const end of [-1,1]){
      m.rod(pos(1.26*sign,h-.2,end*1.65),pos(-.27*sign,h+1.57,end*1.65),s*.069,trim);
      m.box(pos(.84*sign,h/2,end*1.26),[.15*s,h*s,.15*s],wood);
      m.box(pos(.91*sign,h-.44,end*.65),[.05*s,.36*s,.36*s],0xffd170);
    }
    if(tower){
      m.box(pos(.55*sign,1,1.3),[.27*s,.57*s,.07*s],0xffc263);
      m.rod(pos(.9*sign,.16,1.33),pos(-.88*sign,h-.8,1.33),.063*s,wood);
      for(let j=-2;j<=2;j++)m.box(pos(j*.55,h-.49,sign*1.5),[.07*s,.49*s,.07*s],trim);
      m.box(pos(0,h-.25,sign*1.5),[2.34*s,.08*s,.08*s],wood);
    }
  }
  m.box(pos(0,.46,1.3),[.53*s,.94*s,.07*s],wood);
  m.box(pos(0,h+.35,1.29),[.28*s,.28*s,.06*s],0xffcc67,[0,0,.78]);
  m.rod(pos(0,h+1.2,-1.83),pos(0,h+1.2,1.83),s*.099,wood);
  if(tower){
    m.box(pos(0,h-.71,0),[2.37*s,.15*s,2.99*s],wood);
    m.rod(pos(0,h+1,0),pos(0,h+3.22,0),.06*s,wood);
    m.tri(pos(0,h+3.22,0),pos(0,h+2.31,0),pos(2.1,h+2.7,.25),0xef4827);
  }
}

function ship(m,x,z,s,angle){
  const p=(a,b,c)=>[x+s*(a*Math.cos(angle)+c*Math.sin(angle)),s*b,z+s*(c*Math.cos(angle)-a*Math.sin(angle))];
  m.ball(p(0,.14,0),[1.7*s,.81*s,4.8*s],wood,[0,angle,0]);
  m.rod(p(0,.7,0),p(0,7,0),.13*s,wood);
  m.rod(p(-3,6,0),p(3,6,0),.11*s,wood);
  m.tri(p(0,7,0),p(0,6.34,0),p(2.4,6.95,.2),red);
  for(const end of [-1,1]){
    m.rod(p(0,.3,end*3.3),p(0,2.3,end*5.3),.31*s,wood,true);
    m.rod(p(0,6.6,0),p(0,1.55,end*4.66),.034*s,trim);
    m.rod(p(0,2.28,end*5.27),p(0,2.71,end*4.83),.16*s,trim,true);
    for(let i=-5;i<=5;i++){
      const a=i*.68,w=Math.sqrt(1-a*a/22);
      m.ball(p(end*1.52*w,.46,a),[.1*s,.34*s,.34*s],i%2?red:trim,[0,angle,0]);
      m.rod(p(end*1.4*w,.78,a),p(end*1.4*w,.78,a+.7),.065*s,trim);
    }
  }
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const sail=(u,v)=>p((u-3.5)*.73,6-v*1.4,.19+Math.sin(v*.99));
    const c=i%2?0xffedbc:0xce3327;
    m.tri(sail(i,j),sail(i+1,j),sail(i,j+1),c);m.tri(sail(i+1,j),sail(i+1,j+1),sail(i,j+1),c);
  }
}

export function world(scene){
  scene.fog=new T.FogExp2(0xc4c5dd,.00194);
  scene.add(new T.HemisphereLight(0xd6e3ff,0xbe94b1,1.24));
  const light=new T.DirectionalLight(0xffd492,3.6);
  light.position.set(215,223,-205);scene.add(light);
  light.castShadow=true;
  light.shadow.mapSize.setScalar(matchMedia('(pointer:coarse)').matches?1024:2048);
  Object.assign(light.shadow.camera,{left:-248,right:248,top:248,bottom:-248,near:1,far:790});
  light.shadow.camera.updateProjectionMatrix();light.shadow.normalBias=.22;light.shadow.bias=-.00028;
  light.shadow.autoUpdate=false;light.shadow.needsUpdate=true;
  const land=new Model(),obstacles=[],shores=[];
  const rock=new T.DodecahedronGeometry(1,0);
  function pine(xx,h,zz,s){
    land.rod([xx,h-1,zz],[xx,h+s*.6,zz],s*.043,wood);
    for(let j=0;j<3;j++)land.rod([xx,h+s*(.1+.21*j),zz],[xx,h+s*(.63+.22*j),zz],s*(.23-.049*j),[0x123340,0x17534d,0x347651][j],true);
  }
  function island(x,z,r,h,depth=r,forest=0,peak=false){
    const near=Math.hypot(x,z)<260,n=near?36:18,top=peak?rand()*.12+.045:.81;
    shores.push([x,z,r,depth]);
    const grass=pick([0x779336,0x789448,0x99ab43,0x6c9239]);
    const stone=[0x38415a,0x625b65,0x4a4a5c,0x696470,0x837675];
    const pts=Array.from({length:n},(_,i)=>{
      const a=i*tau/n,scale=.87+rand()*.22+.055*Math.sin(a*4);
      return [Math.cos(a)*r*scale,Math.sin(a)*depth*scale];
    });
    let prev;
    for(const [size,height] of [[1.12,0],[1.08,.035],[1,.08],[peak?.78:top+.18,.34],[peak?.57:top+.11,.57],[peak?.34:top+.06,.84],[top,.965],[top*.75,1]]){
      const row=pts.map(([a,b])=>[x+a*size+(peak?height*r*.17:0),height*h*(height===1?1:.93+rand()*.09),z+b*size]);
      if(prev)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        const color=()=>height<.05?0x3f3947:peak&&h>92&&height>=.84?0xe4f5f7:!peak&&height>=.965?grass:pick(stone);
        land.tri(row[i],prev[i],prev[j],color());land.tri(row[i],prev[j],row[j],color());
      }
      prev=row;
    }
    for(let i=0;i<n;i++)land.tri(prev[i],prev[(i+1)%n],[x+(peak?r*.17:0),h,z],peak?(h>92?0xffffff:stone[3]):grass);
    if(near)for(const [a,b] of pts){
      const w=r*(.055+rand()*.112), c=pick(stone),k=.32+rand()*.5;
      const wh=w*(.34+rand()),rot=[rand(),rand(),rand()];
      if(!(x===-34&&b>39))land.shape(rock,[x+a*1.1,0,z+b*1.1],[w,wh,w],c,rot);
      const ridgeHeight=k*h*(peak?.67:1);
      land.shape(rock,[x+a*(top+.09),ridgeHeight*.57,z+b*(top+.09)],[w,ridgeHeight*.64,w],c,[.12*rand(),rand(),.19*rand()]);
      if(!peak&&rand()>.5)pine(x+a*.62,h-.9,z+b*.62,rand()*8+4);
    }
    for(let i=0;i<forest;i++){
      const a=rand()*tau,d=(.32+.36*rand())*top/.81,xx=x+r*Math.cos(a)*d,zz=z+depth*Math.sin(a)*d;
      const s=rand()*6+3;
      pine(xx,h-.4,zz,s);
    }
    obstacles.push([x,z,r*(peak?.36:top)+5,depth*(peak?.36:top)+5,h+(forest?10:1)]);
  }
  function building(x,y,z,s,roof,tower){
    house(land,x,y,z,s,roof,tower);
    obstacles.push([x,z,1.6*s,1.9*s,y+s*(tower?6:2.5)]);
  }
  // Terraces above the harbour, great hall and watchtowers.
  island(-34,-14,94,18,78,116);
  island(-58,-35,52,44,40,34);
  island(-88,-72,38,107,40,0,true);
  island(-37,-92,42,126,41,0,true);
  island(-69,-112,37,161,40,0,true);
  building(-56,44,-35,8,0x9f301b,true);
  for(let row=0;row<3;row++)for(let i=0;i<6;i++){
    const x=-81+i*16+rand()*3,z=1+row*15+rand()*3;
    if(row===2&&i===0)continue;
    building(x,18,z,3.25+rand()*1.25,pick([0xad3523,0xd75b27,0x86432c,0x335262]));
  }
  island(49,-37,33,55,29,38);building(49,55,-37,5,red,true);
  island(93,-72,43,125,45,0,true);
  // A hanging timber road between the great hall and the east signal tower.
  const bridge=(u,dy,dz)=>[-32+u*60,44+11*u-12*Math.sin(u*Math.PI)+dy,-23+dz];
  for(let i=0;i<40;i++){
    const u=i/40;land.box(bridge(u,0,0),[1.6,.48,4.2],i%2?wood:0x8b5434);
    for(const side of [-2,2]){
      if(i%3===0)land.rod(bridge(u,0,side),bridge(u,2.6,side),.18,wood);
      land.rod(bridge(u,2.3,side),bridge(u+.025,2.3,side),.14,trim);
    }
  }
  obstacles.push([0,-23,31,3,55]);
  for(let i=0;i<3;i++){
    const x=-60+i*28;
    land.box([x,1.3,65],[4,1,39],wood);
    for(let z=53;z<86;z+=6)for(const side of [-1,1])land.box([x+side*2,1,z],[.5,3.5,.5],trim);
    ship(land,x+8,77,1.75,.28);
  }
  island(-138,90,37,72,37,43);building(-138,72,90,5.4,0x375968,true);
  island(-105,125,21,27,27,28);island(-92,150,13,16,15,12);
  island(124,74,39,48,46,54); building(124,48,74,5,red,true);
  island(107,111,24,22,22,28);island(156,22,23,82,19,0,true);
  island(-70,173,13,8,12,9);island(66,174,18,14,13,16);
  ship(land,39,139,2.65,-.82);ship(land,-40,165,2.35,.83);
  for(let i=0;i<32;i++){
    const a=i*tau/32, d=290+rand()*450,r=18+rand()*54;
    const x=d*Math.cos(a),z=d*Math.sin(a),h=12+rand()*56;
    island(x,z,r,h,r*.85,Math.round(r*.6));
    if(i%3===0)building(x,h,z,4.7,red,true);
    else island(x+r*.3,z-r*.3,r*.48,h+rand()*74,r*.52,0,true);
  }
  for(let i=0;i<82;i++){
    const a=i*tau/82,d=840+rand()*200;
    island(Math.cos(a)*d,Math.sin(a)*d,100+rand()*128,69+rand()*161,154,0,true);
  }
  const terrain=land.mesh(scene);terrain.castShadow=terrain.receiveShadow=true;
  terrain.material=terrain.material.clone();
  terrain.material.onBeforeCompile=shader=>{
    shader.uniforms.grain={value:grain};
    shader.vertexShader='varying vec3 location;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nlocation=position;`);
    shader.fragmentShader='varying vec3 location;uniform sampler2D grain;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 uvRock=(location.xz+location.y*vec2(.33,1.88))/256.;
      float grit=texture2D(grain,uvRock).g*.39+texture2D(grain,uvRock*4.).b*.34+texture2D(grain,uvRock*.12).a*.6;
      diffuseColor.rgb*=.39+grit;
      if(vColor.r>.96 && vColor.g>.49 && vColor.b<.23)diffuseColor.rgb+=vec3(2.,.65,.08);`);
  };
  const reflect=ocean(scene,shores);
  const flow={value:0};
  const stream=new T.ShaderMaterial({
    uniforms:{flow,grain:{value:grain}},side:T.DoubleSide,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform float flow;uniform sampler2D grain;
      void main(){
        vec2 p=vec2(vUv.x*26.,vUv.y*6.+flow*3.8);
        float streak=texture2D(grain,p/256.).r*.6+texture2D(grain,p*2.39/256.).b*.3;
        float foam=smoothstep(.16,.92,streak+.48*pow(1.-vUv.y,6.));
        gl_FragColor=vec4(mix(vec3(.14,.47,.59),vec3(.92,.98,1.),foam),1.);
        #include <colorspace_fragment>
      }`
  });
  const mist=[];
  function waterfall(x,h,z,angle,width,reach){
    const geo=new T.PlaneGeometry(width,1,24,32),points=geo.attributes.position;
    for(let i=0;i<points.count;i++){
      const t=.5-points.getY(i),a=points.getX(i);
      const outward=1-Math.pow(1-t,1.55);
      points.setXYZ(i,a*(1+.27*t),h+.46-(h+1)*t*t*t,reach*outward+.26*Math.cos(a*2.5));
    }
    const fall=new T.Mesh(geo,stream);fall.position.set(x,0,z);fall.rotation.y=angle;scene.add(fall);
    const spray=new T.Group();spray.position.set(x+Math.sin(angle)*reach,0,z+Math.cos(angle)*reach);spray.rotation.y=angle;scene.add(spray);
    const foam=new T.MeshBasicMaterial({color:0xd9feff,transparent:true,opacity:.47,depthWrite:false});
    for(let i=0;i<28;i++){
      const puff=new T.Mesh(rock,foam);puff.position.set((rand()-.5)*width*1.57,0,rand()*4);
      puff.scale.setScalar(.7+rand()*1.6);spray.add(puff);mist.push(puff);
    }
  }
  waterfall(104,48,80,-1.33,12,31);
  waterfall(-119,72,101,1.3,9,33);
  waterfall(50,55,-19,.31,7,25);
  const gulls=[];
  for(let i=0;i<13;i++){
    const gull=new T.Group();scene.add(gull);
    const wing=new Model();
    wing.tri([0,0,-.2],[.95,.42,-.43],[.85,.31,.09],0xffecd4);
    wing.tri([0,0,-.2],[.85,.31,.09],[0,0,.28],0xffecd4);
    wing.tri([.95,.42,-.43],[1.89,.14,.22],[.85,.31,.09],0x34344b);
    const right=wing.mesh(gull),left=right.clone();left.scale.x=-1;gull.add(left);gulls.push(gull);
  }
  function floor(x,z){
    let y=3;
    for(const [cx,cz,w,d,h] of obstacles){
      const dx=Math.abs(cx-x)-w, dz=Math.abs(cz-z)-d;
      if(dx>h||dz>h)continue;
      y=Math.max(y,h+4-Math.max(0,dx,dz)*1.35);
    }
    return y;
  }
  function animate(t,camera,renderer){
    flow.value=t;
    mist.forEach((p,i)=>p.position.y=.54+Math.sin(t*2+i*12.3)*.82);
    gulls.forEach((g,i)=>{
      const a=t*.16+i*.23,r=41+Math.sin(i*328)*18;
      g.position.set(Math.cos(a)*r-17,47+Math.sin(t+i)*2+i*1.36,96+Math.sin(a)*r);
      g.rotation.y=Math.PI-a;
      g.children[0].rotation.z=Math.sin(5*t+i)*.24;
      g.children[1].rotation.z=-g.children[0].rotation.z;
    });
    reflect(t,camera,renderer);
  }
  return {floor,animate};
}
