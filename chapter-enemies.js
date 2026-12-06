// Chapter II formations share their entry strength, not a health pool.
const chapterTroops=[
  {name:'赤狐槍衛',range:43,height:71,color:'#ff9b80'},
  {name:'玄月盾衛',range:34,height:84,color:'#9acbff'},
  {name:'雷鰩飛騎',range:154,height:73,color:'#83e8ff'},
  {name:'紫曜咒師',range:128,height:85,color:'#daa4ff'},
  {name:'金翎戰姬',range:84,height:83,color:'#ffde83'}
];
function equipChapterTroop(u,keepName=false){
  const kit=chapterTroops[u.t];
  if(!keepName)u.name=kit.name;
  u.range=kit.range;u.chapterTroop=true;
}
function chapterBand(order){
  if(order.detachment!=null)return order.detachment;
  return encounter(g.wave).attacks.findLastIndex(([time,lane])=>lane===order.lane&&time<=order.time);
}
function spawnChapterMember(order,band){
  const strengths=g.detachmentStrength??={};
  const first=strengths[band]==null;
  const pressure=strengths[band]??=enemyPressure();
  if(first){
    const rank=pressure>=.6?'精銳':pressure>=.25?'強襲':'';
    if(!order.ambush)log(['上路','下路','空路'][order.lane]+' · '+rank+'敵方小隊出陣');
    if(pressure>=.6){
      // A single escort joins this formation; it never counts as an envoy or commander.
      g.spawn.push({time:order.time+1.8,type:order.lane===2?2:1,lane:order.lane,detachment:band,ambush:order.ambush});
      g.spawn.sort((a,b)=>a.time-b.time);
    }
  }
  const u=enemy(order.type,!!(order.ambush||order.commander&&encounter(g.wave).ambushCommander),pressure);
  u.detachment=band;return u;
}
function chapterPeers(u){
  if(u.detachment==null)return [];
  return g.enemies.filter(e=>e!==u&&e.hp>0&&e.detachment===u.detachment&&e.lane===u.lane&&Math.abs(e.x-u.x)<=75);
}
function chapterTechnique(u,v){
  const hit=(u.hit||0)+1;
  const peers=chapterPeers(u),formed=peers.length>0;
  const strength=formed?1.10:1;
  const ty=v.structure?buildingAimY(v):bodyY(v);
  const add=(style,duration)=>g.shots.push({chapter:style,x:u.x,y:bodyY(u),to:v.x,ty,lane:v.lane,time:duration,duration});
  const nearby=()=>legionSquads.targets(g.units.filter(a=>a!==v&&!legionSquads.of(v)?.members.includes(a)&&a.hp>0&&a.lane===v.lane&&Math.abs(a.x-v.x)<=60&&canTarget(u,a)));
  switch(u.t){
    case 0:
      add('lance',.24);
      if(hit%3===0){
        if(!v.structure)nearby().filter(a=>a.x<=v.x).slice(0,formed?2:1).forEach(a=>harm(a,u.atk*.65,u));
        return strength*1.32;
      }
      break;
    case 1:
      if(hit%3===1){
        for(const guard of [u,...peers])guard.shield=Math.max(guard.shield||0,u.atk*.8);
        add('shield',.48);
      }
      break;
    case 2:
      if(hit%3===0&&!v.structure){
        g.shots.push({chapter:'thunder',to:v.x,ty,lane:v.lane,damage:u.atk*strength*1.4,time:.85,duration:.85});
        return 0;
      }
      add('spark',.29);break;
    case 3:
      add('seal',.48);
      if(hit%3===0&&!v.structure){v.weak=Math.max(v.weak||0,2.7);pop(v.x,v.lane,'封印','#e8b1ff')}
      break;
    case 4:
      add('crescent',.43);
      if(hit%2===0&&!v.structure)nearby().slice(0,3).forEach(a=>harm(a,u.atk*.75,u));
      break;
  }
  return strength;
}
function updateChapterFormations(){
  const rears=new Map();
  for(const u of g.enemies){
    if(u.detachment==null||u.envoy||u.hp<=0)continue;
    const key=u.detachment*3+u.lane;
    rears.set(key,Math.max(u.x,rears.get(key)??u.x));
  }
  for(const u of g.enemies){
    if(u.detachment==null||u.envoy)continue;
    const gap=(rears.get(u.detachment*3+u.lane)??u.x)-u.x;
    u.regroup=gap>30&&gap<85;
  }
}
function resolveChapterThunder(dt){
  for(const p of g.shots){
    if(p.chapter!=='thunder'||p.resolved||p.time-dt>.22)continue;
    p.resolved=true;
    const victims=g.units.filter(u=>u.hp>0&&u.lane===p.lane&&Math.abs(u.x-p.to)<=37);
    legionSquads.targets(victims).forEach(u=>harm(u,p.damage));
  }
}
function paintChapterShot(c,p){
  const t=Math.max(0,Math.min(1,1-p.time/p.duration));
  const line=(x,y,ex,ey)=>{c.beginPath();c.moveTo(x,y);c.lineTo(ex,ey);c.stroke()};
  const ring=(x,y,r,h)=>{c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);c.stroke()};
  c.save();c.lineWidth=2;c.globalAlpha*=Math.min(1,p.time/.12);
  switch(p.chapter){
    case 'shield':
      c.strokeStyle='#91ccff';c.beginPath();c.arc(p.x,p.y,22+5*t,1.65,4.65);c.stroke();break;
    case 'thunder':
      c.strokeStyle=p.resolved?'#d4ffff':'#edb65e';ring(p.to,p.ty+12,37,8);
      if(p.resolved){c.lineWidth=4;c.beginPath();c.moveTo(p.to+9,p.ty-63);c.lineTo(p.to-6,p.ty-30);c.lineTo(p.to+5,p.ty-33);c.lineTo(p.to,p.ty+8);c.stroke()}
      break;
    case 'seal':
      c.strokeStyle='#d797f2';ring(p.to,p.ty,5+12*t,9+10*t);c.translate(p.to,p.ty);c.rotate(t*2);c.strokeRect(-6,-6,12,12);break;
    case 'crescent':
      c.strokeStyle='#ffdb85';c.lineWidth=4;c.beginPath();c.arc(p.to+9,p.ty,13+9*t,1.7+t,4.4+t);c.stroke();break;
    default:{
      const q=Math.min(1,t*2),x=p.x+(p.to-p.x)*q,y=p.y+(p.ty-p.y)*q;
      c.strokeStyle=p.chapter==='spark'?'#8af4ff':'#ffb38f';line(x+13,y-4,x-2,y);break;
    }
  }
  c.restore();
}
