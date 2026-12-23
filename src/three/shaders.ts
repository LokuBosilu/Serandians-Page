// Shared GLSL. The world is drawn like the packs: paper fill, ink line, pen hatching.
export const noise = /* glsl */ `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
`;
const pen = /* glsl */ `float pen(float d,float w){float a=fwidth(d);return 1.-smoothstep(w*a,(w+1.)*a,abs(d));}`;

export const ridgeVert = /* glsl */ `varying vec2 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xy;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const ridgeFrag = /* glsl */ `
varying vec2 vP;uniform float uSeed,uField,uMount,uTrees,uFade;uniform vec3 uInk,uFill,uPaper;
${noise}${pen}
float peak(float x){float t=abs(fract(x)-.5)*2.;return 1.-t;}
float ridge(float x){
  float m=smoothstep(17.,33.,x)*(1.-.62*smoothstep(48.,66.,x));
  float hill=n1(x*.07+uSeed)*1.+n1(x*.19+uSeed*2.)*.34;
  float mt=max(peak(x*.031+uSeed*.37),peak(x*.052+uSeed*.71)*.72)+n1(x*.45+uSeed)*.09+n1(x*1.3)*.03;
  float y=hill*uField*(1.-m*.55)+mt*uMount*m;
  float tr=(1.-m*.75)*uTrees;
  y+=tr*(abs(sin(x*1.7+uSeed))*.28+n1(x*5.)*.42+n1(x*13.)*.16);
  return y;}
