import * as T from 'three'
import { type V, group, v, offset, midpoint, TAU, random, mix } from './space.ts'
import { Carve, type Finish, e, tint, SKIN, HAIR, LINEN, orient } from './carve.ts'
import {
  coat,
  skin,
  linen,
  hair,
  apron,
  stitch,
  shoe,
  shadeCloth,
  tailor,
  type Contour,
} from './figures.ts'

const profile: Contour[] = [
  [-5.95, 0.72, 1.5, 0, 2.48],
  [-5.76, 1.68, 2.7, 0, 1.88],
  [-5.28, 2.21, 3.24, 0, 1.38],
  [-4.87, 2.77, 3.76, 0, 0.8],
  [-4.14, 3.54, 4.4, 0, 0.29],
  [-3.37, 4.28, 4.91, 0, -0.13],
  [-2.65, 4.66, 5.28, 0, -0.65],
  [-1.58, 4.84, 5.42, 0, -0.85],
  [-0.98, 4.94, 5.56, 0, -0.99],
  [-0.38, 4.96, 5.47, 0, -0.94],
  [0.48, 5.1, 5.54, 0, -0.88],
  [1.06, 5.21, 5.97, 0, -0.85],
  [1.69, 5.27, 6.11, 0, -0.92],
  [2.71, 5.18, 6.04, 0, -0.99],
  [3.81, 4.83, 5.76, 0, -1.06],
  [4.81, 4.27, 5.21, 0, -1.12],
  [5.72, 3.62, 4.24, 0, -1.12],
  [6.33, 2.54, 3.13, 0, -1.1],
  [6.86, 0.12, 0.3, 0, -0.91],
]
const shadeSkin = tint(skin, 0.7),
  pink: Finish = [0xa65b42, SKIN]
const locks: Finish = [0x211a16, HAIR],
  brow: Finish = [0x31221c, HAIR]
