import * as T from 'three'
import { engraving, sheetGeometry } from './paper.ts'
import { type Etching, preamble } from './ground.ts'
import { paintMark, signature, duration, type Stroke } from './mark.ts'
import { v } from './space.ts'

export class Brush {
  canvas = document.createElement('canvas')
  texture: T.CanvasTexture
  points: Stroke = signature()
  private last = -1
  width = 1
  constructor() {
    this.canvas.width = this.canvas.height = 768
    this.texture = new T.CanvasTexture(this.canvas)
    this.texture.flipY = false
    this.texture.anisotropy = 4
    this.show(Infinity)
  }
  show(time: number, force = false) {
    const t = time < 0 ? -1 : Math.min(time, duration(this.points))
    if (this.last === t && !force) return
    this.last = t
    paintMark(this.canvas.getContext('2d')!, this.points, t, this.width)
    this.texture.needsUpdate = true
  }
  set(points: Stroke) {
    this.points = points
    this.show(Infinity, true)
  }
}

export function leaf(parent: T.Object3D, ink: Etching, brush: Brush) {
  const uniforms = {
    stamp: { value: brush.texture },
    proof: { value: null as T.Texture | null },
    inked: { value: 0 },
    thin: { value: 0 },
    raw: { value: 0 },
    edge: { value: 1 },
    align: { value: 0 },
    immerse: { value: 0 },
  }
  const mat = ink.custom(
    preamble +
      engraving +
      `
 uniform sampler2D stamp;
 uniform sampler2D proof;
 uniform float inked;
 uniform float raw;
 uniform float thin;
 uniform float edge;
 uniform float align;
 uniform float immerse;
 void main(){
   vec2 uv=st;
   vec4 grain=texture2D(ground,uv*vec2(1.71,1.42))-.5;
   vec4 g2=texture2D(ground,uv*vec2(4.43,3.18))-.5;
   float gap=uv.x+uv.y*.95-.263-.034*sin(uv.x*27.)+.019*grain.a+.009*g2.g;
   float margin=min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y));
   float m=min(margin-.005+grain.b*.0065+g2.r*.0049+grain.a*.012,gap);
   if(m<0.)discard;
   float tooth=grain.r*.147+grain.g*.14+grain.b*.073+grain.a*.056+g2.r*.106;
   float glow=(1.-smoothstep(.001,.023,m))*.143+.13*(1.-smoothstep(.001,.21,abs(gap)));
   vec3 paper=vec3(1.,.899,.759)*(1.+tooth)+vec3(1.,1.,.97)*glow;
   vec3 col=paper;
   if(inked>0.){
    vec2 border=(uv-vec2(.047,.053))/vec2(.906+.047*align,.891);
    vec2 pad=min(border,vec2(1.+.12*align,1.)-border);
    float inside=smoothstep(.002,.01,min(min(pad.x,pad.y),gap-.054)+grain.a*.0038);
    vec3 print=engraving(proof,border,paper,1.19,.95);
    print=mix(print,texture2D(proof,vec2(border.x,1.-border.y)).rgb,raw);
    col=mix(col,print,inside*inked);
   }
   vec4 stroke=texture2D(stamp,uv);
   float shine=.5+.5*sin(uv.y*7.7+uv.x*5.36-tick*1.5707963+grain.b*.51);
   vec3 metal=stroke.rgb*vec3(1.36,1.05,.73)+vec3(.209,.213,.071)*shine+tooth*1.73;
   col=mix(col,metal,stroke.a*(1.-thin));
   float rim=align*smoothstep(.958,1.,uv.x)*smoothstep(.08,.12,uv.y)*(1.-smoothstep(.88,.94,uv.y));
   gl_FragColor=vec4(col,(1.-immerse)*(1.-rim));
 }`,
    uniforms,
  )
  const geo = sheetGeometry(38, 38, (u, w) =>
    v(u - 0.5, 0.5 - w, 0.013 * Math.sin(u * Math.PI) * Math.sin(w * 4.61)),
  )
  const mesh = new T.Mesh(geo, mat)
  parent.add(mesh)
  return {
    mesh,
    uniforms,
    at(u: number, w: number) {
      mesh.updateMatrix()
      return v(u - 0.5, 0.5 - w, 0.013 * Math.sin(u * Math.PI) * Math.sin(w * 4.61)).applyMatrix4(
        mesh.matrix,
      )
    },
  }
}
