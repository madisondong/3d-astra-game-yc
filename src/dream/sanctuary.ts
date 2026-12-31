import * as T from 'three'
import { v, offset, random, group, type V, TAU, mix, ease, mod } from '../space.ts'
import { Carve, type Paint, tint } from '../carve.ts'
import {
  type Atelier,
  brass,
  gold,
  bronze,
  oak,
  marble,
  pale,
  TIMBER,
  LEAF,
  GLOW,
  fetchTexture,
  utils,
} from './material.ts'
import { cornice, vault } from './masonry.ts'
import { clockPoint, treePoint } from './plan.ts'
import islandMap from './textures/island.webp?inline'

const moonlight: Paint = [0x8efaff, GLOW]
function tree(c: Carve) {
  const rand = random(2906),
    bark: Paint = [0x63422b, TIMBER],
    twig: Paint = [0x68412c, TIMBER]
  c.place(offset(treePoint, 0, 8), undefined, 1, () => {
    const trunk = [v(0, -4, 0), v(-6, 13, 0), v(-1, 34, 5), v(8, 48, 2), v(4, 72, -2)]
    c.pipe(trunk, (t) => 12 * (1 - t) + 1.32, bark, 24, 10)
    for (let k = 0; k < 8; k++) {
      const a = (k * TAU) / 8
      c.pipe(
        [
          v(31 * Math.sin(a), -2, 32 * Math.cos(a)),
          v(11 * Math.sin(a), 4, 11 * Math.cos(a)),
          v(-6 + 6 * Math.sin(a), 12, 9 * Math.cos(a)),
          v(-1, 35, 2),
        ],
        (t) => 0.36 + 4.6 * Math.sin(t * Math.PI),
        twig,
        12,
        6,
      )
    }
    // Fork each bough into an olive canopy of individual, two-toned leaves.
    const leafPaint = [0x7a8233, 0xb5953a, 0x907330, 0xe5bb5b, 0x98a45b, 0xc69135, 0xd6ae45]
    const spray = (p: V, r: number) => {
      for (let k = 0; k < 104; k++) {
        const x = rand() * 2 - 1,
          z = rand() * 2 - 1
        if (x * x + z * z > 1.05) continue
        const y = (rand() - 0.42) * 0.75 + 0.43 * (1 - x * x - z * z)
        const q = offset(p, x * r, y * r, z * r)
        const length = 2.1 + rand() * 3.8
        const a = TAU * rand()
        const l = v(Math.sin(a), rand() - 0.36, Math.cos(a))
          .normalize()
          .multiplyScalar(length)
        const w = v(-Math.cos(a), rand() - 0.57, Math.sin(a)).multiplyScalar(length * 0.38)
        const hue: Paint = [leafPaint[Math.floor(rand() * leafPaint.length)], LEAF]
        c.quad(
          q.clone().sub(l),
          q.clone().sub(w),
          q.clone().add(l),
          q.clone().add(w),
          tint(hue, 0.76 + 0.29 * y + 0.16 * rand()),
        )
      }
    }
    function split(p: V, d: V, r: number, n: number) {
      const q = p.clone().add(d)
      c.pipe(
        [
          p,
          offset(p, 0.39 * d.x, 0.23 * d.y + 1.8, 0.37 * d.z),
          offset(p, 0.73 * d.x, 0.72 * d.y, 0.7 * d.z),
          q,
        ],
        (t) => r * (1 - 0.55 * t),
        r > 3 ? bark : twig,
        n > 1 ? 7 : 4,
        n > 1 ? 6 : 4,
      )
      if (n === 0) {
        spray(q, 12 + rand() * 11)
        return
      }
      for (const sign of [-1, 1]) {
        const x = sign * (0.5 + rand() * 0.6)
        const a = r > 4 ? 0.9 : 1.28
        const vel = d
          .clone()
          .applyAxisAngle(v(0, 1, 0), x * a)
          .multiplyScalar(0.57 + rand() * 0.22)
        vel.y = mix(vel.y, 5 + rand() * 9, 0.57)
        split(q, vel, r * 0.59, n - 1)
      }
    }
    for (let i = 0; i < 10; i++) {
      const a = i * 2.399
      const u = rand()
      const d = 31 + 6 * rand() - u * 22
      const p = v(-3 + u * 11, 24 + u * 24, 4 - u * 3.2)
      split(p, v(d * Math.sin(a), 16 + u * 17, d * Math.cos(a)), 3.87 + rand() * 1.42, 3)
    }
  })
}

