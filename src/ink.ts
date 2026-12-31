import * as T from 'three'
import { at, v, group, random, mod, mix, gate, type V, ease } from './space.ts'
import { Carve, onion, PLASTER } from './carve.ts'
import { type Etching, preamble } from './ground.ts'
import { sheetGeometry } from './paper.ts'
import { arch, type Bay } from './arcades.ts'

// [plate x, plate y, perspective depth, projected half-width, bank angle].
// The two ends of the long aqueduct meet at a tangent on the upper arch.
// Their depths differ. The camera follows the shared ray at that instant.
const knots = [
  [1282, 157, 1.09, 39, -0.17],
  [1237, 177, 1.071, 41, 0.01],
  [1219, 242, 1.058, 39, 0.56],
  [1281, 282, 1.059, 19, 1.0],
  [1335, 357, 1.05, 12, 1.34],
  [1361, 424, 1.041, 12, 1.43],
  [1456, 415, 1.22, 9, 0.9],
  [1510, 385, 1.4, 9, -0.05],
  [1449, 355, 1.59, 8, -0.8],
  [1272, 347, 1.74, 7.2, -0.87],
  [1022, 304, 2.12, 5, -0.63],
  [952, 238, 2.45, 5, -0.18],
  [961, 146, 2.68, 4.5, 0.36],
  [1033, 94, 2.94, 3.8, 0.51],
  [893, 73, 2.47, 5, 1.92],
  [774, 44, 2.12, 8, 3.19],
  [839, 13, 2.25, 7, 4.08],
  [1128, -31, 2.58, 6, 4.29],
  [1460, -25, 2.04, 7, 4.51],
  [1624, 61, 1.61, 10, 3.6],
  [1574, 113, 1.405, 11, 2.41],
  [1409, 135, 1.232, 11, 2.36],
  [1337, 144, 1.143, 15, 2.72],
  [1282, 157, 1.09, 39, 2.97],
]
const end = knots.length - 1
const course = new T.CatmullRomCurve3(
  knots.slice(0, end).map(([x, y, d]) => v(x, y, d)),
  true,
  'catmullrom',
  0.4,
)
// Local level is measured from a horizon above the drawing. The two
// aqueducts share the same tangent at the bend but sit at different
// depths. On each physical run the hydraulic head strictly decreases.
export const channelHorizon = -208,
  bend = 15
