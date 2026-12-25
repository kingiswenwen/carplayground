import * as T from 'three';

// A single colour/depth pass for the miniature. Blur depends on distance in camera
// space, never on a fixed screen band. Keep the whole playable corridor in focus.
export class Lens {
  private target: T.WebGLRenderTarget;
  private quad: T.Mesh<T.PlaneGeometry, T.ShaderMaterial>;
  private scene = new T.Scene();
  private camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private resolution = new T.Vector2();
  constructor(private renderer: T.WebGLRenderer) {
    const float = !!renderer.extensions.get('EXT_color_buffer_float');
    this.target = new T.WebGLRenderTarget(2, 2, {
      type: float ? T.HalfFloatType : T.UnsignedByteType,
      samples: float && !window.matchMedia('(pointer:coarse)').matches ? 2 : 0,
      depthTexture: new T.DepthTexture(2, 2, T.UnsignedIntType),
    });
    this.target.texture.generateMipmaps = false;
    this.quad = new T.Mesh(
      new T.PlaneGeometry(2, 2),
      new T.ShaderMaterial({
        name: 'Alpine lens',
        uniforms: {
          frame: {value: this.target.texture},
          zmap: {value: this.target.depthTexture},
          pixel: {value: new T.Vector2()},
          focus: {value: 16},
          corners: {value: 0.168},
          blur: {value: 1},
          range: {value: new T.Vector2(0.091, 190)},
        },
        depthTest: false,
        depthWrite: false,
        vertexShader: `varying vec2 screen;
    void main(){screen=uv;gl_Position=vec4(position.xy,0.,1.);}`,
        fragmentShader: `
   varying vec2 screen;
   uniform sampler2D frame;
   uniform sampler2D zmap;
   uniform float focus;
   uniform float corners;
   uniform float blur;
   uniform vec2 range;
   uniform vec2 pixel;
   float distanceAt(vec2 coord){
    float v=texture2D(zmap,coord).r;
    return (range.x*range.y)/(range.y-(range.y-range.x)*v);
   }
   float obstruction(float d){return smoothstep(.024,.177,d)*(1.-smoothstep(.17,1.247,d));}
   void main(){
    vec2 p=screen;
    vec3 col=texture2D(frame,p).rgb;
    float z=distanceAt(p);
    float aperture=(smoothstep(3.15,16.,z-focus)*7.8+smoothstep(4.7,10.,focus-z)*6.35)*blur;
    // Estimate only contact darkening, cancel the slope on either side of a flat surface.
    vec2 shift=vec2(1.,0.);
    mat2 turn=mat2(.258819,-.965926,.965926,.258819);
    if(z<focus+9.){
     float ao=0.;
     for(int i=0;i<8;i++){
      float radius=.9+float(i)*1.9;
      vec2 v=shift*pixel*radius*14./max(z,5.);
      float a=z-distanceAt(p+v);
      float b=z-distanceAt(p-v);
      ao+=obstruction(max(a,b))*smoothstep(.011,.196,a+b+.017);
      shift=turn*shift;
     }
     col*=1.-.072*ao;
    }
    if(aperture>.32){
     vec3 acc=col*1.37;
     float total=1.37;
     vec2 spoke=vec2(.89,.45);
     mat2 spiral=mat2(-.737368,.67549,-.67549,-.737368);
     for(int i=0;i<17;i++){
      vec2 v=p+pixel*aperture*sqrt((float(i)+.55)/17.)*spoke;
      float wz=distanceAt(v);
      float w= z>focus?smoothstep(1.13,4.,wz-focus):1.;
      vec3 c=texture2D(frame,v).rgb;
      w*=1.+smoothstep(.78,1.6,max(max(c.r,c.g),c.b))*.61;
      acc+=w*c;total+=w;
      spoke=spiral*spoke;
     }
     col=acc/total;
    }
    vec2 q=(p-.5)*1.66;
    float radial=dot(q,q);
    col*=1.036-corners*radial*radial;
    col=pow(max(vec3(0.),col),vec3(1.071));
    col*=vec3(1.028,1.009,1.);
    col+=vec3(.003,.005,.009)*max(0.,1.-col.g);
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
      }),
    );
    this.quad.frustumCulled = false;
    this.scene.add(this.quad);
  }
  render(scene: T.Scene, camera: T.PerspectiveCamera, focus: number, aperture: number) {
    const r = this.renderer,
      b = this.target;
    const {x, y} = r.getDrawingBufferSize(this.resolution);
    if (b.width !== x || b.height !== y) b.setSize(x, y);
    const u = this.quad.material.uniforms;
    u.pixel.value.set(1 / x, 1 / y);
    u.focus.value = focus;
    u.blur.value = aperture * Math.min(y / 760, 1.8);
    r.setRenderTarget(b);
    r.render(scene, camera);
    const info = {calls: r.info.render.calls, triangles: r.info.render.triangles};
    r.setRenderTarget(null);
    r.render(this.scene, this.camera);
    return info;
  }
  dispose() {
    this.target.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
}
