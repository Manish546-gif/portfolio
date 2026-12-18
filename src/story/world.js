import {fracture} from './fracture.js'
import { shoal } from "./shoal.js";
import * as T from "three";
import { workshop, terminal, explorer } from "./models.js";
import { projects } from "./projects.js";

const ease = T.MathUtils.smoothstep;

function island(root, kit, rock, small, underwater) {
  const { mesh, maps, random } = kit;
  const floor = maps.material(true);
  floor.color.setHex(underwater ? 0x719d8d : 0xcaa18c);
  const terrain = new T.PlaneGeometry(17, 12, 76, 55);
  terrain.rotateX(-Math.PI / 2);
  const vertices = terrain.attributes.position;
  function elevation(x, z) {
    return (
      -0.85 -
      0.06 * (x * x + z * z) +
      0.09 * Math.sin(x * 3) * Math.sin(z * 3.7) +
      0.055 * Math.cos(x * 5 + z)
    );
  }
  for (let i = 0; i < vertices.count; i++) {
    vertices.setY(
      i,
      elevation(vertices.getX(i), vertices.getZ(i)) + 0.036 * random(),
    );
  }
  terrain.computeVertexNormals();
  const shading = [];
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      z = vertices.getZ(i);
    // Broad penumbra and a tighter contact shadow beneath the equipment and arch.
    const contact = underwater
      ? Math.min(
          Math.hypot((x + 0.63) * 0.67, z + 0.16),
          Math.hypot(x - 1.25, z + 0.24),
        )
      : Math.hypot(Math.abs(x - 0.25) - 0.81, z);
    const ao =
      (0.23 + 0.71 * ease(contact, 0.18, 1.3)) *
      (0.63 + 0.37 * ease(contact, 0, 0.46));
    const fade = (1 - ease(z, 1.2, 4.8)) * (1 - ease(Math.abs(x), 3, 7));
    const shade = ao * fade * (0.71 + 0.29 * random());
    shading.push(shade, shade, shade);
  }
  terrain.setAttribute("color", new T.Float32BufferAttribute(shading, 3));
  floor.vertexColors = true;
  if (underwater) {
    // Project moving caustics into the sand in object space so they stay on the reef.
    floor.onBeforeCompile = (shader) => {
      shader.uniforms.clock = kit.clock;
      shader.vertexShader =
        "varying vec2 bed;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nbed=position.xz;",
        );
      shader.fragmentShader =
        "uniform float clock; varying vec2 bed;\n" +
        shader.fragmentShader.replace(
          "#include <color_fragment>",
          `#include <color_fragment>
        vec2 q=bed*5.;
        q+=.83*sin(q.yx*1.17+clock*.7)+.37*cos(q*.62-clock*.9);
        float caustic=abs(sin(q.x+.52*clock)+cos(q.y-clock*.27)+.32*sin(q.y+q.x));
        diffuseColor.rgb*=.88+vec3(.36,.86,.78)*exp(-caustic*7.);`,
        );
    };
  }
  mesh(root, terrain, floor);
  const gravel = new T.InstancedMesh(rock, maps.material(), small ? 230 : 610);
  const obj = new T.Object3D();
  for (let i = 0; i < gravel.count; i++) {
    const x = (random() - 0.5) * 10,
      z = (random() - 0.57) * 6;
    const r = 0.016 + random() ** 5 * (Math.abs(x) < 1.45 ? 0.115 : 0.39);
    obj.position.set(x, elevation(x, z), z);
    obj.rotation.set(random(), random() * 4, random());
    obj.scale.set(r * 1.21, r * (0.36 + 0.42 * Math.sin(i) ** 2), r * 0.88);
    obj.updateMatrix();
    gravel.setMatrixAt(i, obj.matrix);
  }
  root.add(gravel);
  // Taper each curved blade to a point and light both sides.
  const blade = new T.BufferGeometry();
  blade.setAttribute(
    "position",
    new T.Float32BufferAttribute(
      [
        -0.018, 0, 0, 0.018, 0, 0, -0.01, 0.55, 0.06, 0.01, 0.55, 0.06, 0, 1,
        0.26,
      ],
      3,
    ),
  );
  blade.setIndex([0, 1, 2, 1, 3, 2, 2, 3, 4]);
  blade.computeVertexNormals();
  const kelp = new T.MeshStandardMaterial({
    color: 0xffffff,
    side: T.DoubleSide,
    roughness: 0.58,
  });
  const grass = new T.InstancedMesh(blade, kelp, small ? 1700 : 4800);
  const color = new T.Color();
  for (let i = 0; i < grass.count; i++) {
    const a = random() * Math.PI * 2,
      r = 0.91 + random() ** 1.7 * 3.25;
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r * 0.66;
    const length =
      (0.2 + 0.74 * random() ** 2) * (0.77 + 0.23 * Math.sin(x * 4 + z * 6));
    obj.position.set(x, elevation(x, z), z);
    obj.rotation.set(random() * 0.35, random() * 6, 0.16 * Math.sin(x * 4));
    const clearKeys = underwater && x > -1.82 && x < 0.86 && z > 0.18;
    obj.scale.set(0.36 + random() * 0.44, clearKeys ? 0.028 : length, length);
    obj.updateMatrix();
    grass.setMatrixAt(i, obj.matrix);
    grass.setColorAt(
      i,
      color.setHSL(
        underwater ? 0.35 + random() * 0.08 : 0.035 + random() * 0.06,
        0.52,
        0.12 + random() * 0.23,
      ),
    );
  }
  root.add(grass);
  return grass;
}

