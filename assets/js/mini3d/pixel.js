/* Pixelado: desenha a cena pequena e amplia sem suavizar, com contorno por profundidade,
   brilho nas quinas e cores em degraus com trama. A camada 1 (efeitos) não ganha contorno. */
import * as T from 'three';

export class Pixelado {
  constructor(rd, { tamanho = 3, contorno = .75, cores = 18 } = {}) {
    this.rd = rd; this.tamanho = tamanho; const f = { minFilter: T.NearestFilter, magFilter: T.NearestFilter };
    this.cor = new T.WebGLRenderTarget(4, 4, { ...f, type: T.HalfFloatType }); this.cor.depthTexture = new T.DepthTexture(4, 4);
    this.nor = new T.WebGLRenderTarget(4, 4, { ...f, type: T.HalfFloatType }); this.nor.depthTexture = new T.DepthTexture(4, 4);
    this.mNor = new T.MeshNormalMaterial({ side: T.DoubleSide }); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.cena = new T.Scene();
    this.u = { tC: { value: this.cor.texture }, tN: { value: this.nor.texture }, tD: { value: this.nor.depthTexture }, res: { value: new T.Vector2() }, alcance: { value: 10 }, contorno: { value: contorno }, cores: { value: cores }, ligado: { value: 1 } };
    this.cena.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: this.u, depthTest: false, vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `
      varying vec2 vUv;uniform sampler2D tC,tN,tD;uniform vec2 res;uniform float alcance,contorno,cores,ligado;
      vec3 C(vec2 p){return max(texture2D(tC,(p+.5)/res).rgb,0.);} vec3 N(vec2 p){return texture2D(tN,(p+.5)/res).rgb*2.-1.;} float D(vec2 p){return texture2D(tD,(p+.5)/res).r*alcance;}
      vec3 filme(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      float trama(vec2 p){p=mod(p,4.);float a=mod(p.x,2.),b=mod(p.y,2.),c=floor(p.x/2.),d=floor(p.y/2.);float q=a==b?(a>.5?1.:0.):(a>.5?2.:3.),w=c==d?(c>.5?1.:0.):(c>.5?2.:3.);return(q*4.+w+.5)/16.-.5;}
      void main(){vec2 p=floor(vUv*res);vec3 c=C(p);
        float d=D(p),borda=0.,quina=0.;vec3 n=N(p);
        for(int i=0;i<4;i++){vec2 o=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1);float e=D(p+o)-d;borda=max(borda,smoothstep(.1,.17,e));
          vec3 m=N(p+o);float k=dot(n-m,vec3(1.));quina=max(quina,(1.-dot(n,m))*step(.0,k)*step(abs(e),.06));}
        vec3 brilho=vec3(0.);float s=0.;for(int x=-3;x<=3;x++)for(int y=-3;y<=3;y++){float w=exp(-float(x*x+y*y)/5.);brilho+=max(C(p+vec2(x,y))-1.05,0.)*w;s+=w;}
        c+=min(brilho/s,vec3(2.))*.75;
        float forte=max(c.r,max(c.g,c.b));borda*=1.-smoothstep(1.2,2.,forte);
        c*=1.+.55*contorno*smoothstep(.25,.7,quina);c=mix(c,c*vec3(.13,.1,.2),borda*contorno);
        c=pow(filme(c),vec3(1./2.2));float g=dot(c,vec3(.3,.59,.11));c=mix(vec3(g),c,1.12);
        c=floor(clamp(c+trama(p)/cores*.8,0.,1.)*cores+.5)/cores;gl_FragColor=vec4(c,1.);}` })));
  }
  /* O pixel tem tamanho fixo no tabuleiro: 34 por casa, em qualquer tela e em qualquer zoom. */
  porCasa(cam, w, h, n = 34) { this.tamanho = Math.max(1, Math.round(h / (cam.top - cam.bottom) * cam.zoom / n)); if (this.ja !== `${w} ${h} ${this.tamanho}`) { this.ja = `${w} ${h} ${this.tamanho}`; this.medida(w, h); } }
  medida(w, h) { this.w = w; this.h = h; const a = Math.max(2, Math.ceil(w / this.tamanho)), b = Math.max(2, Math.ceil(h / this.tamanho)); this.cor.setSize(a, b); this.nor.setSize(a, b); this.u.res.value.set(a, b); }
  desenha(cena, cam) {
    const r = this.rd, fundo = cena.background; this.u.alcance.value = cam.far - cam.near; r.toneMapping = T.NoToneMapping;
    cam.layers.enable(0); cam.layers.enable(1); r.setRenderTarget(this.cor); r.clear(); r.render(cena, cam);
    cam.layers.disable(1); cena.background = null; cena.overrideMaterial = this.mNor; const s = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setRenderTarget(this.nor); r.clear(); r.render(cena, cam);
    r.shadowMap.autoUpdate = s; cena.overrideMaterial = null; cena.background = fundo; cam.layers.enable(1); r.setRenderTarget(null); r.render(this.cena, this.cam);
  }
}
