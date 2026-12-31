import * as T from 'three'
import { v, TAU, group, random, ease, type V } from '../space.ts'
import { Carve, e, type Paint } from '../carve.ts'
import { type Atelier, brass, gold, METAL, GLOW, utils } from './material.ts'

const ice: Paint = [0x80f1ff, GLOW],
  warm: Paint = [0xffcd83, GLOW]
const additive = { blending: T.AdditiveBlending, transparent: true, depthWrite: false }
export const moonRadius = 327
// Preserve a margin around the complete orbit through the opening sway.
// The intermediate framing keeps the planet above the temple on tablets.
export function eclipsePosition(aspect: number, result = v()) {
  const narrow = ease(aspect, 1.42, 0.51)
  const shoulder = ease(aspect, 0.65, 1.225) * ease(aspect, 1.57, 1.245)
  return result.set(
    1110 - 540 * narrow - 130 * shoulder - 104 * ease(aspect, 0.64, 0.25),
    1210 + 372 * narrow - 57 * ease(aspect, 0.5, 0.62) * ease(aspect, 0.83, 0.63),
    -1820 - 385 * shoulder,
  )
}

// The very distant painted plate moves only with the direction of the eye.
// The points in front of it are placed in space so that they drift at
// different speeds during a tracking shot.
function vault(scene: T.Scene, kit: Atelier, night: boolean, eclipse: V) {
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: {
        map: { value: kit.sky },
        tick: kit.uniforms.tick,
        night: { value: +night },
        moon: { value: eclipse },
      },
      depthWrite: false,
      vertexShader: `
    varying vec3 dir;
    varying vec2 st;
    void main(){
      st=uv;
      dir=vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.)*mat3(viewMatrix);
      gl_Position=vec4(position.xy,1.,1.);
    }`,
      fragmentShader:
        utils +
        `
    varying vec3 dir;
    varying vec2 st;
    uniform sampler2D map;
    uniform float tick,night;
    uniform vec3 moon;
    void main(){
      vec3 r=normalize(dir);
      vec2 uv=vec2(.5)+r.xy*vec2(1.13,1.85);
      uv=mix(uv,st,vec2(.21,.53));
      uv+=vec2(.005*sin(tick*.036),.004*sin(tick*.0904));
      vec3 sky=texture2D(map,uv).rgb*vec3(.745,.86,.975);
      vec3 base=vec3(.006,.018,.041);
      vec2 region=r.xy*vec2(1.12,1.37);
      float dusk=exp(-.5*sq((region.y-.18*region.x+.01)*4.));
      float light=exp(-length((region-vec2(.08,.01))*vec2(3.1,5.2)));
      vec3 air=vec3(.059,.192,.281)*light;
      float plume=texture2D(map,vec2(.5)+region.yx*1.5).g;
      vec3 cloud=vec3(.16,.38,.52)*dusk*(plume+.04);
      vec3 col=sky+air+cloud*.32;
      if(night>.5){
        float d=exp(-length(region*vec2(4.6,3.1)));
        col=base+vec3(.065,.18,.25)*d+sky*.12+cloud*.49;
        col+=vec3(.025,.038,.054)*smoothstep(.1,.76,plume);
        col+=vec3(.076,.056,.027)*exp(-length(region*vec2(5.,7.)));
      }else{
        vec3 m=moon-cameraPosition;
        vec3 axis=normalize(m);
        float dst=length(cross(axis,r))*length(m)/327.;
        float b=1.-smoothstep(0.,.018,abs(dst-1.));
        float halo=exp(-abs(dst-1.)*6.);
        float daylight=.34+.64*sat(dot(normalize(r-axis),vec3(-.8,.6,0.)));
        col+=vec3(.43,.76,1.)*(halo*.33+b*.66+exp(-abs(dst-1.)*1.61)*.155)*daylight;
      }
      gl_FragColor=vec4(col,1.);
    }`,
    }),
  )
  sky.frustumCulled = false
  sky.renderOrder = -101
  scene.add(sky)
}
function moon(scene: T.Scene, kit: Atelier) {
  const g = new T.SphereGeometry(moonRadius, 100, 60)
  const body = new T.Mesh(
    g,
    new T.ShaderMaterial({
      uniforms: { stone: kit.uniforms.stone, sky: kit.uniforms.sky, tick: kit.uniforms.tick },
      vertexShader: `varying vec3 p,n;void main(){
   n=normal;p=(modelMatrix*vec4(position,1.)).xyz;
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`,
      fragmentShader:
        utils +
        `
   varying vec3 p,n;
   uniform sampler2D sky,stone;
   uniform float tick;
   void main(){
    vec3 V=normalize(cameraPosition-p),N=normalize(n);
    float f=max(dot(N,V),0.);
    float a=.014*tick;
    vec3 q=vec3(N.x*cos(a)+N.z*sin(a),N.y,N.z*cos(a)-N.x*sin(a));
    vec2 uv=q.xy*.48+q.z*.2;
    float terrain=texture2D(stone,uv*.72).g+texture2D(stone,uv*3.8).r*.47-1.2;
    float m=texture2D(sky,.15+q.yx*.31+q.z*.18).g;
    float cloud=fb(uv*vec2(3.,9.)+m*1.24);
    vec3 L=normalize(vec3(-.65,.69,-.65));
    float lit=dot(N,L);
    float phase=smoothstep(-.25,.64,lit+.147*terrain+.073*cloud);
    vec3 air=vec3(.031,.116,.173)+vec3(.07,.167,.24)*m;
    vec3 c=air*(.35+.34*cloud+.46*terrain);
    c+=vec3(.28,.61,.8)*phase*phase*(1.+.83*m+terrain*1.1+cloud*.27);
    c+=vec3(.93,.77,.52)*phase*m*.49;
    c+=vec3(.45,.85,1.)*pow(1.-f,4.)*(.29+phase*.72);
    c+=vec3(.21,.6,.77)*pow(1.-f,12.)*1.12;
    gl_FragColor=vec4(c,1.);
   }`,
    }),
  )
  scene.add(body)
  return body
}