const darkEye: Finish = [0x110e0e, HAIR]
function visage(c: Carve) {
  // A jaw, cheeks and forehead share a continuous surface. Local ridges
  // at the eye sockets and cheekbones keep a readable backlit profile.
  c.grid(
    48,
    profile.length - 1,
    (s, t) => {
      const [y, w, d, , z = 0] = profile[Math.round((profile.length - 1) * t)],
        a = TAU * s
      const x = w * Math.sin(a),
        front = Math.max(0, Math.cos(a))
      const socket =
        Math.exp(-Math.pow((Math.abs(x) - 2) / 1.23, 2) - Math.pow((y - 0.21) / 0.86, 2)) * 0.44
      const cheek =
        Math.exp(-Math.pow((Math.abs(x) - 2.91) / 1.32, 2) - Math.pow((y + 1.58) / 1.5, 2)) * 0.58
      return v(x, y, z + d * Math.cos(a) + front * (cheek - socket))
    },
    skin,
    true,
  )
  // Bridge through tip, alae and columella.
  tailor(
    c,
    [
      [-2.32, 0.38, 0.33, 0, 4.69],
      [-2.03, 0.97, 0.65, 0, 4.87],
      [-1.81, 0.9, 1.02, 0, 5.16],
      [-1.53, 0.64, 1.21, 0, 5.26],
      [-1.17, 0.59, 0.86, 0, 5.11],
      [-0.39, 0.52, 0.58, 0, 4.93],
      [0.29, 0.53, 0.44, 0, 4.72],
      [0.91, 0.87, 0.53, 0, 4.53],
      [1.3, 1.01, 0.56, 0, 4.38],
    ],
    skin,
    18,
  )
  for (const s of [-1, 1]) {
    c.oval(v(s * 0.73, -1.87, 4.72), 0.56, 0.36, 0.56, skin, e(0.17, 0), 12)
    c.oval(v(s * 0.68, -2.12, 5.01), 0.28, 0.116, 0.316, shadeSkin, undefined, 8)
    const rot = e(0, s * 0.39, -s * 0.063)
    c.place(v(s * 2.16, 0.13, 3.931), rot, 1, () => {
      c.oval(v(0, 0.02, 0.0), 1.03, 0.356, 0.472, [0xe2b896, SKIN], undefined, 14)
      c.oval(v(-0.14 * s, 0.024, 0.436), 0.303, 0.304, 0.142, darkEye, undefined, 12)
      c.oval(v(-0.18 * s, 0.146, 0.563), 0.074, 0.066, 0.03, [0xfce3bf, 5], undefined, 6)
      c.pipe(
        [
          v(-0.97, -0.01, 0.22),
          v(-0.47, 0.24, 0.52),
          v(0.21, 0.29, 0.55),
          v(0.75, 0.19, 0.4),
          v(1.16, 0.01, 0.085),
        ],
        (t) => 0.071 + Math.sin(Math.PI * t) * 0.065,
        hair,
        14,
        6,
      )
      c.pipe([v(-1.03, -0.08, 0.13), v(0, -0.337, 0.41), v(1, -0.01, 0.15)], 0.063, tint(skin, 0.9), 11, 5)
      c.pipe(
        [
          v(-1.25 * s, 0.85, 0.84),
          v(-0.55 * s, 1.09, 0.946),
          v(0.55 * s, 1.13, 0.91),
          v(1.39 * s, 0.84, 0.509),
        ],
        (t) => 0.065 + 0.18 * Math.pow(Math.sin(Math.PI * t), 0.66),
        brow,
        18,
        7,
      )
    })
    c.place(v(4.83 * s, -0.8, -0.95), e(-0.12, 0.28 * s, 0.09 * s), 1, () => {
      c.oval(v(), 0.72, 1.64, 1.01, skin, undefined, 14)
      c.oval(v(0.552 * s, 0.05, 0), 0.244, 1.05, 0.633, shadeSkin, undefined, 12)
      c.pipe(
        [
          v(0.62 * s, -0.56, 0.22),
          v(0.63 * s, 0.39, 0.56),
          v(0.64 * s, 1.12, 0.19),
          v(0.64 * s, 0.94, -0.44),
          v(0.61 * s, 0.13, -0.64),
          v(0.63 * s, -0.97, -0.02),
        ],
        (t) => 0.066 + 0.117 * Math.sin(t * Math.PI),
        skin,
        19,
        6,
      )
      c.oval(v(0.64 * s, -0.27, 0.44), 0.209, 0.36, 0.25, tint(skin, 0.94), undefined, 9)
      c.pipe(
        [v(4.3 * s - 4.83 * s, 1.7, 1.34), v(-0.28 * s, 0.945, 1.845), v(-0.29 * s, 0.26, 1.83)],
        (t) => 0.66 * (1 - t) + 0.12,
        hair,
        11,
        7,
      )
    })
  }
  for (const i of [-1, 1]) {
    c.oval(v(i * 0.54, -3.2, 4.68), 0.88, 0.214, 0.334, pink, e(0, 0.18 * i, -0.1 * i), 14)
  }
  c.oval(v(0, -3.62, 4.64), 1.22, 0.25, 0.38, tint(pink, 1.12), undefined, 15)
  c.pipe(
    [
      v(-1.49, -3.46, 4.53),
      v(-0.5, -3.41, 4.971),
      v(0, -3.45, 4.996),
      v(0.63, -3.41, 4.98),
      v(1.53, -3.46, 4.53),
    ],
    0.063,
    tint(pink, 0.54),
    14,
    5,
  )
}

