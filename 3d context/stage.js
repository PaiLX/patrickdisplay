// The glass rail and reflected light are stationary. Rasterize only on resize.
window.drawStage = function (canvas, stations, width, height, dpr, mobile, random) {
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  function polygon(points, fill, edge, weight = 1) {
    ctx.beginPath();
    for (const pt of points) ctx.lineTo(...pt);
    if (fill) {
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (edge) {
      ctx.strokeStyle = edge;
      ctx.lineWidth = weight;
      ctx.stroke();
    }
  }
  function sheen(a,b,...colors) {
    const g = ctx.createLinearGradient(...a,...b);
    colors.forEach((c,i) => g.addColorStop(i/(colors.length-1),c));
    return g;
  }
  function light(x,y,w,h,rgb,alpha) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(w,h);
    const g = ctx.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,'rgba('+rgb+','+alpha+')');
    g.addColorStop(.34,'rgba('+rgb+','+alpha*.48+')');
    g.addColorStop(1,'rgba('+rgb+',0)');
    ctx.fillStyle = g;
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }

  const unit = stations[2].scale;
  // Subtle reflected ceiling lights, ground grid, and suspended grit.
  for (let i=0;i<42;i++) {
    light(width*(.36+.7*random()),0,unit*(.2+random()),height*(.3+random()*.6),'177,219,241',.034*random());
  }
  const grid = unit*.67;
  for (let i=-width;i<width*2;i+=grid) {
    polygon([[i,0],[i-height*.89,height]],null,'#98cfff0a',.75);
  }
  for (let j=-width*.35;j<height;j+=grid*.57) {
    polygon([[0,j],[width,j+width*.29]],null,'#98cfff0c',.7);
  }
  for (let i=0;i<width*height/630;i++) {
    const x=random()*width, y=random()*height;
    const size = random()**5;
    ctx.fillStyle='rgba(176,231,255,'+(.04+size*.42)+')';
    ctx.fillRect(x,y,.65+size,.65+size);
    if (size>.87) light(x,y,7,7,'114,211,255',.12);
  }
  for(const {x,y,scale} of stations) {
    light(x,y+.52*scale,scale*1.7,scale*.9,'1,6,16',.84);
    light(x+.1*scale,y+.73*scale,scale*.48,scale*.99,'97,231,222',.10);
  }
  // Place one glass bay between adjacent joints, using the same anchors as the point clouds.
  for (let i=4;i>=0;i--) {
    const {x,y,scale:s} = stations[i];
    const warm = i===3;
    const tone = warm?'255,197,117':'94,244,231';
    const side = mobile ? .99*s : (stations[4].x-stations[0].x)/8;
    const rise = mobile ? .12*s : (stations[0].y-stations[4].y)/8;
    const a = [x-side-.36*unit,y+rise-.31*unit], b = [x+side-.36*unit,y-rise-.31*unit];
    const c = [x+side+.46*unit,y-rise+.41*unit], d = [x-side+.46*unit,y+rise+.41*unit];
    const lift = ([x,y],h) => [x,y-h*unit];
    const A=lift(a,1.46), B=lift(b,1.46);
    const down = p=>lift(p,-.14);
    polygon([a,b,c,d],sheen(a,c,'#182e40ed','#335063ed','#132132eb','#233347f7'),'#d9f4ff68');
    polygon([d,c,down(c),down(d)],sheen(d,c,'#354657','#152436','#2b4053','#101a2d'),'#9fcce74d');
    polygon([a,d,down(d),down(a)],'#203448','#b9d9ee61');
    polygon([lift(d,-.03),lift(c,-.03)],null,'#c7efff53');
    polygon([A,B,b,a],sheen(A,B,'#b3d6ee29','#26375153','#86bcdc16','#d3f5ff26','#578caa13'),'#aaddff73');
    polygon([A,B,b,a],sheen(A,a,'#11172b63','#3757791a','#b0ecff26'));
    for(const corner of [a,b]) {
      const top=lift(corner,1.46);
      const offset=p=>[p[0]+5,p[1]-2];
      polygon([corner,top,offset(top),offset(corner)],sheen(corner,top,'#d7ffff85','#a6e5ff0c','#e0ffff4c'),'#baf6ff24');
      light(...corner,10,46,tone,.32);
    }
    polygon([lift(a,1.42),lift(b,1.42)],null,'#dbefff4a');
    // Narrow polished facets catch the light along both glass edges.
    const inner = ([x,y])=>[x+13,y+4];
    polygon([A,B,inner(B),inner(A)],sheen(A,B,'#ccf3ff0d','#caf1ff30','#ffffff09'),'#defdff26');
    polygon([d,c,lift(c,.11),lift(d,.11)],sheen(d,c,'#c6f1ff31','#6089aa0a','#c0f3ff2e'),'#c9ebff36');
    for(let k=0;k<5;k++) {
      const t=random();
      light(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-.2*s,.24*s,s,tone,.053);
    }
    polygon([lift(a,.05),lift(b,.05)],null,'#dfffff3d');
    light(x,y-.55*s,1.38*s,1.25*s,tone,.105);
    light(x,y+.05*s,.96*s,.42*s,tone,.33);
    light(x,y+.035*s,.83*s,.085*s,tone,.38);
    // Soften the rear seam behind each scan and keep the tunnel opening dark.
    light(x,y-.48*s,1.15*s,.8*s,'5,14,27',.70);
    if (i===0) light(x-.025*s,y-.56*s,.79*s,.89*s,'0,4,11',1);
    // Double rim and engraved ticks around the plinth.
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(-.10);
    for (const r of [.81,.87,.92]) {
      ctx.beginPath();
      ctx.ellipse(0,0,s*r,s*r*.31,0,0,Math.PI*2);
      ctx.strokeStyle = r===.87?'#aefff8ac':'#8ae5ff45';
      ctx.setLineDash(r===.92?[1,4]:[]);
      ctx.stroke();
    }
    ctx.restore();
  }
  ctx.globalCompositeOperation='destination-out';
  if (mobile) {
    ctx.fillStyle=sheen([0,0],[0,unit*.61],'#000','#0000');
    ctx.fillRect(0,0,width,unit*.61);
  } else if (!canvas.closest('.atlas')) {
    // Leave clear space for the introduction, even when its last line wraps.
    const copy=canvas.closest('.lab').querySelector('.hero-copy');
    const y=copy.offsetTop+copy.offsetHeight;
    const x=copy.offsetLeft+copy.offsetWidth;
    ctx.fillStyle=sheen([0,y],[0,y+unit*.64],'#000','#0000');
    ctx.fillRect(0,0,x,y+unit*.64);
    ctx.fillStyle=sheen([x,0],[x+unit*.68,0],'#000','#0000');
    ctx.fillRect(x,0,unit*.68,y);
    light(x,y,unit*.68,unit*.64,'0,0,0',.97);
  }
  ctx.globalCompositeOperation='source-over';
  const route=stations.map(({x,y,scale},i)=>{
    const base=y+scale*.18;
    if(!mobile) return [x,base];
    const junction=width*.5+(i%2?1:-1)*width*.028;
    polygon([[junction,base],[x,base]],null,'#94fce5a8');
    return [junction,base];
  });
  for (const [weight,ink] of [[14,'#61ffea0b'],[7,'#78fff514'],[3,'#8bffdf49'],[1,'#c3fff4c9']]) polygon(route,null,ink,weight);
  for(const [x,y] of route) light(x,y,18,18,'132,255,247',.8);
  return route;
};
