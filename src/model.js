import * as T from '../vendor/three.module.min.js';

// Bake the static parts of each joint into one faceted, vertex-coloured mesh.
const box = new T.BoxGeometry(), sphere = new T.IcosahedronGeometry(1,1);
const pole = new T.CylinderGeometry(1,1,1,7), spike = new T.ConeGeometry(1,1,7);
const up = new T.Vector3(0,1,0), transform = new T.Object3D(), point = new T.Vector3();
const material = new T.MeshStandardMaterial({vertexColors:true, flatShading:true, side:T.DoubleSide, roughness:.82});
export class Model {
  coords=[]; colors=[];
  tri(a,b,c,paint){
    this.coords.push(...a,...b,...c);
    const {r,g,b:blue}=new T.Color(paint);
    for(let i=0;i<3;i++) this.colors.push(r,g,blue);
  }
  shape(geo,p,scale,color,rotation=[0,0,0]){
    transform.position.fromArray(p);
    transform.scale.fromArray(scale);
    if(rotation.isQuaternion) transform.quaternion.copy(rotation);
    else transform.rotation.set(...rotation);
    transform.updateMatrix();
    const {r,g,b}=new T.Color(color);
    const pos=geo.attributes.position;
    for(let i=0;i<(geo.index?.count??pos.count);i++){
      point.fromBufferAttribute(pos,geo.index?geo.index.getX(i):i).applyMatrix4(transform.matrix);
      this.coords.push(point.x,point.y,point.z); this.colors.push(r,g,b);
    }
  }
  box(...args){this.shape(box,...args)}
  ball(...args){this.shape(sphere,...args)}
  rod(a,b,r,c,taper=false){
    const start=new T.Vector3(...a), axis=new T.Vector3(...b).sub(start);
    const mid=start.addScaledVector(axis,.5);
    this.shape(taper?spike:pole,mid.toArray(),[r,axis.length(),r],c,new T.Quaternion().setFromUnitVectors(up,axis.normalize()));
  }
  mesh(parent){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(this.coords,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(this.colors,3));
    geo.computeVertexNormals();
    const mesh=new T.Mesh(geo,material);
    parent.add(mesh); return mesh;
  }
}

