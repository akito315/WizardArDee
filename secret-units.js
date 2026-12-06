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
    case 4:
      nearby(145,3,true).forEach((e,i)=>harm(e,damage*[.9,.7,.5][i],u));
      break;
    case 8: {
      const injured=g.units.filter(ally=>ally.hp>0 && ally.hp<ally.max);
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
function paintDragonBreath(c,p) {
  const t=Math.max(0,Math.min(1,1-p.time/.24));
  const start=Math.max(0,t*1.6-.65),end=Math.min(1,.15+t*1.8);
  const point=f=>[p.x+(p.to-p.x)*f,p.y+(p.ty-p.y)*f];
  const from=point(start),to=point(end);
  c.save();c.globalAlpha*=Math.min(1,(1-t)*3);
  c.lineCap='round';
  for(const [color,width] of [['#7448c7',p.empowered?13:8],['#55ceff',p.empowered?8:5],['#e4ffff',2]]){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    c.moveTo(...from);c.lineTo(...to);c.stroke();
  }
  c.restore();
}
