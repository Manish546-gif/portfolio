import { makeKeyboard } from "./keyboard.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// Shared tooling for the original models. Generate tileable height data once, never per frame.
export function workshop() {
  let seed = 51;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const size = 256;
  const data = new Uint8Array(size * size);
  for (let octave = 0; octave < 6; octave++) {
    const n = 8 << octave;
    const samples = Float32Array.from({ length: n * n }, random);
    const at = (x, y) => samples[(y % n) * n + (x % n)];
    for (let i = 0; i < data.length; i++) {
      const u = ((i % size) * n) / size,
        v = (Math.floor(i / size) * n) / size;
      const x = Math.floor(u),
        y = Math.floor(v);
      const a = T.MathUtils.lerp(at(x, y), at(x + 1, y), u - x);
      const b = T.MathUtils.lerp(at(x, y + 1), at(x + 1, y + 1), u - x);
      data[i] += Math.floor(
        T.MathUtils.lerp(a, b, v - y) * [72, 52, 42, 34, 26, 24][octave],
      );
    }
  }
  const grain = new T.DataTexture(data, size, size, T.RedFormat);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.generateMipmaps = true;
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.needsUpdate = true;
  const patina = new Uint8Array(size * size * 4);
  data.forEach((value, i) => {
    const level = Math.min(255, Math.max(25, 2.1 * value - 82 + random() * 35));
    patina.set([level, level, level, 255], i * 4);
  });
  const stoneMap = new T.DataTexture(patina, size, size);
  stoneMap.wrapS = stoneMap.wrapT = T.RepeatWrapping;
  stoneMap.generateMipmaps = true;
  stoneMap.minFilter = T.LinearMipmapLinearFilter;
  stoneMap.magFilter = T.LinearFilter;
  stoneMap.repeat.set(3, 3);
  stoneMap.needsUpdate = true;
  const surface = (
    color,
    roughness = 0.62,
    metalness = 0.2,
    bumpScale = 0.009,
  ) =>
    new T.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      bumpMap: grain,
      bumpScale,
      map: bumpScale >= 0.018 ? stoneMap : null,
    });
  const lit = (color) => new T.MeshBasicMaterial({ color });
  function put(parent, object, x = 0, y = 0, z = 0) {
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }
  const group = (parent, ...coords) => put(parent, new T.Group(), ...coords);
  const mesh = (parent, geometry, material, ...coords) =>
    put(parent, new T.Mesh(geometry, material), ...coords);
  const boxes = new Map();
  function box(parent, material, w, h, d, r, ...coords) {
    const key = [w, h, d, r].join();
    if (!boxes.has(key)) boxes.set(key, new RoundedBoxGeometry(w, h, d, 3, r));
    return mesh(parent, boxes.get(key), material, ...coords);
  }
  const sphere = new T.SphereGeometry(1, 36, 24);
  function oval(parent, material, w, h, d, ...coords) {
    const ball = mesh(parent, sphere, material, ...coords);
    ball.scale.set(w, h, d);
    return ball;
  }
  function line(parent, material, points, radius) {
    const curve = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
    );
    return mesh(
      parent,
      new T.TubeGeometry(curve, points.length * 32, radius, 8, false),
      material,
    );
  }
  const halo = new Uint8Array(128 * 128 * 4);
  for (let i = 0; i < 128 * 128; i++) {
    const r = Math.hypot((i % 128) - 64, Math.floor(i / 128) - 64) / 64;
    halo.set([255, 255, 255, 255 * Math.exp(-r * r * 6)], i * 4);
  }
  const glowMap = new T.DataTexture(halo, 128, 128);
  glowMap.magFilter = T.LinearFilter;
  glowMap.needsUpdate = true;
  function glow(parent, color, size, opacity, ...coords) {
    const sprite = put(
      parent,
      new T.Sprite(
        new T.SpriteMaterial({
          map: glowMap,
          color,
          opacity,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
      ...coords,
    );
    sprite.scale.setScalar(size);
    return sprite;
  }
  const ink = surface(0x211f23, 0.5, 0.52);
  const steel = surface(0xbab6b2, 0.28, 0.68);
  const red = surface(0xb7200c, 0.48, 0.3);
  const neon = lit(0xffcba1);
  function filament(parent, points, radius = 0.008) {
    line(parent, neon, points, radius);
    for (const [scale, opacity] of [
      [2, 0.64],
      [4, 0.24],
      [9, 0.07],
    ]) {
      const corona = lit(0xff2405);
      corona.userData.filament = true;
      Object.assign(corona, {
        transparent: true,
        opacity,
        depthWrite: false,
        blending: T.AdditiveBlending,
      });
      line(parent, corona, points, radius * scale);
    }
  }
  return {
    group,
    box,
    oval,
    mesh,
    put,
    line,
    surface,
    lit,
    random,
    glow,
    filament,
    ink,
    steel,
    red,
    neon,
  };
}

export function terminal(parent, kit) {
  const { group, box, mesh, glow, lit, ink, steel, surface, line } = kit;
  const computer = group(parent, -0.63, -0.04, 0);
  const shell = surface(0x889386, 0.71, 0.18, 0.034);
  box(computer, shell, 1.55, 1.26, 1.04, 0.12, 0, 0, -0.22);
  box(computer, ink, 1.37, 1.05, 0.18, 0.089, 0, 0.025, 0.27);
  const display = group(computer, 0, 0.06, 0.36);
  box(display, lit(0x05241d), 1.23, 0.89, 0.095, 0.047);
  const phosphor = lit(0x88ffae);
  // Instanced scanlines, code indentation and a signal trace on the CRT glass.
  const pixels = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), phosphor, 172);
  const pixel = new T.Object3D();
  let index = 0;
  function rect(x, y, w, h) {
    pixel.position.set(x, y, 0.052);
    pixel.scale.set(w, h, 0.003);
    pixel.updateMatrix();
    pixels.setMatrixAt(index++, pixel.matrix);
  }
  for (let row = 0; row < 18; row++) {
    let x = -0.545 + Math.abs(Math.sin(row * 0.46)) * 0.12;
    for (let i = 0; i < 4; i++) {
      const w = 0.025 + kit.random() * 0.095;
      rect(x + w / 2, 0.38 - row * 0.031, w, 0.009);
      x += w + 0.02;
    }
  }
  for (let i = 0; i < 100; i++)
    rect(-0.545 + i * 0.011, -0.31, 0.006, 0.017 + kit.random() ** 3 * 0.105);
  display.add(pixels);
  const globe = mesh(
    display,
    new T.SphereGeometry(0.21, 15, 12),
    new T.MeshBasicMaterial({ color: 0x6bffc4, wireframe: true }),
    0.29,
    0.1,
    0.075,
  );
  glow(display, 0x44ffb2, 2.7, 0.35, 0, 0, 0.36);
  const highlight = glow(display, 0xb1ffb2, 0.92, 0.72, 0.28, 0.1, 0.34);
  box(computer, shell, 1.22, 0.15, 0.8, 0.06, 0, -0.67, -0.16);
  for (let i = 0; i < 10; i++)
    box(computer, ink, 0.03, 0.52, 0.03, 0.01, 0.772, 0, -0.63 + i * 0.064);
  box(computer, steel, 0.32, 0.038, 0.015, 0.005, -0.44, -0.557, 0.307);
  box(computer, phosphor, 0.052, 0.026, 0.015, 0.005, 0.546, -0.553, 0.31);
  // Recessed controls and a curved cable give the monitor a readable edge in profile.
  for (const side of [-1, 1]) {
    const knob = mesh(
      computer,
      new T.CylinderGeometry(0.042, 0.044, 0.039, 24),
      steel,
      side * 0.61,
      -0.55,
      0.311,
    );
    knob.rotation.x = Math.PI / 2;
    box(computer, ink, 0.009, 0.024, 0.006, 0.002, side * 0.61, -0.538, 0.331);
  }
  const keyboard = makeKeyboard(
    computer,
    display,
    [pixels, globe, highlight],
    kit,
  );
  line(
    computer,
    ink,
    [
      [0.61, -0.6, -0.41],
      [1, -0.64, -0.65],
      [1.26, -0.76, 0.3],
      [1.45, -0.76, 0.8],
    ],
    0.024,
  );
  computer.rotation.set(-0.04, 0.22, -0.12);
  return { globe, keyboard, computer };
}

