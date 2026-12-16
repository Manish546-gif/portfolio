import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const layout = "1234567890QWERTYUIOPASDFGHJKL←ZXCVBNM .↵";
const cellX = 0.178,
  cellZ = 0.166;
const up = new T.Vector3(0, 1, 0);

function lettering(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return { ctx: canvas.getContext("2d"), map };
}

export function makeKeyboard(computer, display, idle, kit) {
  const { group, box, mesh, ink, steel } = kit;
  const board = group(computer, 0, -0.563, 0.98);
  board.rotation.x = 0.49;
  box(board, steel, 1.95, 0.135, 0.797, 0.049, 0, -0.103, 0);
  box(board, ink, 1.85, 0.054, 0.723, 0.024, 0, -0.034, 0);
  const atlas = lettering(1000, 400);
  const font = atlas.ctx;
  font.fillStyle = "#fff";
  font.font = "bold 56px monospace";
  font.textAlign = "center";
  font.textBaseline = "middle";
  for (let i = 0; i < 40; i++)
    font.fillText(
      layout[i] === " " ? "␣" : layout[i],
      (i % 10) * 100 + 50,
      Math.floor(i / 10) * 100 + 50,
    );
  // Separate rounded caps, one draw call. Sample one atlas cell per key.
  const material = new T.ShaderMaterial({
    uniforms: {
      glyphs: { value: atlas.map },
      pressed: { value: -1 },
      hovered: { value: -1 },
    },
    vertexShader: `varying vec2 glyph;
      varying vec3 n;
      varying float highlight;
      uniform float pressed,hovered;
      void main(){
        float id=float(gl_InstanceID);
        vec2 cell=vec2(mod(id,10.),floor(id/10.));
        glyph=(cell+.5+position.xz/vec2(.16,.15))/vec2(10.,4.);
        glyph.y=1.-glyph.y;
        n=normal;
        highlight=id==pressed?1.:id==hovered?.52:0.;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 glyph;
      varying vec3 n;
      varying float highlight;
      uniform sampler2D glyphs;
      void main(){
        vec3 base=mix(vec3(.033,.091,.084),vec3(.08,.83,.46),highlight);
        float type=texture2D(glyphs,glyph).a*smoothstep(.85,1.,n.y);
        gl_FragColor=vec4(mix(base*(.32+.68*max(n.y,0.)),vec3(.55,1.,.86),type),1.);
      }`,
  });
  const keys = new T.InstancedMesh(
    new RoundedBoxGeometry(0.157, 0.081, 0.145, 2, 0.014),
    material,
    40,
  );
  board.add(keys);
  keys.frustumCulled=false;
  const cap=new T.Object3D();
  const offset = new T.Matrix4();
  function place(i, sink) {
    offset.makeTranslation(
      ((i % 10) - 4.5) * cellX,
      0.028 - sink,
      (Math.floor(i / 10) - 1.5) * cellZ,
    );
    keys.setMatrixAt(i, offset);
    keys.instanceMatrix.needsUpdate = true;
  }
  for (let i = 0; i < 40; i++) place(i, 0);

  const monitor = lettering(768, 512);
  const output = mesh(
    display,
    new T.PlaneGeometry(1.16, 0.814),
    new T.MeshBasicMaterial({ map: monitor.map }),
    0,
    0.01,
    0.067,
  );
  output.visible = false;
  let submitted = false,
    text = "",
    active = -1,
    downAt = -10;
  function print() {
    const c = monitor.ctx;
    c.fillStyle = "#03241c";
    c.fillRect(0, 0, 768, 512);
    c.fillStyle = "#73dfb0";
    c.font = "26px monospace";
    c.fillText("MK / SUBSEA TERMINAL", 38, 62);
    c.fillText("01", 686, 62);
    c.fillRect(38, 89, 692, 2);
    c.fillStyle = "#b6ffdb";
    c.shadowColor = "#4affad";
    c.shadowBlur = 14;
    c.font = "bold 78px monospace";
    c.fillText("> " + text.slice(-14) + "_", 34, 285);
    c.shadowBlur = 0;
    c.font = "24px monospace";
    c.fillText("↵  RUN COMMAND", 40, 464);
    c.fillText("←  ERASE", 580, 464);
    c.fillStyle = "#03241c32";
    for (let y = 0; y < 512; y += 6) c.fillRect(0, y, 768, 2);
    monitor.map.needsUpdate = true;
  }
  // Pick on the board plane. Include the narrow seams so taps between keys still work.
  const ray = new T.Raycaster(),
    point = new T.Vector3(),
    plane = new T.Plane();
  const pointer = new T.Vector2();
  function hit(camera, x, y) {
    pointer.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2);
    ray.setFromCamera(pointer, camera);
    plane.set(up, -0.069).applyMatrix4(board.matrixWorld);
    if (!ray.ray.intersectPlane(plane, point)) return -1;
    board.worldToLocal(point);
    const col = Math.floor(point.x / cellX + 5),
      row = Math.floor(point.z / cellZ + 2);
    return col < 0 || col >= 10 || row < 0 || row >= 4 ? -1 : row * 10 + col;
  }
  function release() {
    if (active !== -1) place(active, 0);
    material.uniforms.pressed.value = active = -1;
  }
  return {
    hit,
    scatter(force,mode){
      for(let i=0;i<40;i++){
        if(!force){place(i,0);continue}
        const falling=mode===3 || mode===6
          const a=i*2.4+(mode===1?force*4:0);
        const distance=force*(mode===1?1.1:falling?.73:2.25);
        cap.position.set(((i%10)-4.5)*cellX+distance*Math.sin(a),
          (falling?Math.sin(force*Math.PI)*(.08+i%5*.042):force*(.8+(i%7)*.24))+.028,(Math.floor(i/10)-1.5)*cellZ+distance*Math.cos(a))
        cap.rotation.set(force*(i%9),force*4,(i%7)*force)
        cap.updateMatrix()
        keys.setMatrixAt(i,cap.matrix)
      }
      keys.instanceMatrix.needsUpdate=true
    },
    hover(index) {
      material.uniforms.hovered.value = index;
    },
    press(input, time, camera, reduced) {
      const i = typeof input === "number" ? input : layout.indexOf(input);
      if (i < 0 || i >= 40) return;
      release();
      const key = layout[i];
      if (submitted) text = "";
      submitted = key === "↵";
      const command = submitted ? text.trim() || "HELP" : null;
      if (key === "←") text = text.slice(0, -1);
      else if (submitted) text = command;
      else text = (text + key).slice(-14);
      idle.forEach((item) => (item.visible = false));
      output.visible = true;
      print();
      if (!reduced) {
        downAt = time;
        active = i;
        material.uniforms.pressed.value = i;
        place(i, 0.045);
      }
      point.set(
        ((i % 10) - 4.5) * cellX,
        0.069,
        (Math.floor(i / 10) - 1.5) * cellZ,
      );
      board.localToWorld(point).project(camera);
      return { x: (point.x + 1) / 2, y: (point.y + 1) / 2, text, command };
    },
    update(time) {
      if (active !== -1 && time - downAt > 0.21) release();
    },
    dispose() {
      atlas.map.dispose();
    },
  };
}
