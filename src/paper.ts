import * as T from 'three'
import { at, mix, type V } from './space.ts'
import { type Etching, preamble } from './ground.ts'

export function sheetGeometry(nx: number, ny: number, point: (u: number, w: number) => V) {
  const g = new T.PlaneGeometry(1, 1, nx, ny)
  const p = g.getAttribute('position'),
    uv = g.getAttribute('uv')
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i),
      w = 1 - uv.getY(i)
    uv.setXY(i, u, w)
    const { x, y, z } = point(u, w)
    p.setXYZ(i, x, y, z)
  }
  g.computeVertexNormals()
  return g
}

// A proof may itself appear inside another proof. Never sample the
// active color attachment. Swap plates after each complete impression.
export function plate(width: number, height: number, samples = 0) {
  return new T.WebGLRenderTarget(width, height, {
    minFilter: T.LinearMipmapLinearFilter,
    magFilter: T.LinearFilter,
    generateMipmaps: true,
    samples,
    depthBuffer: true,
  })
}

export const engraving = `
 float luma(vec3 c){return dot(c,vec3(.25,.64,.11));}
 vec3 engraving(sampler2D city,vec2 u,vec3 paper,float size,float warm){
   vec3 col=texture2D(city,vec2(u.x,1.-u.y)).rgb;
   float v=luma(col);
   vec2 xy=u*vec2(1690.,940.)*size;
   vec4 grain=texture2D(ground,xy*.0033)-.5;
   float tone=smoothstep(.036,.92,v);
   float f=dot(xy,vec2(.162,.169))+grain.b*.55;
   float g=dot(xy,vec2(.191,-.125))+grain.a*.63;
   float hatching=(line(f,.22)+line(g,.15)*(1.-tone))*.25;
   float density=clamp(.91-tone*.96+(.49-tone)*.23+grain.r*.18+grain.g*.16+hatching-.044,.0,1.);
   float burr=.143*grain.b+.082*grain.g;
   vec3 print=mix(paper,vec3(.112,.12,.16)+burr,density);
   float gilt=smoothstep(.07,.31,col.r-col.b)*smoothstep(.34,.62,col.r);
   return mix(print,mix(col,paper,.07),gilt*warm);
 }`

export function ribbonPoint(u: number, w: number) {
  const curve = (a: number, b: number, c: number, d: number, t: number) => {
    const f = 1 - t
    return f * f * f * a + 3 * f * f * t * b + 3 * f * t * t * c + t * t * t * d
  }
  const x = curve(mix(815, 1263, u), mix(500, 1140, u), mix(575, 1192, u), mix(-265, 808, u), w)
  const y = curve(mix(613, 641, u), mix(595, 647, u), mix(908, 932, u), mix(773, 1054, u), w)
  const d = curve(mix(0.944, 0.86, u), 0.721, 0.54, 0.387, w)
  return at(x, y, d)
}
export function makeRibbon(parent: T.Group, ink: Etching) {
  const image = { value: null as T.Texture | null }
  const reveal = { value: 0 }
  const mat = ink.custom(
    preamble +
      engraving +
      `
 uniform sampler2D city;
 uniform float layers;
 void main(){
  vec2 uv=st;
  vec3 n=normalize(N);
  vec4 grain=texture2D(ground,st*vec2(2.,1.5))-.5;
  vec3 paper=vec3(.993,.913,.813)*(1.+grain.g*.099+grain.r*.087+grain.a*.058);
  // A slow dwell as a new impression clears the rollers lets the arcades
  // remain legible while the near end of the web accelerates past us.
  float roll=tick*.0375;
  float sheet=uv.y*1.05-roll+.102*sin(roll*6.283185)-.035;
  vec2 q=vec2(uv.x,fract(sheet));
  vec2 p=(q-vec2(.064,.046))/vec2(.869,.877);
  vec2 margin=min(p,1.-p);
  float inked=smoothstep(-.002,.001,min(margin.x,margin.y));
  // Counter-shear the engraved plate across the foreshortened web.
  vec2 plateUV=p;
  plateUV.x+=.15*tanh((.49-uv.y)*4.2)*4.*p.x*(1.-p.x);
  vec3 print=engraving(city,plateUV,paper,.82,.0);
  print=mix(print,paper,.045+grain.g*.078+grain.r*.09);
  vec3 c=mix(paper,print,inked*layers*.908);
  float frame=min(margin.x,margin.y);
  c*=1.-.28*layers*(1.-smoothstep(.0003,.0027,abs(frame+.009)));
  float light=.962+.066*cos(uv.y*8.4-2.)+.063*abs(n.y);
  c*=light*(.56+.44*smoothstep(.006,.063,uv.y));
  gl_FragColor=vec4(c,1.);
 }`,
    { city: image, layers: reveal },
  )
  const geo = sheetGeometry(48, 96, ribbonPoint)
  const obj = new T.Mesh(geo, mat)
  parent.add(obj)
  return {
    obj,
    apply: (map: T.Texture) => {
      image.value = map
      reveal.value = 1
    },
  }
}
