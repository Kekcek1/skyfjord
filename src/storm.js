import * as T from '../vendor/three.module.min.js';
import {grain} from './ocean.js';

// A deep pitch drop under a short crack and three progressively muffled echoes.
export function thunder(ctx,buffer,output){
  const now=ctx.currentTime, bass=ctx.createOscillator(),env=ctx.createGain();
  bass.frequency.setValueAtTime(146,now);bass.frequency.exponentialRampToValueAtTime(34,now+.49);
  env.gain.setValueAtTime(0,now);env.gain.linearRampToValueAtTime(.33,now+.021);
  env.gain.exponentialRampToValueAtTime(.001,now+1.24);
  bass.connect(env).connect(output);bass.start();bass.stop(now+1.25);
  for(const [delay,frequency,volume,length] of [[0,3600,.36,.34],[.055,440,.85,1.2],[.24,226,1,1.88],[.69,152,.78,2.26]]){
    const t=now+delay,noise=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    noise.buffer=buffer;noise.playbackRate.value=.68;
    filter.frequency.setValueAtTime(frequency,t);filter.frequency.exponentialRampToValueAtTime(80,t+length);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(volume,t+.014+delay*.2);
    gain.gain.exponentialRampToValueAtTime(.001,t+length);
    noise.connect(filter).connect(gain).connect(output);noise.start(t,delay);noise.stop(t+length);
  }
}

export function storm(scene){
  const uniforms={grain:{value:grain},clock:{value:0},aspect:{value:1},energy:{value:0},age:{value:-1},motion:{value:1},bank:{value:0}};
  const effect=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthTest:false,depthWrite:false,blending:T.AdditiveBlending,uniforms,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 vUv;uniform sampler2D grain;uniform float clock,aspect,energy,age,motion,bank;
      float arc(vec2 p,float offset,float t){
        float s=p.x;vec2 uv=vec2(s*12.,floor(t*17.)+offset)/256.;
        float jag=(texture2D(grain,uv).r-.5)*.09+(texture2D(grain,uv*3.).g-.5)*.041+(texture2D(grain,uv*11.).b-.5)*.02;
        float v=abs(p.y-(s*s*.39-.17*s)+jag*smoothstep(.01,.14,s)*motion);
        return (.0017/(v+.00095)+.009/(v+.047))*smoothstep(0.,.028,s)*(1.-smoothstep(.22,.56,s));
      }
      void main(){
        vec2 p=(vUv-vec2(.5,.38))*vec2(aspect,1.)/min(1.,aspect);
        float r=length(p),a=atan(p.y,p.x),t=clock*motion;
        float pulse=step(0.,age)*(1.-smoothstep(.22,.61,age));
        float wake=step(0.,age)*(1.-smoothstep(1.3,1.7,age));
        float ring=abs(r-.025-max(age,0.)*1.85);
        float blast=(.004/(.003+ring)+.035/(.045+ring))*pulse*motion;
        float edge=smoothstep(.24,.93,r);
        float rays=texture2D(grain,vec2(a*19.,r*.035-t*.28)).r;
        float streaks=pow(rays,9.)*edge*(energy*.52+wake)*motion;
        float ca=cos(bank),sa=sin(bank);
        vec2 q=mat2(ca,sa,-sa,ca)*p;
        float left=arc(vec2(-q.x,q.y),46.,t),right=arc(q,17.,t);
        float spark=(left+right)*(wake+.14*energy*energy);
        float flare=.013/(r+.012)*wake;
        vec3 c=vec3(.14,.66,1.)*(spark+flare+edge*.22*energy+blast)+vec3(.6,.83,1.)*(streaks+spark*.19+blast*.29);
        gl_FragColor=vec4(c,1.);
      }`
  }));
  effect.renderOrder=100;effect.frustumCulled=false;effect.layers.set(1);scene.add(effect);
  return (camera,energy,age,clock,bank,reduced)=>{
    effect.visible=energy>.01||age>=0;
    uniforms.clock.value=clock;uniforms.aspect.value=camera.aspect;uniforms.energy.value=energy;
    uniforms.age.value=age;uniforms.motion.value=reduced?0:1;uniforms.bank.value=bank*.59;
  };
}
