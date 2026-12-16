import { packFacade } from './facade.js';
import { shadeOverhangs } from './overhang.js';

// Linear RGB, anchored in world space so wear stays fixed while walking.
function exteriorShader(shader) {
  const varyings = `
    varying vec3 facadePosition;
    #ifdef STAND_REAR
      varying vec3 standLocal;
    #endif
  `;
  shader.vertexShader = varyings + shader.vertexShader.replace(
    '#include <begin_vertex>',
    `#include <begin_vertex>
    facadePosition = (modelMatrix * vec4(position,1.0)).xyz;
    #ifdef STAND_REAR
      standLocal = position;
    #endif`
  );
  shader.fragmentShader = varyings + `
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
      // Suppress grout before it becomes subpixel. Constant UVs are trim.
      vec2 span = fwidth(vMapUv);
      float footprint = max(span.x,span.y);
      float fade = smoothstep(.075,.32,footprint);
      float tile = step(.00001,footprint)*(1.-fade);
      float kiln = facadeHash(floor(vMapUv))-.5;
      diffuseColor.rgb = mix(diffuseColor.rgb, diffuse*vColor.rgb*.982, fade);
      diffuseColor.rgb *= 1.+tile*.062*kiln;
    #endif
    vec3 p = facadePosition;
    float distanceFade = smoothstep(24.,115.,length(vViewPosition));
    #ifdef FACADE_GLASS
      float sky = smoothstep(1.,19.,p.y);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.23,.27,.30),.06*sky+.29*distanceFade);
    #else
      float luma = dot(diffuseColor.rgb, vec3(.2126,.7152,.0722));
      float brick = smoothstep(.015,.16,diffuseColor.r-diffuseColor.b);
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(luma),.085+.225*brick);
      // Independent horizontal projections for rain streaks and mottling.
      vec2 wall = vec2(p.x+.67*p.z,p.y);
      float stain = facadeNoise(vec2(p.z-.67*p.x,p.y)*vec2(2.3,.29));
      float mottle = facadeNoise(wall*.84);
      float grade = 1.44*clamp((47.-p.z)/10.,0.,1.);
      float base = 1.-smoothstep(.05,.95+.85*stain,p.y-grade);
      float wear = .16*(mottle-.5)+.115*(stain-.5)-base*(.09+.15*mottle);
      diffuseColor.rgb *= 1.+wear*(1.-distanceFade);
      #ifdef STAND_REAR
        // Six recessed bays behind the stand, shaded by the head beam and piers.
        vec3 q = standLocal;
        float reveal = (1.-smoothstep(.01,.13,abs(q.z+4.))) *
                       (1.-step(11.22,abs(q.x))) * step(2.88,q.y)*step(q.y,7.55);
        float pier = abs(mod(q.x+1.87,3.74)-1.87);
        float shade = .42*exp(-2.5*max(0.,7.55-q.y))+.25*exp(-4.*max(0.,pier-.16));
        diffuseColor.rgb *= 1.-reveal*shade;
      #endif
      diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.32,.33,.34),.29*distanceFade);
    #endif
  `);
}

export function finishExterior(object) {
  const m = object.material;
  if (!m || (!m.isMeshLambertMaterial && !m.isMeshStandardMaterial) ||
      m.transparent || (m.map && !m.map.isDataTexture)) return;
  if (m.vertexColors && m.map?.isDataTexture && object.name !== '主席台·主体') shadeOverhangs(object.geometry);
  if (m.vertexColors && (m.map?.isDataTexture || m.userData._isWindowGlass)) packFacade(object.geometry);
  if (m.userData._isWindowGlass) m.defines = { ...m.defines, FACADE_GLASS: 1 };
  if (object.name === '主席台·主体') m.defines = { ...m.defines, STAND_REAR: 1 };
  m.onBeforeCompile = exteriorShader;
  m.customProgramCacheKey = () => 'wenchang-exterior-v2';
}
