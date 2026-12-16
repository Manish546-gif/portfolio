import * as T from "three";
import waterNormals from "../assets/waternormals.jpg";
import cliffColor from "../assets/rock_face-Diffuse.jpg";
import cliffNormals from "../assets/rock_face-nor_gl.jpg";
import shoreColor from "../assets/coast_sand_01-Diffuse.jpg";
import shoreNormals from "../assets/coast_sand_01-nor_gl.jpg";

// Keep texture handles stable while decoding. The loader can prepare shader programs in parallel.
export function surfaceMaps(renderer) {
  const loader = new T.TextureLoader();
  const pending = [];
  function load(url, color, repeat) {
    let texture;
    pending.push(
      new Promise((resolve) => {
        texture = loader.load(
          url,
          () => resolve(texture),
          undefined,
          () => resolve(null),
        );
      }),
    );
    if (color) texture.colorSpace = T.SRGBColorSpace;
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.set(repeat, repeat);
    texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
    return texture;
  }
  const swell = load(waterNormals, false, 1);
  const cliff = load(cliffColor, true, 1);
  const normal = load(cliffNormals, false, 1);
  const sand = load(shoreColor, true, 4);
  const sandNormal = load(shoreNormals, false, 4);
  return {
    swell,
    cliff,
    normal,
    sand,
    sandNormal,
    ready: Promise.all(pending),
    material(ground = false) {
      return new T.MeshStandardMaterial({
        map: ground ? sand : cliff,
        normalMap: ground ? sandNormal : normal,
        normalScale: new T.Vector2(0.86, 0.86),
        roughness: 0.84,
        metalness: 0.025,
      });
    },
  };
}
