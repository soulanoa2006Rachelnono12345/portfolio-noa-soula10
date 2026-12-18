import * as THREE from 'three';
import { GLSL_LAYOUT } from './layout.js';

// Uniformes partagés par tous les matériaux (temps, brouillard).
export const shared = {
  uTime: { value: 0 },
  uFogColor: { value: new THREE.Color('#071430') },
  uFogDensity: { value: 0.00105 },
};

const FOG_VARY = /* glsl */ `varying vec3 vWorld;`;
const FOG_FN = /* glsl */ `
uniform vec3 uFogColor; uniform float uFogDensity;
vec3 applyFog(vec3 col){
  float d = distance(cameraPosition, vWorld);
  float f = 1.0 - exp(-uFogDensity*uFogDensity*d*d);
  // brume plus dense près du sol
  float low = exp(-max(vWorld.y,0.0)*0.012) * 0.18;
  return mix(col, uFogColor, clamp(f + low*f*2.0, 0.0, 1.0));
}`;

const NOISE = /* glsl */ `
float hash12(vec2 p){ vec3 p3 = fract(vec3(p.xyx)*.1031); p3 += dot(p3, p3.yzx+33.33); return fract((p3.x+p3.y)*p3.z); }
float vnoise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
  return mix(mix(hash12(i),hash12(i+vec2(1,0)),u.x), mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*vnoise(p); p*=2.03; a*=0.5;} return v; }
`;