export function flowSample(s: number, farEnd = false) {
  const f = mod(s, end)
  const a = Math.floor(f),
    b = a + 1
  const p = course.getPoint(f / end)
  const band = mix(knots[a][3], knots[b][3], f - a)
  const angle = mix(knots[a][4], knots[b][4], f - a)
  const start = (knots[0][1] - channelHorizon) * knots[0][2]
  const low = (knots[5][1] - channelHorizon) * knots[5][2]
  let level
  if (f < 5) {
    const h = (i: number) => (knots[i][1] - channelHorizon) * knots[i][2]
    level = mix(h(a), h(b), f - a)
  } else if (f < bend || (f === bend && farEnd)) {
    level = mix(low, low + 29, (f - 5) / (bend - 5))
  } else {
    level = mix(start - 36, start, (f - bend) / (end - bend))
  }
  return { x: p.x, y: p.y, d: level / (p.y - channelHorizon), span: band, angle }
}
export const bubbleAt = (t: number) => flowSample(((t - 1.55) * end) / 10)
export function beadPoint(t: number) {
  const b = bubbleAt(t)
  // Keep the silver highlight just in front of the wheel as the race
  // doubles back behind its spokes. Both share one sightline.
  return at(b.x, b.y - 3, Math.min(b.d - 0.052, 1.018))
}
function floatAt(s: number, u: number, y = 0, depth = 0, farEnd = false) {
  const { x, y: cy, d, span, angle } = flowSample(s, farEnd)
  // Half twist: crossing the seam exchanges the near and far banks.
  const a = s >= end - 0.00001 ? knots[end][4] : angle
  return at(x + span * u * Math.cos(a), cy + span * u * Math.sin(a) - y, d + depth - 0.023 * u)
}
function wave(ink: Etching, lo: number, hi: number, divs: number, waterfall = false) {
  const geo = sheetGeometry(waterfall ? 55 : 9, divs, (u, w) =>
    floatAt(mix(lo, hi, w), u * 2 - 1, 1.1, -0.002, hi === bend),
  )
  const material = ink.custom(
    preamble +
      `
   uniform float drop;
   uniform float run;
   void main(){
    vec2 uv=st;
    float offset=uv.y*run-tick*(drop*.775+.25);
    vec2 uv2=vec2(uv.x*1.37,offset);
    float noise=texture2D(ground,uv2*vec2(.55,1.3)).a-.5;
    float fiber=texture2D(ground,uv2*vec2(.45,.33)+vec2(noise*.019,.15)).g;
    float streak=texture2D(ground,uv2*vec2(.72,.8)+vec2(.33+noise*.017,.22)).g;
    float wave=texture2D(ground,uv2*vec2(.41,2.9)).b;
    float z=texture2D(ground,uv2*vec2(.8,1.2)).r;
    float f=pow(1.-abs(uv.x-.5)*2.,.88);
    float roll=exp(-13.*abs(uv.y-.235-noise*.28));
    float foam=smoothstep(.91,.998,uv.y)*drop;
    float fleck=smoothstep(.563,.797,fiber+.12*noise+roll*.25+foam*.4);
    float stripe=smoothstep(.614,.854,streak+noise*.066+wave*.12);
    float light=(1.-smoothstep(.006,.11,f))*.81+fleck*.95+stripe*.78+roll*.37;
    light+=smoothstep(.78,.9,wave+z*.1)*.45;
    vec3 col=vec3(.027,.047,.088)+vec3(.092,.109,.163)*(fiber+.45*noise);
    col+=vec3(.89,.907,1.)*light;
    gl_FragColor=vec4(atmosphere(col,P),1.);
   }
 `,
    { drop: { value: waterfall ? 1 : 0 }, run: { value: waterfall ? 0.52 : (hi - lo) * 0.63 } },
  )
  material.vertexShader = material.vertexShader
    .replace('void main(){', 'uniform float tick;uniform float drop;void main(){')
    .replace(
      'P=world.xyz;',
      `
  float surge=sin(uv.y*13.-tick*15.70796+uv.x*23.)*.65+sin(uv.x*93.+uv.y*29.-tick*31.41592)*.43;
  world.xyz+=vec3(surge*(.47+drop*.81),surge*(.46+drop*.6),surge*.67);
  P=world.xyz;`,
    )
  return new T.Mesh(geo, material)
}

