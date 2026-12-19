import {anomaly} from './anomaly.js'
import { mercury } from "./mercury.js";
import { surfaceMaps } from "./textures.js";
import { buildWorld } from "./world.js";
import { lens } from "./lens.js";
import { waterDepth } from "./water.js";
import * as T from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";
import ocean from "./ocean.glsl?raw";
import thread from "./thread.frag?raw";

function stone(detail) {
  const geometry = new T.IcosahedronGeometry(1, detail);
  const pos = geometry.attributes.position;
  const v = new T.Vector3();
  for (let n = 0; n < pos.count; n++) {
    v.fromBufferAttribute(pos, n);
    const { x, y, z } = v;
    // Flatten the faces, then fracture the edges at several scales.
    const radius = (x ** 6 + y ** 6 + z ** 6) ** (-1 / 6);
    const relief =
      Math.sin(5 * x + 3 * y) * Math.cos(6 * z) * 0.085 +
      Math.sin(21 * x + 14 * z + 5 * Math.sin(y * 5)) *
        Math.sin(13 * y) *
        0.016 +
      Math.sin(117 * z + 83 * y + 41 * x + 12 * Math.cos(17 * x)) * 0.008;
    v.multiplyScalar(radius + relief);
    pos.setXYZ(n, v.x, v.y, v.z);
  }
  geometry.deleteAttribute("normal");
  const smooth = mergeVertices(geometry);
  smooth.computeVertexNormals();
  geometry.dispose();
  return smooth;
}

