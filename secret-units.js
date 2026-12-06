// Keep the 120 public recipe IDs and the five enemy portrait IDs stable in saves.
const firstSecretRecipe = 125;
const secretUnits = [
  {base:0, name:'緋紅劍星', icon:'⚔', art:'crimson-sword', role:'近攻', size:50,
   stats:[205,40,1.35,34,50], skill:'緋星一閃｜每第三劍對主目標追加 100% 傷害，劍氣橫掃身旁最多三敵，各受 100% 傷害。'},
  {base:4, name:'赤朱神射', icon:'➶', art:'vermilion-archer', role:'射手', size:48,
   stats:[145,38,1.25,31,215], skill:'穿雲箭｜每箭穿透主目標後方最多三敵，依次造成 90%、70%、50% 傷害。'},
  {base:8, name:'戒律賢者', icon:'✚', art:'discipline-sage', role:'回復', size:48,
   stats:[170,32,.95,26,165], skill:'戒律聖印｜每次攻擊同時為全場生還友軍回復各自 6% 最大 HP。'},
  {base:14, name:'終末幻龍', icon:'🐉', art:'phantom-dragoon', role:'攻城', size:69,
   stats:[240,62,.95,32,160], skill:'終末龍息｜女騎士以槍引導龍息。每擊波及附近最多六敵，各受 85% 傷害。每第三擊主目標再受 120%，波及傷害升至 140%。可攻擊空路及上路。'}
];
const secretRecipes = secretUnits.map(({base,name,icon,skill,stats}) =>
  [name,icon,base>>2,base%4,base%4,skill,base>>2,stats]);
