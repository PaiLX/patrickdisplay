/* Procedural point scan. Local coordinates are in the arm's base frame.
   All surfaces use the same point shader, including the scanner and terrain. */
(() => {
  const panel = document.querySelector('.home-field');
  if (!panel) return;
  const canvas = panel.querySelector('canvas'), pause = panel.querySelector('.motion');
  const links = [...panel.querySelectorAll('.field-links a')];
  const full = document.body.classList.contains('atlas');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 760px)');
  const fallback = () => { panel.classList.add('no-gl'); pause.hidden = true; };
  if (!window.THREE) return fallback();
  const T = window.THREE;
  let renderer;
  try {
    renderer = new T.WebGLRenderer({canvas, alpha:true, antialias:false, powerPreference:'low-power'});
  } catch { return fallback(); }
  const scene = new T.Scene(), camera = new T.OrthographicCamera(-3,3,3,-3,.1,80);
  camera.position.set(0,0,14);
  const rig = new T.Group();
  scene.add(rig);
  const V = (x,y,z=0) => new T.Vector3(x,y,z);
  const Y = V(0,1), Z = V(0,0,1);
  let seed = 75227;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const TAU = Math.PI*2;
  const mobile = narrow.matches;
  const density = mobile ? .65 : 1;
  let positions = [], normals = [], data = [];
  function point(p, n, power, id, type=0) {
    positions.push(p.x,p.y,p.z);
    normals.push(n.x,n.y,n.z);
    data.push(power*(.54+.7*random()), id, type, random());
  }
  const shader = {
    uniforms:{
      tick:{value:0}, pixel:{value:1}, focus:{value:-1}, hover:{value:0},
      cursor:{value:new T.Vector2(-5,-5)}, dim:{value:1}
    },
    vertexShader: `
      attribute vec4 info;
      uniform float tick, pixel, focus, hover, dim;
      uniform vec2 cursor;
      varying vec3 tint;
      varying float strength;
      void main(){
        vec3 p=position;
        float seed=info.w;
        float focusGlow=1.-step(.25,abs(focus-info.y));
        float haze=step(.968,seed);
        if(info.z==1.) p.y+=.038*sin(p.x*3.+tick*.7+p.z*1.6);
        if(info.z==2.) p.y+=.09*sin(seed*93.+tick*.4);
        if(info.z==3.) p.y+=.055*sin(tick*1.55);
        p+=haze*vec3(sin(seed*667.+tick*.42),cos(seed*2871.+tick*.31),sin(seed*377.))*.17;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        vec3 n=normalize(normalMatrix*normal);
        float light=max(0.,dot(n,normalize(vec3(-.6,.86,.54))));
        float rim=pow(1.-abs(n.z),2.);
        float front=smoothstep(-.25,.25,n.z);
        float scan=exp(-19.*abs(p.y-(2.5-mod(.56*tick+1.,5.))));
        float shade=(.17+.77*light+.48*rim)*(.14+.86*front);
        if(info.z>0.) shade=1.;
        vec4 clip=projectionMatrix*mv;
        vec2 delta=clip.xy/clip.w-cursor;
        float ripple=hover*exp(-16.*dot(delta,delta));
        clip.xy+=delta*ripple*.14*sin(tick*3.+length(delta)*26.);
        gl_Position=clip;
        tint=mix(vec3(.11,.35,.81),vec3(.69,.92,1.),clamp(light*.86+rim*.36,0.,1.));
        if(info.z==1.) tint=vec3(.18,.53,1.);
        if(info.z==2.) tint=vec3(.45,.75,1.);
        if(info.z==3.) tint=vec3(.22,.95,.94);
        if(info.z==4.) tint=vec3(.13,.74,1.);
        tint=mix(tint,vec3(.42,1.,.94),focusGlow*.74);
        strength=dim*info.x*shade*(.85+1.6*scan+focusGlow*.7+ripple*1.7);
        strength*=1.-haze*.45;
        gl_PointSize=pixel*(1.15+seed*1.12+haze*.47+focusGlow*.5+scan*.4+ripple*1.1);
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float strength;
      void main(){
        vec2 uv=gl_PointCoord*2.-1.;
        float falloff=max(0.,1.-dot(uv,uv));
        gl_FragColor=vec4(tint, min(1.,strength*falloff));
      }`,
    transparent:true, depthWrite:false, blending:T.AdditiveBlending
  };
  const material = new T.ShaderMaterial(shader);
  const u = material.uniforms;
  function collect(parent) {
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    geo.setAttribute('info',new T.Float32BufferAttribute(data,4));
    parent.add(new T.Points(geo,material));
    positions=[]; normals=[]; data=[];
  }

  // Revolve a machined profile along an arbitrary axis, keeping fine scan lines.
  function shell(start,end,profile,id,power=1,facets=0) {
    const axis=end.clone().sub(start), len=axis.length(), dir=axis.clone().normalize();
    const a=dir.clone().cross(Math.abs(dir.z)>.92?Y:Z).normalize(), b=dir.clone().cross(a);
    for(let i=1;i<profile.length;i++) {
      const [t0,r0]=profile[i-1], [t1,r1]=profile[i];
      const rise=(t1-t0)*len, slope=r1-r0;
      const rows=Math.max(1,Math.round(Math.hypot(rise,slope)*51*density));
      for(let j=0;j<rows;j++){
        const f=j/rows, t=t0+(t1-t0)*f, r=r0+slope*f;
        const center=start.clone().addScaledVector(axis,t);
        const cols=Math.ceil(TAU*r*54*density);
        for(let k=0;k<cols;k++) {
          const ang=TAU*(k+random()*.22)/cols;
          const radius=!facets?r:r*Math.cos(Math.PI/facets)/Math.cos((ang+Math.PI/facets)%(TAU/facets)-Math.PI/facets);
          const outward=a.clone().multiplyScalar(Math.cos(ang)).addScaledVector(b,Math.sin(ang));
          const normal=outward.clone().multiplyScalar(rise).addScaledVector(dir,-slope).normalize();
          const p=center.clone().addScaledVector(outward,radius+.004*(random()-.5));
          point(p,normal,power*(j===0?1.52:1),id);
        }
      }
    }
  }
  function barrel(a,b,r,id,power=1,facets=0){
    shell(a,b,[[0,0],[0,r*.91],[.07,r],[.93,r],[1,r*.91],[1,0]],id,power,facets);
  }
  function trace(points,id,power=1,type=4,step=.012) {
    const curve=new T.CatmullRomCurve3(points);
    const count=Math.ceil(curve.getLength()/step*density);
    for(let i=0;i<count;i++) point(curve.getPoint(i/count),Z,power,id,type);
  }
  function ring(c,r,id,power=1,flat=false,arc=1,offset=0){
    for(let i=0;i<TAU*r*93*density*arc;i++){
      const a=i/(r*93*density)+offset;
      point(c.clone().add(V(r*Math.cos(a),flat?0:r*Math.sin(a),flat?r*Math.sin(a):0)),Z,power,id,4);
    }
  }
  function joint(c,r,id){
    const at=z=>c.clone().addScaledVector(Z,z*r);
    shell(at(-.87),at(.89),[[0,0],[0,.86*r],[.1,r],[.21,r],[.22,.93*r],[.79,.93*r],[.8,r],[.92,r],[1,r*.9],[1,0]],id,1.05);
    for(const sign of [-1,1]){
      barrel(at(.9*sign),at(1.02*sign),r*.62,id,.6);
      barrel(at(1.02*sign),at(1.08*sign),r*.39,id,1.2,12);
      ring(at(1.09*sign),r*.52,id,1.4);
      ring(at(.91*sign),r*.87,id,1.2);
      for(let i=0;i<8;i++){
        const a=i*TAU/8,bolt=at(.92*sign).add(V(Math.cos(a)*r*.744,Math.sin(a)*r*.744));
        ring(bolt,r*.045,id,1.35);
      }
    }
  }
  const base=V(.44,-1.91), shoulder=V(.42,-.95), elbow=V(1.13,1.06), wrist=V(-.69,1.43), tip=V(-1.28,.86);
  shell(base,shoulder,[[0,0],[0,.86],[.055,.86],[.09,.79],[.13,.79],[.15,.66],[.22,.66],[.23,.7],[.33,.7],[.34,.66],[.53,.61],[.57,.54],[.6,.54],[.63,.48],[1,.35],[1,0]],2,1.05);
  for(const [h,r] of [[.06,.87],[.2,.69],[.37,.66]])ring(base.clone().addScaledVector(Y,h),r,2,1.1,true);
  shell(shoulder,elbow,[[0,.32],[.16,.41],[.26,.34],[.71,.29],[.76,.31],[.92,.34],[1,.31]],4,1.2,10);
  barrel(V(.08,-.78,-.19),V(.51,.42,-.19),.124,4,.85);
  barrel(V(.51,.42,-.19),V(.92,1.13,-.19),.077,4,1.37);
  barrel(V(.72,-.86,.27),V(1.36,.98,.27),.066,4,.82);
  shell(elbow,wrist,[[0,.29],[.2,.3],[.27,.25],[.72,.218],[.76,.244],[.85,.244],[.86,.19],[1,.17]],1,1.18,12);
  for(let i=0;i<3;i++) {
    const z=-.12+.09*i;
    trace([V(.87,-1.38,z),V(1.28,-.35,z),V(1.65,.85,z),V(1.39,1.49,z),V(.86,1.62,z),V(-.46,1.67,z)],4,.92,4,.009);
  }
  joint(shoulder,.474,4); joint(elbow,.401,1); joint(wrist,.275,1);
  shell(wrist,tip,[[0,.185],[.15,.21],[.5,.19],[.62,.164],[.7,.164],[.72,.195],[.96,.195],[1,.16]],0,1.2);
  const palm=V(-1.28,.615);
  barrel(tip,palm,.195,0,1.5);
  barrel(V(-1.64,.58),V(-.92,.58),.097,0,1.38,6);
  for(const s of [-1,1]){
    const x=-1.28+.3*s;
    const a=V(x,.58), b=V(x+.121*s,.32), c=V(x+.08*s,-.065);
    joint(a,.099,0); barrel(a,b,.071,0,1.35,6); joint(b,.082,0);
    barrel(b,c,.051,0,1.45,6);
    barrel(c,V(x,-.133),.046,0,1.6,6);
  }
  collect(rig);
  // A suspended voxel in the jaws, with a segmented laser projection.
  const core = new T.Group();
  core.position.set(-1.28,.025,0);
  rig.add(core);
  for(let face=0;face<3;face++)for(let side of [-1,1]){
    for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
      const xyz=[i*.0195,j*.0195];xyz.splice(face,0,side*.176);
      point(V(...xyz),Z,(i*j===0||Math.abs(i)===9||Math.abs(j)===9)?1.14:.35,0,3);
    }
  }
  collect(core);
  for(let k=0;k<26;k++) {
    const a=TAU*k/26;
    for(let j=0;j<60;j++){
      const t=random(), r=.12+t*.65;
      point(V(-1.28+r*Math.cos(a),-.21-1.6*t,r*Math.sin(a)),Z,.11+random()*.23,3,4);
    }
  }
  for(const r of [.49,.57,.79])ring(V(-1.28,-1.8),r,3,.68,true);
  for(const r of [1.01,1.07,1.37,1.61]){
    ring(base,r,2,.61,true,.39);
    ring(base,r,2,.76,true,.43,3.2);
  }
  for(let i=0;i<130;i++){
    const a=TAU*i/130;
    for(let t=0;t<(i%5?2:7);t++){
      const r=1.39+t*.012;
      point(base.clone().add(V(r*Math.cos(a),0,r*Math.sin(a))),Z,.87,2,4);
    }
  }
  collect(rig);
  // Elevation samples extend beyond the robot to form the scanning plane.
  const floor = new T.Group();
  scene.add(floor);
  const scale=mobile?.075:.052;
  for(let z=-5;z<6;z+=scale*1.45)for(let x=-10;x<5;x+=scale){
    const h=Math.sin(x*2+z*.83)*.22 + Math.sin(x*.72-z*1.62)*.33 + Math.cos(z*2.7+x*.52)*.11;
    const edge=T.MathUtils.smoothstep(Math.hypot(x,z),1.2,3.6);
    const intensity=(.51+.35*h)*(.36+.64*edge)*Math.max(0,1-Math.abs(z)/6);
    point(V(x,-1.98+edge*(h+.17),z),Z,intensity,2,1);
  }
  for(let i=0;i<(mobile?750:2180);i++){
    const a=TAU*random(), r=.86+Math.pow(random(),.74)*2.9;
    point(V(r*Math.cos(a),r*Math.sin(a),random()*4-2),Z,random()**3*.93,4,2);
  }
  collect(floor);

  // The five stations are real links. Project their endpoints from model space.
  const pins=[V(-1.28,.04,.1), wrist, V(-1.27,-1.8), elbow, shoulder];
  let turn=.38, pitch=.22, drag, hover=0, clock=0, frame=0, then=0;
  let paused=reduced.matches, visible=true;
  const pointer=new T.Vector2(-5,-5);
  const targets=links.map(a=>a.querySelector('i'));
  const project=new T.Vector3();
  const width=()=>panel.clientWidth;
  function paint(){
    rig.rotation.order='YXZ';
    rig.rotation.set(pitch,turn+(paused?0:.095*Math.sin(clock*.4)),0,'YXZ');
    floor.rotation.x=pitch;
    core.rotation.set(.18,clock*.63+.38,.12);
    u.tick.value=clock;
    u.cursor.value.copy(pointer);
    u.hover.value=paused?0:hover;
    renderer.render(scene,camera);
    pins.forEach((p,i)=>{
      project.copy(p).applyMatrix4(rig.matrixWorld).project(camera);
      targets[i].style.position='absolute';targets[i].style.left=((1+project.x)*50)+'%';
      targets[i].style.top=((1-project.y)*50)+'%';
    });
  }
  function run(t){
    frame=0;
    if(paused||!visible||document.hidden) return;
    if(t-then>=(mobile?32:22)){
      clock+=Math.min(.07,(t-then)/1000);
      then=t;
      paint();
    }
    frame=requestAnimationFrame(run);
  }
  function sync(){
    cancelAnimationFrame(frame);
    pause.textContent=paused?'播放':'暂停';
    pause.setAttribute('aria-label',paused?'播放点云动画':'暂停点云动画');
    paint();
    if(!paused&&visible&&!document.hidden) frame=requestAnimationFrame(run);
  }
  function resize(){
    const w=width(),h=panel.clientHeight,ratio=w/h;
    const span=Math.max(5.72,5.5/ratio);
    camera.top=span/2;camera.bottom=-span/2;
    camera.left=-span*ratio/2;camera.right=-camera.left;
    camera.updateProjectionMatrix();
    const dpr=Math.min(devicePixelRatio,1.75);
    renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);
    u.pixel.value=Math.max(.72,dpr*h/span/125)*(mobile ? 1.18 : 1);
    u.dim.value=mobile ? .62 : .71;
    paint();
  }
  links.forEach((a,i)=>{
    function select(on){
      u.focus.value=on?i:-1;
      panel.dataset.selected=on?i:'';
      if(paused)paint();
    }
    for(const ev of ['pointerenter','focus'])a.addEventListener(ev,()=>select(true));
    for(const ev of ['pointerleave','blur'])a.addEventListener(ev,()=>select(false));
  });
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    drag={x:e.clientX,y:e.clientY,turn,pitch};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    const b=canvas.getBoundingClientRect();
    pointer.set(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height);
    hover=1;
    if(!drag)return;
    turn=drag.turn+(e.clientX-drag.x)*.008;
    pitch=T.MathUtils.clamp(drag.pitch+(e.clientY-drag.y)*.004,-.26,.48);
    paint();
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onpointerleave=()=>hover=0;
  canvas.onwheel=e=>{
    if(!full&&!e.shiftKey||e.ctrlKey||e.metaKey)return;
    e.preventDefault();
    camera.zoom=T.MathUtils.clamp(camera.zoom*Math.exp(-(e.deltaY||e.deltaX)*.001),.75,1.23);
    camera.updateProjectionMatrix(); paint();
  };
  canvas.onkeydown=e=>{
    if(e.altKey||e.ctrlKey||e.metaKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault();turn+=e.key==='ArrowLeft'?-.16:.16;paint();
    }
  };
  pause.onclick=()=>{paused=!paused;sync()};
  reduced.onchange=()=>{paused=reduced.matches;sync()};
  new IntersectionObserver(([item])=>{visible=item.isIntersecting;sync()}).observe(panel);
  new ResizeObserver(resize).observe(panel);
  document.addEventListener('visibilitychange',sync);
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();visible=false;cancelAnimationFrame(frame);fallback()});
  canvas.addEventListener('webglcontextrestored',()=>{panel.classList.remove('no-gl');pause.hidden=false;visible=true;resize();sync()});
  resize();sync();
})();