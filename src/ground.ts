import * as T from 'three'
import { clamp, random, mix } from './space.ts'

// Packed tileable grain. R is the paper tooth, G the long fibres,
// B the patina and A the slow mottling in the stone.
export function makeGround() {
  const n = 512,
    bytes = new Uint8Array(n * n * 4),
    rand = random(12345)
  function field(xn: number, yn: number) {
    const a = Float32Array.from({ length: xn * yn }, () => rand() - 0.5)
    return (x: number, y: number) => {
      const X = (xn * x) / n,
        Y = (yn * y) / n,
        i = X | 0,
        j = Y | 0,
        u = X - i,
        w = Y - j
      const ia = (i + 1) % xn,
        ja = (j + 1) % yn
      return mix(mix(a[j * xn + i], a[j * xn + ia], u), mix(a[ja * xn + i], a[ja * xn + ia], u), w)
    }
  }
  const layers = [
    [5, 5],
    [11, 11],
    [20, 20],
    [41, 41],
    [80, 80],
    [176, 176],
    [512, 17],
    [160, 24],
    [451, 111],
  ].map(([a, b]) => field(a, b))
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const s = (i + n * j) * 4,
        f = layers.map((k) => k(i, j)),
        g = rand() - 0.5
      const store = (ch: number, a: number) => (bytes[s + ch] = Math.round(255 * clamp(0.5 + a)))
      store(0, g * 0.85 + f[5] * 0.35)
      store(1, f[6] * 0.63 + f[7] * 0.47 + f[8] * 0.42 + g * 0.15)
      store(2, 0.37 * f[2] + 0.39 * f[3] + 0.36 * f[4] + 0.35 * f[5] + 0.27 * g)
      store(3, 0.56 * f[0] + 0.42 * f[1] + 0.26 * f[2] + 0.15 * f[3] + 0.14 * f[4] + 0.08 * f[5])
    }
  const tex = new T.DataTexture(bytes, n, n, T.RGBAFormat)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipMapLinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

export const vertex = `
 attribute vec4 pigment;
 varying vec4 paint;
 varying vec3 P;
 varying vec3 N;
 varying vec3 Q;
 varying vec2 st;
 void main(){
   mat4 model=modelMatrix;
   #ifdef USE_INSTANCING
   model=model*instanceMatrix;
   #endif
   vec4 world=model*vec4(position,1.);
   P=world.xyz; Q=position;
   mat3 im=mat3(model);
   N=normalize(im*(normal/vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))));
   paint=pigment;st=uv;
   gl_Position=projectionMatrix*viewMatrix*world;
 }`

export const preamble = `
 uniform sampler2D ground;
 uniform float tick;
 uniform float distant;
 varying vec3 N;
 varying vec3 P;
 varying vec3 Q;
 varying vec2 st;
 varying vec4 paint;
 float sat(float x){return clamp(x,0.,1.);}
 float hash(vec2 p){
  vec3 x = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973));
  x += dot(x, x.yzx + 33.33);
  return fract((x.x+x.y)*x.z);
 }
 vec3 atmosphere(vec3 col,vec3 pos){
   float z=-pos.z/1360.;
   vec2 uv=pos.xy/max(z,.01);
   vec2 a=uv-vec2(323.,282.);
   float halo=exp(-dot(a,a)*.0000065);
   float wide=smoothstep(1.05,4.5,z)*.46;
   float reach=smoothstep(.64,1.32,z);
   float low=(1.-smoothstep(-442.,-6.,uv.y+57.*sin(uv.x*.0062)));
   float smoke=texture2D(ground,uv*.00175+vec2(2.,1.)*(tick/80.)).a;
   float smoke2=texture2D(ground,uv*.0033-vec2(1.,2.)*(tick/80.)).b;
   float mist=low*(.51+.68*smoke+.32*smoke2);
   mist+=.21*(1.-smoothstep(-367.,96.,uv.y))*(.53+smoke);
   float fog=sat(mist*reach+smoothstep(1.9,4.2,z)*.33*(1.-smoothstep(-60.,254.,uv.y))+.47*mist*smoothstep(.64,1.3,z)*(1.-smoothstep(-390.,-182.,uv.y)));
   float disc=exp(-max(0.,length(a)-152.)*.017)*smoothstep(1.05,3.5,z);
   float light=sat(halo*1.28+.13);
   float dist=(1.-exp(-max(0.,z-.90)*.24));
   vec3 c=mix(col,vec3(.485,.534,.57),min(.55,dist*.43+wide*.19));
   c=mix(c,vec3(.78,.81,.86),fog*.90);
   // Dust caught in broad, tapering beams from the oculus.
   float theta=atan(a.x,-a.y);
   float fan=pow(.5+.5*cos(theta*28.+sin(theta*19.)*1.7),6.);
   float scatter=smoothstep(1.15,3.2,z)*(1.-smoothstep(36.,508.,abs(a.x+.4*a.y)));
   float rays=fan*scatter*(.007+.041*smoke)*smoothstep(110.,365.,length(a));
   float high=1.-.47*smoothstep(405.,739.,uv.y)*smoothstep(.86,1.7,z);
   return high*mix(c+vec3(1.,.93,.85)*(light*dist*.116+disc*.21+rays),vec3(.595,.665,.75),smoothstep(-.19,.87,z)*distant*.42);
 }
 float line(float phase,float size){
  float dd=fwidth(phase);
  float s=abs(fract(phase+.5)-.5);
  return (1.-smoothstep(max(0.,size-dd*.34),size+dd*.33+.003,s))*(1.-smoothstep(.43,.82,dd));
 }
 float scratch(vec2 uv,float a,float phase){
   return line(dot(uv,vec2(cos(a),sin(a)))+phase,.12);
 }
`

