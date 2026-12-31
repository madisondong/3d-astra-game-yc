import * as T from 'three'
import { Carve, e, type Paint, tint } from '../carve.ts'
import { v, type V, group, random, TAU, mod } from '../space.ts'
import { type Atelier, brass, bronze, gold, rock, marble, utils, METAL } from './material.ts'
import { race, drop, vanishing, dropAt } from './course.ts'
import { column, cornice, vault } from './masonry.ts'
const aqua: Paint = [0x90ebe9, 8]
const basalt: Paint = [0x44505a, 0]
function standing(c: Carve) {
  // Both polygonal roof lanterns stand on a web of arches.
  vault(c, -415, 12, 339, 121, 137, 105, { pier: 'fluted', fill: 140, span: 17 })
  vault(c, -293, 6, 306, 86, 152, 96, { pier: 'plain', fill: 152, span: 13 })
  vault(c, -556, -13, 285, 97, 156, 109, { span: 16, pier: 'fluted', fill: 159 })
  cornice(c, -419, 150, 367, 365, 142, 15)
  cornice(c, -482, 153, 418, 144, 121, 15)
  vault(c, -513, 154, 304, 75, 189, 96, { span: 14, pier: 'fluted', fill: 188 })
  vault(c, -474, 161, 213, 69, 134, 78, { span: 13, pier: 'plain', stone: basalt })
  column(c, v(-549, 154, 337), 184, 8)
  column(c, v(-474, 154, 321), 185, 7)
  cornice(c, -512, 342, 363, 106, 131, 11)
  c.box(v(-546, 346, 359), 11, 9, 14, marble)
  const shelves = [
    [-421, 151, 237, 66, 77],
    [-350, 152, 174, 74, 95],
    [-280, 147, 257, 74, 42],
    [-406, 203, 163, 76, 87],
    [-271, 154, 167, 77, 125],
    [-449, 234, 167, 88, 75],
  ]
  for (const [x, y, z, w, h] of shelves) vault(c, x, y, z, w, h, 68, { span: 9, pier: 'plain', fill: h })
  for (let i = 0; i < 2; i++) {
    const x = i ? -271 : -504,
      y = i ? 322 : 352,
      z = i ? 236 : 318
    for (const a of [-1, 1])
      for (const b of [-1, 1]) column(c, v(x + 34 * a, y - 8, z + b * 32), 62, 4.76, true)
    for (const a of [-1, 1])
      vault(c, x, y + 47, z + 33 * a + 5, 60, 27, 12, { span: 7, rise: 19, pier: 'none', fill: 26 })
    cornice(c, x, y + 79, z + 42, 87, 87, 9)
    c.cyl(v(x, y + 78, z), v(x, y + 85, z), 27, brass, 12, 19)
    c.cyl(v(x, y + 84, z), v(x, y + 91, z), 19, bronze, 12, 14)
  }
  for (const x of [-449, -384, -317, -260]) column(c, v(x, 148, 162), x < -367 ? 164 : 123, 6.41)
  column(c, v(-296, 149, 207), 152, 5.39)
  column(c, v(-242, 136, 175), 172, 7.05)
  column(c, v(-252, 149, 267), 148, 5.47)
  cornice(c, -269, 312, 283, 89, 79, 11)
  cornice(c, -411, 8, 393, 412, 214, 19)
  for (let k = 0; k < 7; k++) {
    const x = -589 + k * 60
    vault(c, x, -154, 358, 52, 152, 140, { pier: 'plain', span: 8, fill: 154 })
    column(c, v(x, -213, 284), 204, 16)
  }
  c.cyl(v(-480, 222, 299), v(-480, 222, 393), 10.8, bronze, 18)
  c.torus(v(-480, 222, 405), 56, 1.1, brass, 72, 6)
}

