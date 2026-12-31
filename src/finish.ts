import * as T from 'three'
import { type Etching } from './ground.ts'

// Print a shallow dark line at changes of depth. Use the same fine grain
// on the literal paper and on the three-dimensional surfaces around it.
export class Intaglio {
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  private pass = new T.Scene()
  private target: T.WebGLRenderTarget
  private mat: T.ShaderMaterial
  constructor(ink: Etching, samples = 0) {
    this.target = new T.WebGLRenderTarget(1, 1, { depthTexture: new T.DepthTexture(1, 1), samples })
    this.mat = new T.ShaderMaterial({
      uniforms: {
        image: { value: this.target.texture },
        zbuffer: { value: this.target.depthTexture },
        px: { value: new T.Vector2(1, 1) },
        ground: ink.uniforms.ground,
        film: { value: 1 },
        shade: { value: 0 },
      },
      vertexShader: `varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
      fragmentShader: `
    varying vec2 q;
    uniform sampler2D image;
    uniform sampler2D zbuffer;
    uniform sampler2D ground;
    uniform vec2 px;
    uniform float film;
    uniform float shade;
    float grey(vec3 c){return dot(c,vec3(.245,.67,.085));}
    float z(vec2 u){return 1./(1.00064-texture2D(zbuffer,u).r);}
    float cavity(vec2 o,float p){
      float f=1.-z(q+o*px)/p;
      return smoothstep(.002,.03,f)*(1.-smoothstep(.062,.224,f));
    }
    void main(){
     vec3 c=texture2D(image,q).rgb;
     vec3 L=texture2D(image,q+px*vec2(-1,0)).rgb;
     vec3 R=texture2D(image,q+px*vec2(1,0)).rgb;
     vec3 U=texture2D(image,q+px*vec2(0,1)).rgb;
     vec3 D=texture2D(image,q+px*vec2(0,-1)).rgb;
     float d=z(q);
     vec2 o=px*.86;
     float edge=max(max(abs(d-z(q+o)),abs(d-z(q-o))),max(abs(d-z(q+vec2(o.x,-o.y))),abs(d-z(q+vec2(-o.x,o.y)))))/d;
     float cut=smoothstep(.013,.119,edge);
     float ao=cavity(vec2(-4.,1.),d)+cavity(vec2(5.,-3.),d)+cavity(vec2(-2.,-5.),d)+cavity(vec2(2.,4.),d);
     vec2 t=gl_FragCoord.xy;
     vec4 noise=texture2D(ground,t/512.)-.5;
     float l=grey(c);
     vec3 blur=(L+R+U+D)*.25;
     vec3 color=c+(c-blur)*.35;
     float grad=grey(R-L)+grey(U-D);
     float light=smoothstep(.037,.67,l)*(1.-smoothstep(.70,1.,l));
     float line=sin(dot(t,vec2(2.4,-.98))+.51*noise.r+1.9*noise.b+grad*2.);
     float crossh=sin(dot(t,vec2(.91,2.01))+noise.g*.72+noise.a*3.);
     float scratch=light*(line*.024+crossh*.014+noise.r*.062+noise.g*.035);
     float fibre=(.032+light*.038)*noise.r+noise.g*.026;
     color+=scratch+fibre;
     color*=1.-cut*.28*(1.-smoothstep(.76,.98,l))-.053*ao;
     color+=(vec3(.018,.037,.057)-color*.036)*(1.-smoothstep(.078,.4,l));
     color=color*vec3(1.03,1.003,.978)-.022;
     float vignette=dot(q-.5,q-.5);
     color*=1.-.25*vignette*vignette-.61*smoothstep(.23,.56,vignette)*film;
     color=mix(color,vec3(.044,.056,.077),shade);
     gl_FragColor=vec4(color,1.);
    }`,
      depthTest: false,
      depthWrite: false,
    })
    this.pass.add(new T.Mesh(new T.PlaneGeometry(2, 2), this.mat))
  }
  size(w: number, h: number) {
    this.target.setSize(w, h)
    this.mat.uniforms.px.value.set(1 / w, 1 / h)
  }
  draw(
    renderer: T.WebGLRenderer,
    scene: T.Scene,
    camera: T.Camera,
    destination: T.WebGLRenderTarget | null = null,
  ) {
    renderer.setRenderTarget(this.target)
    renderer.render(scene, camera)
    renderer.setRenderTarget(destination)
    renderer.render(this.pass, this.camera)
  }
}