// The upper run hinges on the lip-side pier. As the camera translates
// to the workshop, preserve the common ray at the other end too.
export function channelPose(eye: V) {
  const hinge = floatAt(19, 0),
    near = floatAt(bend, 0),
    far = floatAt(bend, 0, 0, 0, true)
  const shift = eye.clone().multiplyScalar((1 - near.z / far.z) / (near.x - hinge.x))
  return new T.Matrix4().set(
    1 + shift.x,
    0,
    0,
    -shift.x * hinge.x,
    shift.y,
    1,
    0,
    -shift.y * hinge.x,
    shift.z,
    0,
    1,
    -shift.z * hinge.x,
    0,
    0,
    0,
    1,
  )
}
export function inkworks(parent: T.Group, ink: Etching) {
  const c = new Carve(ink.material)
  const upper = group(parent)
  upper.matrixAutoUpdate = false
  // Masonry arches carry the weight at the lip of the fall.
  for (let i = 0; i < 5; i++) {
    const seg = 22.83 - i * 0.612
    const left = flowSample(seg),
      right = flowSample(seg - 0.612)
    const p: Bay = (t, h, z) => {
      const x = mix(left.x, right.x, t)
      const height = mix(left.y, right.y, t) + 9
      return at(x, height + 347 - h, mix(left.d, right.d, t) + 0.034 - z * 0.00032)
    }
    // Carry the side of the aqueduct down into the fog.
    for (const f of [0, 1]) {
      const cap = p(f, 0, 0)
      const foot = cap.clone().add(v(0, -860, 0))
      c.rod(cap, foot, 12, 23, 0x524d49)
    }
    arch(
      c,
      p,
      0,
      1,
      0,
      346,
      Math.abs(right.x - left.x) * 0.404,
      0,
      78,
      { wall: 0x807568, crown: 0x998571, reveal: 0x302f31 },
      2,
      0.083,
    )
  }
  for (const [start, stop, pieces] of [
    [5.06, bend, 125],
    [bend, 19, 80],
    [19, 22.86, 65],
  ]) {
    for (let i = 0; i < pieces; i++) {
      const a = mix(start, stop, i / pieces),
        b = mix(start, stop, (i + 1) / pieces)
      const thickness = flowSample(a).span * (0.16 + 1.12 * ease(Math.abs(a - bend), 0, 0.3))
      c.block(
        floatAt(a, -1, 0, 0.014),
        floatAt(b, -1, 0, 0.014, stop === bend),
        floatAt(b, 1, 0, 0.014, stop === bend),
        floatAt(a, 1, 0, 0.014),
        thickness,
        0x49433f,
        0x605852,
      )
      for (const s of [-1, 1]) {
        const first = floatAt(a, s * 1.075, 1.36, -0.009),
          last = floatAt(b, s * 1.075, 1.36, -0.009, stop === bend)
        c.cyl(first, last, 1.89, [0xcbb79b, PLASTER], 5, 1.89, false)
      }
    }
    c.build(start === bend ? upper : parent)
  }
  upper.add(wave(ink, bend, 19, 85))
  parent.add(
    wave(ink, 0, 2.12, 53, true),
    wave(ink, 2.12, 5.34, 56),
    wave(ink, 5, bend, 130),
    wave(ink, 19, 22.95, 80),
    wave(ink, 22.95, end, 8),
  )
  const bead = group(parent),
    inside = new Carve(ink.material)
  inside.oval(v(), 7, 7, 7, [0xa8bcda, 2], undefined, 28)
  inside.torus(v(0, 0, -1), 7.1, 1.19, [0x121823, 9], 38, 6)
  inside.torus(v(), 6.7, 0.68, onion, 32, 6)
  inside.oval(v(2.6, 2.5, 5.6), 2.32, 2.31, 1.49, onion)
  inside.build(bead)
  const n = 236,
    rand = random(205)
  const g = new T.InstancedMesh(new T.SphereGeometry(1, 6, 5), ink.material, n)
  const pigment = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4)
  const seeds = Array.from({ length: n }, (_, i) => {
    const bright = i % 3 !== 0 ? rand() * 0.23 + 0.74 : 0.13
    pigment.setXYZW(i, bright * 0.91, bright * 0.95, bright, 5)
    return [rand(), rand(), rand(), rand(), rand()]
  })
  g.geometry.setAttribute('pigment', pigment)
  g.frustumCulled = false
  parent.add(g)
  const mat = new T.Matrix4(),
    pos = v()
  return {
    bead,
    update(t: number, eye?: V) {
      if (eye) upper.matrix.copy(channelPose(eye))
      else upper.matrix.identity()
      upper.matrixWorldNeedsUpdate = true
      bead.position.copy(beadPoint(t))
      bead.scale.setScalar((-bead.position.z / 1360) * (0.77 + 0.36 * gate(t, 0.2, 1.6, 11.2, 12.5)))
      for (let i = 0; i < n; i++) {
        const [r, a, w, j, k] = seeds[i]
        const s = mod(r + t * (1 + Math.floor(w * 6) * 0.25), 1)
        const x = 1181 + j * 84,
          y = 228 + (j - 0.15) * 39
        const radius = (0.17 + 0.7 * k) * Math.sin(Math.PI * s)
        let sx = radius,
          sy = radius
        if (i < 82) {
          pos.copy(at(x, y + 160 * a * s * s, 1.043 - k * 0.025))
          sx *= 0.79
          sy *= 1 + 9 * s
        } else {
          pos.copy(at(x + (a - 0.48) * 56 * s, y - 85 * s * (1 - s) * k + s * s * 15, 1.008 - 0.024 * s))
          sx *= 1.65
          sy *= 1.8
        }
        g.setMatrixAt(i, mat.makeScale(sx, sy, radius).setPosition(pos))
      }
      g.instanceMatrix.needsUpdate = true
    },
  }
}
