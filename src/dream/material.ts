import * as T from 'three'
import { v, type V } from '../space.ts'
import type { Finish } from '../carve.ts'
import { vertex } from '../ground.ts'

export const BRICK = 0,
  SCULPT = 1,
  METAL = 2,
  HOT = 3,
  CUT = 4,
  TIMBER = 5,
  LEAF = 6,
  VELVET = 7,
  GLOW = 8,
  NIGHT = 9,
  BONE = 10
export const marble: Finish = [0xe9dec8, SCULPT],
  lip: Finish = [0xdcc7ad, SCULPT],
  pale: Finish = [0xf6dfb4, CUT],
  rock: Finish = [0xd6bf9b, BRICK],
  brass: Finish = [0xc49550, METAL],
  gold: Finish = [0xf4c67c, METAL],
  bronze: Finish = [0x735335, METAL],
  ink: Finish = [0x1a1821, VELVET],
  sunlit: Finish = [0xffba4b, HOT],
  oak: Finish = [0x763a20, TIMBER]
export const fetchTexture = async (src: string) => {
  const map = await new T.TextureLoader().loadAsync(src)
  map.wrapS = map.wrapT = T.MirroredRepeatWrapping
  map.anisotropy = 4
  return map
}

const lightMatrices = 9
const empty = new T.Matrix4()
export async function atelier(stoneUrl: string, skyUrl: string) {
  const [albedo, sky] = await Promise.all([fetchTexture(stoneUrl), fetchTexture(skyUrl)])
  return palette(albedo, sky)
}
export function palette(albedo: T.Texture, sky: T.Texture) {
  const lamps: T.Vector4[] = Array.from({ length: 16 }, () => new T.Vector4(0, 0, 0, 0))
  const light = v(0.7, 1, 0.36).normalize()
  const uniforms = {
    stone: { value: albedo },
    sky: { value: sky },
    sun: { value: light },
    lamp: { value: lamps },
    tick: { value: 0 },
    dusk: { value: 0 },
    mirrored: { value: 0 },
    keyDepth: { value: null as null | T.DepthTexture },
    toSun: { value: empty.clone() },
    diffuseDepth: { value: null as null | T.DepthTexture },
    toSky: { value: Array.from({ length: lightMatrices }, () => empty.clone()) },
    lsky: { value: Array.from({ length: lightMatrices }, () => v()) },
  }
  let k = 0
  function glow(p: V, r: number) {
    if (k < lamps.length) lamps[k++].set(p.x, p.y, p.z, r)
  }
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader: vertex,
    fragmentShader: facade,
  })
  return { uniforms, albedo, sky, material, glow }
}
export type Atelier = Awaited<ReturnType<typeof atelier>>

// The city is immobile in its own frame. Integrate over the sky once, independently
// of where the observer travels. The high-resolution map resolves the gilded edges.
export function expose(
  r: T.WebGLRenderer,
  architecture: T.Scene,
  kit: Atelier,
  mobile: boolean,
  night = false,
) {
  const u = kit.uniforms,
    key = night ? (mobile ? 1024 : 2048) : mobile ? 2048 : 3072,
    tile = night ? (mobile ? 224 : 360) : mobile ? 400 : 640
  const target = (w: number) =>
    new T.WebGLRenderTarget(w, w, {
      format: T.RedFormat,
      depthTexture: new T.DepthTexture(w, w),
      magFilter: T.NearestFilter,
      minFilter: T.NearestFilter,
    })
  const main = target(key),
    sky = target(3 * tile)
  const override = new T.MeshDepthMaterial({ side: T.DoubleSide })
  const centre = v(0, 580, 0)
  const lens = (direction: V, rad: number, m: T.Matrix4) => {
    const cam = new T.OrthographicCamera(-rad, rad, rad, -rad, 1, 3200)
    cam.position.copy(centre).addScaledVector(direction, 1575)
    cam.lookAt(centre)
    cam.updateMatrixWorld(true)
    m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)
    return cam
  }
  const prev = r.getRenderTarget(),
    auto = r.autoClear,
    viewport = r.getViewport(new T.Vector4())
  architecture.overrideMaterial = override
  r.autoClear = false
  r.setRenderTarget(main)
  r.clear()
  r.render(architecture, lens(u.sun.value, 754, u.toSun.value))
  r.setRenderTarget(sky)
  r.clear()
  for (let i = 0; i < lightMatrices; i++) {
    const a = i * 2.39996
    const y = 0.97 - i * 0.207,
      d = Math.sqrt(1 - y * y)
    const s = u.lsky.value[i].set(d * Math.cos(a), y, d * Math.sin(a))
    r.setViewport((i % 3) * tile, Math.floor(i / 3) * tile, tile, tile)
    r.render(architecture, lens(s, 778, u.toSky.value[i]))
  }
  r.setViewport(viewport)
  r.setRenderTarget(prev)
  r.autoClear = auto
  architecture.overrideMaterial = null
  u.keyDepth.value = main.depthTexture
  u.diffuseDepth.value = sky.depthTexture
  override.dispose()
  return () => {
    main.dispose()
    sky.dispose()
  }
}

