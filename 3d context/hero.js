/* Five local point scans share an orthographic view with a screen-space glass stage. */
(() => {
  const panel = document.querySelector('.home-field');
  if (!panel || !window.buildArchitecture || !window.buildTerrain || !window.drawStage) return;
  const T = window.THREE;
  const canvas = panel.querySelector('canvas');
  const backdrop = document.createElement('canvas');
  backdrop.className = 'stage';
  backdrop.setAttribute('aria-hidden', 'true');
  panel.prepend(backdrop);
  const pause = panel.querySelector('.motion');
  const links = [...panel.querySelectorAll('.field-links a')];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const compact = matchMedia('(max-width: 920px)');
  const full = document.body.classList.contains('atlas');
  let paused = reduced.matches, visible = true, mobile, frame, last = 0;
  let turn = 0, pitch = 0, zoom = 1, drag, phase = 0, active = -1;
  let width, height, dpr, stations;
  let seed = 14107;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  function sample(id) {
    const points = [], colors = [], info = [];
    function dot(x,y,z,color,power=1,size=1) {
      points.push(x,y,z);
      colors.push(color >> 16, (color >> 8) & 255, color & 255);
      info.push(power*(.72+random()*.54),size,random());
    }
    function line(a,b,color,power=1,size=1) {
      const delta = b.map((n,i) => n-a[i]);
      const count = Math.ceil(Math.hypot(...delta)/.012);
      for (let j=0;j<count;j++) {
        const t = j/count;
        dot(a[0]+delta[0]*t,a[1]+delta[1]*t,a[2]+delta[2]*t,color,power,size);
      }
    }
    const build = id<2 ? window.buildTerrain : window.buildArchitecture;
    build(id,{dot,line,random});
    // A sparse outer halo with a few suspended, strongly defocused flecks.
    for (let i=0;i<380;i++) {
      const a = Math.PI*2*random(), r=.67+.48*random();
      dot(Math.cos(a)*r,.06+1.42*random(),Math.sin(a)*r,
        id===3 ? 0xffdc94 : 0x7ff9ef, .12+random()**4*.76, .65+random()**6*3.3);
    }
    return {points, colors, info};
  }
  const scans = links.map((_,i)=>sample(i));
  const stage = backdrop.getContext('2d');
  let renderer, scene, camera, route;
  const models = [];
  const time = {value:0}, pixels = {value:1};
  const vertex = `
    attribute vec3 ink, detail;
    uniform float clock, pixel, focus, index;
    varying vec3 light;
    varying float opacity;
    void main() {
      float seed = detail.z;
      vec3 p = position;
      float sz = detail.y;
      float energy = detail.x;
      light = ink;
      if(index < 0.) {
        float wave = fract(seed-clock*.115);
        float pulse = exp(-100.*abs(wave-.48));
        energy *= .53 + pulse*2.4 + .27*sin(seed*4321.+clock*2.);
        sz += pulse*3.;
      } else {
        float sweep = 1.6 - mod(clock*.44+index*.46,2.);
        float scan = exp(-32.*abs(p.y-sweep));
        float fleck = step(2.2,sz);
        p.y += fleck*.075*sin(clock+seed*20.);
        if(index == 1. && p.y > .78) {
          if(abs(p.y-1.319)<.004 && fleck==0.) {
            vec2 hub = sign(p.xz)*vec2(.62,.315);
            float angle = clock*7.*sign(hub.x*hub.y);
            p.xz = hub+mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*(p.xz-hub);
          }
          p.y += .024*sin(clock*2.);
        }
        if(index == 2.) p.y += .034*sin(clock*1.4);
        float depth = clamp(.79+p.z*.5,.46,1.13);
        energy *= depth*(.78+scan*.97+focus*.43);
        light = mix(ink,vec3(.65,1.,.97),scan*.35+focus*.15);
        sz *= 1.+scan*.22+focus*.11;
      }
      gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize = max(1.,pixel*sz);
      opacity = energy;
    }`;
  const fragment = `
    varying vec3 light;
    varying float opacity;
    void main() {
      vec2 uv = gl_PointCoord*2.-1.;
      float radius = dot(uv,uv);
      gl_FragColor = vec4(light,clamp(opacity*(1.-radius),0.,1.));
    }`;
  function cloud({points,colors,info},id) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('ink',new T.Uint8BufferAttribute(colors,3,true));
    geo.setAttribute('detail',new T.Float32BufferAttribute(info,3));
    const material = new T.ShaderMaterial({
      uniforms:{clock:time,pixel:pixels,index:{value:id},focus:{value:0}},
      vertexShader:vertex,fragmentShader:fragment,
      transparent:true,depthWrite:false,blending:T.AdditiveBlending
    });
    const model = new T.Points(geo,material);
    scene.add(model);
    return model;
  }
  if (T) {
    try {
      renderer = new T.WebGLRenderer({canvas,alpha:true,powerPreference:'low-power'});
    } catch { renderer = null; }
  }
  if (renderer) {
    scene = new T.Scene();
    camera = new T.OrthographicCamera(0,1,0,-1,.1,4000);
    camera.position.z = 2000;
    scans.forEach((scan,i)=>models.push(cloud(scan,i)));
  }
  function flow(path) {
    const points=[],colors=[],info=[];
    for (let i=0;i<4;i++) {
      const [ax,ay]=path[i], [bx,by]=path[i+1];
      for(let j=0;j<950;j++) {
        const t=random(), scatter=random()**3*12;
        const x=ax+(bx-ax)*t;
        const y=ay+(by-ay)*t;
        points.push(x+scatter*(random()-.5),-y+scatter*(random()-.5),0);
        colors.push(104,255,221);
        info.push(.24+random()*.78,.6+random()**4*1.75,(i+t)/4);
      }
    }
    if(route) {
      scene.remove(route);
      route.geometry.dispose();
      route.material.dispose();
    }
    route=cloud({points,colors,info},-1);
  }
  function layout() {
    const span = Math.min(width*.081,height*.134);
    const slope = full ? .13 : .105;
    return links.map((link,i)=>{
      const x = width*(mobile ? (i%2 ? .725 : .275) : .16+.178*i);
      const y = mobile ? (height-70)*(.192+i*.188) : height*(.83-slope*i);
      const scale = mobile ? Math.min(width*.228,height*.10) : span*(1.065-i*.035);
      const labelX = mobile ? width-x : x+scale*.26;
      const labelY = mobile ? y-scale*.48 : y+scale*.36;
      link.style.setProperty('--x',labelX+'px');
      link.style.setProperty('--y',labelY+'px');
      return {x,y,scale};
    });
  }
  const yaw = [.27,.48,.39,.40,.52];
  // Retain the same models and link positions on machines without WebGL.
  function staticView() {
    pause.hidden=true;
    canvas.hidden=true;
    backdrop.style.pointerEvents="auto";
    stage.globalCompositeOperation='lighter';
    scans.forEach(({points,colors,info},i)=>{
      const {x,y,scale}=stations[i];
      const c=Math.cos(yaw[i]),s=Math.sin(yaw[i]);
      for(let k=0;k<points.length;k+=3){
        const px=points[k]*c-points[k+2]*s;
        const pz=points[k]*s+points[k+2]*c;
        const py=points[k+1]*.946-pz*.325;
        const size=Math.max(1.1,scale*.013)*info[k+1];
        stage.fillStyle='rgb('+colors[k]+','+colors[k+1]+','+colors[k+2]+')';
        stage.globalAlpha=Math.min(1,info[k]*.48);
        stage.fillRect(x+px*scale,y-py*scale,size,size);
      }
    });
    stage.globalCompositeOperation='source-over';
    stage.globalAlpha=1;
  }
  function paint() {
    time.value=phase;
    models.forEach((model,i)=>{
      const {x,y,scale}=stations[i];
      const focus=model.material.uniforms.focus;
      const target=i===active ? 1 : 0;
      focus.value=paused ? target : focus.value+(target-focus.value)*.17;
      model.scale.setScalar(scale*zoom*(1+.08*focus.value));
      model.position.set(x,-y,0);
      model.rotation.set(.32+pitch,-yaw[i]+turn+Math.sin(phase*.53+i)*.059,0,'XYZ');
    });
    renderer.render(scene,camera);
  }
  function animate(t) {
    if (t-last>=30) {
      phase+=Math.min(.07,(t-last)/1000);
      last=t;
      paint();
    }
    frame=requestAnimationFrame(animate);
  }
  let lost=false;
  function sync() {
    cancelAnimationFrame(frame);
    if(!renderer || lost || !visible || document.hidden) return;
    pause.textContent=paused?'播放':'暂停';
    pause.setAttribute('aria-label',paused?'播放点云动画':'暂停点云动画');
    paint();
    if(!paused) frame=requestAnimationFrame(animate);
  }
  function resize() {
    width=panel.clientWidth;
    height=panel.clientHeight;
    mobile=compact.matches;
    dpr=Math.min(devicePixelRatio,2);
    stations=layout();
    seed=81532;
    const path=window.drawStage(backdrop,stations,width,height,dpr,mobile,random);
    panel.classList.add('ready');
    if(!renderer || lost) return staticView();
    camera.right=width;
    camera.bottom=-height;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(dpr);
    renderer.setSize(width,height,false);
    pixels.value=dpr*Math.max(1.18,Math.min(2.7,stations[2].scale*.014));
    flow(path);
    sync();
  }
  function select(i) {
    active=i;
    if(paused && renderer && !lost) paint();
  }
  links.forEach((link,i)=>{
    for(const event of ['focus','pointerenter']) link.addEventListener(event,()=>select(i));
    for(const event of ['blur','pointerleave']) link.addEventListener(event,()=>select(-1));
  });
  function hit(e) {
    const rect=panel.getBoundingClientRect();
    return stations.findIndex(({x,y,scale})=>
      Math.abs(e.clientX-rect.left-x)<scale*.96 && Math.abs(e.clientY-rect.top-y+.62*scale)<scale*.79);
  }
  backdrop.onclick=e=>{
    const id=hit(e);
    if(id>=0) links[id].click();
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary) return;
    drag={x:e.clientX,y:e.clientY,turn,pitch,id:hit(e),moved:false};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!drag) {
      const id=hit(e);
      canvas.style.cursor=id<0?'grab':'pointer';
      if(active!==id) select(id);
      return;
    }
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    if(!drag.moved && Math.hypot(dx,dy)<6) return;
    drag.moved=true;
    turn=drag.turn+dx*.008;
    pitch=T.MathUtils.clamp(drag.pitch+dy*.004,-.32,.25);
    if(paused) paint();
  };
  canvas.onpointerup=e=>{
    if(drag && !drag.moved && drag.id>=0 && hit(e)===drag.id && !e.ctrlKey && !e.metaKey) links[drag.id].click();
    drag=null;
  };
  canvas.onlostpointercapture=()=>{drag=null};
  canvas.onpointerleave=()=>select(-1);
  canvas.onwheel=e=>{
    if((!full && !e.shiftKey)||e.ctrlKey||e.metaKey) return;
    e.preventDefault();
    zoom=T.MathUtils.clamp(zoom*Math.exp(-(e.deltaY||e.deltaX)*.001),.74,1.16);
    if(paused) paint();
  };
  canvas.onkeydown=e=>{
    if(e.key!=='ArrowLeft' && e.key!=='ArrowRight' || e.altKey||e.ctrlKey||e.metaKey) return;
    e.preventDefault();
    turn+=e.key==='ArrowLeft'?-.16:.16;
    if(paused) paint();
  };
  pause.onclick=()=>{paused=!paused;sync()};
  reduced.onchange=()=>{paused=reduced.matches;sync()};
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    lost=true;
    cancelAnimationFrame(frame);
    resize();
  });
  canvas.addEventListener('webglcontextrestored',()=>{
    lost=canvas.hidden=pause.hidden=false;
    backdrop.style.pointerEvents="";
    resize();
  });
  document.addEventListener('visibilitychange',sync);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(panel);
  const observer=new ResizeObserver(resize);
  observer.observe(panel);
  if (!full) observer.observe(document.querySelector('.hero-copy'));
})();