function flumes(c: Carve) {
  for (let i = 0; i < 5; i++) {
    for (let k = 0; k < 12; k++) {
      const point = (t: number, s: number, h: number) => race(i, (k + t) / 12, s, h)
      const mat = tint(rock, 0.84 + 0.14 * Math.sin(i * 7 + k * 17))
      c.block(
        point(0, -1.3, -1.81),
        point(0, 1.3, -1.81),
        point(1, 1.3, -1.81),
        point(1, -1.3, -1.81),
        14,
        mat,
        mat,
      )
      for (const s of [-1, 1]) {
        c.block(
          point(0, s * 1.27, 4.7),
          point(0, s * 0.941, 4.7),
          point(1, s * 0.941, 4.7),
          point(1, s * 1.27, 4.7),
          9.2,
          mat,
          mat,
        )
        c.cyl(point(0, s * 1.21, 4.95), point(1, s * 1.21, 4.95), 1.25, brass, 6)
        c.cyl(point(0, s * 1.31, -11.4), point(1, s * 1.31, -11.4), 0.94, bronze, 5)
        c.cyl(point(0, s * 1.31, -8.8), point(1, s * 1.31, -8.8), 0.48, aqua, 5)
      }
    }
  }
}
function wheel(c: Carve) {
  for (const j of [-1, 1]) {
    const z = j * 14
    c.turn(
      v(0, 0, z),
      [
        [44, 2],
        [47, 5],
        [52, 4],
        [52, -4],
        [45, -4],
        [44, 2],
      ],
      brass,
      60,
    )
    c.torus(v(0, 0, z + 4), 49, 1.1, gold, 60, 5)
  }
  for (let i = 0; i < 20; i++) {
    const a = (TAU * i) / 20
    c.place(v(), e(0, 0, a), 1, () => {
      c.box(v(50, 0, 0), 16, 3, 27, bronze, e(0, 0, -0.16))
      c.cyl(v(57, -1, -15), v(57, -1, 15), 1.4, gold, 7)
      if (i % 2 === 0) {
        c.cyl(v(5, 0, 8), v(47, 0, 8), 3.21, brass, 6, 1.83)
        c.cyl(v(5, 0, -8), v(47, 0, -8), 3.21, brass, 6, 1.83)
      }
    })
  }
  c.cyl(v(0, 0, -17), v(0, 0, 21), 13, brass, 24)
  c.cyl(v(0, 0, 21), v(0, 0, 27), 9, bronze, 16)
  c.oval(v(0, 0, 27), 5, 5, 1.98, aqua, undefined, 12)
}
function stream(kit: Atelier, isDrop: boolean) {
  const points: number[] = [],
    ix: number[] = [],
    uv: number[] = []
  const n = isDrop ? 64 : 50,
    w = isDrop ? 29 : 12
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= w; i++) {
      const t = j / n,
        s = i / w
      const k = j * (w + 1) + i
      const leg = Math.min(4, Math.floor(t * 5))
      const p = isDrop ? drop(t, s * 2 - 1) : race(leg, t * 5 - leg, s * 1.95 - 0.975)
      points.push(p.x, p.y, p.z)
      uv.push(s, t)
      if (i < w && j < n) ix.push(k, k + 1, k + w + 2, k, k + w + 2, k + w + 1)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(ix)
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { tick: kit.uniforms.tick, stone: kit.uniforms.stone, fall: { value: isDrop ? 1 : 0 } },
    vertexShader: `varying vec2 q;uniform float tick,fall;
 void main(){
   q=uv;vec3 p=position;
   float rip=.62*sin(uv.x*81.+uv.y*26.-tick*10.)+.41*sin(uv.y*113.-tick*21.);
   p.y+=rip*.79;
   p.z+=rip*(1.+fall*.84)+1.;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader:
      utils +
      `
 varying vec2 q;
 uniform sampler2D stone;
 uniform float tick,fall;
 void main(){
   float u=q.y*mix(6.82,1.,fall)-tick*mix(.91,1.24,fall);
   float x=q.x;
   vec2 noise=texture2D(stone,vec2(x*.35,u*.29)).rg-.78;
   float a=fb(vec2(x*5.6+noise.x,u*4.4));
   float b=fb(vec2(x*26.+.59*a,u*15.6));
   float c=fb(vec2(x*75.+2.*a,u*7.2));
   float glint=pow(sat(.71*b+.55*c+noise.y),4.);
   float brink=(1.-smoothstep(.01,.108,min(x,1.-x)));
   float spray=fall*smoothstep(.73,.997,q.y)*1.18;
   vec3 blue=mix(vec3(.009,.193,.254),vec3(.072,.59,.69),a+.21*fall);
   vec3 col=mix(blue,vec3(.66,.96,1.),c*(.12+fall*.36)+.13*noise.x+glint+.53*brink+spray);
   col+=vec3(.58,.82,.91)*smoothstep(.88,1.,glint+.28*brink+.53*spray);
   gl_FragColor=vec4(col,1.);
 }`,
  })
  return new T.Mesh(g, m)
}

export function waterworks(arch: T.Scene, scene: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material)
  standing(c)
  c.build(arch).name = 'The waterworks'
  const shelf = group(scene)
  shelf.matrixAutoUpdate = false
  flumes(c)
  c.build(shelf)
  shelf.add(stream(kit, false))
  scene.add(stream(kit, true))
  wheel(c)
  const rotor = c.build(scene)
  rotor.position.set(-480, 222, 384)
  const gems = [v(-504, 467, 318), v(-271, 438, 236)].map((p, i) => {
    const g = i ? new T.DodecahedronGeometry(24) : new T.OctahedronGeometry(28)
    c.add(g, [i ? 0x95cfda : 0xb48646, METAL], v(), v(1, 1, 1))
    const edges = new T.EdgesGeometry(g).getAttribute('position')
    for (let j = 0; j < edges.count; j += 2)
      c.cyl(v().fromBufferAttribute(edges, j), v().fromBufferAttribute(edges, j + 1), 1.22, gold, 5)
    const m = c.build(scene)
    m.position.copy(p)
    c.torus(p, 34, 0.92, brass, 58, 6)
    c.build(arch)
    return m
  })
  const beads = group(scene)
  c.oval(v(), 5.36, 5.36, 5.36, [0xffe698, 3], undefined, 12)
  const bead = c.build(beads)
  const splash = group(scene)
  c.oval(v(), 1, 1, 1, aqua, undefined, 5)
  const round = c.build()
  const mat = new T.Matrix4(),
    seed = random(991)
  const dots = Array.from({ length: 288 }, () => [seed(), seed(), seed(), seed(), seed()])
  const foam = new T.InstancedMesh(round.geometry, kit.material, dots.length)
  foam.frustumCulled = false
  splash.add(foam)
  function animate(t: number, eye: V) {
    rotor.rotation.z = t * 1.31
    shelf.matrix.copy(vanishing(eye))
    shelf.matrixWorldNeedsUpdate = true
    gems.forEach((m, i) => m.rotation.set(0.37, t * (i ? 0.4 : -0.35), 0.66))
    const { point, falling } = dropAt(t)
    bead.position.copy(point)
    if (!falling) bead.position.applyMatrix4(shelf.matrix)
    for (const [i, a] of dots.entries()) {
      const s = mod(t * (0.91 + a[1]) + a[0], 1),
        h = 2.23 * a[4] * Math.sin(s * Math.PI)
      const p = drop(0.75 + a[2] * 0.23, (a[3] - 0.5) * 2.1)
      p.x += s * (a[1] - 0.5) * 65
      p.y += a[4] * 40 * s * (1 - s) - s * s * (p.y - 155)
      p.z += s * (15 + a[2] * 32)
      foam.setMatrixAt(i, mat.makeScale(h, h * (1 + s), h).setPosition(p))
    }
    foam.instanceMatrix.needsUpdate = true
  }
  return { animate, bead, shelf, rotor }
}
