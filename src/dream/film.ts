import * as T from 'three'
import { utils } from './material.ts'

// A two-camera optical dissolve. The other room is drawn into a real pupil.
// While that pupil grows, its image goes from a convex lens to a normal
// projection. Both cameras share the clock and the same colour transform.
const vertexShader = `
 varying vec2 st;
 void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const blend =
  utils +
  `
 varying vec2 st;
 uniform float aperture,aspect,entry;
 uniform sampler2D raw,other,depth;
 uniform vec2 stepUV;
 vec3 portal(vec2 uv,vec3 old){
   vec2 stretch=vec2(aspect,1.);
   vec2 p=(uv-.5)*stretch;
   float k=aperture;
   float r=mix(entry>.5?.065:.268,.59*length(stretch)+.24,pow(k,1.75));
   float d=length(p);
   float shell=(1.-smoothstep(.02,.15,abs(d-r)));
   float v=smoothstep(0.,.192,k);
   float openLens=smoothstep(.12,.975,k);
   vec2 inner=(uv-.5)*min(aspect,1.)/(2.*r)*mix(1.,1.08,(d/r)*(d/r));
   vec2 ray=mix(inner,uv-.5,openLens);
   float wave=sin(3.14159*k)*shell;
   float edge=(1.-smoothstep(r-.055,r+.035,d))*v;
   vec3 fresh=texture2D(other,clamp(.5+ray,.0,1.)).rgb;
   vec3 blue=vec3(.29,.83,1.);
   vec3 ember=vec3(1.,.66,.29);
   vec3 c=mix(old,fresh,edge);
   c+=mix(blue,ember,smoothstep(-1.,1.,p.y*1.5+p.x))*(.175*wave+.29*exp(-abs(r-d)*91.)*v);
   c+=blue*.1*wave*exp(-abs(p.y)*56.);
   return c;
 }