export const surface =
  preamble +
  `
 uniform vec3 sun;
 uniform float detail;
 uniform sampler2D shadowAtlas;
 uniform mat4 lightSpace;
 uniform float shadowed;
 float shadow(vec3 p,float nl){
   vec3 q=(lightSpace*vec4(p,1.)).xyz*.5+.5;
   if(shadowed==0.||any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))return 0.;
   float ref=q.z-.00057-.00066*(1.-abs(nl)),v=0.;
   vec2 texel=1./vec2(textureSize(shadowAtlas,0));
   for(int i=0;i<9;i++){
     float a=float(i)*2.3999;
     vec2 pt=q.xy+vec2(cos(a),sin(a))*texel*(.56*sqrt(float(i)));
     v+=step(texture2D(shadowAtlas,pt).r,ref);
   }
   return v*(1./9.);
 }
 void main(){
   vec3 toEye=normalize(cameraPosition-P);
   vec3 n=normalize(N);
   if(dot(toEye,n)<0.)n=-n;
   int k=int(paint.w+.5);
   vec3 base=paint.rgb;
   vec3 an=abs(n);
   vec2 coord=an.y>max(an.x,an.z)?P.xz:(an.z>an.x?P.xy:P.zy);
   // Scale the stone courses and tooth for the near workbenches.
   bool workshop=shadowed>.5&&P.z>300.;
   if(workshop)coord*=6.25;
   vec2 tex=coord*.004;
   vec4 g=texture2D(ground,tex)-.5;
   vec4 h=texture2D(ground,tex*.32+vec2(.31,.68))-.5;
   vec4 grain=texture2D(ground,(Q.xy+Q.z*vec2(.43,.72))*.0027)-.5;
   float rim=pow(1.-sat(dot(toEye,n)),3.);
   vec3 L=normalize(sun);
   float nl=dot(n,L);
   float top=max(n.y,0.);
   float lit=smoothstep(-.16,.89,nl);
   vec3 sky=vec3(.36,.394,.485)*(.68+max(-n.z*.44,.0)+.5*top);
   vec3 key=vec3(1.,.902,.774);
   vec3 shade=sky+key*lit*.79+vec3(.17,.135,.116)*top;
   vec3 col;
   float furrow=scratch(coord*.246,1.96,g.b*.46+h.b*.28);
   float crossh=scratch(coord*.313,.61,g.b*.43+h.b*.23);
   float rough=.22*g.r+.13*g.b+.13*h.b+.11*h.a;
   if(k==0||k==12||k==8){
     float wood=float(k==8);
     float grout=0.,block=0.,edge=0.;
     if(k==0){
       vec2 tile=coord/vec2(94.,47.);
       tile.x+=mod(floor(tile.y),2.)*.5;
       tile+=.006*vec2(h.b,g.a);
       block=hash(floor(tile))-.5;
       vec2 dist=abs(fract(tile+.5)-.5);
       vec2 width=clamp(fwidth(tile),vec2(.0001),vec2(.1));
       vec2 border=vec2(1.)-smoothstep(vec2(.002,.004),width+vec2(.005,.01),dist);
       vec2 gleam=vec2(1.)-smoothstep(vec2(.005,.01),width+vec2(.01,.02),dist);
       grout=max(border.x,border.y)*(1.-smoothstep(.04,.11,width.x));
       edge=max(gleam.x,gleam.y)-grout;
     }
     float cut=furrow*(.069+.108*(1.-lit))+crossh*(.043+.06*(1.-lit));
     float texture=1.+rough*1.41+.10*block+g.g*(.24+.58*wood)+h.g*.235+g.a*.11;
     col=base*shade*(texture-grout*.27+edge*.16-cut+.051);
     col+=vec3(.13,.119,.11)*rim*(.28+lit);
     if(workshop&&wood>.5)col+=base*key*(.43+.39*rim+.37*lit+rough);
     if(k==0){
       float fall=1.-smoothstep(1.28,1.6,-P.z/1360.);
       float bounce=max(0.,n.z)*fall*.19;
       if(n.x<-.75 && workshop && base.r>.71)bounce+=.37;
       col+=base*key*(bounce+(.41+.31*lit)*smoothstep(.704,.78,base.r))*(1.+rough-cut-.33*grout);
     }
     if(k==12 && base.r>.5 && base.r<.73)col+=base*.27*key*(1.+rough);
     if(k==12 && base.r>.78)col*=vec3(.976,.981,.97);
     if(k==12 && base.r<.49)col+=base*(.16+.05*h.b);
   } else if(k==1||k==2||k==9){
     bool steel=k==2;
     vec3 refl=reflect(-toEye,n);
     float scratchiness=mix(g.g,grain.g,.6);
     float roughness=clamp(.05+grain.b*.18,.015,.14);
     float band=abs(refl.y-.74+.21*refl.x+scratchiness*.11+g.r*.038);
     float window=exp(-band*26.)*.92+exp(-band*5.)*.37;
     float gleam=pow(sat(dot(refl,L)),55.-roughness*110.);
     float spec=pow(sat(dot(refl,normalize(vec3(-.38,.8,.52)))),17.);
     float floorline=exp(-23.*abs(refl.y+.82));
     float glitter=1.+.86*grain.r+.76*g.g+.26*h.b;
     col=base*(.34+top*.26+.62*lit+rough*.7+grain.a*.16+grain.g*.25);
     vec3 metal=steel?vec3(.96,.94,.93):mix(key,base,.31);
     col+=glitter*metal*(gleam*1.14+window*(steel?.77:.38)+spec*.31+floorline*.095+rim*.36);
     col+=vec3(.034,.047,.07)*(1.-lit)+key*max(dot(n,normalize(vec3(-.34,.45,.85))),0.)*.046;
     if(k==9)col*=vec3(.64,.77,1.);
   } else if(k==4||k==5||k==10||k==11){
     if(k==5)col=base*(1.+rough*.14);
     else if(k==10)col=base*(.88+.15*g.a+.05*h.r);
     else if(k==11)col=base*(.95+.12*lit+rough*1.2)+key*pow(sat(dot(n,L)),3.)*.37;
     else col=base*(.78+.26*abs(nl)+rough*.35)+vec3(.06,.05,.044)*rim;
   } else {
     float skin=float(k==6);
     float hair=float(k==7);
     float back=pow(sat(dot(toEye+vec3(-.41,-.5,.0),n)*-.65+.48),2.);
     col=base*(mix(vec3(.41,.422,.45),vec3(.78,.63,.52),skin)+key*(lit*.93+top*.16)+rough+g.g*.20);
     col+=key*rim*(.21+.69*lit+.16*skin+.31*max(0.,n.y));
     col+=key*back*.223+skin*vec3(.118,.089,.063);
     col+=base*max(base.r-base.b,0.)*.19;
     col+=key*back*hair*.235;
     float etched=1.-skin*.72;
     col*=1.-(furrow*.117+crossh*.07)*(1.-lit*.73)*etched;
     if(k==6)col=mix(col,vec3(.643,.355,.201)+key*(lit*.52+rim*.75+top*.18),.4);
     if(k==7)col+=vec3(1.,.72,.44)*pow(rim,.83)*(.16+.34*lit);
   }
   float sh=shadow(P,nl);
    if(k!=5&&k!=11){
     float depth=sh*(k==0&&n.x<-.75&&base.r>.71?.14:k==0||k==12||k==8?.61:.26);
     col=mix(col,col*vec3(.195,.224,.303),depth);
    }
    gl_FragColor=vec4(atmosphere(col,P),1.);
 }`

export function etching() {
  const uniforms = {
    tick: { value: 0 },
    distant: { value: 0 },
    ground: { value: makeGround() },
    sun: { value: new T.Vector3(0.75, 0.83, -0.5) },
    detail: { value: 1 },
    lightSpace: { value: new T.Matrix4() },
    shadowAtlas: { value: null as T.DepthTexture | null },
    shadowed: { value: 0 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: vertex,
    fragmentShader: surface,
    side: T.DoubleSide,
  })
  const custom = (
    fragmentShader: string,
    extra: Record<string, T.IUniform> = {},
    params: T.ShaderMaterialParameters = {},
  ) =>
    new T.ShaderMaterial({
      uniforms: { ...uniforms, ...extra },
      vertexShader: vertex,
      fragmentShader,
      side: T.DoubleSide,
      ...params,
    })
  return { material, uniforms, custom }
}
export type Etching = ReturnType<typeof etching>
