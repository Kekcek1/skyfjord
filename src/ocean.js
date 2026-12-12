import * as T from '../vendor/three.module.min.js';

// One repeating noise field for cloud layers, cliff grain and wave normals.
const data=new Uint8Array(256*256*4);
for(let i=0;i<data.length;i++)data[i]=Math.random()*256;
export const grain=new T.DataTexture(data,256,256);
grain.wrapS=grain.wrapT=T.RepeatWrapping;
grain.generateMipmaps=true;
grain.minFilter=T.LinearMipmapLinearFilter;grain.magFilter=T.LinearFilter;grain.needsUpdate=true;

const atmosphere=`
uniform sampler2D grain;
uniform float clock;
const vec3 sun=vec3(.4787,.2052,-.8535);
float noise(vec2 p){return texture2D(grain,p/256.).r;}
float cloud(vec2 p){
  mat2 m=mat2(1.7,1.18,-1.18,1.7);
  float a=noise(p)*.52;p=m*p;
  a+=noise(p)*.26;p=m*p;
  a+=noise(p)*.13;p=m*p;
  return a+noise(p)*.065+noise(m*p)*.032;
}`;

export function ocean(scene,shores){
  const clock={value:0}, mirror=new T.PerspectiveCamera(),project=new T.Matrix4();
  const target=new T.WebGLRenderTarget(1,1);
  const sky=new T.Mesh(new T.SphereGeometry(2020,32,24),new T.ShaderMaterial({
    uniforms:{clock,grain:{value:grain}},side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 direction;
      void main(){direction=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 direction;
      ${atmosphere}
      void main(){
        vec3 d=normalize(direction);
        float light=length(d-sun), elevation=max(0.,d.y);
        vec3 horizon=mix(vec3(.96,.72,.62),vec3(1.,.88,.66),exp(-light*2.));
        vec3 color=mix(horizon,vec3(.085,.30,.57),smoothstep(-.07,.58,elevation));
        color+=vec3(.98,.48,.16)*exp(-light*4.7);
        vec2 uv=d.xz/(elevation+.11)*vec2(2.6,4.1)+vec2(clock*.025,3.6);
        float cover=cloud(uv), shade=cloud(uv+vec2(.22,.31));
        vec3 vapor=mix(vec3(.41,.44,.62),vec3(1.,.82,.69),clamp(.48+(cover-shade)*3.,0.,1.));
        vapor+=vec3(.86,.43,.12)*exp(-light*3.2);
        color=mix(color,vapor,smoothstep(.42,.65,cover)*smoothstep(.02,.16,elevation)*.94);
        color+=vec3(1.,.72,.38)*(.55*exp(-light*11.)+1.-smoothstep(.043,.046,light));
        gl_FragColor=vec4(pow(color,vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`
  }));
  sky.renderOrder=-10;scene.add(sky);

  // Precompute shallow water and breakers for the whole archipelago once.
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1536;
  const ctx=canvas.getContext('2d');ctx.fillRect(0,0,1536,1536);
  ctx.setTransform(.75,0,0,.75,768,768);ctx.globalCompositeOperation='lighten';
  for(const [x,z,r,d] of shores){
    ctx.save();ctx.translate(x,z);ctx.scale(r,d);
    const ramp=ctx.createRadialGradient(0,0,.9,0,0,1.69);
    ramp.addColorStop(0,'#fff');ramp.addColorStop(.35,'#d5d5d5');ramp.addColorStop(.52,'#606060');ramp.addColorStop(1,'#000');
    ctx.fillStyle=ramp;ctx.fillRect(-2,-2,4,4);ctx.restore();
  }
  const coast=new T.CanvasTexture(canvas);coast.flipY=false;
  const water=new T.Mesh(new T.PlaneGeometry(4300,4300),new T.ShaderMaterial({
    uniforms:{clock,grain:{value:grain},coast:{value:coast},reflection:{value:target.texture},project:{value:project}},
    vertexShader:`varying vec3 p;varying vec4 mirrorCoord;uniform mat4 project;
      void main(){p=(modelMatrix*vec4(position,1.)).xyz;mirrorCoord=project*vec4(p,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec3 p;varying vec4 mirrorCoord;uniform sampler2D reflection,coast;
      ${atmosphere}
      void main(){
        vec3 ray=p-cameraPosition;float dist=length(ray);vec3 d=ray/dist;
        vec2 q=p.xz;float t=clock*.64;
        vec2 big=texture2D(grain,(q*vec2(.09,.21)+vec2(t,t*.33))/256.).gb-.5;
        vec2 ripple=texture2D(grain,(q*vec2(.54,1.3)+big+vec2(-t,t))/256.).rg-.5;
        vec2 detail=texture2D(grain,(q*vec2(1.8,4.4)-vec2(.31,t)*2.)/256.).ba-.5;
        vec2 wave=big*.58+ripple*.45+detail*.22;
        vec3 normal=normalize(vec3(wave.x*.31,1.,wave.y*.32));
        vec2 uv=mirrorCoord.xy/mirrorCoord.w*.5+.5;
        uv+=wave*vec2(.033,.072)*clamp(110./dist,.24,1.);
        vec3 reflected=texture2D(reflection,clamp(uv,.002,.998)).rgb;
        float shore=texture2D(coast,.5+(q+big*4.)/2048.).r;
        vec3 sea=mix(vec3(.003,.047,.107),vec3(.014,.50,.46),shore*.95+wave.y*.09+.12*noise(q*.056));
        float fresnel=pow(1.-max(0.,dot(-d,normal)),3.);
        vec3 color=mix(sea,reflected*vec3(.8,.94,1.),.29+fresnel*.63);
        float spec=max(dot(reflect(d,normal),normalize(sun)),0.);
        color+=vec3(1.,.61,.24)*(pow(spec,380.)*2.1+pow(spec,58.)*.21);
        float surf=smoothstep(.75,.91,shore+wave.x*.18+.04*sin(shore*56.+clock*2.));
        color=mix(color,vec3(.76,.96,1.),surf*(.66+wave.y));
        color+=smoothstep(.36,.53,wave.y)*.18;
        gl_FragColor=vec4(mix(color,vec3(.61,.63,.72),smoothstep(280.,980.,dist)),1.);
        #include <colorspace_fragment>
      }`
  }));
  water.rotation.x=-Math.PI/2;scene.add(water);
  const direction=new T.Vector3();
  const coarse=matchMedia('(pointer:coarse)');
  return (time,camera,renderer)=>{
    clock.value=time;
    camera.updateMatrixWorld();
    const small=coarse.matches||camera.aspect<1;
    const width=Math.min(small?520:920,Math.round(renderer.domElement.width*.65));
    target.setSize(width,Math.min(900,Math.ceil(width/camera.aspect)));
    // Reflect both the view and its up vector, then project the sea into that view.
    mirror.position.copy(camera.position);mirror.position.y*=-1;
    camera.getWorldDirection(direction);direction.y*=-1;
    mirror.up.set(0,1,0).applyQuaternion(camera.quaternion);mirror.up.y*=-1;
    mirror.lookAt(direction.add(mirror.position));mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    project.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    sky.position.copy(mirror.position);water.visible=false;
    renderer.setRenderTarget(target);renderer.render(scene,mirror);renderer.setRenderTarget(null);
    water.visible=true;sky.position.copy(camera.position);
  };
}