// ── Bâtiments (géométrie fusionnée, fenêtres procédurales) ───────────
export function buildingMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      attribute vec3 aLocal; attribute vec3 aSize; attribute vec3 aTint; attribute float aSeed;
      varying vec3 vLocal; varying vec3 vSize; varying vec3 vTint; varying float vSeed; varying vec3 vNormal;
      ${FOG_VARY}
      void main(){
        vLocal = aLocal; vSize = aSize; vTint = aTint; vSeed = aSeed; vNormal = normal;
        vec4 w = modelMatrix * vec4(position,1.0); vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vLocal; varying vec3 vSize; varying vec3 vTint; varying float vSeed; varying vec3 vNormal;
      ${FOG_VARY}
      ${NOISE}
      ${FOG_FN}
      void main(){
        vec3 n = normalize(vNormal);
        float h01 = clamp(vLocal.y / max(vSize.y, 1.0), 0.0, 1.0);
        vec3 base = mix(vec3(0.006,0.011,0.03), vec3(0.025,0.045,0.11), h01);
        float ndl = max(dot(n, normalize(vec3(-0.35,0.75,0.4))), 0.0);
        vec3 col = base * (0.55 + 0.9*ndl);
        // reflet ciel (fresnel)
        vec3 V = normalize(cameraPosition - vWorld);
        float fr = pow(1.0 - max(dot(n, V), 0.0), 3.0);
        col += vec3(0.04,0.08,0.2) * fr;
        if (abs(n.y) < 0.5) {
          bool sx = abs(n.x) > 0.5;
          float u = sx ? vLocal.z : vLocal.x;
          float hw = (sx ? vSize.z : vSize.x) * 0.5;
          vec2 cell = vec2((u + hw) / 2.6, vLocal.y / 3.4);
          vec2 id = floor(cell); vec2 f = fract(cell);
          float win = step(0.2,f.x)*step(f.x,0.8)*step(0.28,f.y)*step(f.y,0.78);
          // graines arrondies : évite le scintillement dû à l'interpolation des varyings
          float sd = floor(vSeed*1000.0 + 0.5)/1000.0;
          float r = hash12(id + sd*91.7 + floor(n.xz + 0.5)*13.1);
          float rowOff = step(0.82, hash12(vec2(id.y, sd*37.0)));
          float lit = step(0.5 + 0.25*sd, r) * (1.0 - rowOff);
          vec3 wc = mix(vTint, vec3(1.0,0.82,0.6), step(0.86, hash12(id.yx + sd)));
          wc = mix(wc, vec3(0.85,0.95,1.0), step(0.93, r));
          float flick = 0.8 + 0.2*sin(uTime*1.7 + r*60.0);
          float edgeFade = smoothstep(0.0, 1.2, hw - abs(u));
          col += win * lit * wc * 0.95 * flick * step(2.4, vLocal.y) * edgeFade;
          // arêtes néon verticales
          float e = hw - abs(u);
          col += vTint * (1.0 - smoothstep(0.0, 0.32, e)) * step(0.62, vSeed) * 1.9;
          // bandeau lumineux au sommet
          float t = vSize.y - vLocal.y;
          col += vTint * (1.0 - smoothstep(0.0, 0.7, t)) * step(0.35, vSeed) * 2.2;
          // impulsion de données qui monte le long des façades
          float pulse = smoothstep(0.985, 1.0, sin(vLocal.y*0.08 - uTime*1.2 + vSeed*30.0));
          col += vTint * pulse * 0.6 * step(0.5, vSeed);
        } else if (n.y > 0.5) {
          float e = min(vSize.x*0.5 - abs(vLocal.x), vSize.z*0.5 - abs(vLocal.z));
          col = base * 0.7 + vTint * (1.0 - smoothstep(0.0, 0.45, e)) * 1.3;
          float c = step(0.88, vSeed) * (1.0 - smoothstep(0.0, 1.2, length(vLocal.xz)));
          col += vec3(1.0,0.2,0.3) * c * (0.6 + 0.4*sin(uTime*3.0 + vSeed*10.0)) * 2.0;
        }
        gl_FragColor = vec4(applyFog(col), 1.0);
      }`,
  });
}

// ── Sol : terre, côtes lumineuses, eau animée, halos des quartiers ───
export function groundMaterial(districts) {
  const pos = districts.map(d => new THREE.Vector3(d.x, d.z, d.radius));
  const col = districts.map(d => new THREE.Color(d.color));
  return new THREE.ShaderMaterial({
    uniforms: {
      ...shared,
      uDist: { value: pos },
      uDistCol: { value: col },
      uDistBoost: { value: new Float32Array(districts.length) },
    },
    vertexShader: /* glsl */ `
      ${FOG_VARY}
      void main(){ vec4 w = modelMatrix*vec4(position,1.0); vWorld=w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uDist[6]; uniform vec3 uDistCol[6]; uniform float uDistBoost[6];
      ${FOG_VARY}
      ${NOISE}
      ${FOG_FN}
      ${GLSL_LAYOUT}
      float gridLine(vec2 p, float s, float w){ vec2 g = abs(fract(p/s - 0.5) - 0.5) * s; return 1.0 - smoothstep(0.0, w, min(g.x, g.y)); }
      void main(){
        vec2 p = vWorld.xz;
        // sous un quartier, son propre sol prend le relais : pas de conflit de profondeur
        for (int i = 0; i < 6; i++) { if (length(p - uDist[i].xy) < uDist[i].z - 1.5) discard; }
        float d = landField(p);
        vec3 col;
        if (d > 0.0) {
          float n = fbm(p*0.01);
          col = mix(vec3(0.006,0.012,0.028), vec3(0.012,0.03,0.045), n);
          // parcs : touches vertes près des lacs
          col = mix(col, vec3(0.01,0.04,0.035), smoothstep(0.55, 0.8, fbm(p*0.004 + 3.0)) * 0.8);
          float camD = distance(cameraPosition.xz, p);
          float gfade = 1.0 - smoothstep(200.0, 900.0, camD);
          col += vec3(0.04,0.16,0.38) * gridLine(p, 24.0, 0.35) * 0.35 * gfade;
          col += vec3(0.08,0.25,0.6) * gridLine(p, 120.0, 0.6) * 0.35;
          for (int i = 0; i < 6; i++) {
            float dd = length(p - uDist[i].xy);
            float R = uDist[i].z;
            float glow = exp(-pow(dd / (R*1.3), 2.0));
            float ring = 1.0 - smoothstep(0.0, 1.2, abs(dd - R));
            float ring2 = 1.0 - smoothstep(0.0, 0.8, abs(dd - R*0.55));
            float dash = step(0.5, fract(atan(p.y-uDist[i].y, p.x-uDist[i].x)*6.0/6.2831 + uTime*0.05));
            float b = 1.0 + uDistBoost[i]*1.8;
            col += uDistCol[i] * (glow*0.16 + ring*0.9*dash + ring2*0.35) * b;
          }
          // ligne de côte néon
          col += vec3(0.25,0.75,1.0) * (1.0 - smoothstep(0.0, 2.5, d)) * 1.6;
          col += vec3(0.05,0.2,0.45) * (1.0 - smoothstep(0.0, 14.0, d)) * 0.4;
        } else {
          float depth = clamp(-d / 160.0, 0.0, 1.0);
          col = mix(vec3(0.02,0.085,0.16), vec3(0.004,0.014,0.04), pow(depth, 0.6));
          vec2 q = p*0.035 + vec2(uTime*0.05, uTime*0.03);
          float w = fbm(q) * fbm(q*1.7 - uTime*0.04);
          col += vec3(0.05,0.18,0.32) * w * (1.0 - depth*0.6);
          float sp = pow(vnoise(p*0.6 + uTime*0.6), 14.0) * 2.5;
          col += vec3(0.6,0.85,1.0) * sp * (1.0 - depth);
          // reflets de la ville près des côtes
          col += vec3(0.1,0.35,0.7) * exp(d / 22.0) * 0.6;
          // sillage lumineux du rivage
          col += vec3(0.3,0.8,1.0) * (1.0 - smoothstep(0.0, 3.0, -d)) * 0.9;
        }
        gl_FragColor = vec4(applyFog(col), 1.0);
      }`,
  });
}

// ── Routes : bords néon, trafic animé ────────────────────────────────
export function roadMaterial(color = '#38c8ff', speed = 1) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uColor: { value: new THREE.Color(color) }, uSpeed: { value: speed } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; ${FOG_VARY}
      void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; uniform float uSpeed;
      varying vec2 vUv; ${FOG_VARY}
      ${NOISE}
      ${FOG_FN}
      void main(){
        float y = vUv.y; float x = vUv.x;
        vec3 col = vec3(0.008,0.012,0.028);
        float e = min(y, 1.0 - y);
        col += uColor * (1.0 - smoothstep(0.0, 0.07, e)) * 1.7;
        col += uColor * step(0.5, fract(x/9.0)) * (1.0 - smoothstep(0.0, 0.025, abs(y-0.5))) * 0.5;
        // flux de véhicules : têtes blanches, traînées colorées
        for (int k = 0; k < 2; k++) {
          float lane = k == 0 ? 0.3 : 0.7;
          float dir = k == 0 ? 1.0 : -1.0;
          float lw = 1.0 - smoothstep(0.0, 0.07, abs(y - lane));
          float s = fract(x/55.0 - dir*uTime*0.35*uSpeed + float(k)*0.37);
          float seg = floor(x/55.0 - dir*uTime*0.35*uSpeed + float(k)*0.37);
          float on = step(0.35, hash12(vec2(seg, float(k))));
          if (dir < 0.0) s = 1.0 - s;
          float tail = smoothstep(0.0, 0.3, s) * step(s, 0.3);
          vec3 tc = k == 0 ? vec3(1.0,0.35,0.5) : uColor;
          col += tc * tail * lw * on * 2.4;
        }
        gl_FragColor = vec4(applyFog(col), 1.0);
      }`,
  });
}