export function dragon(parent){
  const body=new Model(), dark=0x0c1936, hide=0x183655, gold=0xffb447, cyan=0x2df8ff;
  const mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
  // Sweep a tapering horn, wing finger or fin along a curved spine.
  function spline(model,points,r,color,tip){
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const n=points.length*3, axes=path.computeFrenetFrames(n,false);
    let last;
    for(let j=0;j<=n;j++){
      const f=j/n,center=path.getPointAt(f),radius=r*(1-f*.998);
      const row=Array.from({length:9},(_,i)=>{
        const a=i*Math.PI*2/9;
        return center.clone().addScaledVector(axes.normals[j],radius*Math.cos(a)).addScaledVector(axes.binormals[j],radius*Math.sin(a)).toArray();
      });
      if(last)for(let i=0;i<9;i++){
        const next=(i+1)%9,c=f>.71?tip:color;
        model.tri(last[i],row[i],row[next],c);model.tri(last[i],row[next],last[next],c);
      }
      last=row;
    }
  }
  const sections=[[-3.92,.76,.08,.08],[-3.78,.81,.42,.26],[-3.25,.93,.58,.39],[-2.81,1.05,.8,.57],[-2.33,.98,.71,.57],[-1.75,.57,.53,.59],[-1.1,.22,.74,.68],[-.55,.09,1,.79],[.14,.02,.95,.72],[.82,0,.71,.61],[1.48,0,.43,.43]];
  const profile=new T.CatmullRomCurve3(sections.map(([z,y,w])=>new T.Vector3(w,y,z)));
  let row;
  for(let j=0;j<=40;j++){
    const f=j/40,{x:w,y,z}=profile.getPoint(f),a=Math.min(9,Math.floor(f*10));
    const h=T.MathUtils.lerp(sections[a][3],sections[a+1][3],f*10-a);
    const next=Array.from({length:24},(_,i)=>[w*Math.sin(i*Math.PI/12),y+h*Math.cos(i*Math.PI/12),z]);
    if(row)for(let i=0;i<24;i++){
      const n=(i+1)%24,c=i>=9&&i<15?0x427389:i>5&&i<18?dark:hide;
      body.tri(row[i],row[n],next[n],c);body.tri(row[i],next[i],next[n],c);
    }
    if(j%2===0&&j>4&&j<40){
      for(const s of [-1,1])for(let k=1;k<=5;k++){
        const ang=k*.27;
        body.ball([s*w*Math.sin(ang),y+h*Math.cos(ang),z],[.17*w,.085,.24],k===3&&j%4===0?cyan:k%2?0x205174:0x142b54,[0,s*.22,-s*ang]);
      }
    }
    if(j%3===0&&j>=9){
      const size=.84-j*.011;
      spline(body,[[0,y+h-.09,z],[0,y+h+size*.55,z+.18],[0,y+h+size,z+.61]],.15,0xc8802e,gold);
    }
    row=next;
  }
  for(const s of [-1,1]){
    body.ball([s*.65,1.17,-3.1],[.17,.17,.26],cyan);
    body.ball([s*.786,1.17,-3.14],[.056,.14,.06],dark);
    body.ball([s*.24,.989,-3.7],[.085,.05,.14],dark);
    spline(body,[[s*.29,1.32,-2.86],[s*.76,1.79,-2.25],[s*1.12,1.91,-1.58],[s*1.25,2.32,-1.09]],.25,0xbc6a24,gold);
    for(let i=0;i<3;i++)spline(body,[[s*.63,1.21-i*.17,-2.76],[s*1.04,1.39-i*.27,-2.21],[s*(1.55-i*.09),1.42-i*.31,-1.48]],.18,hide,cyan);
    body.ball([s*.68,-.41,-.77],[.32,.31,.84],hide,[.3,s*.24,0]);
    body.ball([s*.59,-.18,1],[.33,.35,.8],dark,[.2,s*.19,0]);
    body.rod([s*.68,-.4,1.4],[s*.87,-.48,2.35],.2,hide,true);
    for(let j=0;j<3;j++)body.rod([s*(.74+j*.1),-.46,2],[s*(.74+j*.11),-.51,2.46],.055,gold,true);
  }
  const root=body.mesh(parent);
  const wing=new Model(), wrist=[4.31,1.12,-2.48], elbow=[2.06,.46,-.34], joint=[0,.05,-.92];
  const edge=[[9.06,.18,.72],[7.76,-.34,2.31],[6.21,-.53,3.01],[4.67,-.43,3.28],[3.14,-.24,3.13],[1.7,-.09,2.76],[.21,0,1.34]];
  for(let i=0;i<edge.length-1;i++){
    const a=edge[i],b=edge[i+1];
    // Curved, tensioned webbing. Pigment follows the ribs out to the scalloped edge.
    const membrane=(u,v)=>{
      // Bend the grid along the luminous stripe so its boundaries share vertices.
      v-=.075*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);
      const p=mix(wrist,mix(a,b,u),v),arc=Math.sin(Math.PI*v),sag=Math.sin(Math.PI*u);
      p[0]+=arc*(.52-i*.15);p[1]+=.36*arc+.17*sag*v;p[2]-=arc*.46+sag*v*v*.73;
      return p;
    };
    for(let j=0;j<18;j++)for(let k=0;k<32;k++){
      const u=j/18,v=k/32,U=u+1/18,V=v+1/32;
      const col=new T.Color(0x102142).lerp(new T.Color(0x0c8093),(.24+.76*Math.sin(u*Math.PI))*v);
      if(k===26||k===27)col.set(cyan);
      else if(k>27||j===0)col.set(dark);
      else if((j===4||j===13)&&v>.32)col.set(0x459eac);
      else if(k>12&&k<22&&Math.abs(j-8.5)<(k-11)*.27)col.set(0x172958);
      if(k===20&&(j===8||j===9))col.set(gold);
      const p=membrane(u,v),q=membrane(U,v),r=membrane(U,V),s=membrane(u,V);
      wing.tri(p,q,r,col);wing.tri(p,r,s,col);
    }
    spline(wing,[wrist,membrane(0,.32),membrane(0,.68),a,mix(wrist,a,1.065)],i===0?.21:.11,dark,gold);
  }
  wing.tri(wrist,edge[6],elbow,hide);wing.tri(elbow,edge[6],joint,dark);
  wing.rod(joint,elbow,.26,dark);wing.rod(elbow,wrist,.19,dark);
  for(let i=0;i<17;i++){
    const p=i<8?mix(joint,elbow,i/8):mix(elbow,wrist,(i-8)/9);
    p[1]+=.14;wing.ball(p,[.29,.16,.33],i%4===0?gold:0x1d4864,[0,-.81,0]);
  }
  spline(wing,[wrist,[4.48,1.55,-3.01],[5.09,1.68,-3.34]],.19,0x9e672d,gold);
  wing.ball(wrist,[.23,.21,.27],hide);
  const right=wing.mesh(root),left=right.clone();left.scale.x=-1;root.add(left);
  const tail=[];
  let link=root;
  for(let i=0;i<12;i++){
    const r=.46-i*.03, bone=new Model();
    bone.ball([0,0,.15],[r,r,.44],hide);
    for(const s of [-1,1]){
      bone.ball([r*.59*s,r*.59,.2],[r*.43,r*.37,.31],dark,[0,s*.3,0]);
      bone.rod([r*.66*s,r*.8,.08],[r*.78*s,r*.56,.39],.035,cyan);
    }
    bone.rod([0,r*.8,0],[0,r*1.9,.32],r*.36,i%2?gold:cyan,true);
    if(i===11) for(const s of [-1,1]){
      for(let k=0;k<4;k++){
        const tip=[s*(1.19-k*.3),.04*k,1.12-k*.18];
        const base=[s*(.89-k*.3),.04*k,.59-k*.16];
        bone.tri([0,0,-1.26],tip,base,k%2?0x183857:0x128b9d);
        bone.tri(tip,base,[tip[0]*.76,tip[1],tip[2]-.03],cyan);
        spline(bone,[[0,0,-1.26],[tip[0]*.64,.12,.12],tip],.083,dark,gold);
      }
    }
    link=bone.mesh(link); link.position.z=i?.36:1.26;tail.push(link);
  }
  const power={value:0},bend={value:0};
  const scales=material.clone();scales.roughness=.47;scales.metalness=.19;
  scales.onBeforeCompile=shader=>{
    shader.uniforms.power=power;shader.uniforms.bend=bend;
    shader.vertexShader='uniform float bend;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      transformed.y+=bend*pow(max(0.,position.x-3.)*.17,2.);`);
    shader.fragmentShader='uniform float power;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float rim=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
      float luminous=smoothstep(.72,.92,vColor.g)*step(.69,vColor.b);
      outgoingLight+=vec3(.025,.53,.96)*(luminous*(.74+power)+rim*(.28+power*.66)+power*.11);
      outgoingLight+=vec3(.55,.22,.03)*smoothstep(.78,.95,vColor.r);
      #include <opaque_fragment>`);
  };
  root.traverse(part=>part.material=scales);
  return (time,roll,pitch,fast,title,charge,hidden)=>{
    root.visible=!hidden;power.value=charge;
    const phase=time*3.6;
    bend.value=title?-.37+.2*Math.sin(time-.63):-.42-.75*Math.cos(phase);
    right.rotation.z=title?.18+.042*Math.sin(time):.07+(.11+.29*Math.max(0,Math.sin(time*.86),pitch,fast))*Math.sin(phase);
    right.rotation.y=-fast*.36;left.rotation.y=-right.rotation.y;
    left.rotation.z=-right.rotation.z;
    root.rotation.set(pitch,0,-roll*.7,'YXZ');
    root.position.y=.09*Math.sin(phase-.6);
    tail.forEach((joint,i)=>{
      joint.rotation.y=.062*Math.sin(time*2-i*.31)+roll*.073;
      joint.rotation.x=.036*Math.sin(phase-i*.47)+(i===0?.09:0);
    });
  };
}