`
const isolate =
  blend +
  `
 void main(){
   vec3 sum=vec3(0.);
   for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)
    sum+=texture2D(raw,st+vec2(float(x),float(y))*stepUV*1.38).rgb;
   sum/=9.;
   if(aperture>0.)sum=portal(st,sum);
   float l=dot(sum,vec3(.24,.58,.18));
   float hot=max(sum.r,max(sum.g,sum.b));
   float k=smoothstep(.61,.968,l*.66+.34*hot);
   gl_FragColor=vec4(sum*k*k,1.);
 }`
const diffuse = `
 varying vec2 st;
 uniform vec2 delta;
 uniform sampler2D inputMap;
 void main(){
  vec3 c=texture2D(inputMap,st).rgb*.204;
  for(int s=-1;s<=1;s+=2){
   vec2 d=delta*float(s);
   c+=texture2D(inputMap,st+d*1.37).rgb*.29;
   c+=texture2D(inputMap,st+d*3.22).rgb*.091;
   c+=texture2D(inputMap,st+d*5.12).rgb*.017;
  }
  gl_FragColor=vec4(c,1.);
 }`
const grade =
  blend +
  `
 uniform float tick,night,focus,iris;
 uniform sampler2D flare,halation;
 float distanceAt(vec2 uv){
   float d=texture2D(depth,uv).x;
   return 48000./(16000.-15997.*d);
 }
 void main(){
   vec2 p=st-.5;
   float distance=distanceAt(st);
   float circle=clamp(abs(1.-focus/distance)-.032,0.,1.)*iris;
   vec3 c=texture2D(raw,st).rgb;
   if(circle>.125){
    vec3 sum=c*1.66;
    float weight=1.66;
    for(int i=0;i<11;i++){
      float a=2.4*float(i);
      vec2 coord=st+stepUV*circle*vec2(cos(a),sin(a))*sqrt((.5+float(i))/11.);
      float otherDepth=distanceAt(coord);
      float w=1.-.86*step(.12,abs(focus/otherDepth-focus/distance));
      sum+=w*texture2D(raw,coord).rgb;
      weight+=w;
    }
    c=mix(c,sum/weight,smoothstep(.125,1.1,circle));
   }
   if(aperture>0.)c=portal(st,c);
   vec3 tight=texture2D(flare,st).rgb;
   vec3 broad=texture2D(halation,st).rgb;
   vec3 soft=tight*.157+broad*.247;
   c=c*(1.-.052*dot(tight,vec3(.333)))+soft*(1.-c*.54);
   // Warm shoulder and a blue toe. A very mild silver grain and radial
   // falloff hold the highlights in the centre without clipping the moon.
   float r2=dot(p,p);
   float fall=smoothstep(.048,.6,r2);
   c*=1.038-.274*fall;
   c-=.058*c*(1.-c);
   float luma=dot(c,vec3(.23,.62,.15));
   vec3 shade=vec3(.012,.065,.097);
   c=mix(vec3(luma),c,1.09);
   c=c*(1.11-.082*c)-.031+shade*(1.-smoothstep(.064,.54,luma))*.263;
   c*=vec3(1.014,1.,.984);
   c+=vec3(.018,.026,.042)*(1.-clamp(luma*7.,0.,1.));
   c+=night*vec3(-.011,.004,.015);
   c+=.018*(hash(gl_FragCoord.xy+mod(floor(tick*24.),48.))-.5);
   gl_FragColor=vec4(c,1.);
 }`

export function cinema(r: T.WebGLRenderer, small: boolean) {
  const screen = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const samples = small ? 0 : Math.min(4, r.capabilities.maxSamples)
  const raw = new T.WebGLRenderTarget(1, 1, { samples, depthTexture: new T.DepthTexture(1, 1) })
  const other = new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const down = () => new T.WebGLRenderTarget(1, 1, { depthBuffer: false })
  const melt = down(),
    temp = down(),
    flare = down(),
    smallTemp = down(),
    aura = down()
  const mat = (fragmentShader: string, uniforms: Record<string, T.IUniform>) =>
    new T.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthWrite: false, depthTest: false })
  const source = {
    raw: { value: raw.texture },
    depth: { value: raw.depthTexture },
    other: { value: other.texture },
    tick: { value: 0 },
    night: { value: 0 },
    stepUV: { value: new T.Vector2(1, 1) },
    aspect: { value: 1 },
    aperture: { value: 0 },
    entry: { value: 1 },
    focus: { value: 2578 },
    iris: { value: 0 },
    flare: { value: flare.texture },
    halation: { value: aura.texture },
  }
  const first = mat(isolate, source),
    last = mat(grade, source)
  // Resolve the second lens through the same antialiasing pass as the
  // foreground. Otherwise the stars flicker when the iris fills the frame.
  const copy = mat(
    `varying vec2 st;uniform sampler2D raw;
   void main(){gl_FragColor=texture2D(raw,st);}`,
    source,
  )
  const blur = mat(diffuse, { inputMap: { value: melt.texture }, delta: { value: new T.Vector2() } })
  const plane = new T.Mesh(new T.PlaneGeometry(2, 2), first)
  plane.frustumCulled = false
  screen.add(plane)
  function pass(dst: T.WebGLRenderTarget | null, material: T.ShaderMaterial) {
    plane.material = material
    r.setRenderTarget(dst)
    r.render(screen, eye)
  }
  function fade(from: T.WebGLRenderTarget, to: T.WebGLRenderTarget, x: number, y: number) {
    blur.uniforms.inputMap.value = from.texture
    blur.uniforms.delta.value.set(x / from.width, y / from.height)
    pass(to, blur)
  }
  function resize(w: number, h: number) {
    source.aspect.value = w / h
    source.stepUV.value.set(1 / w, 1 / h)
    raw.setSize(w, h)
    other.setSize(w, h)
    for (const m of [temp, melt, flare]) m.setSize(Math.ceil(w / 4), Math.ceil(h / 4))
    for (const m of [smallTemp, aura]) m.setSize(Math.ceil(w / 12), Math.ceil(h / 12))
  }
  function print(t: number, night: boolean, focus: number, blurPixels: number, amount = 0) {
    source.tick.value = t
    source.aperture.value = amount
    source.entry.value = +!night
    source.night.value = night ? 1 - amount : amount
    source.focus.value = focus
    source.iris.value = blurPixels * (1 - amount)
    pass(melt, first)
    fade(melt, temp, 1, 0)
    fade(temp, flare, 0, 1)
    fade(flare, smallTemp, 4.75, 0)
    fade(smallTemp, aura, 0, 1.14)
    pass(null, last)
  }
  return { raw, hold: () => pass(other, copy), resize, print }
}