// ── Corps lumineux des monuments : sombre, liserés, fresnel ──────────
export function landmarkMaterial(color, opts = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uColor: { value: new THREE.Color(color) }, uBoost: { value: 0 }, uLines: { value: opts.lines ?? 6.0 } },
    vertexShader: /* glsl */ `
      varying vec3 vN; varying vec3 vLocalPos; ${FOG_VARY}
      void main(){
        mat4 M = modelMatrix;
        #ifdef USE_INSTANCING
          M = modelMatrix * instanceMatrix;
        #endif
        vN = normalize(mat3(M)*normal); vLocalPos = position; vec4 w = M*vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; uniform float uBoost; uniform float uLines;
      varying vec3 vN; varying vec3 vLocalPos; ${FOG_VARY}
      ${FOG_FN}
      void main(){
        vec3 n = normalize(vN);
        vec3 V = normalize(cameraPosition - vWorld);
        float fr = pow(1.0 - abs(dot(n, V)), 2.2);
        vec3 col = vec3(0.01,0.02,0.05) + uColor * fr * (0.9 + uBoost);
        float band = 1.0 - smoothstep(0.0, 0.12, abs(fract(vWorld.y/uLines) - 0.5) * 2.0 - 0.86);
        col += uColor * band * 0.35 * (1.0 - abs(n.y));
        float scan = smoothstep(0.97, 1.0, sin(vWorld.y*0.05 - uTime*2.0));
        col += uColor * scan * (0.8 + uBoost);
        col += uColor * max(n.y, 0.0) * 0.15;
        gl_FragColor = vec4(applyFog(col), 1.0);
      }`,
  });
}

