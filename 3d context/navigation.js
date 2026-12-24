// Local model coordinates: Y up, +X forward. The scan fan and route are animated separately.
window.buildNavigation = function (id,{dot,line,random}){
  const {sin,cos,PI,hypot,abs,sign}=Math, tau=2*PI;
  const ice=0xd9efff, blue=0x3967ff, dark=0x1524bd;
  function ring(x,y,z,r,side=false,c=ice,p=.8){
    const n=Math.ceil(tau*r/.006);
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      dot(x+r*cos(a),y+(side?r*sin(a):0),z+(side?0:r*sin(a)),c,p);
    }
  }
  function hull(x,y,z,w,h,d){
    const round=v=>sign(v)*abs(v)**.46;
    const n=Math.ceil((w+d)*2/.012),m=Math.ceil(h/.012);
    for(let j=0;j<=m;j++){
      const t=j/m,r=1-.13*abs(t*2-1)**4;
      for(let i=0;i<n;i++){
        const a=tau*i/n,edge=j===0||j===m;
        dot(x+w*.5*r*round(cos(a)),y+h*(t-.5),z+d*.5*r*round(sin(a)),
          edge?ice:j>m*.63?blue:dark,edge?.91:.18+.34*t);
      }
    }
    for(let i=0;i<w*d*2800;i++)dot(x+(random()-.5)*w*.8,y+h/2,z+(random()-.5)*d*.8,blue,.39);
  }
  function link(a,b,r,s){
    const dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy);
    for(let j=0;j<16;j++){
      const ang=tau*j/16;
      const offset=(pt,k)=>[pt[0]+dy*r*cos(ang)*k/len,pt[1]-dx*r*cos(ang)*k/len,pt[2]+r*sin(ang)*k*s];
      line(offset(a,1),offset(b,.52),j%8===0?ice:blue,j%8===0?.92:.22);
    }
  }
  function joint(x,y,z,r,s){
    for(let j=0;j<=6;j++)ring(x,y,z+j*.01*s,r,true,j===6?ice:blue,j===6?.94:.24);
    ring(x,y,z+.062*s,r*.6,true,blue,.88);
    dot(x,y,z+.063*s,ice,1,2.3);
  }
  function lidar(x,y,z,r){
    for(let j=0;j<=10;j++)ring(x,y+j*.01,z,r,false,j%5===0?ice:blue,j%5===0?.94:.27);
    ring(x,y+.1,z,r*.62,false,ice,.72);
  }
  // Four articulated legs with staggered feet, shoulder motors and tapered shins.
  const X=.24,Z=.17;
  hull(X,.864,Z,.85,.22,.308);
  hull(X+.442,.838,Z,.18,.204,.258);
  hull(X+.539,.824,Z,.042,.128,.195);
  for(const s of [-1,1]){
    for(const f of [-1,1]){
      const x=X+f*.315, z=Z+s*.185;
      const hip=[x,.832,z],knee=[x-.172+s*f*.036,.524,z+s*.038];
      const foot=[x+.028+s*f*.06,.212,z+s*.065];
      joint(...hip,.087,s);
      link(hip,knee,.062,s);
      joint(...knee,.059,s);
      link(knee,foot,.038,s);
      hull(...foot,.087,.059,.068);
    }
    for(let j=0;j<6;j++)line([X-.205+j*.033,.882,Z+s*.154],[X-.174+j*.033,.828,Z+s*.154],blue,.87);
    line([X+.125,.911,Z+s*.147],[X+.245,.911,Z+s*.147],ice,.96,1.4);
    for(let j=0;j<3;j++)dot(X+.563,.853+j*.008,Z+.061*s,ice,1.35,2);
    line([X-.238,.982,Z+s*.086],[X+.25,.982,Z+s*.086],ice,.77);
  }
  hull(X+.13,1.005,Z,.25,.069,.225);
  lidar(X+.13,1.04,Z,.088);
  // Low wheeled AGV with sensor deck.
  const ax=-.58,az=-.21;
  hull(ax,.329,az,.53,.161,.36);
  hull(ax,.433,az,.48,.04,.352);
  for(const s of [-1,1])for(const f of [-1,1]){
    const x=ax+.17*f,z=az+.174*s;
    joint(x,.28,z,.099,s);
    line([x,.46,az+s*.124],[x,.627,az+s*.124],ice,.66);
  }
  hull(ax,.638,az,.411,.035,.306);
  lidar(ax+.048,.66,az,.064);
  // Ground survey grid, waypoint rings, and a moving pulse along a curved route.
  for(let i=-10;i<=10;i++)for(let j=-90;j<=90;j++){
    const x=i*.09,z=j*.01;
    if(hypot(x,z)>.98)continue;
    dot(x,.18,z,dark,.26); dot(z,.18,x,blue,.17);
    if(j%9===0)dot(x,.18,z,blue,.66,1.4);
  }
  for(let i=0;i<=360;i++){
    const t=i/360,a=2.98-t*2.65,r=.69+.134*sin(t*PI);
    const x=r*cos(a),z=r*sin(a);
    dot(x,.186,z,blue,.69,1.24,2+t);
    if(i%120===0)ring(x,.19,z,.038,false,ice,.93);
  }
  for(let i=0;i<3600;i++){
    const a=random()*tau,r=.095+random()*.475;
    dot(X+.13+r*cos(a),1.106+.021*sin(3*a)*r,Z+r*sin(a),blue,.29,.85,4+a/tau);
  }
  for(let j=0;j<360;j++){
    const a=j*tau/360;
    dot(X+.13+.57*cos(a),1.106,Z+.57*sin(a),blue,.64,.98,4+a/tau);
    if(j%9===0)for(let k=0;k<45;k++){
      const r=.1+.01*k;
      dot(X+.13+r*cos(a),1.106,Z+r*sin(a),blue,.21,.78,4+a/tau);
    }
  }
  for(let j=0;j<60;j++){
    const a=j*tau/60;
    if(j%5===0)dot(X+.13+.55*cos(a),1.106,Z+.55*sin(a),ice,.55,1.3);
  }
};
