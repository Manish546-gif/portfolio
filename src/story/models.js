import { makeKeyboard } from './keyboard.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Shared tooling for the original models. Generate tileable height data once, never per frame.
export function workshop() {
  let seed=51
  const random=()=> (seed=seed*16807%2147483647)/2147483647
  const size=256
  const data=new Uint8Array(size*size)
  for(let octave=0;octave<6;octave++){
    const n=8<<octave
    const samples=Float32Array.from({length:n*n},random)
    const at=(x,y)=>samples[(y%n)*n+(x%n)]
    for(let i=0;i<data.length;i++){
      const u=i%size*n/size,v=Math.floor(i/size)*n/size
      const x=Math.floor(u),y=Math.floor(v)
      const a=T.MathUtils.lerp(at(x,y),at(x+1,y),u-x)
      const b=T.MathUtils.lerp(at(x,y+1),at(x+1,y+1),u-x)
      data[i]+=Math.floor(T.MathUtils.lerp(a,b,v-y)*[72,52,42,34,26,24][octave])
    }
  }
  const grain=new T.DataTexture(data,size,size,T.RedFormat)
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.generateMipmaps=true
  grain.minFilter=T.LinearMipmapLinearFilter
  grain.magFilter=T.LinearFilter
  grain.needsUpdate=true
  const patina = new Uint8Array(size*size*4)
  data.forEach((value,i)=>{
    const level=Math.min(255,Math.max(25,2.1*value-82+random()*35))
    patina.set([level,level,level,255],i*4)
  })
  const stoneMap = new T.DataTexture(patina,size,size)
  stoneMap.wrapS=stoneMap.wrapT=T.RepeatWrapping
  stoneMap.generateMipmaps=true
  stoneMap.minFilter=T.LinearMipmapLinearFilter
  stoneMap.magFilter=T.LinearFilter
  stoneMap.repeat.set(3,3)
  stoneMap.needsUpdate=true
  const surface=(color,roughness=.62,metalness=.2,bumpScale=.009)=>new T.MeshStandardMaterial({
    color,roughness,metalness,bumpMap:grain,bumpScale,
    map:bumpScale>=.018 ? stoneMap : null
  })
  const lit=color=>new T.MeshBasicMaterial({color})
  function put(parent,object,x=0,y=0,z=0){
    object.position.set(x,y,z)
    parent.add(object)
    return object
  }
  const group=(parent,...coords)=>put(parent,new T.Group(),...coords)
  const mesh=(parent,geometry,material,...coords)=>put(parent,new T.Mesh(geometry,material),...coords)
  const boxes=new Map()
  function box(parent,material,w,h,d,r,...coords){
    const key=[w,h,d,r].join()
    if(!boxes.has(key)) boxes.set(key,new RoundedBoxGeometry(w,h,d,3,r))
    return mesh(parent,boxes.get(key),material,...coords)
  }
  const sphere=new T.SphereGeometry(1,36,24)
  function oval(parent,material,w,h,d,...coords){
    const ball=mesh(parent,sphere,material,...coords)
    ball.scale.set(w,h,d)
    return ball
  }
  function line(parent,material,points,radius){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    return mesh(parent,new T.TubeGeometry(curve,points.length*32,radius,8,false),material)
  }
  const halo=new Uint8Array(128*128*4)
  for(let i=0;i<128*128;i++){
    const r=Math.hypot(i%128-64,Math.floor(i/128)-64)/64
    halo.set([255,255,255,255*Math.exp(-r*r*6)],i*4)
  }
  const glowMap=new T.DataTexture(halo,128,128)
  glowMap.magFilter=T.LinearFilter
  glowMap.needsUpdate=true
  function glow(parent,color,size,opacity,...coords){
    const sprite=put(parent,new T.Sprite(new T.SpriteMaterial({
      map:glowMap,color,opacity,depthWrite:false,blending:T.AdditiveBlending
    })),...coords)
    sprite.scale.setScalar(size)
    return sprite
  }
  const ink=surface(0x211f23,.5,.52)
  const steel=surface(0xbab6b2,.28,.68)
  const red=surface(0xb7200c,.48,.3)
  const neon=lit(0xffcba1)
  function filament(parent,points,radius=.008){
    line(parent,neon,points,radius)
    for(const [scale,opacity] of [[2,.64],[4,.24],[9,.07]]){
      const corona=lit(0xff2405)
      corona.userData.filament=true
      Object.assign(corona,{transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending})
      line(parent,corona,points,radius*scale)
    }
  }
  return {group,box,oval,mesh,put,line,surface,lit,random,glow,filament,ink,steel,red,neon}
}

