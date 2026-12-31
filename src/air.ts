import * as T from 'three'
import { type Etching, preamble } from './ground.ts'
import { at, v, TAU, group, random, ease, mix, frac, H, clamp } from './space.ts'
import { sheetGeometry, ribbonPoint } from './paper.ts'
import { type Direction } from './direction.ts'
import { type Brush, leaf } from './leaf.ts'

export function paperFlight(scene: T.Scene, stage: T.Group, ink: Etching, mark: Brush) {
  const loose = group(stage)
  const rand = random(905)
  const geo = sheetGeometry(9, 8, (u, w) =>
    v(u - 0.5, 0.5 - w, 0.13 * Math.sin(u * 3.14 + w) * Math.cos(w * 3)),
  )
  const paper = ink.custom(
    preamble +
      `
   void main(){
    vec3 n=normalize(N);
    float k=abs(dot(n,normalize(vec3(.35,.94,-.7))));
    vec3 col=vec3(.98,.898,.804)*(.79+.21*k);
    gl_FragColor=vec4(col,1.);
   }`,
  )
  const gliders = Array.from({ length: 11 }, () => {
    const item = new T.Mesh(geo, paper)
    loose.add(item)
    const width = 43 + rand() * 49
    item.scale.set(width, width * 0.73, width)
    return { item, bias: rand(), spin: rand() * TAU, x: rand(), z: rand() }
  })
  const cover = leaf(scene, ink, mark)
  const transfer = leaf(scene, ink, mark)
  const transferGeo = transfer.mesh.geometry
  const verts = transferGeo.getAttribute('position'),
    uv = transferGeo.getAttribute('uv')
  transfer.mesh.frustumCulled = false
  return (d: Direction, aspect: number, zoom: number) => {
    loose.visible = d.stage.studio
    for (const [i, { item, bias, spin, x, z }] of gliders.entries()) {
      const u = frac(d.t / 16 + bias)
      // Some sheets drift down, some fall to the right workshop and
      // others fall away from the lens toward the distant gallery.
      if (i % 3 === 0) {
        item.position.set(
          -454 + 1121 * x + Math.sin(u * 14 + spin) * 66,
          585 - u * 1642,
          -582 - 1080 * z - 461 * u,
        )
      } else if (i % 3 === 1) {
        item.position.set(-1080 + u * 1920, -178 - z * 562 + Math.cos(spin + u * 19) * 52, -503 - 760 * x)
      } else {
        item.position.set(
          -236 + 628 * x + Math.sin(spin + u * 17) * 57,
          -163 - z * 390 + u * 185,
          -122 - u * u * 4410,
        )
      }
      const visibility = ease(u, 0, 0.09) * (1 - ease(u, 0.9, 1))
      const s = item.scale.x
      item.visible = visibility > 0.001
      item.scale.y = s * 0.73 * visibility
      item.rotation.set(u * TAU * 2 + spin, spin + Math.sin(15 * u), u * TAU + spin)
    }
    const sweep = d.t >= 34.44 && d.t <= 36.95
    cover.mesh.visible = sweep
    if (sweep) {
      const f = d.glow
      const depth = 0.026 + 0.025 * (1 - f)
      const u = mix(-1.66, 1.66, (d.t - 34.44) / 2.51)
      const a = d.angle
      const span = (H * Math.max(1.3, aspect) * depth) / zoom
      const p = at(d.x, d.y, depth).add(d.eye)
      p.x += Math.cos(a) * u * span
      p.y += Math.sin(a) * u * span
      cover.mesh.position.copy(p)
      cover.mesh.rotation.set(0.033, 0.036, d.angle + 0.281 * (d.t - 35.72))
      const w = span * (0.62 + 1.47 * f)
      cover.mesh.scale.set(w, w * 0.96, w)
    }
    transfer.mesh.visible = d.t >= 53.2 && d.t < 60.2
    if (transfer.mesh.visible) {
      // Map both sheets to the same developable strip to avoid clipping.
      const front = mix(-0.21, 1.14, ease(d.t, 53.21, 60.1))
      for (let i = 0; i < verts.count; i++) {
        const r = uv.getX(i),
          s = uv.getY(i)
        const u = 0.537 + r * 0.3,
          vv = clamp(front + 0.197 * s, 0.002, 0.998)
        const pt = ribbonPoint(u, vv)
        const depth = vv > 0.004 ? 1.04 : -3
        verts.setXYZ(i, pt.x, pt.y + depth, pt.z + depth * 1.77)
      }
      verts.needsUpdate = true
    }
  }
}

export function motes(parent: T.Group) {
  const g = new T.BufferGeometry()
  const rand = random(114),
    p: number[] = []
  for (let i = 0; i < 1274; i++) {
    const pt = at(-30 + rand() * 1800, rand() * 981, 0.35 + rand() * 2.07)
    p.push(pt.x, pt.y, pt.z)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  const mat = new T.ShaderMaterial({
    uniforms: { clock: { value: 0 } },
    vertexShader: `
    uniform float clock;
    varying float a;
    void main(){
     float id=position.x*.66+position.z;
     vec3 q=position+vec3(26.*sin(clock*.314159+id),38.*cos(clock*.471239+id),12.*sin(clock*.15708));
     vec4 mv=modelViewMatrix*vec4(q,1.);
     a=(.08+.32*pow(abs(cos(clock*.7853982+id)),6.));
     gl_Position=projectionMatrix*mv;
     gl_PointSize=clamp(2380./(-mv.z),1.1,4.1);
    }`,
    fragmentShader: `
    varying float a;
    void main(){
      gl_FragColor=vec4(1.,.947,.847,a*(1.-smoothstep(.02,.49,length(gl_PointCoord-.5))));
    }`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  parent.add(new T.Points(g, mat))
  return (t: number) => (mat.uniforms.clock.value = t)
}
