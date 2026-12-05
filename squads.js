// The unit records remain the save format and the source of individual skills and fusion materials.
// Current HP is stored as each member's proportional share of the pool.
const legionSquads=(()=>{
  let byMember=new WeakMap(),groups=[],signature=[],lastWave=-1;
  function clear(){byMember=new WeakMap();groups=[];signature=[];lastWave=-1}
  function sync(){
    const units=g.units;
    if(g.wave===lastWave&&signature.length===units.length&&signature.every((s,i)=>
      s.unit===units[i]&&s.star===units[i].star&&s.lane===units[i].lane&&s.alive===(units[i].hp>0)&&s.familiar===!!units[i].familiar))return;
    clear();lastWave=g.wave;
    const buckets=new Map();
    signature=units.map(unit=>{
      if(unit.hp>0&&!unit.familiar){
        const key=unit.lane*4+unit.star;
        if(!buckets.has(key))buckets.set(key,[]);
        buckets.get(key).push(unit);
      }
      return {unit,star:unit.star,lane:unit.lane,alive:unit.hp>0,familiar:!!unit.familiar};
    });
    for(const bucket of buckets.values()){
      let offset=0;
      while(bucket.length-offset>=3){
        const left=bucket.length-offset;
        const size=left===6?3:left===7?4:Math.min(5,left);
        const members=bucket.slice(offset,offset+size).sort((a,b)=>a.range-b.range||a.id-b.id);
        const team={members,front:members[0]};
        groups.push(team);
        for(const u of members)byMember.set(u,team);
        changeHealth(members[0],0);
        offset+=size;
      }
    }
  }
  function changeHealth(u,delta){
    const team=byMember.get(u);
    if(!team){const old=u.hp;u.hp=Math.max(0,Math.min(u.max,old+delta));return u.hp-old}
    let total=0,cap=0;
    for(const m of team.members){total+=m.hp;cap+=m.max}
    const next=Math.max(0,Math.min(cap,total+delta)),ratio=next/cap;
    for(const m of team.members)m.hp=m.max*ratio;
    return next-total;
  }
  function hit(u,damage){
    const team=byMember.get(u),members=team?.members||[u];
    changeHealth(u,-damage);
    if(u.hp>0)return;
    const ward=members.find(m=>m.revive);
    if(ward){ward.revive=false;changeHealth(u,1);return}
    for(const m of members){
      g.fallen.push({...m,death:.55});
      if(m.s===0&&hasStar(5)&&!g.usedTalents.has('relief')){
        g.usedTalents.add('relief');g.relief={x:m.x,lane:m.lane};
      }
    }
  }
  function targets(units){
    const seen=new Set();
    return units.filter(u=>{const key=byMember.get(u)||u;if(seen.has(key))return false;seen.add(key);return true});
  }
  function advance(dt){
    for(const {front,members} of groups){
      for(let i=1;i<members.length;i++){
        const u=members[i],desired=Math.max(42,front.x-i*6),gap=desired-u.x;
        if(u.freeze>0||u.hp<=0)continue;
        const step=u.spd*dt;
        u.x+=Math.sign(gap)*Math.min(Math.abs(gap),step);
      }
    }
  }
  return {sync,clear,changeHealth,hit,targets,advance,of:u=>byMember.get(u)};
})();
