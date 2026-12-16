import * as T from 'three'

// The body tapers into a narrow peduncle and a forked tail. A traveling wave
// bends each fish more strongly toward its tail, with a different phase per fish.
export function shoal(reef,small,clock){
  const vertices=[],indices=[],colors=[]
  const profile=[[-.58,.014,.012],[-.32,.043,.016],[-.17,.039,.026],
    [.06,.139,.069],[.22,.121,.06],[.33,.069,.04],[.41,.009,.009]]
  for(const [i,[x,h,w]] of profile.entries()){
    for(let j=0;j<12;j++){
      const a=j*Math.PI/6, y=Math.cos(a), z=Math.sin(a)
      vertices.push(x-(i===0?.16*Math.abs(y):0),y*(i===0?.13:h),w*z)
      const value=i<2?.24:.56-.35*y
      colors.push(value*.58,value*.88,value)
      if(i){
        const k=i*12+j,n=i*12+(j+1)%12
        indices.push(k-12,n-12,k,n-12,n,k)
      }
    }
  }
  function fin(a,b,c){
    const k=vertices.length/3
    vertices.push(...a,...b,...c)
    indices.push(k,k+1,k+2)
    for(let j=0;j<3;j++)colors.push(.075,.21,.22)
  }
  fin([.16,.11,0],[-.12,.21,0],[-.13,.05,0])
  for(const s of [-1,1])fin([.18,0,s*.05],[-.09,-.1,s*.15],[.03,-.05,s*.06])
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  const skin=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.36,metalness:.24})
  skin.onBeforeCompile=shader=>{
    shader.uniforms.tick=clock
    shader.vertexShader='uniform float tick;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float spread=1.-smoothstep(-.72,.26,position.x);
      transformed.z+=.145*spread*sin(tick*6.+float(gl_InstanceID)*1.9+position.x*6.);
    `)
  }
  const fish=new T.InstancedMesh(geometry,skin,small?11:23)
  fish.frustumCulled=false
  reef.add(fish)
  const pose=new T.Object3D()
  return time=>{
    for(let i=0;i<fish.count;i++){
      const far=i%3===0
      const p=time*(far?.085:.123)+i*.129
      const x=4.6*Math.sin(p)+(i%4)*.38-.55
      const z=-3.1+1.16*Math.cos(p)-.41*(i%5)
      pose.position.set(far?-x:x,.85+.21*(i%5)+.24*Math.sin(time*.67+i)+.19*Math.cos(p),z)
      pose.rotation.set(.085*Math.sin(p),Math.atan2(1.16*Math.sin(p),(far?-1:1)*4.6*Math.cos(p)),.07*Math.cos(time+i))
      pose.scale.setScalar(.36+.057*(i%4))
      pose.updateMatrix()
      fish.setMatrixAt(i,pose.matrix)
    }
    fish.instanceMatrix.needsUpdate=true
  }
}
