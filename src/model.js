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
  const body=new Model(), dark=0x13243a, hide=0x20445a, gold=0xffac45, cyan=0x33edda;
  body.ball([0,0,0],[.8,.68,1.95],hide);
  body.ball([0,.26,-1.36],[.59,.6,1.24],dark,[.31,0,0]);
  body.ball([0,.73,-2.32],[.7,.55,.91],hide);
  body.ball([0,.55,-2.98],[.53,.3,.58],dark);
  for(const s of [-1,1]){
    body.ball([s*.5,.84,-2.69],[.16,.19,.3],cyan);
    body.rod([s*.37,1,-2.31],[s*.94,1.87,-1.25],.22,gold,true);
    body.rod([s*.47,.8,-2.17],[s*1.12,1.13,-1.24],.21,dark,true);
    body.ball([s*.59,-.18,1],[.33,.35,.8],dark,[.2,s*.19,0]);
    body.rod([s*.68,-.4,1.4],[s*.87,-.48,2.35],.2,hide,true);
    for(let j=0;j<3;j++)body.rod([s*(.74+j*.1),-.46,2],[s*(.74+j*.11),-.51,2.46],.055,gold,true);
    for(let j=0;j<6;j++)body.ball([s*(.48-j*.04),.46, j*.29-.34],[.19,.14,.32],j%2?0x147a86:0x229ca1,[.1,s*.46,0]);
  }
  for(let j=0;j<11;j++){
    const z=-2.4+j*.36, y=.55+Math.max(0,-z-1)*.41-Math.max(0,z)*.14;
    body.rod([0,y,z],[0,y+.62-j*.024,z+.39],.17,j%2?0xd87632:gold,true);
  }
  const root=body.mesh(parent);
  const wing=new Model(), wrist=[4.12,.84,-1.87], elbow=[2.05,.37,-.49], joint=[0,.05,-.92];
  const edge=[[8.4,.22,.64],[6.9,-.12,1.81],[5.19,-.16,2.51],[3.56,-.19,2.45],[2.12,-.16,2.23],[.18,0,1.48]];
  const mix=(a,b,k)=>a.map((x,i)=>x+(b[i]-x)*k);
  for(let i=0;i<5;i++){
    const a=edge[i], b=edge[i+1], dent=mix(a,b,.5);
    dent[2]-=.68;dent[1]+=.2;
    const strip=(p,q,c1,c2)=>{
      const a1=mix(wrist,p,.72), b1=mix(wrist,q,.72);
      const a2=mix(wrist,p,.79), b2=mix(wrist,q,.79);
      wing.tri(wrist,a1,b1,c1);
      wing.tri(a1,b1,a2,0x28b6b1); wing.tri(b1,b2,a2,0x28b6b1);
      wing.tri(a2,b2,p,c2); wing.tri(b2,p,q,dark);
    };
    strip(a,dent,0x206681,hide);strip(dent,b,0x18415a,0x1d3952);
    wing.rod(wrist,a,i===0?.14:.093,dark,true);
    wing.rod(mix(wrist,a,.91),mix(wrist,a,1.04),.063,gold,true);
  }
  wing.tri(wrist,edge[5],elbow,hide);wing.tri(elbow,edge[5],joint,dark);
  wing.rod(joint,elbow,.26,dark);wing.rod(elbow,wrist,.19,dark);
  wing.rod([2,.52,-.52],[4.24,.99,-1.91],.065,0x319798);
  wing.rod(wrist,[4.65,1.14,-2.65],.16,gold,true);
  wing.ball(wrist,[.23,.21,.27],hide);
  const right=wing.mesh(root),left=right.clone();left.scale.x=-1;root.add(left);
  const tail=[];
  let link=root;
  for(let i=0;i<12;i++){
    const r=.46-i*.03, bone=new Model();
    bone.ball([0,0,.15],[r,r,.44],i%2?dark:hide);
    bone.rod([0,r*.8,0],[0,r*1.9,.32],r*.36,i%2?gold:cyan,true);
    if(i===11) for(const s of [-1,1]){
      bone.tri([0,0,-1],[s*.91,.1,.9],[0,.08,.44],0x0d6f81);
      bone.tri([0,.08,.44],[s*.91,.1,.9],[0,0,.99],cyan);
      bone.rod([0,0,-1],[s*.94,.1,.98],.095,dark,true);
    }
    link=bone.mesh(link); link.position.z=i?.36:1.26;tail.push(link);
  }
  return (time,roll,pitch,fast,title)=>{
    const phase=time*3.6;
    right.rotation.z=title?.17+.042*Math.sin(time):.07+(.11+.29*Math.max(0,Math.sin(time*.86),pitch,fast))*Math.sin(phase);
    left.rotation.z=-right.rotation.z;
    root.rotation.set(pitch,0,-roll*.7,'YXZ');
    root.position.y=.09*Math.sin(phase-.6);
    tail.forEach((joint,i)=>{
      joint.rotation.y=.062*Math.sin(time*2-i*.31)+roll*.073;
      joint.rotation.x=.036*Math.sin(phase-i*.47)+(i===0?.09:0);
    });
  };
}