function dust(scene: T.Scene, kit: Atelier, near: boolean, seed: number) {
  const rng = random(seed),
    count = near ? 980 : 12340
  const g = new T.BufferGeometry(),
    arr = [],
    attr = []
  for (let i = 0; i < count; i++) {
    const z = near ? 1 : 1.5 + rng() * 2.55
    arr.push(
      (rng() - 0.5) * (near ? 1760 : 3650) * z,
      560 + (rng() - 0.5) * (near ? 1640 : 2060) * z,
      near ? rng() * 1360 - 760 : -2200 * z,
    )
    const size = rng() ** 9
    attr.push(near ? 0.46 + rng() * 0.73 : 0.41 + size * 1.81, rng(), rng(), rng())
  }
  g.setAttribute('position', new T.Float32BufferAttribute(arr, 3))
  g.setAttribute('variation', new T.Float32BufferAttribute(attr, 4))
  const stars = new T.Points(
    g,
    new T.ShaderMaterial({
      ...additive,
      uniforms: { tick: kit.uniforms.tick, closeLayer: { value: +near } },
      vertexShader: `
   attribute vec4 variation;
   varying vec3 c;
   uniform float tick,closeLayer;
   void main(){
    vec4 a=variation;
    float phi=a.z*41.+tick*(.61+a.w*.97);
    vec3 p=position;
    if(closeLayer>.5){
     p+=vec3(14.*cos(phi*.23)+22.*sin(phi*.16),45.*sin(phi*.21),54.*cos(phi*.12));
    }
    vec4 q=modelViewMatrix*vec4(p,1.);
    float scale=mix(1.,clamp(1460./-q.z,.61,6.),closeLayer);
    gl_Position=projectionMatrix*q;
    gl_PointSize=2.3*a.x*scale+1.;
    c=mix(vec3(.63,.9,1.),vec3(1.,.72,.34),step(.51,a.y)+.26*closeLayer);
    c*=mix(.38, .7, a.w)*(.78+.21*cos(phi));
    c*=mix(.81,1.,closeLayer)*smoothstep(122.,513.,-q.z);
   }`,
      fragmentShader: `
   varying vec3 c;
   void main(){float d=distance(gl_PointCoord,vec2(.5));gl_FragColor=vec4(c*(exp(-43.*d*d)+.2*exp(-10.*d*d)),1.);}
  `,
    }),
  )
  stars.frustumCulled = false
  scene.add(stars)
}