export function createScene(canvas, lighting) {
  const small =
    innerWidth < 650 ||
    matchMedia("(pointer:coarse)").matches ||
    navigator.hardwareConcurrency <= 4 ||
    navigator.deviceMemory <= 4;
  const renderer = new T.WebGLRenderer({
    canvas,
    powerPreference: "high-performance",
  });
  renderer.autoClear = false;
  renderer.setClearColor(0, 0);
  const film = lens(small);
  const maps = surfaceMaps(renderer);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
  camera.position.z = 3;
  const uniforms = {
    bass: { value: 0 },
    nova: { value: 0 },
    swell: { value: maps.swell },
    time: { value: 0 },
    travel: { value: 0 },
    depthMix: { value: 0 },
  };
  const themeKeys = ["sky", "zenith", "accent", "water", "shaft", "sun"];
  for (const key of themeKeys) uniforms[key] = { value: lighting[key] };
  const post=anomaly(small, uniforms);
  const light = new T.Mesh(
    new T.PlaneGeometry(12, 12),
    new T.ShaderMaterial({
      uniforms,
      fragmentShader: thread.replace("// OCEAN", ocean),
      vertexShader: `varying vec2 point;
      void main(){ point=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    }),
  );
  light.position.z = -1.5;
  scene.add(light);
  const ring = new T.Group();
  scene.add(ring);
  // Open ?hero=stones to compare the original without changing the build.
  const liquid = new URLSearchParams(location.search).get("hero") === "stones"
    ? null : mercury(small, uniforms);
  const rock = liquid ? null : stone(small ? 20 : 34);
  const basalt = new T.ShaderMaterial({
    transparent: true,
    uniforms: {
      visibility: { value: 1 },
      bass: uniforms.bass,
      accent: uniforms.accent,
      sky: uniforms.sky,
      albedo: { value: maps.cliff },
      relief: { value: maps.normal },
    },
    vertexShader: `varying vec3 world, normalW;
      varying vec2 coords;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        normalW=mat3(modelMatrix)*normal;
        coords=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader: `varying vec3 world, normalW;
      varying vec2 coords;
      uniform sampler2D albedo, relief;
      uniform vec3 accent,sky;
      uniform float bass,visibility;
      void main(){
        vec3 n=normalize(normalW);
        vec3 dp1=dFdx(world), dp2=dFdy(world);
        vec2 du=dFdx(coords), dv=dFdy(coords);
        vec3 tangent=normalize(dp1*dv.y-dp2*du.y);
        vec3 binormal=normalize(cross(n,tangent));
        vec3 detail=texture2D(relief,coords).rgb*2.-1.;
        n=normalize(n+.53*(detail.x*tangent+detail.y*binormal));
        float rock=dot(texture2D(albedo,coords).rgb,vec3(.3,.56,.14));
        float rim=max(0.,dot(n,normalize(-world+vec3(0,0,.09))));
        float upper=max(0.,dot(n,normalize(vec3(-.35,1.,.35))));
        vec3 color=vec3(.022,.019,.028)+vec3(.27,.3,.37)*pow(upper,1.65)+sky*.13*upper
          +accent*accent*pow(rim,2.4)*(1.+.7*bass);
        float glaze=pow(max(0.,dot(n,normalize(vec3(-.28,.53,.8)))),28.);
        color+=mix(sky,vec3(1.),.63)*glaze*.39;
        gl_FragColor=vec4(color*(.42+2.85*rock),visibility);
      }`,
  });
  if (rock) for (let i = 0; i < 8; i++) ring.add(new T.Mesh(rock, basalt));
  const world = buildWorld(small, stone(small ? 2 : 3), maps, lighting, !liquid);
  const positions = new Float32Array((small ? 900 : 3200) * 3);
  for (let i = 0; i < positions.length; i++)
    positions[i] = (Math.random() - 0.5) * 2.7;
  const dust = new T.Points(
    new T.BufferGeometry().setAttribute(
      "position",
      new T.BufferAttribute(positions, 3),
    ),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying float strength, wet;
        uniform float time,travel,bass,nova,depthMix;
        void main(){
          strength=fract(position.x*731.);
          wet=smoothstep(.3,.66,travel)*(1.-smoothstep(1.42,1.82,travel));
          vec3 p=position;
          float speed=.06+.16*strength;
          p.y=mod(position.y+1.35+time*speed+travel*1.5,2.7)-1.35;
          p.x+=.026*sin(time+position.z*24.);
          p.x=mix(position.x,p.x,wet);
          // A sheet of spray breaks into ballistic droplets on either crossing.
          float spray=1.-smoothstep(.0,.49,abs(depthMix-.5));
          if(strength>.925){
            float phase=clamp((depthMix-.1)*1.25,0.,1.);
            if(travel>1.)phase=1.-phase;
            p.y=mix(p.y,-.26+phase*(1.15+.38*position.z)-phase*phase+.11*position.y,spray);
            p.x+=spray*position.x*phase*.22;
          }
          p.xy*=1.+nova*(.22+strength*.69);
          gl_PointSize=1.+strength*strength*(3.+wet*(3.+pow(strength,18.)*14.)+bass*1.5+nova*3.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        }`,
      fragmentShader: `varying float strength, wet;
        void main(){
          float a=1.-smoothstep(.0,.5,length(gl_PointCoord-.5));
          float ring=1.-smoothstep(.0,.09,abs(length(gl_PointCoord-.5)-.37));
          vec2 uv=gl_PointCoord-.5;
          float glint=exp(-105.*dot(uv+vec2(.17,.21),uv+vec2(.17,.21)));
          float shell=ring*(.15-.16*uv.y)+glint*.52+a*.036;
          vec3 tint=mix(vec3(1.,.29,.15),vec3(.75,.81,1.),strength);
          gl_FragColor=vec4(mix(tint,vec3(.55,1.,.91),wet),mix(a*.52,shell,wet));
        }`,
    }),
  );
  scene.add(dust);
  let last = [0, 0, 1];
  const picker = new T.Raycaster(),
    cursor = new T.Vector2();
  let novaAt = -10,
    quality = 1,
    slow = 0,
    fast = 0;
  // Require sustained frame pressure before resizing either render buffer.
  function adapt(dt) {
    if (!dt || dt > 0.15) return;
    slow = dt > 0.026 ? slow + 1 : Math.max(0, slow - 1);
    fast = dt < 0.019 ? fast + 1 : 0;
    if ((slow > 42 && quality > 0.7) || (fast > 420 && quality < 1)) {
      quality = T.MathUtils.clamp(quality + (slow > 42 ? -0.15 : 0.15), 0.7, 1);
      slow = fast = 0;
      size();
    }
  }
  function draw(time, progress, entrance, bass = 0, dt = 0, fx=null) {
    adapt(dt);
    const age = time - novaAt;
    const impact = fx?.mode === 26 ? Math.max(0, fx.seconds - 2.35) : 0;
    const burst = 11 * impact * Math.exp(-5 * impact) +
      T.MathUtils.smoothstep(age, 0, 1) *
      (1 - T.MathUtils.smoothstep(age, 2, 6));
    uniforms.bass.value = bass;
    uniforms.nova.value = burst;
    last = [time, progress, entrance];
    for (const key of themeKeys) uniforms[key].value = lighting[key];
    uniforms.time.value = time;
    uniforms.travel.value = progress;
    uniforms.depthMix.value = waterDepth(progress);
    const pass = T.MathUtils.smoothstep(progress, 0.02, 0.58);
    const crest = T.MathUtils.smoothstep(progress, 0.38, 0.85);
    camera.zoom = 0.6 + entrance * 0.4 + 0.52 * (pass - crest);
    basalt.uniforms.visibility.value =
      1 - T.MathUtils.smoothstep(pass, 0.65, 1);
    ring.visible = !liquid && pass < 1;
    ring.scale.setScalar(1 + pass * 4);
    camera.updateProjectionMatrix();
    if (ring.visible)
      ring.children.forEach((mesh, i) => {
        const angle =
          (i * Math.PI) / 4 +
          progress * 0.95 +
          Math.sin(time * 0.27 + i) * 0.027;
        const kick = Math.max(0, time - (mesh.userData.struck ?? -10));
        const impulse = kick * Math.exp(-5 * kick);
        const radius =
          0.364 +
          impulse +
          0.022 * bass +
          burst * 0.13 +
          0.012 * Math.cos(time * 0.42 + i * 3);
        mesh.position.set(
          Math.cos(angle) * radius,
          Math.sin(angle) * radius,
          0.078 * Math.sin(i * 4),
        );
        mesh.scale.setScalar(
          [0.08, 0.069, 0.082, 0.074, 0.093, 0.057, 0.073, 0.068][i],
        );
        mesh.rotation.set(
          i * 4 + time * 0.085 + impulse * 11,
          i * 7 + progress * 2,
          angle + 0.28 * Math.sin(i * 8 + time * 0.37),
        );
      });
    dust.rotation.z =
      (time * 0.013 + progress * 0.36) *
      (1 - T.MathUtils.smoothstep(progress, 0, 0.32));
    if(fx)post.begin(renderer,fx,bass);
    renderer.clear();
    renderer.render(scene, camera);
    liquid?.draw(renderer,camera,dt,fx?.mode===26 ? fx : null);
    film.draw(
      renderer,
      world,
      time,
      progress,
      innerWidth,
      innerHeight,
      bass,
      burst,
      fx?.mode === 26 ? null : fx,
    );
    if(fx)post.end(renderer);
  }
  function size() {
    const w = innerWidth,
      h = innerHeight;
    const ratio =
      quality *
      Math.min(
        devicePixelRatio,
        small ? 1.35 : 2,
        Math.sqrt((small ? 1250000 : 3100000) / (w * h)),
      );
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
    const portrait = w / h < 1;
    const unit = portrait ? w * 0.95 : h;
    camera.left = -w / (2 * unit);
    camera.right = -camera.left;
    camera.top = (h * (portrait ? 0.35 : 0.5)) / unit;
    camera.bottom = camera.top - h / unit;
  }
  function resize() {
    size();
    draw(...last);
  }
  resize();
  window.addEventListener("resize", resize);
  canvas.addEventListener("webglcontextlost", () =>
    document.body.classList.remove("rendering"),
  );
  canvas.addEventListener("webglcontextrestored", () => {
    resize();
    document.body.classList.add("rendering");
  });
  return {
    draw,
    restore:world.restore,
    attract(x,y) {
      if (x == null) liquid?.leave();
      else liquid?.point(x,y,camera);
    },
    nova() {
      novaAt = last[0];
    },
    interact(x, y) {
      cursor.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
      if (liquid?.hit(x,y,camera,last[0])) return;
      if (ring.visible) {
        picker.setFromCamera(cursor, camera);
        const hit = picker.intersectObjects(ring.children, false)[0];
        if (hit) hit.object.userData.struck = last[0];
      } else if (last[1] > 3.72 && last[1] < 4.7) world.wave(cursor, last[0]);
    },
    hover: world.hover,
    hit: world.hit,
    press(key, reduced) {
      const response = world.press(key, last[0], reduced);
      if (!response) return;
      if (reduced) draw(...last);
      else film.ripple(response.x, response.y, last[0]);
      return response;
    },
    ready: Promise.all([maps.ready, world.prepare(renderer)]),
    dispose() {
      window.removeEventListener("resize", resize);
      liquid?.dispose();
      rock?.dispose();
      basalt.dispose();
      for (const object of [light, dust]) {
        object.geometry.dispose();
        object.material.dispose();
      }
      maps.swell.dispose();
      world.dispose();
      post.dispose();
      film.dispose();
      renderer.dispose();
    },
  };
}