function coiffure(c: Carve, variant: number, detail = true) {
  const rand = random(328 + variant)
  c.oval(v(0, 3, -1.83), 5.72, 4.8, 6.24, hair, e(0.16), 28)
  c.oval(v(0, 1, -4.51), 5.21, 5.62, 3.16, hair, undefined, 24)
  // Follow the grain of individual locks all the way around the head.
  for (let k = 0; k < 4; k++) {
    const n = [17, 20, 17, 10][k]
    for (let i = 0; i < n; i++) {
      const a = (TAU * (i + 0.43 * rand())) / n,
        fa = Math.cos(a)
      if (k === 0 && fa > -0.28) continue
      const d = [0.89, 0.98, 0.81, 0.46][k]
      const r = mix(1.12, 1.93, rand()) * (variant === 1 ? 0.9 : 1.04)
      const P = v(
        Math.sin(a) * 5.18 * d,
        [-2.13, 0.38, 3.51, 6.11][k] +
          Math.max(fa, -0.34) * [3.6, 4.32, 1.65, 0.87][k] +
          0.77 * (rand() - 0.5),
        fa * 5.93 * d - 1.74,
      )
      const shade = tint(locks, 0.75 + 0.45 * rand())
      const rot = e(-0.27 + 0.25 * rand(), a, (rand() - 0.5) * 1.32)
      c.place(P, rot, r, () => {
        c.oval(v(), 1.19, 1.32, 0.97, shade, undefined, detail ? 15 : 6)
        if (!detail) return
        const phase = rand() * 4.37
        const spiral = (t: number, off = 0) => {
          const a = phase + t * 4.55,
            b = 1 - t * 0.42 + off
          return v(b * Math.sin(a), b * Math.cos(a) * 1.19, 0.52 + 0.4 * t + Math.sin(t * 3.14) * 0.16)
        }
        c.pipe(
          Array.from({ length: 7 }, (_, j) => spiral(j / 6)),
          (t) => 0.06 + 0.37 * Math.sin(t * Math.PI) ** 0.7,
          tint(shade, 0.89),
          16,
          8,
        )
        for (let k = 0; k < 3; k++) {
          const offset = 0.16 * (k - 1)
          c.pipe(
            Array.from({ length: 7 }, (_, j) => {
              const u = j / 6
              const p = spiral(u, offset)
              p.z += Math.sin(u * Math.PI) ** 0.7 * (0.42 - Math.abs(offset) * 0.18)
              return p
            }),
            (t) => 0.006 + 0.023 * Math.sin(t * Math.PI),
            tint(shade, 1.56 + rand() * 0.48),
            15,
            4,
          )
        }
        if (rand() > 0.54)
          c.pipe(
            [
              v(-0.73, 0.21, 0.2),
              v(-1.25, 0.82, 0.24),
              v(-1.19, 1.38, 0.52),
              v(-0.72, 1.48, 0.65),
              v(-0.23, 1.04, 0.88),
            ],
            (t) => 0.014 + 0.036 * (1 - t),
            tint(locks, 1.67),
            10,
            5,
          )
      })
    }
  }
  for (let i = 0; i < 8; i++) {
    const x = rand() * 8 - 4
    const z = 4.84 - 0.16 * x * x
    c.pipe(
      [
        v(x + 0.68, 5.5, z - 0.61),
        v(x, 4.2, z),
        v(x - 1, 3.51, z + 0.52),
        v(x - 0.69, 1.78 + 1.14 * rand(), z + 0.88),
        v(x + 0.18, 1.73 + rand(), z + 0.62),
      ],
      (t) => 0.027 + 0.445 * (1 - t),
      tint(locks, 0.68 + rand() * 0.52),
      17,
      7,
    )
  }
}