function library(c: Carve, kit: Atelier) {
  const rand = random(113)
  const p = v(-112, 725, 80)
  const colors = [0x9f4f2a, 0x5c2024, 0xc88b41, 0x14353b, 0x733f28, 0xbc7a3a, 0x83513d]
  c.place(p, undefined, 1, () => {
    c.box(v(0, 80, -26), 129, 154, 6, oak)
    for (let i = 0; i < 7; i++) {
      const w = i < 5 ? 60 : i === 5 ? 53 : 39,
        y = i * 22
      c.box(v(0, y, -9), w * 2 + 4, 4, 23, oak)
      c.box(v(0, y, 2.7), w * 2 + 4, 0.61, 1.2, brass)
      let x = -w
      while (x < w - 5) {
        const d = 2.9 + 5.56 * rand(),
          h = 12 + rand() * 7.2,
          z = rand() * 3 - 1.6
        const color: Paint = [colors[(rand() * colors.length) | 0], TIMBER]
        c.box(v(x + d / 2, y + 1.9 + h / 2, z - 7), d - 0.19, h, 13.5, color)
        c.box(v(x + d / 2, y + 5, z - 0.1), d * 0.9, 0.92, 0.6, gold)
        c.box(v(x + d / 2, y + h - 1, z - 0.1), d * 0.9, 0.68, 0.6, brass)
        if (rand() > 0.48) c.box(v(x + d / 2, y + 10, z), d * 0.45, 2, 0.6, pale)
        x += d
      }
    }
    for (const x of [-61, 2, 61]) c.box(v(x, 65, 1), 3, x === 2 ? 158 : 130, 7, bronze)
    vault(c, 0, -6, 26, 118, 190, 43, { pier: 'fluted', span: 13, stone: marble })
    cornice(c, 0, 0, 18, 135, 72, 8)
  })
  kit.glow(offset(p, -36, 59, 33), 101)
  kit.glow(offset(p, 21, 106, 22), 84)
}

