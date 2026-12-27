#version 300 es
precision highp float; out vec4 aus; uniform vec2 gr; uniform vec2 ecke; uniform int seite; uniform float art;
// ---- a nebula, walked through ray by ray; light comes from young stars inside it
uvec3 pcg(uvec3 v){ v=v*1664525u+1013904223u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; v^=v>>16u; v.x+=v.y*v.z; v.y+=v.z*v.x; v.z+=v.x*v.y; return v; }
float h1(ivec3 p){ return float(pcg(uvec3(p+20000)).x)*2.3283064e-10; }
float ns(vec3 x){ vec3 i=floor(x),f=x-i; f=f*f*f*(f*(f*6.-15.)+10.); ivec3 k=ivec3(i); return mix(mix(mix(h1(k),h1(k+ivec3(1,0,0)),f.x),mix(h1(k+ivec3(0,1,0)),h1(k+ivec3(1,1,0)),f.x),f.y),mix(mix(h1(k+ivec3(0,0,1)),h1(k+ivec3(1,0,1)),f.x),mix(h1(k+ivec3(0,1,1)),h1(k+ivec3(1,1,1)),f.x),f.y),f.z); }
const mat3 D=mat3(.00,.80,.60,-.80,.36,-.48,-.60,-.48,.64);
float fb(vec3 p,int o){ float s=0.,a=.5; for(int i=0;i<o;i++){ s+=a*ns(p); p=D*p*2.03+1.7; a*=.5; } return s; }
float grat(vec3 p,int o){ float s=0.,a=.5,w=1.; for(int i=0;i<o;i++){ float n=1.-abs(2.*ns(p)-1.); n*=n; s+=a*n*w; w=clamp(n*1.6,0.,1.); p=D*p*2.07+3.1; a*=.52; } return s; }
// where the gas lies: a wide arch over the sky, thinned out elsewhere
vec3 A1=normalize(vec3(-.35,.60,.42));
float bogen(vec3 r){ float b=dot(r,A1)-.06; return exp(-b*b*5.5); }
vec4 gas(vec3 p,float boden){ vec3 w=vec3(fb(p*1.1,4),fb(p*1.1+7.7,4),fb(p*1.1+15.1,4))-.45; vec3 q=p*1.55+w*1.55; q+=.22*(vec3(fb(q*2.6+3.,4),fb(q*2.6+9.,4),fb(q*2.6+27.,4))-.45); float a=fb(q*1.15,8), g=grat(q*1.9+4.,8);
  float d=smoothstep(.40,.74,a*.84+boden*.24); d=d*d*(.10+1.75*g*g+.35*g); float roh=fb(q*1.35+w*1.4+21.,8)+.35*(g-.4)*.35, staub=smoothstep(.485,.60,roh+.05*boden); float front=exp(-pow((roh+.05*boden-.475)/.022,2.)); return vec4(d,staub,front,g); }
vec3 richt(vec2 u){ u=u*2.-1.; if(seite==0) return vec3(1.,-u.y,-u.x); if(seite==1) return vec3(-1.,-u.y,u.x); if(seite==2) return vec3(u.x,1.,u.y); if(seite==3) return vec3(u.x,-1.,-u.y); if(seite==4) return vec3(u.x,-u.y,1.); return vec3(-u.x,-u.y,-1.); }
const int L=4; 
void main(){ vec3 r=normalize(richt((gl_FragCoord.xy+ecke)/gr)); r.y=abs(r.y);
  vec3 stern[4]; float kraft[4]; stern[0]=normalize(vec3(-.42,.42,-.90))*2.6; stern[1]=normalize(vec3(.55,.62,-.45))*3.2; stern[2]=normalize(vec3(-.80,.35,.45))*2.4; stern[3]=normalize(vec3(.45,.40,.80))*3.; kraft[0]=1.5; kraft[1]=.55; kraft[2]=.8; kraft[3]=.9;
  float bo=bogen(r), T=1.; vec3 e=vec3(0.); const int N=150; float st=2.6/float(N); float t=1.35+st*h1(ivec3(gl_FragCoord.xy+ecke,seite));
  for(int i=0;i<N;i++){ vec3 p=r*t; vec4 g=gas(p,bo); float dichte=g.x*(.06+1.05*bo); float sum=.035, nahe=0.; for(int k=0;k<L;k++){ vec3 l=stern[k]-p; float q=dot(l,l), w=kraft[k]*.42/(q+.09); sum+=w; nahe+=kraft[k]*exp(-q*1.5); }
    float fr=g.z*(.25+g.w)*(.10+.9*bo); e.x+=T*(dichte*sum*1.5+fr*sum*.10)*st*(.35+1.2*g.w); e.y+=T*dichte*st*(.30+.9*smoothstep(.25,.7,g.w))*(.35+1./(1.+4.*nahe)); e.z+=T*(dichte*nahe*2.6+fr*nahe*1.5+nahe*nahe*.035)*st; T*=exp(-(dichte*.42+g.y*(.25+2.4*bo)*(1.2+1.6*g.w))*st*2.3); t+=st; }
  aus=vec4(e*1.6,T); // x gas, y cold gas, z light of the young stars, w what still shines through from behind
}