function jacket(c: Carve, hero: boolean) {
  const cloth: Finish = hero ? coat : [0x252326, LINEN]
  const torso: Contour[] = [
    [-1, 6.9, 4.9],
    [0.4, 7, 4.5],
    [1.5, 7.5, 4.86],
    [2.3, 7.9, 5.14],
    [3.4, 7.7, 5.12],
    [5, 7.59, 5.1],
    [7, 8.11, 5.37],
    [10, 9, 5.83],
    [12, 9.41, 5.94],
    [15, 9.89, 5.96],
    [16.8, 9.72, 5.4],
    [17.9, 8.92, 4.98],
    [18.6, 7.21, 4.35],
    [19.38, 4.04, 3.6],
    [20, 2.91, 3.04],
  ]
  tailor(c, torso, cloth, 48, 0.075, 9)
  for (const s of [-1, 1]) {
    c.pipe(
      [
        v(s * 1.6, 1.13, -5.13),
        v(s * 4, 6.9, -4.87),
        v(s * 6, 11.6, -4.54),
        v(s * 7.1, 15.65, -3.83),
        v(s * 7.46, 17.71, -2.01),
      ],
      (t) => 0.12 + 0.28 * Math.sin(t * Math.PI),
      tint(cloth, 1.13),
      13,
      5,
    )
    c.pipe(
      [v(s * 5.75, 0.3, -2.984), v(s * 6.5, 8, -3.29), v(s * 7.72, 11.3, -3.45), v(s * 8.51, 15, -2.15)],
      0.098,
      tint(cloth, 0.69),
      12,
      4,
    )
    c.oval(v(s * 8.01, 15.48), 3.45, 3.94, 3.45, coat, e(0, 0, 0.37 * s), 16)
  }
  tailor(
    c,
    [
      [18.4, 4.45, 4.45],
      [20.64, 3.23, 3.49],
      [24.24, 3.16, 3.19, 0, 1.08],
      [26.5, 3.2, 3.4, 0, 1.33],
    ],
    skin,
    20,
  )
  tailor(
    c,
    [
      [18.66, 4.18, 4.46],
      [20.6, 3.61, 3.87],
      [21.27, 3.57, 3.84],
    ],
    linen,
    32,
    0.04,
  )
  tailor(
    c,
    [
      [18.44, 4.92, 4.84],
      [20.4, 4.02, 4.18],
      [20.65, 3.79, 4.18],
    ],
    tint(coat, 1.46),
    40,
    0.026,
    13,
    0.16,
    TAU - 0.16,
  )
  if (hero) {
    tailor(
      c,
      [
        [0, 7.63, 5.85],
        [3, 8.02, 5.98],
        [9, 8.93, 6.49],
        [13.38, 10.26, 6.43],
        [14.17, 10.06, 6.5],
      ],
      apron,
      30,
      0.036,
      7,
      -0.83,
      0.83,
    )
    for (const s of [-1, 1]) {
      const curve = new T.CatmullRomCurve3([
        v(5.61 * s, 12.26, 5.76),
        v(5.85 * s, 16.15, 4.74),
        v(5.87 * s, 18.89, 2.13),
        v(5.71 * s, 19.38, -0.95),
        v(s * 5.6, 17.98, -3.74),
        v(s * 4.56, 13.79, -5.42),
        v(3.4 * s, 9.82, -5.97),
        v(1.45 * s, 5, -5.53),
        v(0.15 * s, 0.5, -5.24),
      ])
      c.grid(
        6,
        36,
        (u, w) => {
          const p = curve.getPoint(w)
          p.x += (u - 0.5) * 1.82
          p.z += 0.1 * Math.cos(u * 12) * Math.cos(Math.PI * w)
          return p
        },
        apron,
      )
      for (const sign of [-1, 1]) {
        c.pipe(
          curve.points.map((pt) => offset(pt, sign * 0.78, 0, 0.0)),
          0.066,
          sign === 1 ? stitch : tint(apron, 0.66),
          32,
          4,
        )
      }
    }
  }
}

function skirts(c: Carve, hero: boolean) {
  const folds: Contour[] = [
    [-39, 16.43, 11.22, 0, -1.2],
    [-38.64, 16.63, 11.41, 0, -1.15],
    [-37, 16.21, 11, 0, -1.06],
    [-30, 14.36, 9.68, 0, -0.67],
    [-25, 13.31, 9.02, 0, -0.24],
    [-19, 12.27, 8.87],
    [-15, 11.06, 8.25],
    [-10, 10.02, 7.31],
    [-5, 8.96, 6.68],
    [0, 7.34, 5.15],
    [1.4, 7.1, 4.88],
  ]
  tailor(c, folds, tint(coat, 0.91), 52, 0.118, 9, 0.13, TAU - 0.13)
  tailor(c, folds.slice(0, 3), shadeCloth, 48, 0.12, 9)
  if (hero) {
    const cloth: Contour[] = folds.slice(2).map(([h, w, d, x, z]) => [h + 1, w + 1.51, d + 1.5, x, z])
    tailor(c, cloth, apron, 38, 0.048, 7, -1.46, 1.07)
    const edge = cloth.map(([h, w, d, , z = 0]) => v(-w * 0.989, h, z + d * 0.162))
    c.pipe(edge, 0.104, stitch, 24, 5)
    c.pipe(
      edge.map((p) => offset(p, 0.36, 0, 0.31)),
      0.062,
      tint(apron, 0.62),
      24,
      4,
    )
  }
  const strap = hero ? apron : tint(coat, 1.46)
  tailor(
    c,
    [
      [-1.36, 8.25, 5.92],
      [-1.12, 8.58, 6.2],
      [0.19, 8.31, 6.21],
      [0.84, 8.22, 6.02],
      [1.25, 8.13, 5.78],
    ],
    strap,
    48,
    0.027,
  )
  for (const s of [-1, 1]) {
    if (hero) {
      c.pipe(
        [
          v(0, 0, -6.2),
          v(s * 2.32, -1, -7.5),
          v(s * 4.38, -5.46, -8.31),
          v(s * 3.21, -6.09, -9.26),
          v(s * 0.3, -1.03, -7.63),
        ],
        (t) => 0.42 + 0.22 * Math.sin(t * Math.PI),
        apron,
        20,
        7,
      )
    }
    const length = hero ? (s > 0 ? 22 : 27) : 19
    c.grid(
      6,
      17,
      (u, w) =>
        v(
          w * (s * 1.63 - 2.46) + s * 0.74 + (u - 0.5) * 1.62,
          -length * w - 0.44,
          -7 - w * 6 + Math.cos(w * 7.6) * 0.53 + 0.12 * Math.sin(6 * u),
        ),
      strap,
    )
  }
  c.oval(v(0, 0.04, -6.48), 1.36, 1.16, 1.12, strap, e(0.19, 0, 0.28))
}

