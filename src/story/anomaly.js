import * as T from "three";
import comet from "./comet.glsl?raw";
import shader from "./anomaly.frag?raw";

// Capture the complete ocean and perspective passes only while a command runs.
export function anomaly(small, theme) {
  const target=new T.WebGLRenderTarget(1,1);
  const view=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,2);
  const uniforms={
    cometAccent:theme.accent, cometSky:theme.sky, cometWater:theme.water, cometDepth:theme.depthMix,
    launchOrigin:{value:new T.Vector2(.97,.08)},
    frameImage:{value:target.texture}, aspect:{value:1}, phase:{value:0},
    mode:{value:0}, power:{value:0}, bass:{value:0}, seconds:{value:0}
  };
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,fragmentShader:shader.replace("// COMET",comet),depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 uv0;
    void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}`
  }));
  view.add(quad);
  return {
    begin(renderer,fx,bass){
      const {width,height}=renderer.domElement;
      const scale=Math.min(1,(small?1120:1920)/Math.max(width,height));
      target.setSize(Math.ceil(width*scale),Math.ceil(height*scale));
      uniforms.aspect.value=width/height;
      if(fx.origin)uniforms.launchOrigin.value.fromArray(fx.origin);
      uniforms.bass.value=bass;
      for(const key of ['mode','phase','power','seconds'])uniforms[key].value=fx[key];
      renderer.setRenderTarget(target);
    },
    end(renderer){
      renderer.setRenderTarget(null);
      renderer.render(view,camera);
    },
    dispose(){target.dispose();quad.geometry.dispose();quad.material.dispose()}
  };
}
