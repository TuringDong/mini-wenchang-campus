// Keep wear anchored to the building as the viewer moves. Shader inputs are linear RGB.
function exteriorShader(shader) {
  shader.vertexShader = 'varying vec3 facadePosition;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\nfacadePosition = (modelMatrix * vec4(position,1.0)).xyz;'
  );
  shader.fragmentShader = `
    varying vec3 facadePosition;
    float facadeHash(vec2 p) {
      vec3 q = fract(p.xyx * vec3(.1031,.1030,.0973));
      q += dot(q, q.yzx + 33.33);
      return fract((q.x+q.y)*q.z);
    }
    float facadeNoise(vec2 p) {
      vec2 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(facadeHash(i),facadeHash(i+vec2(1,0)),f.x),
                 mix(facadeHash(i+vec2(0,1)),facadeHash(i+vec2(1,1)),f.x),f.y);
    }
  ` + shader.fragmentShader.replace('#include <color_fragment>', `
    #include <color_fragment>
    #if defined(USE_MAP) && defined(USE_COLOR)
      // Fade mortar lines when a single pixel covers a substantial part of a tile.
      vec2 span = fwidth(vMapUv);
      float fade = smoothstep(.16,.55,max(span.x,span.y));
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse*vColor.rgb*.982, fade);
    #endif
    vec3 p = facadePosition;
    #ifdef FACADE_GLASS
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.23,.26,.29),.16*smoothstep(28.,115.,length(vViewPosition)));
    #else
    float distanceFade = smoothstep(28.,115.,length(vViewPosition));
    vec2 wall = vec2(p.x + .67*p.z,p.y);
    float luma = dot(diffuseColor.rgb, vec3(.2126,.7152,.0722));
    float brick = smoothstep(.015,.16,diffuseColor.r-diffuseColor.b);
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(luma),.075+.17*brick);
    float streak = facadeNoise(wall*vec2(3.6,.42));
    float mottle = facadeNoise(wall*.84);
    float base = 1.-smoothstep(.2,2.3,p.y-1.44);
    float wear = (.105*(mottle-.5)+.064*(streak-.5)-base*(.045+.105*mottle));
    diffuseColor.rgb *= 1.+wear*(1.-distanceFade);
    // Compress bright rails and dark recesses together at long viewing distances.
    diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.32,.33,.34),.22*distanceFade);
    #endif
  `);
}

export function finishExterior(object) {
  const m = object.material;
  if (!m || (!m.isMeshLambertMaterial && !m.isMeshStandardMaterial) ||
      m.transparent || (m.map && !m.map.isDataTexture)) return;
  if (m.userData._isWindowGlass) m.defines = { ...m.defines, FACADE_GLASS: 1 };
  m.onBeforeCompile = exteriorShader;
  m.customProgramCacheKey = () => 'wenchang-exterior-v1';
}