function lowerLeg(c: Carve) {
  tailor(
    c,
    [
      [0, 3.99, 3.54],
      [0.022, 4.06, 3.71],
      [0.065, 4.26, 3.73],
      [0.18, 4.04, 3.68],
      [0.35, 4.3, 3.74],
      [0.6, 4.47, 4.08],
      [0.86, 4.61, 4.34],
      [1, 4.35, 4.21],
    ],
    tint(coat, 0.83),
    22,
    0.07,
    6,
  )
}
function boot(c: Carve) {
  c.cyl(v(0, 2), v(0, 10), 2.9, shadeCloth, 16, 2.38)
  c.oval(v(0, 2.09, 2.21), 3.18, 2.01, 6.96, shoe, e(0.081), 16)
  c.oval(v(0.06, 0.78, 2.8), 3.27, 0.77, 6.64, shadeCloth, undefined, 18)
  c.oval(v(0, 3.09, 0.5), 3.06, 2.5, 4.45, shoe, e(0.29), 16)
  c.box(v(0, 0.52, -2.44), 5.46, 1.04, 3.93, shoe)
  c.cyl(v(0, 3), v(0, 6.14), 2.88, shoe, 18, 2.64)
  for (let i = 0; i < 4; i++) {
    c.pipe(
      [
        v(-1.59, 4.27 - i * 0.23, 1.8 + i * 0.78),
        v(0, 5.23 - i * 0.33, 2.14 + i * 0.78),
        v(1.59, 4.27 - i * 0.23, 1.8 + i * 0.78),
      ],
      0.115,
      tint(coat, 2.12),
      6,
      5,
    )
  }
}
function upperSleeve(c: Carve) {
  tailor(
    c,
    [
      [-0.135, 1, 1],
      [-0.071, 3.2, 3.2],
      [0.02, 3.84, 3.84],
      [0.17, 4.05, 4],
      [0.28, 3.74, 3.92],
      [0.46, 3.34, 3.43],
      [0.55, 3.6, 3.56],
      [0.64, 3.28, 3.38],
      [0.78, 3.58, 3.65],
      [0.87, 3.12, 3.11],
      [0.97, 3.51, 3.76],
      [1.049, 3.06, 3.25],
      [1.14, 0.8, 0.82],
    ],
    coat,
    28,
    0.091,
    6,
  )
}
function forearm(c: Carve) {
  tailor(
    c,
    [
      [0.136, 2.23, 2.31],
      [0.36, 2.54, 2.77],
      [0.52, 2.49, 2.49],
      [0.67, 2.19, 2.25],
      [0.84, 1.83, 1.92],
      [0.944, 1.72, 1.68],
      [1, 1.62, 1.61],
      [1.039, 1.23, 1.37],
      [1.068, 0.38, 0.41],
    ],
    skin,
    25,
    0.033,
    4,
  )
  tailor(
    c,
    [
      [-0.12, 1.73, 1.86],
      [-0.06, 2.86, 2.95],
      [0.022, 3.16, 3.46],
      [0.12, 3.42, 3.53],
      [0.167, 3.18, 3.46],
      [0.196, 3.5, 3.74],
      [0.25, 3.28, 3.46],
      [0.318, 3.24, 3.38],
    ],
    coat,
    28,
    0.09,
    6,
  )
  tailor(
    c,
    [
      [0.27, 3.25, 3.57],
      [0.29, 3.68, 3.79],
      [0.33, 3.77, 3.85],
      [0.367, 3.53, 3.69],
      [0.39, 3.68, 3.73],
      [0.424, 3.28, 3.48],
      [0.432, 2.36, 2.67],
    ],
    linen,
    32,
    0.055,
    7,
  )
  tailor(
    c,
    [
      [0.35, 3.76, 3.89],
      [0.36, 3.75, 3.86],
    ],
    tint(linen, 0.8),
    28,
    0.05,
    6,
  )
}

