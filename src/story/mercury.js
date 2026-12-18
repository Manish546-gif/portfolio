import * as T from "three";
import { mercuryPath } from "./mercuryPath.js";
import vertexShader from "./mercury.vert?raw";
import fragmentShader from "./mercury.frag?raw";

const smooth = T.MathUtils.smoothstep;
const sizes = [.084,.076,.09,.077,.092,.062,.076,.068];
const count = 8;

export function mercury(small, shared) {
  const layer = new T.Scene();
  const body = new T.SphereGeometry(1, small ? 60 : 104, small ? 42 : 72);
  const bead = new T.SphereGeometry(1, 12, 8);
  const distant = new T.SphereGeometry(1, small ? 28 : 44, small ? 20 : 32);
  const pose = new T.Vector3();
  const pointer = new T.Vector3(10,10,0);
  const temp = new T.Object3D();
  const uniforms = {
    ...shared, fluid:{value:0}, alpha:{value:1}, pixels:{value:new T.Vector2()},
    backdrop:{value:null},
  };
  function material(i) {
    return new T.ShaderMaterial({
      uniforms:{...uniforms, seed:{value:i}, shock:{value:0}},
      vertexShader, fragmentShader, transparent:true,
    });
  }
  const drops = sizes.map((radius,i) => {
    const mesh = new T.Mesh(body,material(i));
    mesh.frustumCulled = false;
    layer.add(mesh);
    return {mesh, radius, hit:-10, pull:new T.Vector2()};
  });
  // Reuse one instanced cloud for satellites, bursts and the comet return.
  const pieces = small ? 96 : 208;
  const spray = new T.InstancedMesh(bead,material(0),pieces*count);
  spray.frustumCulled = false;
  layer.add(spray);
  const seeds = Array.from({length:pieces},(_,j)=>{
    const a=j*2.399963, z=1-2*(j+.5)/pieces;
    const xy=Math.sqrt(1-z*z);
    return new T.Vector3(xy*Math.cos(a),xy*Math.sin(a),z);
  });
  let visible=false;
  function point(x,y,camera) {
    pointer.set(2*x/innerWidth-1,1-2*y/innerHeight,0).unproject(camera);
  }
  function hit(x,y,camera,time) {
    if(!visible)return false;
    const saved=pointer.clone();
    point(x,y,camera);
    let best=null, distance=Infinity;
    for (const drop of drops) {
      const m=drop.mesh;
      if(!m.visible)continue;
      const d=Math.hypot(pointer.x-m.position.x,pointer.y-m.position.y);
      if(d<Math.max(m.scale.x*1.36,.047) && d<distance){best=drop;distance=d;}
    }
    if(best)best.hit=time;
    pointer.copy(saved);
    return !!best;
  }
  function draw(renderer,camera,dt,flight) {
    const t=shared.travel.value, time=shared.time.value, bass=shared.bass.value;
    const hero=t<=.52;
    const depart=smooth(t,0,.52);
    const water=.55*smooth(t,.53,.69)*(1-smooth(t,.69,.93));
    // Reserve room for the chapter counter and footer hint on short screens.
    const aspect=innerWidth/innerHeight;
    const frame=aspect<1 ? T.MathUtils.clamp(.55/aspect,.68,1) : .81;
    const age=flight ? flight.seconds-2.35 : 10;
    const assemble=smooth(age,0,.84);
    const alpha=smooth(age,-.01,.12);
    visible=alpha>0;
    if(!visible)return;
    uniforms.alpha.value=alpha;
    uniforms.fluid.value=water;
    if(water>0){
      // Copy only during the transition, after the thread and ocean are drawn.
      const target=renderer.getRenderTarget();
      const w=target?.width ?? renderer.domElement.width;
      const h=target?.height ?? renderer.domElement.height;
      const old=uniforms.backdrop.value;
      if(!old || old.image.width!==w || old.image.height!==h){
        old?.dispose();
        const texture=new T.FramebufferTexture(w,h);
        texture.minFilter=texture.magFilter=T.LinearFilter;
        uniforms.backdrop.value=texture;
        uniforms.pixels.value.set(w,h);
      }
      renderer.copyFramebufferToTexture(uniforms.backdrop.value);
    }
    let n=0;
    for(let i=0;i<count;i++){
      const drop=drops[i], mesh=drop.mesh;
      const a=i*Math.PI/4+time*.042+.04*Math.sin(time*.34+i);
      const kick=time-drop.hit;
      const split=smooth(kick,0,.19)*(1-smooth(kick,.36,1.36));
      const orbit=(.356+.013*Math.cos(time*.49+i*3)+.022*bass+.08*shared.nova.value)*frame;
      const {x,y,z:radius}=mercuryPath(pose,i,t,time,a,orbit,camera);
      mesh.geometry=hero ? body : distant;
      const spacing=hero ? frame : radius/drop.radius;
      const dx=pointer.x-x,dy=pointer.y-y;
      const force=(1-smooth(Math.hypot(dx,dy),.015,hero ? .29 : .16))*.38*(hero ? 1-depart : 1);
      const damp=1-Math.exp(-dt*8);
      drop.pull.x+=(force*dx-drop.pull.x)*damp;
      drop.pull.y+=(force*dy-drop.pull.y)*damp;
      const spread=1-Math.pow(1-assemble,3);
      mesh.position.set((x+drop.pull.x)*spread,(y+drop.pull.y)*spread,.093*Math.sin(i*4));
      const size=drop.radius*spacing*(1+.045*bass)*(1-.92*split)*(.03+.97*assemble);
      mesh.scale.setScalar(size);
      mesh.visible=mesh.scale.x>.001;
      mesh.rotation.set(i*1.16+time*.18,i*.9+time*.24,a+time*.12);
      mesh.material.uniforms.shock.value=split;
      const reform=1-assemble;
      const scatter=Math.max(split,reform);
      const total=scatter>.001 ? pieces : 3;
      for(let j=0;j<total;j++){
        const v=seeds[(j*31+i*13)%pieces];
        const satellite=j<3;
        const width=satellite ? .006+.006*(j/2) : (.0017+.005*((j*17)%29)/29)*scatter;
        const reach=(satellite ? spacing*drop.radius*(1.54+.23*Math.sin(time+i+j)) : 0)
          +scatter*(.09+.18*((j*11)%23)/23);
        temp.position.copy(mesh.position).addScaledVector(v,reach);
        temp.position.y-=.048*split*split;
        temp.scale.setScalar(spacing*width);
        temp.updateMatrix();
        spray.setMatrixAt(n++,temp.matrix);
      }
    }
    spray.count=n;
    spray.instanceMatrix.clearUpdateRanges();
    spray.instanceMatrix.addUpdateRange(0,n*16);
    spray.instanceMatrix.needsUpdate=true;
    renderer.render(layer,camera);
  }
  return {
    draw,hit,point,
    leave(){pointer.set(10,10,0);},
    dispose(){
      for(const {mesh} of drops)mesh.material.dispose();
      body.dispose(); distant.dispose(); bead.dispose(); spray.material.dispose(); spray.dispose();
      uniforms.backdrop.value?.dispose();
    },
  };
}