export function flare(parent: T.Object3D, p: V, size: number, tone = 'sun', strength = 1, spikes = 0) {
  const mesh = new T.Mesh(
    new T.PlaneGeometry(size, size),
    new T.ShaderMaterial({
      ...additive,
      uniforms: {
        color: { value: (tone === 'sun' ? v(1, 0.54, 0.133) : v(0.21, 0.773, 1)).multiplyScalar(strength) },
        spikes: { value: spikes },
      },
      vertexShader: `varying vec2 q;
    void main(){
     q=uv-.5;vec4 base=modelViewMatrix*vec4(0.,0.,0.,1.);
     gl_Position=projectionMatrix*(base+vec4(position.xy,0.,0.));
    }`,
      fragmentShader: `varying vec2 q;uniform vec3 color;uniform float spikes;
   void main(){
     float d=length(q);
     float light=exp(-d*12.)*.26+.55*exp(-d*36.)+.65*exp(-d*111.);
     vec2 r=abs(q);
     light+=spikes*(exp(-221.*r.y-6.*r.x)*.6+.23*exp(-115.*r.x-28.*r.y));
     gl_FragColor=vec4(color*light*(1.-smoothstep(.32,.5,d)),1.);
   }`,
    }),
  )
  mesh.position.copy(p)
  mesh.name = 'Corona'
  parent.add(mesh)
  return mesh
}

