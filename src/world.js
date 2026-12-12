import * as T from '../vendor/three.module.min.js';
import {Model} from './model.js';

let seed=437;
const rand=()=>((seed=seed*16807%2147483647)/2147483647);
const pick=a=>a[Math.floor(rand()*a.length)], tau=2*Math.PI;
const wood=0x663a27, trim=0xe6ae68, red=0xb43b24;

function house(m,x,y,z,s,roof=red,tower=false){
  const h=tower?2.9:1.1;
  const pos=(a,b,c)=>[x+a*s,y+b*s,z+c*s];
  m.box(pos(0,h/2,0),[1.8*s,h*s,2.55*s],0xb06b3c);
  for(const sign of [-1,1]){
    m.box(pos(.6*sign,h+.47,0),[1.88*s,.15*s,3.32*s],roof,[0,0,-sign*.83]);
    m.tri(pos(-1,h,sign*1.28),pos(1,h,sign*1.28),pos(0,h+1.16,sign*1.28),wood);
    for(const end of [-1,1]){
      m.rod(pos(1.26*sign,h-.2,end*1.65),pos(-.27*sign,h+1.57,end*1.65),s*.069,trim);
      m.box(pos(.84*sign,h/2,end*1.26),[.15*s,h*s,.15*s],wood);
      m.box(pos(.91*sign,h-.44,end*.65),[.05*s,.36*s,.36*s],0xffd170);
    }
    m.box(pos(.58*sign,.57,1.29),[.24*s,.34*s,.05*s],0xffdc7c);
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
  for(const end of [-1,1])m.rod(p(0,.3,end*3.3),p(0,2.3,end*5.3),.31*s,wood,true);
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const sail=(u,v)=>p((u-3.5)*.73,6-v*1.4,.19+Math.sin(v*.99));
    const c=i%2?0xffedbc:0xce3327;
    m.tri(sail(i,j),sail(i+1,j),sail(i,j+1),c);m.tri(sail(i+1,j),sail(i+1,j+1),sail(i,j+1),c);
  }
}