// ── Faisceau vertical additif (balises de quartier) ──────────────────
export function beamMaterial(color) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uColor: { value: new THREE.Color(color) }, uIntensity: { value: 1 } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){ vUv = uv; vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uColor; uniform float uIntensity;
      varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main(){
        vec3 V = normalize(cameraPosition - vW);
        float core = pow(abs(dot(normalize(vN), V)), 2.0);
        float fade = pow(1.0 - vUv.y, 1.6);
        float flow = 0.75 + 0.25*sin(vUv.y*40.0 - uTime*4.0);
        float a = core * fade * flow * uIntensity * 0.55;
        gl_FragColor = vec4(uColor * a * 1.6, a);
      }`,
  });
}

// ── Montagnes enneigées ──────────────────────────────────────────────
export function mountainMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared },
    vertexShader: /* glsl */ `
      varying vec3 vN; ${FOG_VARY}
      void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position,1.0); vWorld = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      varying vec3 vN; ${FOG_VARY}
      ${NOISE}
      ${FOG_FN}
      void main(){
        vec3 n = normalize(vN);
        float ndl = max(dot(n, normalize(vec3(-0.4,0.7,0.5))), 0.0);
        float snow = smoothstep(95.0, 140.0, vWorld.y + fbm(vWorld.xz*0.05)*40.0) * smoothstep(0.35, 0.7, n.y);
        vec3 rock = mix(vec3(0.01,0.018,0.04), vec3(0.04,0.06,0.12), ndl);
        vec3 sn = mix(vec3(0.18,0.24,0.38), vec3(0.62,0.74,0.95), ndl);
        vec3 col = mix(rock, sn, snow);
        vec3 V = normalize(cameraPosition - vWorld);
        col += vec3(0.1,0.25,0.6) * pow(1.0 - max(dot(n,V),0.0), 3.0) * 0.6;
        gl_FragColor = vec4(applyFog(col), 1.0);
      }`,
  });
}

// ── Ciel : dégradé, étoiles ──────────────────────────────────────────
export function skyMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared },
    side: THREE.BackSide, depthWrite: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main(){ vDir = normalize(position); vec4 p = projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; uniform vec3 uFogColor; varying vec3 vDir;
      ${NOISE}
      void main(){
        float h = vDir.y;
        vec3 top = vec3(0.004,0.008,0.03);
        vec3 col = mix(uFogColor, top, smoothstep(-0.02, 0.45, h));
        col += vec3(0.12,0.04,0.22) * exp(-pow((h-0.08)*6.0, 2.0)) * 0.5;
        vec2 sp = vDir.xz / (h + 1.2) * 160.0;
        float s = pow(hash12(floor(sp)), 60.0) * smoothstep(0.1, 0.5, h);
        s *= 0.6 + 0.4*sin(uTime*2.0 + hash12(floor(sp)+3.0)*40.0);
        col += vec3(0.8,0.9,1.0) * s * 1.6;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
}

// ── Véhicules volants et particules (calculés dans le GPU) ───────────
export function flyerMaterial(pixelRatio) {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared, uPR: { value: pixelRatio } },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime; uniform float uPR;
      attribute vec4 aOrbit; attribute vec4 aParam; attribute vec3 aColor;
      varying vec3 vColor; varying float vA;
      void main(){
        // aOrbit: centre x, centre z, rayon x, rayon z ; aParam: hauteur, vitesse, phase, taille
        float a = aParam.z + uTime * aParam.y;
        vec3 p = vec3(aOrbit.x + cos(a)*aOrbit.z, aParam.x + sin(a*2.0)*6.0, aOrbit.y + sin(a)*aOrbit.w);
        vec4 mv = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aParam.w * uPR * (420.0 / -mv.z);
        vColor = aColor;
        vA = smoothstep(2400.0, 300.0, -mv.z);
      }`,
    fragmentShader: /* glsl */ `
      varying vec3 vColor; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        a = pow(a, 2.0) * vA;
        gl_FragColor = vec4(vColor * a * 2.2, a);
      }`,
  });
}

// ── Cascade (montagnes) ──────────────────────────────────────────────
export function waterfallMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { ...shared },
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv;
      ${NOISE}
      void main(){
        float n = fbm(vec2(vUv.x*8.0, vUv.y*3.0 + uTime*2.5));
        float edge = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
        float a = (0.35 + n*0.8) * edge * smoothstep(0.0, 0.1, vUv.y);
        gl_FragColor = vec4(vec3(0.5,0.85,1.0) * a, a * 0.8);
      }`,
  });
}