// An armillary of nested astronomical instruments. Everything, including
// the graduations and fine hands, lies in the same perspective as the city.
function armillary(scene: T.Scene, kit: Atelier, night: boolean) {
  const steel: Paint = [0x486578, METAL],
    gilt: Paint = [0x88623c, METAL]
  const centers = night ? v(0, 571, -472) : v(5, 692, -432)
  const c = new Carve(kit.material)
  const clocks: T.Group[] = []
  const loops = night ? 2 : 3
  for (let j = 0; j < loops; j++) {
    const broad = night ? j === 0 : j === 2
    const p = group(scene, broad ? v(0, night ? 558 : 652, -1181) : centers)
    if (broad) (p.rotation.set(1.231, 0.03, 0, 'ZXY'), (p.rotation.z = night ? -0.165 : 0.281))
    else p.rotation.set(0.098, j === 0 ? 0.05 : -0.35, 0)
    const ring = group(p)
    clocks.push(ring)
    const radius = broad ? 1234 : night ? 480 : j === 0 ? 546 : 506
    const point = (a: number, r = radius, z = 0) => v(Math.cos(a) * r, Math.sin(a) * r, z)
    if (broad) {
      c.torus(v(), radius, 1.36, gilt, 322, 6)
      c.torus(v(), radius + 9, 0.57, ice, 330, 4)
      c.torus(v(), radius + 49, 0.8, steel, 288, 4)
      for (let k = 0; k < 7; k++) {
        const a = (k * TAU) / 7
        c.torus(v(), radius - 8, k % 3 ? 1.16 : 2.7, k % 3 ? steel : gold, 51, 6, a, a + 0.68)
        c.oval(point(a), 5.3, 5.3, 5.3, ice, undefined, 9)
        c.oval(point(a, radius + 27), 9, 9, 9, brass, undefined, 14)
      }
      for (let k = 0; k < 2; k++) flare(ring, point(k * 3.14 + 0.29), 240, k ? 'sun' : 'blue', 0.93, 1.07)
    } else {
      c.turn(
        v(),
        [
          [radius - 2, -3],
          [radius, 4],
          [radius + 6, 3],
          [radius + 6, -4],
        ],
        gilt,
        234,
      )
      c.torus(v(), radius + 1, 1.04, gold, 219, 6)
      c.torus(v(), radius - 5, 0.743, j === 1 ? ice : warm, 230, 5)
      c.torus(v(), radius + 30, 0.87, brass, 244, 5)
      for (let i = 0; i < 288; i++) {
        const a = (i * TAU) / 288,
          w = i % 12 === 0 ? 2 : i % 4 === 0 ? 1.3 : 0.8
        const h = i % 12 === 0 ? 22 : i % 4 === 0 ? 13 : 6
        c.box(point(a, radius + 7 + h * 0.5), h, w, 1.52, i % 4 === 0 ? gold : gilt, e(0, 0, a))
        if (i % 24 === 0) {
          c.oval(point(a, radius + 31), 5.2, 5.2, 4, steel, undefined, 9)
          c.oval(point(a, radius + 31, 3), 2.5, 2.5, 2.5, warm, undefined, 8)
          c.torus(point(a, radius + 31, 5.25), 7, 0.86, brass, 24, 6)
        }
      }
      for (let k = 0; k < 9; k++) {
        const a = (k * TAU) / 9
        c.torus(v(), radius - 16, 1.42, k % 2 === 0 ? gilt : steel, 28, 5, a, a + 0.459)
        c.torus(v(), radius - 22, 0.79, k % 2 === 0 ? warm : ice, 26, 5, a, a + 0.275)
      }
      for (let k = 0; k < 3; k++) {
        const a = (k * TAU) / 3 + 0.614
        c.oval(point(a, radius - 4), 11, 11, 11, gold, undefined, 17)
        c.torus(point(a, radius - 4), 17, 2, brass, 29, 5)
        flare(ring, point(a, radius - 4, 12), 144, j ? 'blue' : 'sun', 0.86, 0.86)
      }
    }
    c.build(ring).name = broad ? 'The ecliptic' : 'Sidereal dial'
  }
  return (t: number) => {
    for (const [j, g] of clocks.entries())
      g.rotation.z = ((j % 2 ? -1 : 1) * t * TAU) / (j === 0 ? 142 : j === 1 ? 96 : 66) - j * 0.421
  }
}

export function cosmos(scene: T.Scene, kit: Atelier, night = false) {
  const eclipse = v(1110, 1210, -1820)
  vault(scene, kit, night, eclipse)
  dust(scene, kit, false, night ? 389 : 1632)
  dust(scene, kit, true, night ? 81 : 452)
  const spin = armillary(scene, kit, night)
  const satellite = night ? null : moon(scene, kit)
  if (!night) {
    flare(scene, v(-69, 1088, 29), 185, 'sun', 0.91, 1)
    flare(scene, v(-511, 348, 371), 117, 'blue', 0.84, 0.75)
    flare(scene, v(-289, 900, -150), 350, 'blue', 0.77, 1)
    flare(scene, v(275, 990, -184), 524, 'blue', 1.1, 0.74)
    flare(scene, v(42, 756, 236), 110, 'sun', 0.39, 0.4)
    flare(scene, v(-27, 358, 28), 282, 'sun', 0.69, 0.26)
    flare(scene, v(334, 505, -190), 388, 'sun', 1.12, 1.3)
  } else {
    flare(scene, v(-298, 611, 26), 412, 'sun', 1.72, 1.09)
    flare(scene, v(298, 611, 26), 412, 'blue', 1.53, 1.25)
    flare(scene, v(0, 497, 192), 514, 'blue', 1.61, 0.94)
  }
  return (t: number, aspect: number) => {
    // Give the moon the sky above the city when the frame is tall.
    if (satellite) {
      eclipsePosition(aspect, eclipse)
      satellite.position.copy(eclipse)
    }
    spin(t)
  }
}
