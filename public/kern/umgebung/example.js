// Example environment: a salt flat under shallow water that reflects the sky.
// Copy this file, give it a name, add a line to places.js. See docs/make-an-environment.md.
export default function saltFlat({ THREE, scene, shared, glsl, mobile, random }) {
  const sun = new THREE.Vector3(0.35, 0.07, -1).normalize();

  // Four moods for the four buttons in the panel: colour overhead, half way up, at the horizon, and of the sun
  const MOODS = [
    ['#0a1238', '#6d3a68', '#d98258', '#ffcf94'], // dawn
    ['#0f4076', '#4f8bb4', '#b9b39e', '#ffeecb'], // day
    ['#120a2c', '#561f4c', '#c94a2c', '#ff9355'], // dusk
    ['#02040f', '#0a1638', '#27406e', '#9fc0ff'], // night
  ].map((m) => m.map((c) => new THREE.Color(c)));
  const colors = MOODS[0].map((c) => c.clone()); // what is shown right now
  let target = MOODS[0];

  // Sky and ground are one big ball around the visitor. For every pixel it asks: what does a ray in this direction hit?
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(800, 48, 32),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { ...shared, sun: { value: sun }, colors: { value: colors } },
      vertexShader: `varying vec3 spot; void main(){ vec4 w=modelMatrix*vec4(position,1.); spot=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `
        uniform float time; uniform vec3 sun, colors[4], orb, orbColor; uniform float orbLight; uniform vec4 rings[8]; varying vec3 spot;
        ${glsl.NOISE}
        vec3 sky(vec3 r){
          float up=max(r.y,0.), s=max(dot(r,sun),0.);
          vec3 c=mix(colors[2],colors[1],smoothstep(0.,.22,up)); c=mix(c,colors[0],smoothstep(.12,.75,up));
          float cloud=smoothstep(.45,.8,fb(vec2(atan(r.x,-r.z)*2.2+time*.002,up*16.)))*smoothstep(.02,.09,up)*smoothstep(.5,.15,up);
          c=mix(c,mix(colors[1],colors[3],pow(s,6.)),cloud*.55);
          c+=colors[3]*(pow(s,14.)*.22+pow(s,400.)*.7+smoothstep(.99955,.9997,s)*3.);
          float far=.012+.05*fb(vec2(atan(r.x,-r.z)*3.,3.))*smoothstep(.1,.6,1.-s); // mountains, only a hint in the haze
          return mix(c,mix(colors[2],colors[1],.55)*.8,smoothstep(far+.004,far,up)*.6);
        }
        vec2 crust(vec2 p){ // distance to the ridge between two plates of salt, and a number for each plate
          vec2 n=floor(p), f=fract(p); float a=9., b=9., id=0.;
          for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y), o=g+vec2(hs(n+g),hs(n+g+37.))*.8-f; float d=dot(o,o); if(d<a){ b=a; a=d; id=hs(n+g+11.); } else if(d<b) b=d; }
          return vec2(sqrt(b)-sqrt(a),id);
        }
        void main(){
          vec3 eye=${glsl.EYE}, r=normalize(spot-eye), c;
          if(r.y>0.) c=sky(r);
          else {
            float way=max(eye.y,.02)/max(-r.y,1e-4); vec2 p=eye.xz+r.xz*way; float near=exp(-way*.07);
            vec2 wave=vec2(ra(vec3(p*1.7,time*.35)),ra(vec3(p*1.7+40.,time*.35)))-.5; float light=0.;
            for(int i=0;i<8;i++){ // a ring runs outwards from where something touched the water
              float age=time-rings[i].z; if(age<0.||age>5.) continue; vec2 d=p-rings[i].xy; float l=length(d), k=exp(-pow((l-age*.9)*7.,2.))*exp(-age*1.1)*rings[i].w;
              wave+=d/max(l,.01)*k*2.; light+=k;
            }
            vec3 m=reflect(r,normalize(vec3(wave.x*.05*near,1.,wave.y*.05*near))); m.y=abs(m.y); float grazing=pow(1.-abs(r.y),4.);
            vec2 salt=crust(p*.8); float ridge=smoothstep(.06,.0,salt.x)*near;
            c=sky(m)*mix(.42,.95,grazing); c+=colors[2]*(.05+.05*salt.y)*near;
            c=mix(c,mix(colors[1],colors[3],.6)*.75,ridge*.4); c+=colors[3]*light*.5;
            vec3 o=orb-vec3(p.x,0.,p.y); c+=orbColor*orbLight*.22/(1.+dot(o,o)*1.6); // the companion shines on the ground
          }
          gl_FragColor=vec4(c,1.); ${glsl.OUTPUT}
        }`,
    }),
  );
  dome.renderOrder = -20;
  dome.frustumCulled = false;

  // Slowly drifting particles. They live in a box that travels with the visitor and wraps around at its edges.
  const count = mobile ? 250 : 700,
    places = new Float32Array(count * 3).map(random);
  const motes = new THREE.Points(
    new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(places, 3)),
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
      uniforms: { ...shared, colors: { value: colors } },
      vertexShader: `uniform float time, pixels; uniform vec3 eye; varying float glow;
        void main(){
          vec3 box=vec3(24.,5.,24.), p=position*box+vec3(time*.12,sin(time*.3+position.x*40.)*.25+time*.05,time*.05);
          p.xz=mod(p.xz-eye.xz,box.xz)+eye.xz-box.xz*.5; p.y=mod(p.y,box.y);
          vec4 v=viewMatrix*vec4(p,1.); float d=length(v.xyz);
          glow=(.5+.5*sin(time*(1.+position.y)+position.z*60.))*smoothstep(12.,7.,d)*smoothstep(.3,1.,d)*smoothstep(0.,.4,p.y)*smoothstep(5.,4.,p.y);
          gl_PointSize=.05*pixels/d; gl_Position=projectionMatrix*v;
        }`,
      fragmentShader: `uniform vec3 colors[4]; varying float glow; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(colors[3]*glow*pow(max(1.-d,0.),2.5)*1.6,1.); ${glsl.OUTPUT} }`,
    }),
  );
  motes.frustumCulled = false;
  scene.add(motes);

  return {
    dome,
    sun,
    sunColor: '#ffd9a0',
    height: () => 0, // the ground at x, z in metres; flat here
    mood(button, now) {
      target = MOODS[button];
      if (now) colors.forEach((c, i) => c.copy(target[i]));
    },
    update(dt) {
      colors.forEach((c, i) => c.lerp(target[i], 1 - Math.exp(-dt * 0.8)));
    },
  };
}