function chronometer(arch: T.Scene, scene: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material)
  const center = clockPoint.clone().add(v(-13, -1, 29))
  const base = group(arch, center)
  const pivot = group(scene, center)
  const cast = group(pivot)
  const hourglass = new Carve(kit.material)
  c.cyl(v(0, -45), v(0, -40), 31, bronze, 36, 32)
  c.cyl(v(0, -40), v(0, -38), 29, gold, 36, 27)
  c.torus(v(0, 6, -12), 48, 1.66, brass, 66, 6)
  c.torus(v(0, 6, -12), 52, 0.61, moonlight, 66, 6)
  c.build(base)
  for (const s of [-1, 1]) {
    hourglass.cyl(v(0, s * 36), v(0, s * 41), 21, brass, 32, 23)
    hourglass.cyl(v(0, s * 34.5), v(0, s * 36), 19, gold, 32, 24)
    hourglass.cyl(v(0, s * 40.6), v(0, s * 42), 22, bronze, 32, 21)
    hourglass.cyl(v(0, s * 38), v(0, s * 39), 22.5, moonlight, 32)
  }
  for (let i = 0; i < 4; i++) {
    const t = ((i + 0.16) * Math.PI) / 2,
      x = Math.cos(t) * 20,
      z = Math.sin(t) * 20
    hourglass.cyl(v(x, -35, z), v(x, 35, z), 1.38, brass, 9)
  }
  hourglass.build(cast)
  const g = new T.LatheGeometry(
    [
      [-34, 10],
      [-32, 15],
      [-28, 17.4],
      [-22, 16.5],
      [-16, 13.7],
      [-9, 7.6],
      [-4, 3],
      [0, 1.5],
      [4, 3],
      [9, 7.6],
      [16, 13.7],
      [22, 16.5],
      [28, 17.4],
      [32, 15],
      [34, 10],
    ].map(([y, x]) => new T.Vector2(x, y)),
    48,
  )
  const crystal = new T.Mesh(
    g,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec3 p,n;void main(){p=(modelViewMatrix*vec4(position,1.)).xyz;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p,n;void main(){float f=1.-abs(dot(normalize(p),normalize(n)));float a=.14+pow(f,2.)+.81*exp(-abs(n.x-.48)*46.);gl_FragColor=vec4(.87,.96,1.,a);}`,
    }),
  )
  pivot.add(crystal)
  const m = new T.MeshBasicMaterial({ color: 0xffbf46 })
  const sands = [-1, 1].map((s) => {
    const mesh = new T.Mesh(new T.CylinderGeometry(s > 0 ? 15.61 : 3, s > 0 ? 2 : 15.65, 1, 40), m)
    pivot.add(mesh)
    return mesh
  })
  const stream = new T.Mesh(
    new T.CylinderGeometry(0.65, 0.58, 41, 9),
    new T.MeshBasicMaterial({ color: 0xffedc1 }),
  )
  pivot.add(stream)
  for (let i = 0; i < 4; i++) {
    const y = 41 - 14 * i
    c.torus(v(0, 0, -12), 47.2 + i * 2, 0.52, brass, 21, 5, (i + 1) * 1.59, (i + 1) * 1.59 + 1.27)
    c.oval(v(Math.sqrt(47 * 47 - y * y), y, -12), 1, 1.16, 1, gold)
  }
  c.build(base)
  kit.glow(offset(center, 0, 0, -32), 87)
  return (t: number) => {
    const k = mod(t, 16) / 16
    const q = ease(k, 0.914, 1)
    pivot.rotation.z = (Math.floor(t / 16) + q) * Math.PI
    const progress = ease(k, 0, 0.92)
    const f = mod(t, 32) >= 16 ? 1 - progress : progress
    for (const [i, s] of sands.entries()) {
      const h = 2 + (i === 0 ? f : 1 - f) * 24
      s.scale.y = h
      s.scale.x = s.scale.z = 0.64 + (0.36 * h) / 26
      s.position.y = (i * 2 - 1) * (31.6 - h * 0.5)
    }
    stream.scale.y = 1 + 0.46 * Math.abs(f - 0.5)
    stream.visible = q === 0
  }
}

export async function sanctuaries(arch: T.Scene, scene: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material)
  tree(c)
  library(c, kit)
  c.build(arch).name = 'Tree and archive'
  const turn = chronometer(arch, scene, kit)
  const coast = await fetchTexture(islandMap)
  function beyond(p: V, w: number, h: number, universe = false) {
    const window = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.ShaderMaterial({
        uniforms: {
          picture: { value: coast },
          cosmos: { value: universe ? 1 : 0 },
          tick: kit.uniforms.tick,
        },
        vertexShader: `varying vec2 q;varying vec3 pos;void main(){q=uv;pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
        fragmentShader:
          utils +
          `
    varying vec2 q;varying vec3 pos;
    uniform float tick,cosmos;uniform sampler2D picture;
    void main(){
     vec2 p=q-.5;
     if(abs(p.x)>.5||length(vec2(p.x,max(0.,(p.y-.5)*1.55+.5)))>.5)discard;
     vec2 st=q*vec2(.84,.85)+vec2(.036,.086)+normalize(cameraPosition-pos).xy*.101;
     vec3 col;
     if(cosmos>.5){
      vec2 u=p*vec2(1.,1.38);
      u=mat2(.8,.6,-.6,.8)*u;
      float r=length(u*vec2(1.,2.2));
      float a=atan(u.y*2.2,u.x)+r*7.+tick*.09;
      float cloud=fb(u*7.5)+.46*fb(u*25.)+.21*fb(u*84.);
      float sky=exp(-5.6*r)*(1.+cos(a*2.+cloud*3.)*.7);
      col=vec3(.052,.084,.14)+vec3(.32,.52,.93)*(sky*cloud+r*.13);
      col+=vec3(.99,.72,.36)*exp(-14.*r)*(1.+cloud);
      vec2 grid=u*111.;
      float point=hash(floor(grid));
      col+=vec3(.91,.91,1.)*smoothstep(.91,.999,point)*exp(-dot(fract(grid)-.5,fract(grid)-.5)*18.);
     }else{
      st.x+=smoothstep(.57,.93,1.-st.y)*.0027*sin(st.y*147.+tick*2.5);
      col=texture2D(picture,st).rgb;
     }
     col*=.79+.21*smoothstep(0.,.32,.5-max(abs(p.x),abs(p.y)));
     gl_FragColor=vec4(col,1.);
    }`,
      }),
    )
    window.position.copy(p)
    scene.add(window)
  }
  beyond(v(41, 80, 151), 129, 183)
  beyond(v(-146, 510, 124), 83, 158, true)
  beyond(v(156, 597, 97), 57, 103, true)
  beyond(v(80, 888, 42), 103, 145, true)
  beyond(v(10, 575, 76), 61, 101, true)
  beyond(v(59, 1036, 12), 93, 113)
  return { turn }
}
