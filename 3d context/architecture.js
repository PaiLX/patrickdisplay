/* Geometry in local station coordinates. The renderer owns colour and sampling. */
window.buildArchitecture = function (id, {dot, line, random}) {
  const ice = 0xc3fbff, cyan = 0x5ce3ff, blue = 0x409afa, teal = 0x6affea;
  const path = (pts, col, power = 1, size = 1) => {
    for (let i = 1; i < pts.length; i++) line(pts[i-1], pts[i], col, power, size);
  };
  function face(p, w, h, color, power, stride = .014) {
    const n = Math.ceil(w / stride), m = Math.ceil(h / stride);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const t = (i+.5)/n-.5, s = (j+.5)/m-.5;
      dot(...p(w*t, h*s), color, power*(.65+.65*random()), .96);
    }
  }
  function frame(p, w, h, color, power, size = 1) {
    const a = w/2, b = h/2;
    path([p(-a,-b),p(a,-b),p(a,b),p(-a,b),p(-a,-b)], color, power, size);
  }
  // An upright instrument with a slight backward tilt.
  const display = (x, y, z) => (u,v,d=0) =>
    [x+.94*u-.067*v+.33*d, y+.98*v+.2*d, z-.34*u-.184*v+.92*d];

  if (id === 2) {
    const p = display(0,.68,0);
    const nodes = [
      [-.54,1.04,.18,.27], [-.10,1.24,-.24,.19], [.51,1.12,-.24,.255],
      [.69,.65,-.22,.19], [.62,.27,.12,.255], [.09,.175,.28,.18],
      [-.51,.25,.23,.22], [-.68,.56,.24,.15]
    ];
    // Each link leaves a matching bond pad. A pair of bright dots marks data in flight.
    const pads = [[-.25,.25],[0,.32],[.25,.25],[.32,0],[.25,-.25],[0,-.32],[-.25,-.25],[-.32,0]];
    nodes.forEach(([x,y,z,s],i) => {
      const c = [x,y,z], a = p(...pads[i]);
      const next = nodes[(i+1)%nodes.length].slice(0,3);
      line(c,next,blue,.56);
      line(a,c,cyan,.93,1.1);
      for (const t of [.29,.34]) dot(...c.map((v,k)=>a[k]+(v-a[k])*t),ice,1.18,1.6);
      const r = s/2;
      const front = (u,v)=>[x+u,y+v,z+r];
      const side = (u,v)=>[x+r,y+v,z-u];
      const top = (u,v)=>[x+u,y+r,z-v];
      face(front,s,s,i%2?blue:cyan,.53,.012);
      face(side,s,s,blue,.29,.012);
      face(top,s,s,ice,.61,.012);
      frame(front,s,s,cyan,1.05);
      frame(side,s,s,blue,.72);
      frame(top,s,s,ice,.88);
      frame(top,s*.67,s*.67,cyan,.75);
      frame(front,s*.66,s*.66,blue,.66);
      dot(x,y,z+r,ice,1.16,1.9);
    });
    // Carrier, contact bank, raised silicon die and engraved monogram.
    face(p,.53,.53,blue,.3,.011);
    frame(p,.53,.53,ice,1,1.25);
    frame((u,v)=>p(u,v,-.085),.53,.53,blue,.75);
    for (const a of [-1,1]) {
      for (let i=-4;i<=4;i++) {
        const b = i*.052;
        path([p(a*.235,b),p(a*.31,b),p(a*.335,b,-.035)],cyan,1,1.3);
        path([p(b,a*.235),p(b,a*.31),p(b,a*.335,-.035)],cyan,1,1.3);
      }
      for (const b of [-1,1]) line(p(a*.265,b*.265),p(a*.265,b*.265,-.085),ice,.96);
    }
    const die = (u,v)=>p(u,v,.05);
    frame(die,.422,.422,cyan,1.12,1.25);
    frame(die,.39,.39,blue,.88);
    for (const d of [-.01,0,.01]) {
      path([die(-.144+d,-.1),die(-.075+d,.101),die(-.054+d,.101),die(.018+d,-.1)],ice,1.15,1.15);
      line(die(-.119,-.031+d),die(-.006,-.031+d),ice,1.15,1.15);
      line(die(.102+d,-.1),die(.102+d,.1),ice,1.15,1.15);
      for(const sign of [-1,1]) line(die(.055,sign*.098+d),die(.15,sign*.098+d),ice,1.15,1.15);
    }
    return;
  }

  if (id === 3) {
    const gold = 0xffc474, brass = 0xf3a659;
    // Open shelving, with recessed blue glass sides and a gilt front lip.
    for(const x of [-.744,.061]) {
      const side = (u,v)=>[x,.69+v,-.045-u];
      frame(side,.39,1.28,blue,.88);
      face(side,.39,1.28,blue,.23,.019);
      line([x,.05,.15],[x,1.33,.15],gold,1.08,1.38);
    }
    for (let j=0;j<=4;j++) {
      const y = .05+j*.32;
      const shelf = (u,v)=>[-.3415+u,y,-.045-v];
      frame(shelf,.86,.42,blue,.75);
      line([-.772,y,.165],[.089,y,.165],gold,1.05,1.45);
      line([-.772,y+.023,.165],[.089,y+.023,.165],brass,.77);
      if (j === 4) {
        face(shelf,.86,.42,cyan,.43);
        continue;
      }
      for (let i=0;i<8;i++) {
        const x = -.683+i*.097, z = .114+random()*.026;
        const h = .188+random()*.079, w = .069+random()*.018;
        const y0=y+.025, y1=y0+h;
        const spine = (u,v)=>[x+u,y0+h/2+v,z];
        const lid = (u,v)=>[x+u,y1,z-.14-v];
        const accent = (i+2*j)%5===0;
        const col = accent ? gold : i%2 ? blue : cyan;
        face(spine,w,h,col,accent ? .49:.38,.014);
        frame(spine,w,h,col,.82);
        face(lid,w,.28,ice,.28,.022);
        line([x+w/2,y1,z],[x+w/2,y1,z-.28],col,.59);
        for (const row of [y0+.032,y1-.043])
          line([x-w*.36,row,z],[x+w*.36,row,z],accent ? gold : ice,.89);
        dot(x,y0+.074,z,accent ? ice : gold,1,1.56);
      }
    }
    // A tilted review sheet. Markers and title sit proud of the glass.
    const p = display(.464,.71,-.032);
    face(p,.616,.936,blue,.32);
    frame(p,.616,.936,cyan,1.14,1.35);
    frame((u,v)=>p(u,v,-.052),.616,.936,blue,.72);
    for (const s of [-1,1]) for(const t of [-1,1])
      line(p(.308*s,.468*t),p(.308*s,.468*t,-.052),ice,1);
    line(p(-.229,.351),p(.112,.351),ice,1.12,2.4);
    line(p(-.229,.294),p(.228,.294),cyan,.85);
    for (let i=0;i<4;i++) {
      const y=.18-.165*i;
      frame((u,v)=>p(u-.182,v+y),.102,.102,cyan,.75);
      path([p(-.223,y+.004),p(-.191,y-.031),p(-.121,y+.057)],teal,1.24,1.8);
      line(p(-.071,y+.02),p(.23-i%2*.043,y+.02),ice,.98,1.28);
      line(p(-.071,y-.028),p(.086+i*.026,y-.028),cyan,.78);
    }
    return;
  }

  if (id === 4) {
    // Unequal setbacks keep the stepped crowns legible at the oblique camera angle.
    const blocks = [
      [-.68,-.355,.19,.16,.51],[-.394,-.37,.23,.23,.847],[-.081,-.34,.235,.22,1.108],
      [.224,-.365,.174,.205,.604],[.485,-.342,.20,.205,.77],[.71,-.378,.131,.17,.41],
      [-.668,.01,.198,.214,.39],[-.362,.02,.177,.196,.615],[-.072,.002,.215,.222,.458],
      [.236,.022,.206,.214,.918],[.562,.036,.244,.212,.511],
      [-.565,.38,.16,.17,.23],[-.315,.396,.181,.18,.375],[-.038,.382,.207,.185,.592],
      [.226,.399,.155,.145,.276],[.514,.366,.201,.19,.344],[.722,.377,.113,.163,.222]
    ];
    const level=.052;
    blocks.forEach(([x,z,w,d,h],i)=>{
      const right=x+w/2, front=z+d/2, top=level+h;
      const roof = (u,v)=>[x+u,top,z-v];
      const tint = i%3===0 ? teal : cyan;
      frame(roof,w,d,tint,.99,1.14);
      face(roof,w,d,cyan,.38,.017);
      for (const [a,b] of [[-1,1],[1,1],[1,-1],[-1,-1]]) {
        const u=x+a*w/2,v=z+b*d/2;
        line([u,level,v],[u,top,v],a+b<0?blue:tint,a+b<0 ? .21:.73);
      }
      const floors = Math.floor(h/.039);
      for (let k=1;k<floors;k++) {
        const y=level+h*k/floors, band=(k+i)%5===0;
        const col=band ? tint : blue;
        if (band || i%3!==0)
          path([[x-w/2,y,front],[right,y,front],[right,y,z-d/2]],col,band ? .55:.21,.91);
        // Lit rooms are paired dots, with fewer lights on the shaded side.
        const nx=Math.round(w/.033), nz=Math.round(d/.033);
        for (let c=0;c<nx;c++) {
          const u=x+w*((c+.5)/nx-.5);
          const light=random()>.36;
          const glass=light ? (random()>.69 ? ice : tint) : blue;
          const power=light ? .66+random()*.32 : .26;
          if (light) dot(u-.006,y+.009,front,glass,power,1.03);
          dot(u+.006,y+.009,front,glass,power,1.03);
        }
        for (let c=0;c<nz;c++)
          dot(right,y+.009,z+d*((c+.5)/nz-.5),tint,random()>.52 ? .63:.19,.94);
      }
      if (h>.67) {
        for(let tier=1;tier<=2;tier++) {
          const y=top+tier*.041, ratio=1-tier*.25;
          frame((u,v)=>[x+u,y,z-v],w*ratio,d*ratio,cyan,.93);
          for (const a of [-1,1]) for(const b of [-1,1]) {
            const u=x+a*w*ratio*.5,v=z+b*d*ratio*.5;
            line([u,y-.041,v],[u,y,v],ice,.72);
          }
        }
        const tip=top+(h>.89 ? .231:.152);
        line([x,top+.082,z],[x,tip,z],ice,1,1.1);
        dot(x,tip,z,teal,1.38,1.97);
      } else {
        frame((u,v)=>[x+u,top+.018,z-v],w*.48,d*.46,blue,.83);
      }
    });
    frame((u,v)=>[u,.021,v],1.636,1.1,blue,.62);
    for(const z of [-.174,.208,.531]) {
      for (const s of [-1,1]) line([-.806,.03,z+.016*s],[.806,.03,z+.016*s],blue,.45);
      for(let x=-.79;x<.79;x+=.026) dot(x,.036,z,cyan,random()*.79+.26,.95);
    }
    for(const x of [-.521,-.225,.083,.392,.653])
      line([x,.032,-.548],[x,.032,.548],cyan,.42);
  }
};
