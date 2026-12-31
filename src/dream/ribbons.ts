import * as T from 'three'
import { Carve, tint, type Paint } from '../carve.ts'
import { v, random, TAU, mix, type V } from '../space.ts'
import { expression } from './portrait.ts'
import { mnemosyne, foot, summit, turn, origin, spiralPoint, bridge } from './coil.ts'
import { palette, expose, gold, brass, marble, bronze, VELVET, GLOW, type Atelier } from './material.ts'

const electric: Paint = [0x73f1fd, GLOW]
type Strip = (u: number, w: number, d?: number) => V
function helix(into: T.Scene, kit: Atelier) {
  const c = new Carve(kit.material)
  function band(p: Strip, n: number, paint: Paint) {
    c.grid(n, 32, (u, t) => p(u, 2 * t - 1, 0), paint)
    c.grid(n / 2, 8, (u, t) => p(u, 2 * t - 1, 9), [0x344554, VELVET])
    for (const w of [-1, 1]) {
      c.grid(n, 1, (u, t) => p(u, w, 9 * t), brass)
      c.grid(n, 1, (u, t) => p(u, w * (0.947 + 0.053 * t), -0.33), gold)
      c.grid(n, 1, (u, t) => p(u, w * (0.923 + 0.021 * t), -0.42), tint(bronze, 0.95))
      c.grid(n / 2, 1, (u, t) => p(u, w * 1.003, 1.85 + t * 1.2), electric)
    }
  }
  for (const s of [-1, 1]) {
    const shape: Strip = (u, t, d) => spiralPoint(s, mix(foot, summit, u), t, d)
    band(shape, 1216, s < 0 ? marble : [0xd1dde4, 1])
    c.grid(2, 23, (u, t) => shape(1, 2 * t - 1, u * 9), gold)
    // Both faces use the same sculpted features as the world on the other
    // side of the mirror. The transform returns them to a frontal view.
    c.place(
      origin(s),
      new T.Euler(0, turn(s), 0),
      v(s < 0 ? 0.992 : 0.944, s < 0 ? 0.98 : 1.032, s < 0 ? 1.02 : 0.973),
      () => {
        c.place(v(0, 0, -131), new T.Euler(0, 0.36 - Math.PI / 2), 1, () => {
          c.place(v(0, -821, 141), undefined, 1, () => expression(c))
        })
      },
    )
  }
  band(bridge, 116, marble)
  c.build(into).name = 'The double spiral'
}