export function explorer(parent, kit, lighting) {
  const { group, box, oval, mesh, surface, ink, red, steel, lit, line, glow } =
    kit;
  const suit = surface(0xd6d4cb, 0.82, 0.05, 0.006);
  const rubber = surface(0x272429, 0.74, 0.04);
  // Reflect the horizon, rim lights and a narrow strip of the sunset across the helmet.
  const visor = new T.ShaderMaterial({
    uniforms: {
      sun: { value: lighting.sun },
      accent: { value: lighting.accent },
    },
    vertexShader: `varying vec3 reflection; varying float edge;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        vec3 n=normalize(normalMatrix*normal);
        reflection=reflect(normalize(p.xyz),n);
        edge=1.-clamp(dot(n,normalize(-p.xyz)),0.,1.);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `uniform vec2 sun; uniform vec3 accent; varying vec3 reflection; varying float edge;
      void main(){
        vec3 r=normalize(reflection);
        float h=r.y+.29+.12*r.x;
        vec3 night=vec3(.004,.008,.016)+vec3(.05,.1,.18)*max(r.y,0.);
        vec3 light=accent*accent*exp(-abs(h)*6.)*.64;
        light+=vec3(1.,.8,.49)*exp(-abs(h)*57.);
        light+=vec3(.78,.94,1.)*pow(max(0.,dot(r,normalize(vec3(sun.x,.25+abs(sun.y),.6)))),36.);
        gl_FragColor=vec4(night+light+vec3(.28,.19,.12)*pow(edge,3.),1.);
      }`,
  });
  const man = group(parent);
  man.name = "explorer";
  // The explorer doubles as Manish's avatar. Its embroidered ID sits above the controls.
  const badge = document.createElement("canvas");
  badge.width = 384;
  badge.height = 96;
  const pen = badge.getContext("2d");
  pen.fillStyle = "#17191f";
  pen.fillRect(0, 0, 384, 96);
  pen.fillStyle = "#f6ecd6";
  pen.font = "bold 62px monospace";
  pen.fillText("MK / 24", 19, 70);
  const fabric = new T.CanvasTexture(badge);
  fabric.colorSpace = T.SRGBColorSpace;
  mesh(
    man,
    new T.PlaneGeometry(0.34, 0.085),
    new T.MeshStandardMaterial({ map: fabric, roughness: 0.9 }),
    0,
    0.344,
    0.306,
  );
  const head = group(man, 0, 0.89, 0.04);
  oval(head, suit, 0.414, 0.438, 0.42);
  oval(head, ink, 0.386, 0.35, 0.365, 0, 0.004, 0.108);
  oval(head, visor, 0.358, 0.314, 0.343, 0, 0.008, 0.155);
  for (const s of [-1, 1]) {
    oval(head, steel, 0.063, 0.172, 0.171, s * 0.39, -0.032, 0);
    oval(head, ink, 0.041, 0.119, 0.122, s * 0.436, -0.032, 0);
    box(head, lit(0xffdfaf), 0.062, 0.04, 0.09, 0.014, s * 0.391, 0.073, 0.2);
    glow(head, 0xff693d, 0.44, 0.6, s * 0.406, 0.076, 0.26);
  }
  box(man, suit, 0.84, 1.02, 0.6, 0.237, 0, 0.01, 0);
  box(man, ink, 0.82, 0.164, 0.61, 0.07, 0, -0.287, 0);
  box(man, steel, 0.186, 0.119, 0.08, 0.02, 0, -0.28, 0.31);
  box(man, ink, 0.475, 0.302, 0.14, 0.049, 0, 0.153, 0.309);
  box(man, steel, 0.421, 0.243, 0.08, 0.024, 0, 0.16, 0.37);
  box(man, lit(0xff4c23), 0.263, 0.012, 0.012, 0.003, 0, 0.235, 0.416);
  for (let i = 0; i < 4; i++)
    box(
      man,
      i === 3 ? red : ink,
      0.057,
      0.074,
      0.03,
      0.012,
      i * 0.087 - 0.13,
      0.14,
      0.425,
    );
  box(man, suit, 0.81, 1.07, 0.48, 0.096, 0, 0.143, -0.4);
  box(man, ink, 0.66, 0.78, 0.12, 0.049, 0, 0.18, -0.622);
  for (let i = 0; i < 9; i++)
    box(man, steel, 0.5, 0.018, 0.06, 0.007, 0, 0.39 - i * 0.052, -0.67);
  const band = (parent, mat, r, h, y) =>
    mesh(parent, new T.CylinderGeometry(r, r, h, 36), mat, 0, y, 0);
  for (const side of [-1, 1]) {
    const port = group(man, side * 0.31, 0.24, -0.51);
    band(port, steel, 0.187, 0.87, 0);
    band(port, rubber, 0.19, 0.082, 0.31);
    band(port, red, 0.19, 0.047, -0.27);
    oval(port, suit, 0.185, 0.135, 0.185, 0, 0.45, 0);
    line(
      man,
      rubber,
      [
        [side * 0.34, 0.31, -0.58],
        [side * 0.51, 0.54, -0.42],
        [side * 0.42, 0.63, -0.12],
        [side * 0.31, 0.53, 0.06],
      ],
      0.025,
    );
  }
  band(man, steel, 0.362, 0.094, 0.532);
  band(man, rubber, 0.352, 0.056, 0.604);
  // Form pressure-suit folds as one continuous surface around each joint.
  function sleeve(parent, r, h, side) {
    const cloth = new T.CylinderGeometry(r * 0.96, r * 0.8, h, 32, 44);
    const pos = cloth.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i),
        v = 0.5 - y / h;
      const angle = Math.atan2(pos.getX(i), pos.getZ(i));
      const seam = v * 31 + side * 0.87 * Math.sin(angle + v * 8);
      const scale =
        1 +
        Math.sin(v * Math.PI) *
          (0.09 + 0.047 * Math.cos(seam) + 0.028 * Math.sin(seam * 1.9));
      pos.setXYZ(i, pos.getX(i) * scale, y, pos.getZ(i) * scale);
    }
    cloth.computeVertexNormals();
    mesh(parent, cloth, suit, 0, -h * 0.43, 0);
    oval(parent, suit, r * 0.96, r * 0.89, r * 0.93);
    band(parent, rubber, r * 0.83, h * 0.132, -h * 0.937);
    band(parent, steel, r * 0.854, h * 0.024, -h * 0.873);
  }
  const joints = [];
  for (const s of [-1, 1]) {
    // Articulate the shoulders, elbows, hips and knees around local pivots.
    const arm = group(man, s * 0.445, 0.355, 0);
    const forearm = group(arm, 0, -0.52, 0);
    const thigh = group(man, s * 0.208, -0.395, 0);
    const shin = group(thigh, 0, -0.59, 0);
    joints.push({ s, arm, forearm, thigh, shin });
    for (const [part, r, h] of [
      [arm, 0.175, 0.53],
      [forearm, 0.146, 0.48],
      [thigh, 0.206, 0.61],
      [shin, 0.177, 0.61],
    ]) {
      sleeve(part, r, h, s);
    }
    for (const offset of [-0.042, 0.042])
      band(arm, rubber, 0.184, 0.011, -0.163 + offset);
    band(arm, red, 0.187, 0.062, -0.163);
    box(thigh, suit, 0.175, 0.209, 0.078, 0.029, s * 0.053, -0.22, 0.189);
    box(thigh, ink, 0.163, 0.014, 0.037, 0.004, s * 0.053, -0.186, 0.23);
    band(forearm, steel, 0.139, 0.065, -0.42);
    oval(forearm, suit, 0.127, 0.182, 0.122, 0, -0.58, 0.008);
    oval(forearm, suit, 0.064, 0.1, 0.057, -s * 0.092, -0.546, 0.092);
    for (let finger = 0; finger < 4; finger++) {
      oval(
        forearm,
        suit,
        0.032,
        0.093,
        0.053,
        (finger - 1.5) * 0.053,
        -0.692 + 0.016 * Math.abs(finger - 1),
        0.041,
      );
    }
    box(shin, rubber, 0.338, 0.225, 0.51, 0.085, 0, -0.626, 0.096);
    box(shin, suit, 0.35, 0.21, 0.435, 0.09, 0, -0.548, 0.102);
    line(
      man,
      steel,
      [
        [s * 0.263, -0.146, 0.308],
        [s * 0.46, -0.312, 0.28],
        [s * 0.468, -0.36, -0.35],
        [s * 0.32, -0.18, -0.5],
      ],
      0.032,
    );
  }
  return (time, progress, waveAge) => {
    visor.uniforms.sun.value = lighting.sun;
    visor.uniforms.accent.value = lighting.accent;
    const salute =
      T.MathUtils.smoothstep(waveAge, 0, 0.44) *
      (1 - T.MathUtils.smoothstep(waveAge, 1.7, 2.3));
    head.rotation.y = 0.19 * Math.sin(time * 0.36) - 0.27;
    head.rotation.x = -0.22;
    for (const { s, arm, forearm, thigh, shin } of joints) {
      arm.rotation.z = s * (0.87 + 0.24 * Math.sin(time * 0.47 + s));
      arm.rotation.x = s * 0.54 + 0.2;
      forearm.rotation.x = -0.77 - 0.21 * s;
      if (s === 1) {
        arm.rotation.z += salute * 1.14;
        arm.rotation.x -= salute * 0.65;
        forearm.rotation.x += salute * 0.59;
        forearm.rotation.z = salute * (0.96 + 0.39 * Math.sin(time * 10));
      }
      thigh.rotation.x = -0.36 + s * 0.41 + 0.12 * Math.sin(time * 0.55);
      thigh.rotation.z = s * 0.15;
      shin.rotation.x = 0.64 - s * 0.32;
    }
    man.rotation.set(
      -0.19 + 0.1 * Math.sin(time * 0.31),
      -0.23 + (progress - 3.9) * 3.13,
      0.32 * Math.sin(progress * 4),
    );
  };
}