void main(){
  float h=ridge(vP.x),d=h-vP.y;
  float a=fwidth(d);if(d<-a*1.5)discard;
  float slope=(ridge(vP.x+.7)-ridge(vP.x-.7))/1.4;
  float wob=n2(vP*vec2(1.2,1.2)+uSeed);
  float line=1.-smoothstep(a*1.1,a*2.3,d);
  // pen strokes on the shaded side, broken up and thinning out downhill
  float dir=(vP.x*.92+vP.y*.55)*2.3+wob*.9;
  float stroke=pen(fract(dir)-.5,.35);
  float shade=smoothstep(.02,-.22,slope)+uTrees*.75*smoothstep(1.3,.0,d);
  float keep=step(n2(vec2(floor(dir)*3.1,vP.y*.8+uSeed)),clamp(shade*1.05-d*.07,0.,.85));
  float dens=fwidth(dir);stroke*=1.-smoothstep(.25,.6,dens);
  float ink=max(line,stroke*keep*.8);
  vec3 c=mix(uFill,uPaper,smoothstep(0.,7.,d)*.6);
  c=mix(c,uInk,ink);c=mix(c,uPaper,uFade);
  float al=smoothstep(-a*1.5,0.,d);
  gl_FragColor=vec4(c,al);
  #include <colorspace_fragment>
}`;

export const groundVert = /* glsl */ `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const groundFrag = /* glsl */ `
varying vec3 vW;uniform vec3 uInk,uA,uB,uPaper;
${noise}${pen}
void main(){
  vec2 p=vW.xz;float far=smoothstep(8.,46.,-p.y);
  // terraces: bunds wander across the field, furrows change direction in each plot
  float warp=n2(p*.09)*5.;float rowd=(p.y+warp)*.17;float row=floor(rowd);
  float ang=(h1(row)-.5)*1.3;float cd=(p.x+sin(p.y*.2)*1.4)*.08+h1(row)*3.;float cell=floor(cd);
  ang+=(h1(cell+row*7.)-.5)*.8;
  float f=(p.x*cos(ang)+p.y*sin(ang))*1.5+n2(p*.5)*.45;
  float furrow=pen(fract(f)-.5,.25)*(1.-smoothstep(.12,.42,fwidth(f)));
  furrow*=step(.32,n2(vec2(floor(f)*2.3,dot(p,vec2(-sin(ang),cos(ang)))*.6)));
  float bund=max(pen(fract(rowd+.5)-.5,1.),pen(fract(cd+.5)-.5,.8));
  vec3 c=mix(uA,uB,h1(cell+row*13.)*.8);
  c=mix(c,uInk,max(furrow*.42,bund*.75)*(1.-far*.55));
  c=mix(c,uPaper,far*.75);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

export const stalkVert = /* glsl */ `
attribute vec2 aOff;attribute vec4 aR;attribute float aEar;
uniform float uGrow,uT,uCam,uGust,uSpan;uniform vec3 uClear[3];uniform vec3 uMouse;uniform float uPush;
varying float vEar,vH,vR,vFar;
${noise}
void main(){
  float ox=mod(aOff.x-uCam+uSpan*.5,uSpan)-uSpan*.5+uCam;
  vec3 o=vec3(ox,0.,aOff.y);
  float grow=uGrow*(.75+.25*uGrow);for(int i=0;i<3;i++){float d=length((o.xz-uClear[i].xy)*vec2(1.,1.25));grow*=smoothstep(uClear[i].z*.72,uClear[i].z*1.25,d);}
  float hill=smoothstep(26.,34.,ox)*(1.-smoothstep(46.,54.,ox));grow*=1.-hill*.45;
  float edge=1.-smoothstep(uSpan*.42,uSpan*.5,abs(ox-uCam));grow*=edge;
  float s=(.72+aR.x*.55)*grow;
  float c=cos(aR.y*6.283),n=sin(aR.y*6.283);
  vec3 p=position;p.xz=mat2(c,-n,n,c)*p.xz;p*=s;
  float b=p.y*p.y;
  float gust=n2(vec2(ox*.16-uT*.55,aOff.y*.16));
  p.x+=b*(.05+gust*(.32+uGust)+sin(uT*2.2+aR.z*6.283+ox)*.035);
  p.z+=b*sin(uT*1.7+aR.w*6.283)*.04;
  vec2 m=o.xz-uMouse.xz;float md=length(m);
  p.xz+=normalize(m+.001)*b*uPush*(1.-smoothstep(0.,2.1,md))*.75;
  p.y-=b*uPush*(1.-smoothstep(0.,2.1,md))*.2;
  vEar=aEar;vH=position.y;vR=aR.x;vFar=smoothstep(2.,30.,-aOff.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(o+p,1.);
}`;
export const stalkFrag = /* glsl */ `
varying float vEar,vH,vR,vFar;uniform vec3 uDark,uLight,uEar,uPaper;
void main(){
  vec3 leaf=mix(uDark,uLight,clamp(vH*.75+vR*.25-.08,0.,1.));
  vec3 c=mix(leaf,uEar*(.86+vR*.26),step(.5,vEar));
  c=mix(c,uPaper,vFar*.55);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;

export const grainVert = /* glsl */ `
attribute vec3 aA;attribute vec2 aC;attribute vec4 aR;
uniform float uIn,uWinR;uniform vec3 uWin;uniform float uT,uP,uPush,uBurst,uScaleA,uScaleC,uSize;uniform vec3 uCA,uCB,uCC,uMouse,uPin;uniform float uPinOn;
varying vec3 vN;varying float vK1,vK2,vR,vPin,vS,vIn;
mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
float ease(float x){x=clamp(x,0.,1.);return x*x*(3.-2.*x);}
void main(){
  float k1=ease(uP*1.65-aR.z*.65),k2=ease((uP-1.)*1.65-aR.w*.65);
  vec3 A=uCA+vec3(aA.xy*uScaleA,(aR.x-.5)*.16);
  A.z+=sin(uT*.9+aA.x*5.+aA.y*3.)*.07;
  // at the pack: most grains rest in a heap, the rest keep pouring round it
  float an=aR.x*6.283,edge=2.05+sin(an*3.+.7)*.28+sin(an*7.)*.13,rad=pow(aR.y,.72)*edge*(1.+step(.93,aR.z)*.38);
  vec3 heap=vec3(cos(an)*rad,pow(max(0.,1.-rad/edge),.9)*.78*sqrt(aR.w)+.035,sin(an)*rad*.8);
  float fl=fract(aR.y+uT*.045*(.6+aR.w));float sa=fl*8.+aR.x*6.283*.22;
  vec3 pour=vec3(cos(sa)*(1.55+aR.w*.35-fl*.3),(1.-fl)*3.7+.1,sin(sa)*(1.3+aR.w*.3));
  float isPour=step(.66,aR.w*.5+aR.z*.5);
  vec3 B=uCB+mix(heap,pour,isPour);
  B+=vec3(cos(an)*1.1,1.6*aR.w+.3,sin(an)*.9)*uBurst*(.4+aR.z);
  vec3 C=uCC+vec3(aC*uScaleC,(aR.x-.5)*.22);C.z+=sin(uT*.8+aC.y*9.)*.05;
  vec2 pd=C.xy-uPin.xy;vPin=uPinOn*(1.-smoothstep(.35,.95,length(pd)))*k2;C.z+=vPin*(.35+aR.y*.75);
  float a1=sin(k1*3.1416),a2=sin(k2*3.1416);
  vec3 p=mix(A,B,k1);p.y+=a1*(.9+aR.x*2.6);p.z+=a1*(aR.y-.5)*5.;p.x+=a1*(aR.w-.5)*3.;
  p=mix(p,C,k2);p.y+=a2*(2.2+aR.x*1.6+sin(uT*.6+k2*9.+aR.y*2.)*.5);p.z-=a2*(3.2+aR.y*2.);
  // arriving: out of the packet window, swirling past the visitor, into place
  float ki=ease(uIn*1.7-aR.w*.45-(aA.y*.5+.5)*.25);vIn=ki;
  if(ki<1.){float wa=aR.x*6.283,wr=sqrt(aR.y)*uWinR,fly=sin(ki*3.1416);vec3 D=uWin+vec3(cos(wa)*wr,sin(wa)*wr,(aR.z-.5)*.2);
    p=mix(D,p,ki);vec2 q=p.xy-uWin.xy;float tw=fly*(.5+aR.z*1.1),c0=cos(tw),s0=sin(tw);p.xy=uWin.xy+mat2(c0,s0,-s0,c0)*q*(1.+fly*(.25+aR.y*.7));p.z+=fly*(.6+aR.z*aR.z*7.);}
  vec2 md=p.xy-uMouse.xy;float ml=length(md);float push=uPush*(1.-smoothstep(0.,1.35,ml))*(1.-isPour*k1*.5);
  p.xy+=normalize(md+.0001)*push*(.55+aR.x*.8);p.z+=push*(aR.y-.2)*1.8;
  float loose=clamp(k1+push*1.3+(1.-ki),0.,1.);
  float moving=max(max(a1,a2),max(isPour*k1*(1.-k2),max(push,sin(ki*3.1416))));
  mat3 R=rz(mix(aA.z,aR.y*6.283,loose)+moving*uT*(aR.x-.5)*3.)*ry(mix(0.,(aR.z-.5)*2.2,loose)+moving*uT*(aR.w-.5)*2.);
  vN=R*normalize(position/vec3(2.7,1.,1.)/vec3(2.7,1.,1.));
  vK1=k1;vK2=k2;vR=aR.x;vS=aR.y;
  float sz=uSize*(.82+aR.y*.4)*mix(1.,.92,k1)*mix(1.,1.15,k2);
  gl_Position=projectionMatrix*viewMatrix*vec4(p+R*position*sz,1.);
}`;
export const grainFrag = /* glsl */ `
varying vec3 vN;varying float vK1,vK2,vR,vPin,vS,vIn;uniform vec3 uGold,uRice,uRiceB,uLeaf,uPinC;
void main(){
  vec3 n=normalize(vN);float d=clamp(dot(n,normalize(vec3(-.45,.75,.6))),0.,1.);
  vec3 c=mix(uGold*(.82+vR*.42),mix(uRice,uRiceB,vS)*(.88+vR*.26),max(smoothstep(.1,.8,vK1),1.-smoothstep(.45,.95,vIn)));
  c=mix(c,mix(uLeaf,uGold,step(.8,vR))*(.8+vS*.55),smoothstep(.2,.9,vK2));
  c=mix(c,uPinC,vPin);
  c*=mix(.58,.7,vK1*(1.-vK2))+mix(.62,.42,vK1*(1.-vK2))*d;c+=pow(clamp(dot(reflect(vec3(.3,-.6,-.7),n),vec3(0.,0.,1.)),0.,1.),14.)*.16;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`;