function fusionEntry(i) {
  return ADV[i] || secretRecipes[i-firstSecretRecipe];
}
function secretStrike(u,v,opponents,damage) {
  const shot=secretShot(u,v);
  const secret=secretUnits[u.adv-firstSecretRecipe];
  const nearby=(distance,max,behind=false)=>opponents.filter(e=>
    e!==v && !e.structure && e.hp>0 && canTarget(u,e) &&
    (!behind || e.x>=v.x) && Math.abs(e.x-v.x)<=distance
  ).sort((a,b)=>Math.abs(a.x-v.x)-Math.abs(b.x-v.x)).slice(0,max);
  switch(secret.base){
    case 0:
      if(u.hit%3===0){
        harm(v,damage,u);
        nearby(95,3).forEach(e=>harm(e,damage,u));
        pop(v.x,v.lane,'緋星一閃','#ffb8a8');
      }
      break;
    case 4: {
      const pierced=nearby(145,3,true);
      const last=pierced.at(-1);
      if(last){shot.to=last.x;shot.ty=bodyY(last)}
      pierced.forEach((e,i)=>harm(e,damage*[.9,.7,.5][i],u));
      break;
    }
    case 8: {
      const injured=g.units.filter(ally=>ally.hp>0 && ally.hp<ally.max);
      shot.healed=injured.map(ally=>[ally.x,bodyY(ally)]);
      // A pooled squad receives exactly the sum of its members' healing once.
      for(const ally of legionSquads.targets(injured)){
        const team=legionSquads.of(ally);
        const cap=team?team.members.reduce((total,m)=>total+m.max,0):ally.max;
        legionSquads.changeHealth(ally,cap*.06);
      }
      if(injured.length)pop(u.x,u.lane,'戒律聖印','#b6f6ce');
      break;
    }
    case 14: {
      const empowered=u.hit%3===0;
      if(empowered)harm(v,damage*1.2,u);
      nearby(120,6).forEach(e=>harm(e,damage*(empowered?1.4:.85),u));
      if(empowered)pop(v.x,v.lane,'終末龍息','#abebff');
      break;
    }
  }
}
function secretAttackPose(u) {
  if(u.death)return 7;
  if(u.aim!=null && u.strike>0){
    return Math.min(3,Math.max(0,Math.floor((.38-u.strike)*4/.23)));
  }
  const release=g.elapsed-(u.secretRelease??-10);
  if(release>=0 && release<.49)return 4+Math.min(3,Math.floor(release/.1225));
  return 0;
}
// Muzzle anchors in the approved dragon sheet, relative to the rendered body centre.
const dragonMuzzle=[[42,-13],[42,-13],[37,-32],[40,-11],[41,-9],[30,-14],[32,-9],[40,-14]];
function dragonBreathOrigin(u){
  const [dx,dy]=dragonMuzzle[secretAttackPose(u)];
  return [u.x+(u.id%3-1)*2+dx,bodyY(u)+dy];
}
function secretShot(u,v) {
  const kind=secretUnits[u.adv-firstSecretRecipe].base;
  const empowered=u.hit%3===0;
  const duration=kind===14?(empowered?.76:.54):kind===8?.62:.46;
  u.secretRelease=g.elapsed;
  const shot={secret:kind,empowered,duration,time:duration,
    x:u.x+5,y:bodyY(u)-7,
    to:v.x,ty:v.structure?buildingAimY(v):bodyY(v)};
  if(kind===14){shot.dragon=true;shot.source=u.id;[shot.x,shot.y]=dragonBreathOrigin(u)}
  g.shots.push(shot);
  return shot;
}
function sigil(c,x,y,r,t,color,detail) {
  c.save();c.translate(x,y);c.scale(1,.53);c.rotate(t*1.7);
  c.strokeStyle=color;c.lineWidth=1.8;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
  if(detail){
    c.beginPath();
    for(let k=0;k<=6;k++){const a=k*Math.PI/3;c[k?'lineTo':'moveTo'](Math.cos(a)*r*.79,Math.sin(a)*r*.79)}
    c.stroke();
    for(let k=0;k<6;k++){c.rotate(Math.PI/3);c.fillStyle='#f6f9c4';c.fillRect(r-2,-1,4,2)}
  }
  c.restore();
}
function paintSecretShot(c,p){
  const t=1-p.time/p.duration, detail=!trailMotionPreference.matches;
  c.save();
  c.globalAlpha*=Math.min(1,(1-t)*4);
  if(p.secret===0){
    c.translate(p.to,p.ty);c.rotate(-.6);
    const cuts=p.empowered&&detail?3:1;
    for(let i=0;i<cuts;i++){
      const q=Math.min(1,Math.max(0,t*1.6-i*.16));
      if(!q)continue;
      c.save();c.rotate(i*1.9);
      const w=(p.empowered?40:26)*Math.sin(q*Math.PI*.65);
      c.fillStyle=['#f56a7e','#ffc797','#fff6d5'][i];
      c.beginPath();c.moveTo(-w,10);c.quadraticCurveTo(-w*.25,-23,w+5,-12);
      c.quadraticCurveTo(1,-13,-w,10);c.fill();
      c.restore();
    }
  }else if(p.secret===4){
    const f=Math.min(1,t*1.85),dx=p.to-p.x,dy=p.ty-p.y;
    const x=p.x+dx*f,y=p.y+dy*f,angle=Math.atan2(dy,dx);
    c.translate(x,y);c.rotate(angle);
    const tail=Math.min(82,Math.hypot(dx,dy)*f);
    const ink=c.createLinearGradient(-Math.max(1,tail),0,5,0);
    ink.addColorStop(0,'#eb412700');ink.addColorStop(.67,'#fc8a3c');ink.addColorStop(1,'#fff8c0');
    c.fillStyle=ink;c.beginPath();c.moveTo(6,0);c.lineTo(-8,-3);c.lineTo(-tail,-1);c.lineTo(-tail,1);c.lineTo(-8,3);c.closePath();c.fill();
    if(detail){
      for(const side of [-1,1]){
        c.fillStyle='#ffbc58';c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-6,side*11,-20,side*13);c.lineTo(-13,side*4);c.closePath();c.fill();
      }
    }
  }else{
    sigil(c,p.to,p.ty,9+17*t,t,'#92f5d0',detail);
    for(const [x,y] of p.healed||[]){
      sigil(c,x,y+13,7+8*t,t,'#9bffd8',false);
      if(detail){c.fillStyle='#f0ffcc';c.fillRect(x-1,y-16-9*t,2,7);c.fillRect(x-3.5,y-13.5-9*t,7,2)}
    }
  }
  c.restore();
}
function paintDragonBreath(c,p){
  const t=Math.max(0,Math.min(1,1-p.time/(p.duration||.24)));
  const rider=p.source!=null?g.units.find(u=>u.id===p.source):null;
  const [x,y]=rider?dragonBreathOrigin(rider):[p.x,p.y];
  const dx=p.to-x,dy=p.ty-y,length=Math.max(.1,Math.hypot(dx,dy));
  const front=Math.min(1,.09+t*3.3), back=Math.max(0,(t-.66)/.34);
  const head=length*front,tail=length*back,heavy=p.empowered,detail=!trailMotionPreference.matches;
  c.save();c.translate(x,y);c.rotate(Math.atan2(dy,dx));
  c.globalAlpha*=Math.min(1,(1-t)*5);
  const radius=heavy?15:8;
  for(const [color,scale] of [['#7647bb',1],['#438de1',.72],['#7deeff',.47],['#f3ffff',.18]]){
    c.fillStyle=color;c.beginPath();
    for(const sign of [-1,1]){
      for(let i=0;i<=14;i++){
        const f=(sign===-1?i:14-i)/14,along=back+(front-back)*f;
        const spread=(2+radius*(.22+along*.78))*(detail?1+.19*Math.sin(f*24-t*21):1);
        const x=tail+(head-tail)*f,y=sign*scale*spread*(.56+.44*Math.sin(Math.PI*f));
        if(i===0&&sign===-1)c.moveTo(x,y);else c.lineTo(x,y);
      }
    }
    c.closePath();c.fill();
  }
  if(detail&&heavy){
    c.strokeStyle='#d4c2ff';c.lineWidth=1.25;
    for(let i=1;i<=3;i++){const f=(t*1.3+i/4)%1;if(f<back||f>front)continue;
      c.beginPath();c.ellipse(length*f,0,3+f*3,6+f*12,-.2,0,Math.PI*2);c.stroke()}
  }
  if(front===1){
    const r=(heavy?17:9)*(1+.18*Math.sin(t*18));
    c.fillStyle='#b3faff';c.beginPath();
    for(let j=0;j<12;j++){const a=j*Math.PI/6,rr=j%2?r*.27:r;c[j?'lineTo':'moveTo'](length+rr*Math.cos(a),rr*Math.sin(a))}
    c.closePath();c.fill();
  }
  c.restore();
}