const zenith = `varying vec3 n,p;
void main(){
 n=mat3(modelMatrix)*normal;
 p=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

// A second eye looking out of the smaller globe. The image on the glass
// is rendered from the current state of the entire first world.
function memory(scene: T.Scene, inside: T.Texture) {
  const shader = new T.ShaderMaterial({
    uniforms: { inside: { value: inside } },
    vertexShader: zenith,
    fragmentShader: `
    varying vec3 n,p;
    uniform sampler2D inside;
    void main(){
      vec3 V=normalize(cameraPosition-p);
      vec3 N=normalize(n);
      float f=clamp(dot(N,V),0.,1.);
      vec3 R=reflect(-V,N);
      vec2 dir=N.xy-.20*V.xy;
      vec2 lens=.5+dir*(.478+.059*(1.-f));
      vec3 c=texture2D(inside,lens).rgb;
      float spec=pow(max(0.,dot(R,normalize(vec3(.49,.65,.61)))),77.);
      float ring=exp(-abs(f-.16)*21.);
      c=c*(1.07-.69*pow(1.-f,3.))+.59*spec;
      c+=vec3(.3,.89,1.)*(.74*ring+.63*pow(1.-f,2.));
      c+=vec3(1.,.82,.53)*exp(-abs(R.y-.74+.2*R.x)*24.)*.25;
      gl_FragColor=vec4(c,1.);
    }`,
  })
  const lens = new T.Mesh(new T.SphereGeometry(77, 72, 48), shader)
  lens.position.copy(mnemosyne)
  lens.name = 'The first world'
  scene.add(lens)
}

function moons(scene: T.Scene, kit: Atelier) {
  const rng = random(90210)
  const c = new Carve(kit.material)
  const locations = [
    [-557, 413, 127, 48],
    [536, 747, 149, 31],
    [-37, 864, -88, 39],
    [92, 306, 347, 26],
    [-244, 927, 367, 24],
    [565, 221, 53, 70],
    [-599, 962, -332, 64],
    [416, 349, 212, 24],
    [268, 1017, -193, 22],
    [745, 590, -4, 12],
    [-651, 677, -339, 35],
    [-86, 374, 147, 17],
    [71, 945, 223, 24],
    [-375, 414, 245, 13],
    [338, 826, 315, 18],
    [46, 929, 186, 14],
    [-395, 261, 147, 17],
    [602, 473, 72, 21],
    [-367, 671, 231, 12],
    [270, 482, 234, 9],
  ]
  for (let i = 0; i < 79; i++) {
    const side = i % 2 ? 1 : -1,
      x = side * (104 + rng() * 900)
    locations.push([x, 100 + rng() * 1050, -350 - rng() * 1400, 4 + 21 * rng() ** 3])
  }
  for (let i = 0; i < 12; i++) {
    const s = i % 2 ? 1 : -1
    locations.push([s * (582 + 280 * rng()), 156 + rng() * 832, rng() * 440, 5 + rng() * 12])
  }
  const materials: Paint[] = [gold, marble, [0x42748b, 2], [0x233747, 2], brass]
  const batches = materials.map((m, j) => {
    c.oval(v(), 1, 1, 1, m, undefined, 28)
    if (j % 2 === 0) c.torus(v(), 1.1, 0.026, brass, 48, 6)
    if (j === 4) c.torus(v(), 1.18, 0.013, electric, 48, 6)
    const batch = new T.InstancedMesh(
      c.build().geometry,
      kit.material,
      Math.ceil(locations.length / materials.length),
    )
    batch.frustumCulled = false
    scene.add(batch)
    return batch
  })
  const obj = new T.Object3D()
  // These two tiny suns ride *inside* the spirals, one in each temple.
  for (const s of [-1, 1]) {
    c.oval(origin(s), 39, 39, 39, s > 0 ? electric : [0xffac4c, GLOW], undefined, 40)
    c.torus(origin(s), 68, 2, gold, 90, 6)
    c.torus(origin(s), 81, 1, brass, 90, 6)
  }
  c.build(scene)
  return (t: number) => {
    for (let i = 0; i < batches.length; i++) batches[i].count = 0
    for (const [i, [x, y, z, r]] of locations.entries()) {
      const phase = TAU * ((t / 64) * ((i % 3) + 1) + i * 0.5378)
      obj.position.set(x + Math.cos(phase) * 14, y + Math.sin(phase) * 21, z + 44 * Math.sin(0.5 * phase))
      obj.rotation.set(0.34 * phase, phase * 0.63, 0.34 * Math.cos(phase))
      obj.scale.setScalar(r)
      obj.updateMatrix()
      const b = batches[i % batches.length]
      b.setMatrixAt(b.count++, obj.matrix)
    }
    for (const b of batches) b.instanceMatrix.needsUpdate = true
  }
}

export function infinity(r: T.WebGLRenderer, day: Atelier, image: T.Texture, small: boolean) {
  const kit = palette(day.albedo, day.sky)
  kit.uniforms.dusk.value = 0.27
  kit.uniforms.sun.value.set(-0.55, 0.88, 0.45).normalize()
  kit.glow(v(-45, 535, 148), 275)
  kit.glow(v(260, 597, 0), 292)
  kit.glow(v(-260, 603, 0), 290)
  const scene = new T.Scene(),
    arch = new T.Scene()
  helix(arch, kit)
  const dispose = expose(r, arch, kit, small, true)
  scene.add(arch)
  const animate = moons(scene, kit)
  memory(scene, image)
  scene.background = new T.Color(0.015, 0.033, 0.058)
  return { scene, animate, kit, dispose }
}