export function printer(parent: T.Group, material: T.Material, hero: boolean, detail = true) {
  const root = group(parent)
  const c = new Carve(material)
  const make = (fn: () => void) => {
    fn()
    return c.build(root)
  }
  const torso = make(() => jacket(c, hero)),
    skirt = make(() => skirts(c, hero))
  const head = make(() => {
    visage(c)
    coiffure(c, hero ? 0 : 1, detail)
  })
  const legs = [-1, 1].map((s) => ({
    s,
    foot: make(() => boot(c)),
    lower: make(() => lowerLeg(c)),
    upper: make(() => c.cyl(v(), v(0, 1), 4.18, tint(coat, 0.86), 16, 5.14)),
  }))
  const arms = [-1, 1].map((s) => ({ s, upper: make(() => upperSleeve(c)), lower: make(() => forearm(c)) }))
  const link = (mesh: T.Mesh, a: V, b: V) => {
    const d = b.clone().sub(a)
    mesh.position.copy(a)
    mesh.scale.y = d.length()
    mesh.quaternion.copy(orient(d))
  }
  function pose(options: {
    waist: V
    lean: number
    yaw: number
    tilt: number
    look: number
    nod: number
    stance: [V, V]
    wrists: [V, V]
    poles: [V, V]
    twist?: number
  }) {
    const { waist, lean, yaw, tilt, look, nod, stance, wrists, poles, twist = 0 } = options
    torso.position.copy(waist)
    torso.rotation.set(tilt, yaw, -lean, 'ZXY')
    skirt.position.copy(waist)
    skirt.rotation.set(tilt * 0.27, yaw - 0.048, -lean * 0.49, 'ZXY')
    head.position.copy(v(0, 27.76, 1.86).applyQuaternion(torso.quaternion).add(waist))
    head.rotation.set(nod, look, twist, 'YXZ')
    legs.forEach(({ s, foot, upper, lower }, i) => {
      foot.position.copy(stance[i])
      foot.rotation.set(0, yaw + s * 0.43, 0)
      const ankle = offset(stance[i], 0, 7.66)
      const hip = v(s * 4.21, -11, 0)
        .applyQuaternion(skirt.quaternion)
        .add(waist)
      const knee = midpoint(ankle, hip, 0.41).add(v(0, 0, 1.68).applyQuaternion(foot.quaternion))
      link(upper, knee, hip)
      link(lower, ankle, knee)
    })
    arms.forEach(({ s, upper, lower }, i) => {
      const shoulder = v(8.33 * s, 15.63, 0.62)
        .applyQuaternion(torso.quaternion)
        .add(waist)
      const wrist = wrists[i]
      const axis = wrist.clone().sub(shoulder),
        dist = axis.length()
      axis.normalize()
      const pole = poles[i].clone()
      pole.addScaledVector(axis, -pole.dot(axis)).normalize()
      const h = Math.sqrt(Math.max(0, 17.14 ** 2 - (0.5 * dist) ** 2))
      const elbow = midpoint(shoulder, wrist, 0.514).addScaledVector(pole, Math.max(dist * 0.098, h))
      link(upper, shoulder, elbow)
      link(lower, elbow, wrist)
    })
  }
  return { root, head, arms, torso, skirt, legs, pose }
}
