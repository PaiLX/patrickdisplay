/* Point-cloud studies at the mine and aerial survey stations. */
window.buildTerrain = function (id, {dot, line, random}) {
  const {sin, cos, PI, abs, sqrt, hypot, max, min} = Math;
  const ice = 0xb7ecff, blue = 0x428de6, steel = 0x77bafd;
  const aqua = 0x40f9ff, orange = 0xffac47, pale = 0xffdf9f;
  const jitter = width => (random() - .5) * width;
  const signs = [-1, 1];

  if (id === 0) {
    // The drift recedes into the cut, with a round crown on vertical sidewalls.
    const arch = (r, a, z) => [r * cos(a), .65 + r * sin(a), z];
    function rib(r, z, color, strength) {
      for (let i = 0; i <= 146; i++) dot(...arch(r, i * PI / 146, z), color, strength);
      for (const s of signs) line([s*r,.05,z], [s*r,.65,z], color, strength);
    }
    // Fractured front face and shoulders, sampled along irregular bedding planes.
    const ridge = (x,z) => 1.302 - .98*x*x + .046*sin(14*x+4*z)
      - .031*abs(sin(29*x-7*z)) - .13*abs(z);
    const face = (x,y) => .206 + .055*sin(13*x-6*y) + .043*abs(sin(28*x+9*y))
      + .025*sin(16*y+7*x) - .24*max(0, y-1);
    for (let j = 0; j < 108; j++) {
      const y = j*.0123;
      for (let i = -70; i <= 70; i++) {
        const x = i*.0123 + jitter(.007);
        const z = face(x,y) + jitter(.026);
        const radius = hypot(x, max(0,y-.65));
        if (radius < .547 + .013*sin(x*42+y*22) || y > ridge(x,z)
          || abs(x) > .84-.107*y+.027*sin(y*25)) continue;
        const seam = abs(sin(y*24+5*x+sin(7*x)*.8));
        if (seam < .09) continue;
        const highlight = .37 + .15*cos(x*13-y*6) + .115*sin(x*23+y*19);
        dot(x,max(0,y+jitter(.009)),z,seam<.21 ? ice : x>.55 ? blue : steel,
          highlight*(.65+.65*random()), 1.05);
      }
    }
    for (let i = 0; i < 4100; i++) {
      const z = -.57 + random()*.78, x = jitter(1.47);
      if (z > face(x, ridge(x,z))) continue;
      const y = ridge(x,z) + jitter(.022);
      dot(x,y,z,cos(14*x+4*z) > .45 ? ice : steel,.18+.29*random());
    }
    for (const s of signs) for (let i = 0; i < 1650; i++) {
      const y = random()*1.04, z = -.56 + random()*.77;
      const x = s*(.827-.107*y+.027*sin(y*25)+.028*sin(19*z+6*y)+jitter(.022));
      if (y < ridge(x,z)) dot(x,y,z,blue,(s > 0 ? .31 : .152)*(.4+random()));
    }

    // Tunnel sets have flanges, footplates, bolts and wall-mounted lamps.
    for (let k = 0; k < 4; k++) {
      const z = .31 - .242*k, r = .508 - .046*k, light = [.98,.5,.29,.16][k];
      rib(r,z,ice,light);
      rib(r+.044,z,steel,light*.87);
      rib(r,z-.055,blue,light*.78);
      for (let j = 0; j <= 14; j++) {
        const a = PI*j/14, b = arch(r,a,z);
        line(b,arch(r+.044,a,z),steel,light*.76);
        if(k<3) line(b,arch(r-.046,a,z-.242),blue,light*.36);
        dot(...arch(r+.022,a,z+.005),ice,light,1.55);
      }
      for (const s of signs) {
        const x = s*r;
        for (const y of [.055,.08,.28,.53]) {
          line([x,y,z],[x+.05*s,y,z],ice,light);
          if(k<3) line([x,y,z],[x-.046*s,y,z-.242],blue,light*.63);
        }
        for (let i=0;i<32;i++) dot(x-.008*s+jitter(.026),.457+jitter(.078),z+.009+jitter(.012),
          i%4 ? orange : pale,light*.8,1.08);
      }
    }
    // Closed blast door. Keep its leaves dim so the portal reads as a void.
    for (let i=0;i<520;i++) dot(jitter(.53),.046+random()*.607,-.546,blue,.12);
    for (const x of [-.265,0,.265]) line([x,.04,-.54],[x,.66,-.54],steel,.21);
    line([-.265,.66,-.54],[.265,.66,-.54],steel,.26);
    line([-.047,.61,-.53],[.047,.61,-.53],orange,.98,1.3);

    for (let i=0;i<1560;i++) {
      const x=jitter(1.75), z=jitter(1.19);
      const h=max(0,abs(x)-.27)*.19;
      dot(x,.009+random()*(h+.016),z,abs(x)<.31 ? blue : steel,.15+.3*random());
    }
    for (let i=0; i<=11; i++) {
      const z=.56-.096*i, w=.27+.082*z;
      line([-w,.035,z],[w,.035,z],orange,.55+.47*z);
      line([-w,.023,z],[w,.023,z],steel,.28);
      for (const s of signs) dot(s*w*.68,.059,z,ice,.87,1.65);
    }
    for (const s of signs) for(const dy of [0,.015])
      line([s*.22,.043+dy,.6],[s*.153,.043+dy,-.519],dy ? ice : steel,dy ? 1 : .65,1.12);
    return;
  }

  if (id !== 1) return;
  // Survey patch, with a bright edge exactly where the expanding beam meets it.
  function height(x,z) {
    return .078+.041*sin(6*x+z*2)*cos(8*z)+.018*sin(z*13+3*x)+.009*cos(x*21+z*6);
  }
  for (let i=-52; i<=52; i++) for (let j=-33; j<=33; j++) {
    const x=i*.016, z=j*.017, r=hypot(x/.606,(z-.119)/.405);
    if (r>1.02 && i%5 && j%5) continue;
    const edge = abs(r-1)<.021;
    dot(x,height(x,z),z,edge ? ice : r<1 ? aqua : blue,
      edge ? .94 : r<1 ? (i%5 && j%5 ? .27 : .58) : .24,edge ? 1.24 : .93);
  }
  for (let i=0; i<1890; i++) {
    const t=sqrt(random()), a=2*PI*random(), r=.048+.952*t;
    const x=.606*cos(a), z=.405*sin(a)+.119;
    dot(x*r,.768*(1-t)+height(x,z)*t,.251*(1-t)+.119*t+(z-.119)*r,
      aqua,(.075+.165*t)*(.45+abs(cos(a))**9));
  }
  for (let i=0; i<16; i++) {
    const a=PI*i/8, x=.606*cos(a), z=.405*sin(a)+.119;
    line([x*.05,.768,.251+(z-.119)*.05],[x,height(x,z),z],aqua,i%4?.195:.62);
  }

  // Rounded fairing with a dark waist and illuminated perimeter.
  const shell = (a,y,w,d) => {
    const round = t => Math.sign(t)*abs(t)**.63;
    return [w*round(cos(a)),y,d*round(sin(a))];
  };
  for (let j=0;j<=21;j++) {
    const t=j/21, scale=1-.28*abs(t*2-1)**3;
    for(let i=0;i<111;i++) {
      const a=i/111*2*PI;
      const seam=j===5 || j===16, lit = sin(a)+cos(a)*.5>0;
      dot(...shell(a,.93+.228*t,.214*scale,.267*scale),
        seam ? ice : j>12 ? steel : blue, seam ? .98 : (lit?.49:.155)*(j>6 && j<11?.35:1));
    }
  }
  for(let i=0;i<525;i++) {
    const r=sqrt(random());
    dot(...shell(random()*2*PI,1.158,.155*r,.19*r),ice,.4);
  }
  for(const s of signs) {
    line([s*.097,1.161,-.126],[s*.097,1.161,.126],ice,.93);
    line([s*.077,1.164,-.09],[s*.077,1.164,.09],blue,.7);
    line([s*.067,1.036,.272],[s*.14,1.036,.249],aqua,1,1.65);
    // Shock-absorbing landing gear and bent skid tips.
    for(const z of [-.134,.134]) {
      line([s*.15,.98,z],[s*.289,.708,z*1.35],steel,.98,1.22);
      line([s*.136,.98,z],[s*.275,.708,z*1.35],blue,.85);
      line([s*.289,.708,.241*Math.sign(z)],[s*.289,.749,.29*Math.sign(z)],ice,.89);
    }
    for(const y of [.708,.719]) line([s*.289,y,-.244],[s*.289,y,.244],steel,.89);
  }

  // Carbon arms, cylindrical motor bells and two swept blades on each hub.
  for(const sx of signs) for(const sz of signs) {
    const x=sx*.62, z=sz*.315;
    for (let j=0;j<12;j++) {
      const a=j*PI/6, dx=.021*sz*cos(a), dz=-.034*sx*cos(a), dy=.031*sin(a);
      line([sx*.132+dx,1.034+dy,sz*.124+dz],[x+dx,1.202+dy,z+dz],
        j===3 ? ice : steel, j===3 ? 1 : j<6 ? .43 : .185);
    }
    for(let j=0;j<10;j++) for(let i=0;i<38;i++) {
      const a=i*PI/19, edge=j===1 || j===8;
      dot(x+.072*cos(a),1.166+.012*j,z+.072*sin(a),edge ? (j===1?orange:ice) : blue,
        edge?.93:.24+.12*sin(a));
    }
    line([x,1.256,z],[x,1.335,z],ice,1,1.5);
    for(let i=0;i<152;i++) {
      const a=i*PI/76;
      dot(x+.277*cos(a),1.316,z+.277*sin(a),aqua,.58+.48*cos(a)**6);
    }
    const phase=.49*sx*sz+.17*sx;
    for(let i=0;i<344;i++) {
      const a=random()*2*PI, r=.078+.197*sqrt(random());
      dot(x+r*cos(a),1.316,z+r*sin(a),steel,.1+.26*cos(a-phase)**4);
    }
    for(const s of signs) for(let j=0;j<30;j++) {
      const t=j/29, a=phase+.24*t, r=s*(.017+.255*t);
      for(let k=-2;k<=2;k++) {
        const w=k*.013*(1-.65*t);
        dot(x+cos(a)*r-sin(a)*w,1.319+w*.18,z+sin(a)*r+cos(a)*w,
          j>26 ? orange : ice,k===2 ? .99 : .56);
      }
    }
  }

  // Underslung gimbal with a slightly downward-facing glass objective.
  for(const s of signs) {
    line([s*.116,.985,.18],[s*.116,.829,.18],ice,.92,1.24);
    line([s*.116,.829,.18],[s*.067,.829,.18],steel,.94);
  }
  for(let j=0;j<=13;j++) for(let i=0;i<55;i++) {
    const a=i*PI*2/55, d=j*.013, r=j>10?.078:.096;
    dot(r*cos(a),.888+r*sin(a)*.89-.45*d,.132+.45*r*sin(a)+.89*d,
      j===13 ? aqua : j===10 || j===2 ? ice : blue, j===13 || j===10 ? 1 : .32);
  }
  for(let i=0;i<47;i++) dot(.042*cos(i*.134),.81+.037*sin(i*.134),.286+.019*sin(i*.134),aqua,.84);
};
