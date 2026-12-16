import { plume } from './plume.js'
import * as T from 'three'

const smooth=T.MathUtils.smoothstep
// Save the actual meshes, including instance transforms. Every cinematic pose is
// evaluated from the originals so a reversal never accumulates integration error.
export function fracture(reef,computer,pillar,keyboard,rock,small){
  const wake=plume(reef,small)
  const parts=[...computer.children,...pillar.children]
  const home=parts.map(node=>({p:node.position.clone(),q:node.quaternion.clone(),s:node.scale.clone()}))
  const chips=new T.InstancedMesh(rock,new T.MeshStandardMaterial({
    color:0x716457,roughness:.76,metalness:.16
  }),small?85:220)
  chips.frustumCulled=false
  const lamp=new T.PointLight(0xff6420,0,9)
  lamp.position.set(-.25,.35,.65)
  const meteor=new T.Mesh(new T.IcosahedronGeometry(.48,3),new T.MeshStandardMaterial({
    color:0x453025,emissive:0xff4710,emissiveIntensity:.9,flatShading:true
  }))
  reef.add(chips,lamp,meteor)
  chips.visible=meteor.visible=false
  const temp=new T.Object3D(),center=new T.Vector3(),axis=new T.Vector3(.53,.75,.3).normalize()
  const seeds=Array.from({length:chips.count},(_,i)=>{
    const a=i*2.399963, z=2*((i*.618034)%1)-1, d=Math.sqrt(1-z*z)
    return new T.Vector3(d*Math.cos(a),z,d*Math.sin(a))
  })
  const inverse=pillar.quaternion.clone().invert()
  const originals=new Map()
  reef.traverse(item=>{
    if(item.material?.isMeshStandardMaterial)originals.set(item.material,item.material.wireframe)
  })
  let active=false
  function restore(){
    if(!active)return
    active=false
    chips.visible=meteor.visible=false
    wake(0,0)
    lamp.intensity=0
    reef.scale.setScalar(1)
    originals.forEach((wire,mat)=>mat.wireframe=wire)
    parts.forEach((node,i)=>{
      node.position.copy(home[i].p)
      node.quaternion.copy(home[i].q)
      node.scale.copy(home[i].s)
    })
    keyboard.scatter(0,0)
  }
  function pose(fx,camera,bass){
    if(!fx){restore();return}
    active=true
    const {phase:t,mode:m,power,seconds}=fx
    const hole=m===1||m===7
    const blast=m===2||m===4||m===24
    const fall=m===3||m===6
    const drift=m===12||m===18
    const u=Math.max(0,t-.32)
    wake(hole?1:blast?2:fall?3:0,hole?seconds:fall?seconds-1.15:u*4.8)
    const force=hole?smooth(t,.08,.87):blast?1-Math.exp(-u*8):fall?smooth(t,.16,.88):drift?power:0
    const shock=blast?Math.exp(-u*10)*smooth(t,.31,.35):0
    if(m===15)originals.forEach((wire,mat)=>mat.wireframe=t>.07 || wire)
    lamp.color.set(hole?0xffbc68:m===5?0x6699ff:0xff4717)
    lamp.intensity=hole?force*23:shock*65+(m===5?power*9:0)
    lamp.position.set(hole?Math.sin(seconds*3)*.76:-.25,hole?.12:.35,hole?1.1:.65)
    if(hole)reef.scale.setScalar(1-.97*smooth(t,.51,.94))
    if(force>0 || hole || blast || fall || drift){
      for(let i=0;i<parts.length;i++){
        const node=parts[i],base=home[i],v=seeds[i]
        node.position.copy(base.p)
        node.quaternion.copy(base.q)
        node.scale.copy(base.s)
        const f=force*(.85+.15*v.z)
        // Convert displacement in reef coordinates back into each tilted parent's space.
        const local=node.parent===pillar
        if(local)node.position.applyQuaternion(pillar.quaternion)
        if(hole){
          const angle=force*6.1+i*1.71
          center.set(-node.parent.position.x,-.12-node.parent.position.y,.15)
          node.position.lerp(center,force)
          node.position.x+=Math.sin(angle)*Math.sin(force*Math.PI)*1.5
          node.position.y+=Math.cos(angle)*Math.sin(force*Math.PI)*.78
          node.position.z+=Math.cos(angle)*Math.sin(force*Math.PI)
          node.scale.multiplyScalar(1-force*.96)
        }else if(blast){
          node.position.addScaledVector(v,(1.4+Math.abs(v.z)*2.8)*f)
          node.position.y+=u*(4.-10.*u)
        }else if(fall){
          const tau=Math.max(0,t-.11-(i%7)*.029)
          const h=Math.max(0,node.position.y+node.parent.position.y+.79)
          const hit=Math.sqrt(h/10)
          const bounce=Math.max(0,tau-hit)
          node.position.y+=Math.max(-h,-10*tau*tau)+Math.max(0,bounce*(5*hit-10*bounce))
          node.position.x+=v.x*f*1.45
          node.position.z+=v.z*f
        }else node.position.addScaledVector(v,f*(m===18?.25+bass:.85))
        if(local)node.position.applyQuaternion(inverse)
        node.rotateOnAxis(axis,f*(i%2?1:-1)*(drift?.85:3.7))
      }
      keyboard.scatter(force,m)
    }
    if(m===23){
      camera.position.x+=power*(fx.x||0)*6
      camera.position.y-=power*(fx.y||0)*4
      camera.position.z-=power*1.3
    }
    const tremor=shock*.18+(fall?.085*Math.exp(-Math.abs(t-.48)*11):0)+(m===5?.032*power:0)
    camera.position.x+=tremor*Math.sin(92*seconds)
    camera.position.y+=tremor*Math.cos(73*seconds)
    camera.position.z+=hole?.82*force:blast?.54*force:0
    meteor.visible=m===4 && t<.36
    if(meteor.visible){
      meteor.position.set((.32-t)*14,(.32-t)*16,(t-.32)*5)
      meteor.rotation.set(t*7,t*12,t*4)
      meteor.scale.setScalar(smooth(t,0,.12)*(1-smooth(t,.31,.36)))
    }
    chips.visible=hole||blast||fall||drift
    if(!chips.visible)return
    for(let i=0;i<chips.count;i++){
      const v=seeds[i],size=.016+.073*(i%17)/17
      const speed=2.8+(i%11)*.45
      if(hole){
        const radius=(1-force)*speed
        const angle=i*2.4+seconds*(.3+size*4)+force*4
        temp.position.set(radius*Math.cos(angle),v.y*radius*.36+radius*.24*Math.cos(angle),radius*Math.sin(angle))
      }else{
        temp.position.copy(v).multiplyScalar(blast?force*speed:2+force)
        temp.position.y+=blast?u*(4-12*u):fall?.65-force*4:Math.sin(seconds+i)*.4
        if(fall || blast)temp.position.y=Math.max(-.77+size,temp.position.y)
      }
      temp.rotation.set(seconds+i,i*3+force*7,seconds*.8)
      temp.scale.setScalar(size*(blast?smooth(u,0,.06):fall?force:power)*(hole?1-force:1))
      temp.updateMatrix()
      chips.setMatrixAt(i,temp.matrix)
    }
    chips.instanceMatrix.needsUpdate=true
  }
  return {pose,restore}
}
