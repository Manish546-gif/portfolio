import * as T from "three";

// Composite the perspective pass over the persistent, full-resolution water and sky.
// A narrow defocus at the edge of the lens softens close objects, never the HTML.
export function lens(small) {
  const target = new T.WebGLRenderTarget(1, 1, { samples: small ? 0 : 4 });
  const view = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  let pressedAt = -10;
  const uniforms = {
    age: { value: 10 },
    origin: { value: new T.Vector2() },
    aspect: { value: 1 },
    image: { value: target.texture },
    pixel: { value: new T.Vector2() },
    amount: { value: 0 },
  };
  const quad = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 coord;
      void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `varying vec2 coord;
      uniform sampler2D image;
      uniform vec2 pixel;
      uniform float amount, age, aspect;
      uniform vec2 origin;
      void main(){
        vec2 d=coord-.5;
        float edge=smoothstep(.34,.78,length(d));
        vec2 offset=pixel*(.32+edge*.72+3.*(1.-amount));
        vec2 uv=coord+d*dot(d,d)*.095*(1.-amount);
        float pulse=0.;
        if(age<.91){
          vec2 radial=(uv-origin)*vec2(aspect,1.);
          float distanceFromWave=length(radial)-age*.76;
          pulse=exp(-abs(distanceFromWave)*67.)*(1.-smoothstep(.1,.91,age));
          uv+=pulse*sin(distanceFromWave*100.)*(uv-origin)*.082;
        }
        vec4 base=texture2D(image,uv);
        vec4 light=texture2D(image,uv+offset)+texture2D(image,uv-offset)
          +texture2D(image,uv+vec2(offset.x,-offset.y))+texture2D(image,uv+vec2(-offset.x,offset.y));
        vec4 c=mix(base,light*.25,.09+edge*.36);
        c+=vec4(.084,.54,.38,.66)*pulse;
        if(c.a<.002) discard;
        c.rgb/=max(.04,c.a);
        c.rgb+=max(vec3(0.),light.rgb*.25-.42)*.16;
        c.rgb*=1.-.54*edge;
        float grain=fract(sin(dot(gl_FragCoord.xy,vec2(21.391,73.17)))*41923.);
        gl_FragColor=vec4(c.rgb,c.a*amount);
        gl_FragColor= sRGBTransferOETF(gl_FragColor);
        gl_FragColor.rgb+=(grain-.5)*.017;
      }`,
    }),
  );
  view.add(quad);
  const smooth = T.MathUtils.smoothstep;
  const envelope = (t, a, b, c, d) => smooth(t, a, b) * (1 - smooth(t, c, d));
  return {
    ripple(x, y, time) {
      uniforms.origin.value.set(x, y);
      pressedAt = time;
    },
    draw(renderer, world, time, t, width, height, bass, burst, fx) {
      if (t < 0.7 || t > 1.56 || time < pressedAt) pressedAt = -10;
      const age = time - pressedAt;
      uniforms.age.value = age;
      uniforms.aspect.value = width / height;
      const fade =
        envelope(t, 0.7, 0.925, 1.38, 1.56) +
        envelope(t, 1.62, 1.91, 2.36, 2.49) +
        envelope(t, 2.49, 2.69, 3.37, 3.61) +
        envelope(t, 3.61, 3.81, 4.69, 4.91);
      if (!fade) return;
      const scale = Math.min(
        renderer.getPixelRatio(),
        (small ? 1400 : 2260) / Math.max(width, height),
      );
      const w = Math.ceil(width * scale),
        h = Math.ceil(height * scale);
      if (w !== target.width || h !== target.height) target.setSize(w, h);
      uniforms.pixel.value.set(1 / target.width, 1 / target.height);
      uniforms.amount.value = fade;
      const previous=renderer.getRenderTarget();
      renderer.setRenderTarget(target);
      renderer.clear();
      world.render(renderer, time, t, width, height, age, bass, burst, fx);
      renderer.setRenderTarget(previous);
      renderer.render(view, camera);
    },
    dispose() {
      target.dispose();
      quad.geometry.dispose();
      quad.material.dispose();
    },
  };
}