export function terminal(parent,kit){
  const {group,box,mesh,glow,lit,ink,steel,surface,line}=kit
  const computer=group(parent,-.63,-.04,0)
  const shell=surface(0x889386,.71,.18,.034)
  box(computer,shell,1.55,1.26,1.04,.12,0,0,-.22)
  box(computer,ink,1.37,1.05,.18,.089,0,.025,.27)
  const display=group(computer,0,.06,.36)
  box(display,lit(0x05241d),1.23,.89,.095,.047)
  const phosphor=lit(0x88ffae)
  // Instanced scanlines, code indentation and a signal trace on the CRT glass.
  const pixels=new T.InstancedMesh(new T.BoxGeometry(1,1,1),phosphor,172)
  const pixel=new T.Object3D()
  let index=0
  function rect(x,y,w,h){
    pixel.position.set(x,y,.052)
    pixel.scale.set(w,h,.003)
    pixel.updateMatrix()
    pixels.setMatrixAt(index++,pixel.matrix)
  }
  for(let row=0;row<18;row++){
    let x=-.545+Math.abs(Math.sin(row*.46))*.12
    for(let i=0;i<4;i++){
      const w=.025+kit.random()*.095
      rect(x+w/2,.38-row*.031,w,.009)
      x+=w+.02
    }
  }
  for(let i=0;i<100;i++)rect(-.545+i*.011,-.31,.006,.017+kit.random()**3*.105)
  display.add(pixels)
  const globe=mesh(display,new T.SphereGeometry(.21,15,12),new T.MeshBasicMaterial({color:0x6bffc4,wireframe:true}),.29,.1,.075)
  glow(display,0x44ffb2,2.7,.35,0,0,.36)
  const highlight=glow(display,0xb1ffb2,.92,.72,.28,.1,.34)
  box(computer,shell,1.22,.15,.8,.06,0,-.67,-.16)
  for(let i=0;i<10;i++)box(computer,ink,.03,.52,.03,.01,.772,0,-.63+i*.064)
  box(computer,steel,.32,.038,.015,.005,-.44,-.557,.307)
  box(computer,phosphor,.052,.026,.015,.005,.546,-.553,.31)
  // Recessed controls and a curved cable give the monitor a readable edge in profile.
  for(const side of [-1,1]){
    const knob=mesh(computer,new T.CylinderGeometry(.042,.044,.039,24),steel,side*.61,-.55,.311)
    knob.rotation.x=Math.PI/2
    box(computer,ink,.009,.024,.006,.002,side*.61,-.538,.331)
  }
  const keyboard=makeKeyboard(computer,display,[pixels,globe,highlight],kit)
  line(computer,ink,[[.61,-.6,-.41],[1,-.64,-.65],[1.26,-.76,.3],[1.45,-.76,.8]],.024)
  computer.rotation.set(-.04,.22,-.12)
  return {globe,keyboard}
}

