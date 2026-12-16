import * as T from "three";

// The body tapers into a narrow peduncle and a forked tail. A traveling wave
// bends each fish more strongly toward its tail, with a different phase per fish.
export function shoal(reef, small, clock) {
  const vertices = [],
    indices = [],
    colors = [];
  const profile = [
    [-0.58, 0.014, 0.012],
    [-0.32, 0.043, 0.016],
    [-0.17, 0.039, 0.026],
    [0.06, 0.139, 0.069],
    [0.22, 0.121, 0.06],
    [0.33, 0.069, 0.04],
    [0.41, 0.009, 0.009],
  ];
  for (const [i, [x, h, w]] of profile.entries()) {
    for (let j = 0; j < 12; j++) {
      const a = (j * Math.PI) / 6,
        y = Math.cos(a),
        z = Math.sin(a);
      vertices.push(
        x - (i === 0 ? 0.16 * Math.abs(y) : 0),
        y * (i === 0 ? 0.13 : h),
        w * z,
      );
      const value = i < 2 ? 0.24 : 0.56 - 0.35 * y;
      colors.push(value * 0.58, value * 0.88, value);
      if (i) {
        const k = i * 12 + j,
          n = i * 12 + ((j + 1) % 12);
        indices.push(k - 12, n - 12, k, n - 12, n, k);
      }
    }
  }
  function fin(a, b, c) {
    const k = vertices.length / 3;
    vertices.push(...a, ...b, ...c);
    indices.push(k, k + 1, k + 2);
    for (let j = 0; j < 3; j++) colors.push(0.075, 0.21, 0.22);
  }
  fin([0.16, 0.11, 0], [-0.12, 0.21, 0], [-0.13, 0.05, 0]);
  for (const s of [-1, 1])
    fin([0.18, 0, s * 0.05], [-0.09, -0.1, s * 0.15], [0.03, -0.05, s * 0.06]);
  const geometry = new T.BufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const skin = new T.MeshStandardMaterial({
    side: T.DoubleSide,
    vertexColors: true,
    roughness: 0.36,
    metalness: 0.24,
  });
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.tick = clock;
    shader.vertexShader =
      "uniform float tick;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
      #include <begin_vertex>
      float spread=1.-smoothstep(-.72,.26,position.x);
      transformed.z+=.145*spread*sin(tick*6.+float(gl_InstanceID)*1.9+position.x*6.);
    `,
      );
  };
  const fish = new T.InstancedMesh(geometry, skin, small ? 11 : 23);
  fish.frustumCulled = false;
  reef.add(fish);
  const pose = new T.Object3D();
  return (time) => {
    for (let i = 0; i < fish.count; i++) {
      const far = i % 3 === 0;
      const p = time * (far ? 0.085 : 0.123) + i * 0.129;
      const x = 4.6 * Math.sin(p) + (i % 4) * 0.38 - 0.55;
      const z = -3.1 + 1.16 * Math.cos(p) - 0.41 * (i % 5);
      pose.position.set(
        far ? -x : x,
        0.85 +
          0.21 * (i % 5) +
          0.24 * Math.sin(time * 0.67 + i) +
          0.19 * Math.cos(p),
        z,
      );
      pose.rotation.set(
        0.085 * Math.sin(p),
        Math.atan2(1.16 * Math.sin(p), (far ? -1 : 1) * 4.6 * Math.cos(p)),
        0.07 * Math.cos(time + i),
      );
      pose.scale.setScalar(0.36 + 0.057 * (i % 4));
      pose.updateMatrix();
      fish.setMatrixAt(i, pose.matrix);
    }
    fish.instanceMatrix.needsUpdate = true;
  };
}
