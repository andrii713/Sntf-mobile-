// Скутер курьера: модель Modern Commuter Scooter (прислана автором игры), перекрашена в чёрный с жёлтым прямо в материале
import * as T from './lib/three.js';

export function paint(model) {
  const e = document.createElement('canvas'); e.width = 512; e.height = 200; const c = e.getContext('2d');
  c.font = 'italic 900 150px Inter,Roboto,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.fillText('Glovo', 250, 96);
  const word = new T.CanvasTexture(e);
  model.traverse((o) => {
    if (!o.isMesh) return; o.castShadow = true;
    o.material.onBeforeCompile = (s) => {
      s.uniforms.word = { value: word };
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vN = normal;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP; varying vec3 vN; uniform sampler2D word; float body = 0.0;
        float letters(vec2 uv) { return (uv.x > 0.0 && uv.x < 1.0 && uv.y > 0.0 && uv.y < 1.0) ? texture2D(word, uv).a : 0.0; }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
        {
          float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), shade = clamp(0.55 + lum, 0.7, 1.1);
          vec3 yellow = vec3(1.0, 0.54, 0.015), black = vec3(0.008, 0.008, 0.01);
          float front = length(vP.zy - vec2(0.71, -0.48)), rear = length(vP.zy - vec2(-0.65, -0.48)), wheel = min(front, rear);
          if (wheel < 0.17 && lum > 0.12 && abs(vP.x) < 0.14) diffuseColor.rgb = yellow * shade;
          else if (lum > 0.12 && wheel > 0.25 && vP.y < 0.62 && !(vP.z > 0.3 && length(vP.xy - vec2(0.0, 0.45)) < 0.08)) {
            body = 1.0;
            bool cowl = vP.z < -0.04 && vP.y > -0.27 && vP.y < 0.14;
            bool shield = vP.z > 0.3 && vP.y > -0.1 && vP.y < 0.34 && abs(vP.x) < 0.11;
            bool fender = vP.z > 0.45 && vP.y < -0.08 && vP.y > -0.3 && abs(vP.x) < 0.14;
            diffuseColor.rgb = (cowl || shield || fender ? yellow : black) * shade;
            if (cowl && abs(vN.x) > 0.4) diffuseColor.rgb = mix(diffuseColor.rgb, black, letters(vec2((vP.x > 0.0 ? -0.47 - vP.z : vP.z + 0.47) / 0.56 + 0.5, (vP.y + 0.07) / 0.22 + 0.5)));
            if (shield && vN.z > 0.3) diffuseColor.rgb = mix(diffuseColor.rgb, black, letters(vec2(vP.x / 0.21 + 0.5, (vP.y - 0.2) / 0.085 + 0.5)));
          }
        }`)
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (body > 0.5) { metalnessFactor = 0.15; roughnessFactor = 0.42; }');
    };
  });
  return model;
}