export function explorer(parent,kit,lighting){
  const {group,box,oval,mesh,surface,ink,red,steel,lit,line,glow}=kit
  const suit=surface(0xd6d4cb,.82,.05,.006)
  const rubber=surface(0x272429,.74,.04)
  // Reflect the horizon, rim lights and a narrow strip of the sunset across the helmet.
  const visor=new T.ShaderMaterial({
    uniforms:{sun:{value:lighting.sun},accent:{value:lighting.accent}},
    vertexShader:`varying vec3 reflection; varying float edge;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 n=normalize(normalMatrix*normal);
        reflection=reflect(normalize(p.xyz),n);
        edge=1.-clamp(dot(n,normalize(-p.xyz)),0.,1.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`uniform vec2 sun; uniform vec3 accent; varying vec3 reflection; varying float edge;
      void main(){
        vec3 r=normalize(reflection);
        float h=r.y+.29+.12*r.x;
        vec3 night=vec3(.004,.008,.016)+vec3(.05,.1,.18)*max(r.y,0.);
        vec3 light=accent*accent*exp(-abs(h)*6.)*.64;
        light+=vec3(1.,.8,.49)*exp(-abs(h)*57.);
        light+=vec3(.78,.94,1.)*pow(max(0.,dot(r,normalize(vec3(sun.x,.25+abs(sun.y),.6)))),36.);
        gl_FragColor=vec4(night+light+vec3(.28,.19,.12)*pow(edge,3.),1.);
      }`
  })
  const man=group(parent)
  man.name="explorer"
  // The explorer doubles as Manish's avatar. Its embroidered ID sits above the controls.
  const badge=document.createElement('canvas')
  badge.width=384
  badge.height=96
  const pen=badge.getContext('2d')
  pen.fillStyle='#17191f'
  pen.fillRect(0,0,384,96)
  pen.fillStyle='#f6ecd6'
  pen.font='bold 62px monospace'
  pen.fillText('MK / 24',19,70)
  const fabric=new T.CanvasTexture(badge)
  fabric.colorSpace=T.SRGBColorSpace
  mesh(man,new T.PlaneGeometry(.34,.085),new T.MeshStandardMaterial({map:fabric,roughness:.9}),0,.344,.306)
  const head=group(man,0,.89,.04)
  oval(head,suit,.414,.438,.42)
  oval(head,ink,.386,.35,.365,0,.004,.108)
  oval(head,visor,.358,.314,.343,0,.008,.155)
  for(const s of [-1,1]){
    oval(head,steel,.063,.172,.171,s*.39,-.032,0)
    oval(head,ink,.041,.119,.122,s*.436,-.032,0)
    box(head,lit(0xffdfaf),.062,.04,.09,.014,s*.391,.073,.2)
    glow(head,0xff693d,.44,.6,s*.406,.076,.26)
  }
  box(man,suit,.84,1.02,.6,.237,0,.01,0)
  box(man,ink,.82,.164,.61,.07,0,-.287,0)
  box(man,steel,.186,.119,.08,.02,0,-.28,.31)
  box(man,ink,.475,.302,.14,.049,0,.153,.309)
  box(man,steel,.421,.243,.08,.024,0,.16,.37)
  box(man,lit(0xff4c23),.263,.012,.012,.003,0,.235,.416)
  for(let i=0;i<4;i++)box(man,i===3 ? red : ink,.057,.074,.03,.012,i*.087-.13,.14,.425)
  box(man,suit,.81,1.07,.48,.096,0,.143,-.4)
  box(man,ink,.66,.78,.12,.049,0,.18,-.622)
  for(let i=0;i<9;i++)box(man,steel,.5,.018,.06,.007,0,.39-i*.052,-.67)
  const band=(parent,mat,r,h,y)=>mesh(parent,new T.CylinderGeometry(r,r,h,36),mat,0,y,0)
  for(const side of [-1,1]){
    const port=group(man,side*.31,.24,-.51)
    band(port,steel,.187,.87,0)
    band(port,rubber,.19,.082,.31)
    band(port,red,.19,.047,-.27)
    oval(port,suit,.185,.135,.185,0,.45,0)
    line(man,rubber,[[side*.34,.31,-.58],[side*.51,.54,-.42],[side*.42,.63,-.12],[side*.31,.53,.06]],.025)
  }
  band(man,steel,.362,.094,.532)
  band(man,rubber,.352,.056,.604)
  // Form pressure-suit folds as one continuous surface around each joint.
  function sleeve(parent,r,h,side) {
    const cloth=new T.CylinderGeometry(r*.96,r*.8,h,32,44)
    const pos=cloth.attributes.position
    for(let i=0;i<pos.count;i++){
      const y=pos.getY(i), v=.5-y/h
      const angle=Math.atan2(pos.getX(i),pos.getZ(i))
      const seam=v*31.+side*.87*Math.sin(angle+v*8.)
      const scale=1+Math.sin(v*Math.PI)*(.09+.047*Math.cos(seam)+.028*Math.sin(seam*1.9))
      pos.setXYZ(i,pos.getX(i)*scale,y,pos.getZ(i)*scale)
    }
    cloth.computeVertexNormals()
    mesh(parent,cloth,suit,0,-h*.43,0)
    oval(parent,suit,r*.96,r*.89,r*.93)
    band(parent,rubber,r*.83,h*.132,-h*.937)
    band(parent,steel,r*.854,h*.024,-h*.873)
  }
  const joints=[]
  for(const s of [-1,1]){
    // Articulate the shoulders, elbows, hips and knees around local pivots.
    const arm=group(man,s*.445,.355,0)
    const forearm=group(arm,0,-.52,0)
    const thigh=group(man,s*.208,-.395,0)
    const shin=group(thigh,0,-.59,0)
    joints.push({s,arm,forearm,thigh,shin})
    for(const [part,r,h] of [[arm,.175,.53],[forearm,.146,.48],[thigh,.206,.61],[shin,.177,.61]]){
      sleeve(part,r,h,s)
    }
    for(const offset of [-.042,.042])band(arm,rubber,.184,.011,-.163+offset)
    band(arm,red,.187,.062,-.163)
    box(thigh,suit,.175,.209,.078,.029,s*.053,-.22,.189)
    box(thigh,ink,.163,.014,.037,.004,s*.053,-.186,.23)
    band(forearm,steel,.139,.065,-.42)
    oval(forearm,suit,.127,.182,.122,0,-.58,.008)
    oval(forearm,suit,.064,.1,.057,-s*.092,-.546,.092)
    for(let finger=0;finger<4;finger++){
      oval(forearm,suit,.032,.093,.053,(finger-1.5)*.053,-.692+.016*Math.abs(finger-1),.041)
    }
    box(shin,rubber,.338,.225,.51,.085,0,-.626,.096)
    box(shin,suit,.35,.21,.435,.09,0,-.548,.102)
    line(man,steel,[[s*.263,-.146,.308],[s*.46,-.312,.28],[s*.468,-.36,-.35],[s*.32,-.18,-.5]],.032)
  }
  return (time,progress,waveAge)=>{
    visor.uniforms.sun.value=lighting.sun
    visor.uniforms.accent.value=lighting.accent
    const salute=T.MathUtils.smoothstep(waveAge,0,.44)*(1-T.MathUtils.smoothstep(waveAge,1.7,2.3))
    head.rotation.y=.19*Math.sin(time*.36)-.27
    head.rotation.x=-.22
    for(const {s,arm,forearm,thigh,shin} of joints){
      arm.rotation.z=s*(.87+.24*Math.sin(time*.47+s))
      arm.rotation.x=s*.54+.2
      forearm.rotation.x=-.77-.21*s
      if(s===1){
        arm.rotation.z+=salute*1.14
        arm.rotation.x-=salute*.65
        forearm.rotation.x+=salute*.59
        forearm.rotation.z=salute*(.96+.39*Math.sin(time*10))
      }
      thigh.rotation.x=-.36+s*.41+.12*Math.sin(time*.55)
      thigh.rotation.z=s*.15
      shin.rotation.x=.64-s*.32
    }
    man.rotation.set(-.19+.1*Math.sin(time*.31),-.23+(progress-3.9)*3.13,.32*Math.sin(progress*4))
  }
}
