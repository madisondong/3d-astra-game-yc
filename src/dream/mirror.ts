import * as T from 'three'
import { Carve, e, type Paint } from '../carve.ts'
import { v, group, TAU } from '../space.ts'
import { printer } from '../portrait.ts'
import { looseHand } from '../hands.ts'
import { type Atelier, brass, bronze, gold, marble, VELVET, CUT } from './material.ts'
import { vault, cornice } from './masonry.ts'
import { mirrorCentre, ballRadius } from './palm.ts'

function behindObserver(parent: T.Group, kit: Atelier) {
  const c = new Carve(kit.material)
  const r = 607
  const light: Paint = [0xffe0a2, 3]
  const black: Paint = [0x162733, VELVET]
  for (let i = -4; i <= 4; i++) {
    const a = (i * Math.PI) / 10
    c.place(v(0, 0, 0), e(0, a), 1, () => {
      c.place(v(0, 0, r), e(0, Math.PI), 1, () => {
        vault(c, 0, -222, 0, 156, 412, 81, { fill: 412, pier: 'fluted', rise: 112, span: 19 })
        if (i !== 0) {
          c.box(v(0, -39, -127), 170, 371, 6, i % 2 === 0 ? [0xdb9946, 8] : [0x478496, 8])
          c.torus(v(0, 16, -106), 61, 2.3, brass, 41, 6)
          c.torus(v(0, 16, -106), 55, 0.78, light, 40, 5)
          for (let k = 0; k < 8; k++) {
            const a = (k * TAU) / 8
            c.rod(v(0, 16, -104), v(55 * Math.cos(a), 16 + 55 * Math.sin(a), -104), 1.55, 1.5, gold)
          }
          for (let j = -3; j <= 3; j++) c.box(v(j * 21, -36, -119), 4, 366, 6, bronze)
          for (let j = 0; j < 9; j++) c.box(v(0, -224 + j * 43, -119), 159, 5, 5, brass)
        }
        cornice(c, 0, 199, 17, 198, 114)
        vault(c, 0, 197, 0, 154, 272, 98, { fill: 266, pier: 'plain', span: 23 })
        c.box(v(0, 316, -117), 170, 285, 6, [0xc19e69, 8])
      })
    })
  }
  for (let i = -7; i <= 7; i++)
    for (let j = 0; j < 10; j++)
      c.box(v(i * 88, -228, 70 + j * 88), 87, 11, 87, (i + j) % 2 ? black : [0xb7b2a1, CUT])
  for (const [h, w, d, m] of [
    [-201, 579, 6, brass],
    [-185, 585, 3, gold],
    [166, 584, 6, bronze],
    [187, 575, 8, gold],
    [429, 591, 17, brass],
    [468, 401, 25, marble],
    [478, 360, 17, bronze],
  ] as const) {
    c.place(v(0, h, 0), e(Math.PI / 2), 1, () => c.torus(v(), w, d, m, 100, 7, 0, Math.PI))
  }
  for (let i = 0; i < 11; i++) {
    const a = (i - 5) * 0.309
    c.cyl(
      v(363 * Math.sin(a), 480, 363 * Math.cos(a)),
      v(590 * Math.sin(a), 425, 590 * Math.cos(a)),
      7,
      bronze,
      8,
    )
  }
  for (let i = 0; i < 39; i++) {
    const a = (TAU * i) / 39
    c.cyl(
      v(131 * Math.cos(a), 34 + 131 * Math.sin(a), 569),
      v(157 * Math.cos(a), 34 + 157 * Math.sin(a), 569),
      1.85,
      gold,
      5,
    )
  }
  c.torus(v(0, 34, 578), 145, 6, gold, 72, 8)
  c.torus(v(0, 34, 573), 125, 1.68, light, 72, 6)
  c.cyl(v(0, 34, 578), v(0, 34, 585), 119, black, 72)
  c.build(parent)
  const station = group(parent, v(0, -222, 335), 4.03)
  station.rotation.y = Math.PI
  const contact = new T.Mesh(
    new T.PlaneGeometry(56, 33).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 q;void main(){q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 q;void main(){gl_FragColor=vec4(.016,.037,.056,.84*exp(-dot(q,q)*17.));}`,
    }),
  )
  contact.position.set(-1, 0.16, -3)
  station.add(contact)
  const worker = printer(station, kit.material, true, true)
  worker.pose({
    waist: v(0, 48, -1),
    lean: -0.05,
    yaw: -0.18,
    tilt: 0.13,
    look: 0,
    nod: 0.118,
    stance: [v(-5, 0, -4), v(5.4, 0, -1)],
    wrists: [v(-15, 33, 14), v(1.8, 45, 30)],
    poles: [v(-0.31, -0.8, 0.46), v(0.31, -1, 0.17)],
  })
  const hand = looseHand(station, kit.material, 1)
  hand.position.set(-15, 33, 14)
  const skin = hand.geometry.getAttribute('pigment')
  for (let i = 0; i < skin.count; i++) skin.setW(i, CUT)
  worker.skirt.scale.z = 1.14
  // Her raised hand cups the small lens. The fingertips follow the lower
  // hemisphere so the rim remains clear when the camera enters it.
  const glove: Paint = [0xc68f64, 1]
  c.oval(v(1.7, 44.1, 33), 3.4, 1.5, 4.9, glove, e(-0.089), 18)
  for (let j = 0; j < 4; j++) {
    const x = 1.64 + (j - 1.5) * 1.32
    const tip = v(x, 49.4 - Math.abs(j - 1) * 0.64, 41.87)
    c.pipe(
      [v(x, 44.24, 34), v(x, 44.72, 37.5), v(x, 46.1, 39.7), v(x, 47.9, 41.04), tip],
      (t) => 0.91 - 0.38 * t,
      glove,
      14,
      8,
    )
    c.oval(tip, 0.537, 0.55, 0.54, glove, undefined, 10)
  }
  c.pipe(
    [v(4.15, 44.13, 31), v(6.3, 45, 32), v(8.02, 47.3, 33.6), v(8.62, 49.36, 35)],
    (t) => 1.18 - 0.42 * t,
    glove,
    17,
    8,
  )
  c.oval(v(8.62, 49.36, 35), 0.76, 0.76, 0.76, glove, undefined, 12)
  c.torus(v(1.7, 44.8, 28.9), 3.12, 0.53, gold, 30, 7)
  c.oval(v(1.64, 52, 35), 7, 7, 7, [0x184357, 2], undefined, 34)
  c.torus(v(1.64, 52, 35), 7.76, 0.236, gold, 42, 6)
  c.build(station)
  // The reflected figure shares the printmaker's silhouette. Map the original
  // costume swatches into the mineral and textile palette of this room.
  worker.root.traverse((m) => {
    if (!(m instanceof T.Mesh)) return
    const a = m.geometry.attributes.pigment
    for (let i = 0; i < a.count; i++) {
      const type = a.getW(i)
      if (type === 3 || type === 7 || type === 2) a.setW(i, VELVET)
      if (type === 6 || type === 5) a.setW(i, CUT)
    }
  })
}

// A probe stands at the centre of the sphere, never at the eye.
// The observer's room exists behind the camera, visible only in silver.
export function speculum(scene: T.Scene, kit: Atelier, renderer: T.WebGLRenderer, small: boolean) {
  const size = small ? 512 : 896
  const target = new T.WebGLCubeRenderTarget(size, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const cube = new T.CubeCamera(2, 10500, target)
  cube.position.copy(mirrorCentre)
  const house = group(scene, mirrorCentre)
  house.rotation.y = -0.207
  behindObserver(house, kit)
  // A close-up can fill the frame with a fraction of a cube face.
  // Render that narrow cone of the static rotunda once at finer resolution
  // and feather it into the moving reflection in direction space.
  const height = small ? 960 : 1536
  const portrait = new T.WebGLRenderTarget(Math.round(height * 1.25), height, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const pin = new T.PerspectiveCamera(82, 1.25, 2, 10500)
  pin.position.copy(mirrorCentre)
  pin.lookAt(mirrorCentre.clone().add(v(0, 0, 1).applyQuaternion(house.quaternion)))
  pin.updateMatrixWorld(true)
  const cone = new T.Matrix4().multiplyMatrices(pin.projectionMatrix, pin.matrixWorldInverse)
  const shader = new T.ShaderMaterial({
    uniforms: {
      world: { value: target.texture },
      portrait: { value: null as T.Texture | null },
      cone: { value: cone },
      zoom: { value: 0 },
    },
    vertexShader: `
   varying vec3 P,N;
   void main(){
    P=(modelMatrix*vec4(position,1.)).xyz;
    N=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
   }`,
    fragmentShader: `
   varying vec3 P,N;
   uniform samplerCube world;
   uniform sampler2D portrait;
   uniform mat4 cone;
   uniform float zoom;
   void main(){
    vec3 n=normalize(N);
    vec3 V=normalize(cameraPosition-P);
    float facing=max(0.,dot(V,n));
    vec3 R=reflect(-V,n);
    // Correct the near reflection at the curving horizon of the room.
    vec3 rd=normalize(R+(.237+.12*max(R.y,0.))*n);
    vec3 c=textureCube(world,rd).rgb;
    if(zoom>0.){
      vec4 samplePoint=cone*vec4(rd,0.);
      vec2 q=samplePoint.xy/max(.01,samplePoint.w);
      float inside=step(.01,samplePoint.w)*(1.-smoothstep(.78,.98,max(abs(q.x),abs(q.y))));
      c=mix(c,texture2D(portrait,q*.5+.5).rgb,zoom*inside);
    }
    float l=dot(c,vec3(.22,.66,.12));
    vec3 chrome=mix(c,vec3(.888,1.018,1.09)*l,.37);
    chrome=(chrome-.25)*1.23+.244;
    float edge=pow(1.-facing,3.);
    vec3 tint=vec3(.42,.84,1.);
    float spot=pow(max(dot(R,normalize(vec3(.62,.67,.34))),0.),190.);
    float line=exp(-abs(facing-.13)*46.);
    vec3 col=chrome*(.98-.37*edge)+(.24*edge+.19*line)*tint+vec3(1.,.94,.8)*spot*.85;
    col+=vec3(.01,.024,.035);
    gl_FragColor=vec4(col,1.);
   }`,
  })
  const orb = new T.Mesh(new T.SphereGeometry(ballRadius, 100, 72), shader)
  orb.position.copy(mirrorCentre)
  orb.name = 'Convex mirror'
  scene.add(orb)
  house.visible = false
  let last = -Infinity
  function capture(t: number, refresh = false) {
    if (!refresh && Math.abs(t - last) < 1.2) return
    last = t
    orb.visible = false
    house.visible = true
    kit.uniforms.mirrored.value = 1
    cube.update(renderer, scene)
    kit.uniforms.mirrored.value = 0
    house.visible = false
    orb.visible = true
  }
  function detail(zoom: number) {
    shader.uniforms.zoom.value = zoom
    if (zoom <= 0 || shader.uniforms.portrait.value) return
    const destination = renderer.getRenderTarget()
    const time = kit.uniforms.tick.value
    orb.visible = false
    house.visible = true
    kit.uniforms.mirrored.value = 1
    kit.uniforms.tick.value = 0
    renderer.setRenderTarget(portrait)
    renderer.render(scene, pin)
    renderer.setRenderTarget(destination)
    kit.uniforms.tick.value = time
    kit.uniforms.mirrored.value = 0
    house.visible = false
    orb.visible = true
    shader.uniforms.portrait.value = portrait.texture
  }
  return { orb, capture, detail, house, cube, target }
}