export const utils = `
 float sat(float x){return clamp(x,0.,1.);}
 float sq(float x){return x*x;}
 float hash(vec2 p){
  vec3 a=fract(p.xyx*vec3(.1031,.1030,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
 }
 float fb(vec2 xy){
  vec2 p=floor(xy),q=fract(xy);q=q*q*(3.-2.*q);
  return mix(mix(hash(p),hash(p+vec2(1,0)),q.x),mix(hash(p+vec2(0,1)),hash(p+1.),q.x),q.y);
 }
`
const facade =
  utils +
  `
 varying vec3 P,N,Q;
 varying vec4 paint;
 uniform sampler2D stone,keyDepth,diffuseDepth;
 uniform vec3 sun,lsky[9];
 uniform float tick,dusk,mirrored;
 uniform vec4 lamp[16];
 uniform mat4 toSun,toSky[9];
 float sunlight(vec3 n){
  vec3 a=(toSun*vec4(P+n*.74,1.)).xyz*.5+.5;
  if(any(greaterThan(abs(a.xy-.5),vec2(.497))))return 1.;
  float bias=.00014+.0002*(1.-sat(dot(n,sun)));
  float h=hash(floor(P.xy*1.4)+P.z)*6.28;
  float total=0.;
  for(int i=0;i<11;i++){
   float b=h+float(i)*2.39996;
   vec2 delta=vec2(cos(b),sin(b))*sqrt(float(i))*.00037;
   float block=texture2D(keyDepth,a.xy+delta).r;
   total+=smoothstep(-.00017,.00017,block-a.z+bias);
  }
  return total/11.;
 }
 vec2 ambient(vec3 n) {
  float access=.0,local=.0,weight=.01;
  for(int i=0;i<9;i++){
   vec3 a=(toSky[i]*vec4(P+n*1.65,1.)).xyz*.5+.5;
   vec2 tile=vec2(float(i%3),float(i/3));
   float depth=texture2D(diffuseDepth,(clamp(a.xy,.001,.999)+tile)/3.).r;
   float delta=(a.z-depth)*3200.;
   float amount=max(dot(n,lsky[i]),0.)+.054;
   float blocked=smoothstep(0.,1.9,delta)*step(0.,min(min(a.x,a.y),min(1.-a.x,1.-a.y)));
   access+=amount*(1.-blocked);
   local+=amount*(1.-blocked*(1.-smoothstep(12.,120.,delta)));
   weight+=amount;
  }
  return vec2(access,local)/weight;
 }
 vec3 vein(vec3 w, vec3 n){
  vec3 a=abs(n); a*=a;a*=a; a/=dot(vec3(1.),a)+.0001;
  return a.x*texture2D(stone,w.zy).rgb+a.y*texture2D(stone,w.xz+vec2(.63,.25)).rgb+a.z*texture2D(stone,w.xy).rgb;
 }
 void main(){
  int k=int(paint.a+.5);
  vec3 base=paint.rgb;
  vec3 V=normalize(cameraPosition-P);
  vec3 n=normalize(N);
  if(dot(V,n)<0.)n=-n;
  vec3 u=abs(n);
  vec2 uv=u.y>max(u.x,u.z)?P.xz:(u.x>u.z?P.zy:P.xy);
  vec3 grain=vein(P*.0043,n)-vec3(.867,.766,.636);
  vec3 veins=vein(P*.00166+vec3(.1,.91,3.9),n)-vec3(.867,.766,.636);
  float speck=hash(floor(Q.xy*3.)+floor(Q.z*2.));
  float jitter=(grain.g*.6+veins.g*.36);
  float nl=dot(n,sun);
  float sunlit=sunlight(n);
  vec2 sky=ambient(n);
  float hemi=sat(.49+.5*n.y);
  float facing=sat(dot(n,V));
  float rim=pow(1.-facing,3.);
  float direct=(.1+.92*max(0.,nl))*smoothstep(-.055,.21,nl)*sunlit;
  vec3 warm=vec3(1.,.86,.64);
  vec3 blue=vec3(.39,.71,.99);
  vec3 fog=vec3(.06,.17,.22);
  float occ=.24+.76*sky.y;
  float depth=smoothstep(-300.,190.,P.z);
  float shade=(sky.x*.314+.14)*(.6+.4*hemi)*occ;
  float cold=max(0.,dot(n,normalize(vec3(-.75,.35,-.45))));
  float bounce=.72*sat(-n.y)*sky.x+rim*.46;
  vec3 amb=blue*shade+mix(vec3(.05,.043,.038),vec3(.078,.049,.035),depth)*occ;
  amb+=vec3(.41,.83,1.)*(cold*.588+.24*rim)*sky.x;
  amb+=vec3(.24,.13,.061)*bounce;
  float shine=pow(max(dot(n,normalize(sun+V)),0.),28.)*sunlit;
  float candle=0.;
  for(int i=0;i<16;i++){
   vec3 dp=lamp[i].xyz-P;
   float len2=dot(dp,dp);
   float amount=sat(1.-len2/(lamp[i].w*lamp[i].w+.01));
   candle+=sq(amount)*(.44+.88*sat(dot(n,dp)/sqrt(len2+.01)));
  }
  vec3 lantern=vec3(1.,.434,.093)*candle*1.3;
  vec3 light=amb+warm*direct*(.94-.48*dusk)+lantern;
  vec3 finish=base*(1.+grain*1.05+veins*.68);
  if(k==0){
   vec2 brick=uv/vec2(57.,27.);
   brick.x+=mod(floor(brick.y),2.)*.5;
   brick+=.009*grain.rg;
   vec2 w=clamp(fwidth(brick),vec2(.0003),vec2(.18));
   vec2 dist=abs(fract(brick+.5)-.5);
   vec2 joint=1.-smoothstep(vec2(.002,.004),w*.62+vec2(.006,.014),dist);
   vec2 lip=1.-smoothstep(vec2(.006,.011),w*.64+vec2(.011,.028),dist);
   float gap=max(joint.x,joint.y);
   finish*=1.+(hash(floor(brick))-.5)*.135+(.11*(max(lip.x,lip.y)-gap)-.245*gap)*(1.-smoothstep(.065,.19,w.x));
  }
  float glowP=clamp(1.-max(0.,P.z-232.)/250.,0.,1.);
  light+=vec3(.105,.119,.14)*(.27+.73*sat(n.z+.35*n.y))*glowP*(.48+sky.y*.52);
  vec3 col=finish*light;
  if(k==1||k==10){
   float wax=k==10?.4:1.;
   col=finish*(amb*.9+warm*(sunlit*pow(sat(.22+.78*nl),1.5)*(.79-.33*dusk)) + lantern*.67);
   col+=warm*(.105*shine+.095*rim+.043*sky.y)*wax;
   col+=vec3(.059,.023,.01)*occ;
   col+=vec3(.061,.26,.38)*rim*sky.x*(.6+.4*cold);
  }else if(k==2){
   vec3 R=reflect(-V,n);
   float gloss=pow(max(dot(R,sun),0.),75.);
   float window=exp(-abs(R.y-.44+R.x*.22+jitter*.54)*19.);
   float band=exp(-abs(R.y+.54+R.x*.33+jitter*.13)*13.);
   col=base*(.33*light+(.25+.61*hemi+.29*rim)*occ+.3*lantern+jitter*.9);
   col+=(vec3(1.,.79,.46)*(window*.78+band*.4+gloss*2.+rim*.38+shine*.74)+vec3(.34,.61,.82)*cold*.43)*(.29+.71*sky.x);
  }else if(k==3||k==8){
   float burn=(k==8?.88:1.17)+.033*sin(tick*3.2+P.x*.1)+jitter*1.35;
   col=base*burn;
   if(k==3)col*=.76+.4*smoothstep(.1,.87,candle*.83);
  }else if(k==5){
   col*=.92+.09*sin(P.x*1.32+veins.x*12.)+.13*grain.r;
  }else if(k==6){
   col=base*(warm*(.35+sunlit*(.38+.62*abs(nl)))+amb*.61+lantern*.31+.4*rim)*(1.+grain.r*.78);
  }else if(k==7){
   col=base*(.23+light*.84)+.082*rim*blue;
  }else if(k==9){col=base;}
  col+=vec3(.16,.092,.032)*candle*.24;
  col=mix(col,vec3(.105,.213,.252),.11*smoothstep(40.,330.,-P.z));
  if(mirrored>0.){
   float dist=length(P-vec3(446.,555.,404.));
   float shine=1.-smoothstep(52.,238.,dist);
   col+=base*vec3(.95,.71,.43)*shine*.37;
   col+=vec3(.04,.09,.13)*sky.x*.45;
  }
  if(k!=3&&k!=8)col=mix(col,1.-.25*exp(-max(vec3(0.),col-.75)*4.),step(vec3(.75),col));
  gl_FragColor=vec4(col,1.);
 }`