export function buildWorld(small, rock, maps, lighting, showStones = true) {
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(46, 1, 0.035, 85);
  const kit = workshop();
  kit.maps = maps;
  kit.clock = { value: 0 };
  const {
    group,
    put,
    box,
    mesh,
    lit,
    surface,
    glow,
    filament,
    random,
    ink,
    steel,
    neon,
  } = kit;
  const reef = group(scene),
    gate = group(scene),
    work = group(scene),
    ascent = group(scene);
  const swim = shoal(reef, small, kit.clock);
  const haze = new T.FogExp2(0x09424b, 0.075);
  scene.fog = haze;
  const grass = island(reef, kit, rock, small, true);
  const { globe, keyboard, computer } = terminal(reef, kit);
  const pillar = group(reef, 1.1, -0.1, -0.16);
  pillar.rotation.set(0.18, 0.32, -0.78);
  const sandstone = maps.material();
  sandstone.color.setHex(0xbcd5cb);
  mesh(pillar, new T.CylinderGeometry(0.406, 0.47, 1.65, 32), sandstone);
  for (let i = 0; i < 6; i++) {
    mesh(
      pillar,
      new T.CylinderGeometry(0.49, 0.49, 0.058, 48),
      sandstone,
      0,
      0.78 - i * 0.097,
      0,
    );
  }
  for (let i = 0; i < 16; i++) {
    const theta = (i * Math.PI) / 8;
    mesh(
      pillar,
      new T.CylinderGeometry(0.045, 0.05, 1.19, 8),
      sandstone,
      0.435 * Math.cos(theta),
      -0.25,
      0.435 * Math.sin(theta),
    );
  }
  box(pillar, sandstone, 1.07, 0.143, 1.07, 0.039, 0, 0.873, 0);
  filament(
    reef,
    [
      [-3, 10, -1],
      [-1.94, 1.4, 0],
      [-1.78, 0.01, 1.13],
      [-1.24, -0.81, 1.87],
      [0.58, -0.78, 2.05],
      [2.71, 0.16, 1.35],
      [4, 2, -1],
      [6, 11, 0],
    ],
    0.008,
  );
  const crtLight = put(
    reef,
    new T.PointLight(0x5affaa, 3, 3),
    -0.61,
    0.12,
    0.84,
  );
  const fragments=fracture(reef,computer,pillar,keyboard,rock,small);
  const grassTop = island(gate, kit, rock, small, false);
  const arch = group(gate, 0.25, 0.32, 0);
  arch.rotation.set(-0.09, -0.31, -0.11);
  const bronze = surface(0x654038, 0.31, 0.72, 0.022);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      box(
        arch,
        steel,
        0.093,
        0.013,
        0.022,
        0.005,
        side * 0.81,
        0.88 - i * 0.44,
        0.15,
      );
    }
    box(arch, bronze, 0.162, 2.54, 0.29, 0.024, side * 0.814, 0, 0);
    box(arch, bronze, 1.78, 0.162, 0.29, 0.024, 0, side * 1.223, 0);
    box(arch, neon, 0.009, 2.31, 0.011, 0.003, side * 0.732, 0, 0.086);
    box(arch, steel, 0.036, 2.52, 0.022, 0.004, side * 0.861, 0, 0.144);
  }
  filament(
    gate,
    [
      [-16, -0.3, 3.5],
      [-1.58, -0.58, 2.32],
      [-0.52, -0.14, 0.71],
      [0.45, 0.05, -0.3],
      [2, 0.09, -1],
      [4, 0.9, 1],
      [16, 4, 2],
    ],
    0.011,
  );
  const gateLight = put(
    gate,
    new T.PointLight(0xff501a, 12, 5),
    0.21,
    -0.29,
    0.38,
  );
  const gateGlow = glow(gate, 0xff5008, 3, 0.87, 0.18, -0.39, 0.47);
  glow(gate, 0xffcc84, 1.22, 0.94, 0.18, -0.44, 0.54);

  const panels = projects.map((project, i) => {
    const display = group(work);
    box(display, steel, 3.85, 2.02, 0.13, 0.055);
    box(display, ink, 3.817, 1.992, 0.079, 0.032, 0, 0, 0.046);
    const image = mesh(
      display,
      new T.PlaneGeometry(3.72, 1.89),
      lit(0x100e11),
      0,
      0,
      0.093,
    );
    box(display, neon, 0.04, 0.009, 0.007, 0.002, 1.7, -0.977, 0.089);
    display.position.set(i % 2 ? 1 : -1, 0, -i * 5);
    return { display, image, project };
  });
  const stones = new T.InstancedMesh(rock, maps.material(), small ? 95 : 280);
  const obj = new T.Object3D();
  for (let i = 0; i < stones.count; i++) {
    const a = random() * Math.PI * 2,
      r = 2.65 + random() * 6;
    obj.position.set(
      r * Math.sin(a),
      r * Math.cos(a) * 0.75,
      random() * 19 - 14,
    );
    obj.rotation.set(random(), random() * 3, random() * 6);
    obj.scale.setScalar(0.025 + 0.34 * random() ** 3);
    obj.updateMatrix();
    stones.setMatrixAt(i, obj.matrix);
  }
  stones.visible = showStones;
  work.add(stones);
  filament(
    work,
    [
      [-5, 15, 1],
      [2.3, 0.3, -0.8],
      [1, -1.5, -1],
      [-2.6, 0.8, -3.8],
      [-1.8, 1, -6.5],
      [2, 0.21, -8],
      [2.7, -1, -11],
      [0.3, 4, -13],
      [1, 25, -11],
    ],
    0.012,
  );
  const animateSuit = explorer(ascent, kit, lighting);
  const bars = group(ascent);
  for (let i = 0; i < 29; i++) {
    const a = random() * 6.28,
      r = 2.5 + random() * 5;
    const x = Math.sin(a) * r,
      z = Math.cos(a) * r - 3;
    const y = 9 + random() * 9;
    box(bars, ink, 0.13, 9, 0.13, 0.015, x, y, z);
    box(bars, neon, 0.074, 1.5, 0.074, 0.009, x, y - 4.1, z + 0.057);
    glow(
      bars,
      0xff2108,
      1.55,
      0.53,
      x,
      y - 4.8,
      z + 0.1,
    ).material.userData.filament = true;
  }
  filament(
    ascent,
    [
      [-3, -3, -2],
      [0.6, -1.14, 0.57],
      [1.4, 0.2, -0.25],
      [0.43, 1.47, -0.71],
      [-0.41, 3, 0.14],
      [0.34, 5, -0.68],
      [0, 10, 0],
    ],
    0.009,
  );
  const threadMaterials = new Set();
  scene.traverse((item) => {
    if (item.material?.userData.filament) threadMaterials.add(item.material);
  });
  const light = put(scene, new T.DirectionalLight(0xfff4e2, 2.6), -3, 6, 4);
  const rim = put(scene, new T.DirectionalLight(0xff401b, 4), 4, 1, -4);
  const fill = put(scene, new T.HemisphereLight(0xb6d5ff, 0x46302a, 1.16));
  const glowLight = put(scene, new T.PointLight(0xff360a, 9, 6), 1, 0, 2);
  const ray = new T.Raycaster();
  const suit = ascent.getObjectByName("explorer");
  let waveAt = -10;
  let disposed = false;
  const aim = new T.Vector3();
  const loader = new T.TextureLoader();
  const white = new T.Color(0xffffff);
  return {
    wave(cursor, time) {
      ray.setFromCamera(cursor, camera);
      if (ray.intersectObject(suit, true).some((hit) => hit.object.isMesh))
        waveAt = time;
    },
    restore:fragments.restore,
    hit: (x, y) => keyboard.hit(camera, x, y),
    hover: keyboard.hover,
    press: (key, time, reduced) => keyboard.press(key, time, camera, reduced),
    async prepare(renderer) {
      // Compile all shots before the viewer encounters them. Upload each texture once.
      const screens = panels.map(async (panel) => {
        const image = await loader.loadAsync(panel.project.image);
        if (disposed) return image.dispose();
        image.colorSpace = T.SRGBColorSpace;
        image.anisotropy = Math.min(
          8,
          renderer.capabilities.getMaxAnisotropy(),
        );
        panel.image.material.color.setHex(0xffffff);
        panel.image.material.map = image;
        panel.image.material.needsUpdate = true;
        renderer.initTexture(image);
      });
      await Promise.allSettled(screens);
      if (!disposed) await renderer.compileAsync(scene, camera);
    },
    render(renderer, time, t, width, height, age, bass, burst, fx) {
      kit.clock.value = time;
      if (t < 0.61 || t > 4.91) return;
      const portrait = width < height;
      const narrow = Math.max(1, height / width);
      const crossing = Math.max(
        ...[1.59, 2.49, 3.61, 4.91].map(
          (c) => 1 - ease(Math.abs(t - c), 0, 0.27),
        ),
      );
      camera.aspect = width / height;
      camera.fov = (portrait ? 61 : 46) + crossing * 5 + burst * 8;
      const compactSuit = portrait
        ? ease(t, 3.61, 3.84) * (1 - ease(t, 4.12, 4.8))
        : 0;
      camera.setViewOffset(
        width,
        height,
        0,
        height * (portrait ? 0.152 + 0.059 * compactSuit : 0.042),
        width,
        height,
      );
      const distance = portrait ? Math.max(1, narrow * 0.78) : 1;
      reef.visible = t < 1.62;
      gate.visible = t >= 1.62 && t < 2.49;
      work.visible = t >= 2.49 && t < 3.61;
      ascent.visible = t >= 3.61;
      const sea = ease(t, 0.69, 0.97) * (1 - ease(t, 1.26, 1.58));
      const land = ease(t, 1.61, 1.87);
      const fly = ease(t, 2.46, 2.72);
      const lift = ease(t, 3.53, 3.83);
      const depart = ease(t, 4.12, 4.91);
      const { sun, sky, accent, water, shaft } = lighting;
      haze.color
        .fromArray(reef.visible ? water : sky)
        .convertSRGBToLinear()
        .multiplyScalar(0.45);
      haze.density = reef.visible ? 0.068 : gate.visible ? 0.026 : 0;
      const daylight = ease(sun[1], -0.1, 0.37);
      light.position.set(sun[0] * 10, 3.5 + Math.abs(sun[1]) * 3, 4);
      light.color.fromArray(reef.visible ? water : sky).lerp(white, 0.53);
      light.intensity = 1.75 + daylight * 1.32;
      rim.intensity = 3.3 + daylight * 0.75 + bass * 1.3 + burst * 2;
      crtLight.intensity = 2.65 + bass * 1.35;
      gateLight.intensity = 11 + bass * 4;
      rim.color.fromArray(reef.visible ? water : accent);
      fill.intensity = (reef.visible ? 0.62 : 0.89) + daylight * 0.46;
      gateLight.color.fromArray(accent).convertSRGBToLinear();
      gateGlow.material.color.copy(gateLight.color);
      glowLight.color.fromArray(accent);
      glowLight.intensity = reef.visible ? 0 : 5 + bass * 3;
      neon.color.fromArray(accent).lerp(white, 0.71);
      for (const material of threadMaterials)
        material.color
          .fromArray(accent)
          .convertSRGBToLinear()
          .multiplyScalar(1 + bass * 0.63 + burst);
      if (reef.visible) {
        const noon = Math.max(0, sun[1]);
        light.position.set(sun[0]*16, 1.7+6*noon, 2.6);
        light.color.fromArray(shaft);
        light.intensity = .58 + daylight*1.12 + noon*1.88;
        rim.position.set(-sun[0]*12, 2, -3);
        rim.color.fromArray(water).lerp(light.color, .35);
        rim.intensity = 1.35 + daylight*2.3 + bass;
        fill.color.fromArray(water);
        fill.groundColor.fromArray(water).multiplyScalar(.34);
        fill.intensity = .38 + daylight*.83;
        crtLight.intensity = 1.6 + daylight + bass;
        haze.density = .097 - noon*.033;
      } else {
        rim.position.set(4,1,-4);
        fill.color.setHex(0xb6d5ff);
        fill.groundColor.setHex(0x46302a);
      }
      glowLight.position.set(1, 0, 2);

      if (reef.visible) {
        swim(time+(fx?.mode===1?fx.phase*15:0));
        reef.position.y = -3.9 * (1 - sea);
        const pan = ease(t, 0.78, 1.46);
        camera.position.set(
          1.5 - 3.7 * pan,
          1.4 - 1.07 * sea + 1.4 * (1 - sea),
          distance *
            (7.85 - 4.96 * pan) *
            (1 - 0.19 * ease(narrow, 1.2, 2.25) * sea),
        );
        aim.set(-0.76 * pan, -0.12, 0);
        grass.rotation.y = 0.016 * Math.sin(time * 0.54);
        globe.rotation.y = time * 0.39;
        keyboard.update(time);
      }
      if (gate.visible) {
        gate.position.y = -4.7 * (1 - land);
        if (t >= 1.62) {
          const pass = ease(t, 1.67, 2.58);
          camera.position.set(
            -1.7 + 2.04 * pass,
            0.17 + 0.32 * pass,
            distance * (9.25 - 8.32 * pass),
          );
          aim.set(0.09 + 0.24 * pass, 0.29, -0.4 - 3 * pass);
          grassTop.rotation.y = 0.017 * Math.sin(time * 0.45);
        }
      }
      if (t >= 2.49 && t < 3.61) {
        const raw = (t - 2.718) / 0.282;
        // Slow near each screen, leaving enough travel for the next one to enter.
        const shot = T.MathUtils.clamp(
          raw - 0.105 * Math.sin(2 * Math.PI * raw),
          -0.13,
          2.13,
        );
        const z = -(shot * 5);
        camera.position.set(0, 0.18 * Math.sin(shot * 3), z + 5.58 * distance);
        aim.set(0, 0, z);
        work.position.y = -10 * (1 - fly) - 11 * ease(t, 3.31, 3.61);
        stones.rotation.z = 0.1 * time + t * 1.13;
        glowLight.position.set(1, 0, z + 1);
        panels.forEach(({ display }, i) => {
          const delta = i - shot;
          display.position.x = delta * (3.93 + 4.2 * Math.abs(delta) ** 2);
          display.rotation.set(
            -0.026 + delta * 0.048,
            0.095 * Math.cos(i * 3) - delta * 0.36,
            0.017 * Math.sin(i + time * 0.21),
          );
          display.visible = Math.abs(delta) < 1.62;
        });
      }
      if (ascent.visible) {
        ascent.position.y = -12 * (1 - lift);
        animateSuit(time, t, time - waveAt);
        if (t >= 3.61) {
          const y = 8 * depart;
          camera.position.set(
            -0.83 + 0.69 * lift,
            y + 0.04,
            distance *
              (7.84 -
                lift * (portrait ? 2.07 : 2.68) +
                depart * 2.5 +
                0.7 * compactSuit),
          );
          aim.set(portrait ? 0 : -0.76 * lift * (1 - depart), y, -0.19);
          bars.position.y = 10 * ease(t, 4.59, 4.91);
          glowLight.position.set(0.95, y, 1.4);
          ascent.position.y -= 11 * ease(t, 4.68, 4.91);
        }
      }
      if (reef.visible && age < 0.55) {
        const strength = 0.068 * Math.exp(-age * 8);
        camera.position.x += strength * Math.sin(age * 65);
        camera.position.y += strength * Math.cos(age * 46);
        aim.x -= strength * 0.44 * Math.sin(age * 65);
      }
      // Damp heave below the surface, keeping the keyboard steady at its landing pose.
      const swell = reef.visible
        ? 0.075 * (1 - sea)
        : gate.visible
          ? 0.036
          : 0.012;
      camera.position.y += swell * Math.sin(time * 0.92 + t * 3);
      camera.position.x += swell * 0.55 * Math.cos(time * 0.76 + t);
      if(reef.visible)fragments.pose(fx,camera,bass)
      camera.lookAt(aim);
      camera.rotateZ(
        0.018 * Math.sin(t * 6.7) +
          crossing * 0.054 * Math.sin(t * 9) +
          swell * 0.17 * Math.sin(time * 0.63),
      );
      renderer.render(scene, camera);
    },
    dispose() {
      disposed = true;
      keyboard.dispose();
      const resources = new Set();
      scene.traverse((object) => {
        if (object.geometry) resources.add(object.geometry);
        if (object.material) {
          resources.add(object.material);
          if (object.material.map) resources.add(object.material.map);
          if (object.material.normalMap)
            resources.add(object.material.normalMap);
          if (object.material.bumpMap) resources.add(object.material.bumpMap);
        }
        if (object.isInstancedMesh) object.dispose();
      });
      resources.forEach((resource) => resource.dispose());
    },
  };
}