export function world(scene){
  scene.fog=new T.FogExp2(0xb6dce4,.00172);
  scene.background=new T.Color(0xc2e4ec);
  scene.add(new T.HemisphereLight(0xe5f3ff,0x99bad2,1.55));
  const light=new T.DirectionalLight(0xffe4b1,2.25);
  light.position.set(6,7,3); scene.add(light);
  const sky=new T.Mesh(new T.SphereGeometry(1900,36,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 direction;
    void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 direction;
    void main(){vec3 d=normalize(direction);float sun=distance(d,normalize(vec3(.55,.27,-1.)));
      vec3 sky=mix(vec3(.82,.93,.97),vec3(.09,.49,.79),smoothstep(-.09,.46,d.y));
      sky=mix(sky,vec3(1.,.88,.62),exp(-sun*5.8));
      gl_FragColor=vec4(sky+vec3(1.,.94,.73)*(.36*exp(-sun*13.)+1.-smoothstep(.047,.05,sun)),1.);}`
  }));sky.renderOrder=-10;scene.add(sky);
  const clock={value:0};
  const water=new T.Mesh(new T.PlaneGeometry(4200,4200),new T.ShaderMaterial({
    uniforms:{clock},
    vertexShader:`varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;uniform float clock;
    float hash(vec2 v){vec3 q=fract(v.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    float noise(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
    void main(){vec3 d=normalize(p-cameraPosition);float dist=length(p-cameraPosition);
      vec2 uv=p.xz*vec2(.22,1.4);float t=clock*.64;
      float w=noise(uv+vec2(t,t))+noise(uv*.48-vec2(t,0.));
      float v=noise(p.xz*.033+w*.09);float glint=pow(max(0.,dot(d,normalize(vec3(.55,-.28,-1.)))),22.);
      vec3 sea=mix(vec3(.025,.29,.48),vec3(.08,.7,.72),.6*v+.14*w-d.y*.21);
      sea+=vec3(.47,.67,.7)*smoothstep(1.55-.34*glint,1.84-.23*glint,w);
      sea+=glint*vec3(.99,.79,.59)*(.24+smoothstep(1.28,1.75,w));
      gl_FragColor=vec4(mix(sea,vec3(.73,.87,.92),smoothstep(160.,860.,dist)),1.);}`
  }));water.rotation.x=-Math.PI/2;scene.add(water);
  const land=new Model(), clouds=new Model(), obstacles=[];
  function island(x,z,r,h,depth=r,forest=0,peak=false){
    const n=16,top=peak?rand()*.23+.06:.81;
    const grass=pick([0x78a340,0x8bad4b,0xa1b951,0x618c42]);
    const stone=[0x4e5862,0x676c70,0x565c60,0x6c7374,0x7c7772];
    const pts=Array.from({length:n},(_,i)=>{
      const a=i*tau/n,scale=.93+rand()*.15;
      return [Math.cos(a)*r*scale,Math.sin(a)*depth*scale];
    });
    let prev;
    for(const [size,height] of [[1.25,-.3],[1.15,.018],[1,.08],[top+.13,.5],[top+.06,.88],[top,.98],[top*.75,1]]){
      const row=pts.map(([a,b])=>[x+a*size,height*h*(height===1?1:.93+rand()*.09),z+b*size]);
      if(prev)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        const color=()=>height===1||height===.98&&!peak?grass:height<.03?0xb5f7ee:peak&&h>110&&height>=.88?0xe4f5f7:pick(stone);
        land.tri(row[i],prev[i],prev[j],color());land.tri(row[i],prev[j],row[j],color());
      }
      prev=row;
    }
    for(let i=0;i<n;i++)land.tri(prev[i],prev[(i+1)%n],[x,h,z],peak&&h>110?0xffffff:grass);
    for(let i=0;i<forest;i++){
      const a=rand()*tau,d=(.32+.36*rand())*top/.81,xx=x+r*Math.cos(a)*d,zz=z+depth*Math.sin(a)*d;
      const s=rand()*6+3;
      land.rod([xx,h-1,zz],[xx,h+s*.6,zz],s*.045,wood);
      for(let j=0;j<2;j++)land.rod([xx,h+s*(.09+.31*j),zz],[xx,h+s*(.76+.29*j),zz],s*(.28-.07*j),j?0x2b7252:0x164d42,true);
    }
    obstacles.push([x,z,r*top+5,depth*top+5,h+(forest?10:1)]);
  }
  function building(x,y,z,s,roof,tower){
    house(land,x,y,z,s,roof,tower);
    obstacles.push([x,z,1.6*s,1.9*s,y+s*(tower?6:2.5)]);
  }
  // Terraces above the harbour, great hall and watchtowers.
  island(-34,-14,94,18,78,116);
  island(-58,-35,52,44,40,34);
  island(-88,-72,31,84,34,0,true);
  island(-37,-92,33,103,36,0,true);
  building(-56,44,-35,8,0x9f301b,true);
  for(let row=0;row<3;row++)for(let i=0;i<6;i++){
    const x=-81+i*16+rand()*3,z=1+row*15+rand()*3;
    if(row===2&&i===0)continue;
    building(x,18,z,3.25+rand()*1.25,pick([0xad3523,0xd75b27,0x86432c,0x335262]));
  }
  island(49,-37,33,55,29,38);building(49,55,-37,5,red,true);
  island(93,-72,37,97,31,0,true);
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
    island(Math.cos(a)*d,Math.sin(a)*d,55+rand()*107,69+rand()*210,120,0,true);
  }
  for(let i=0;i<45;i++){
    const a=rand()*tau,d=420+rand()*510,x=d*Math.sin(a),z=d*Math.cos(a),y=117+rand()*175;
    for(let j=0;j<7;j++)clouds.ball([x+j*23,y+rand()*16,z+rand()*12],[28+rand()*42,8+rand()*21,27],0xfff8ef);
  }
  land.mesh(scene);const cloudLayer=clouds.mesh(scene);
  function floor(x,z){
    let y=3;
    for(const [cx,cz,w,d,h] of obstacles){
      const dx=Math.abs(cx-x)-w, dz=Math.abs(cz-z)-d;
      if(dx>h||dz>h)continue;
      y=Math.max(y,h+4-Math.max(0,dx,dz)*1.35);
    }
    return y;
  }
  return {floor,animate(t,camera){sky.position.copy(camera.position);clock.value=t;cloudLayer.position.x=Math.sin(t*.025)*68;}};
}
