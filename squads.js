// The unit records remain the save format and the source of individual skills and fusion materials.
// Current HP is stored as each member's proportional share of the pool.
const legionSquads=(()=>{
  const basicRoles=[
    ['近攻','近攻','近攻','近攻'], ['射手','射手','射手','射手'],
    ['回復','法師','法師','法師'], ['攻城','攻城','近攻','支援']
  ];
  const originalRoles=['近攻','近攻','射手','回復','攻城','攻城','射手','近攻','近攻','射手','攻城','法師'];
  const styleRoles=['近攻','射手','回復','攻城','法師','近攻'];
  const spacing=6, slack=2;
  let byMember=new WeakMap(), formations=new WeakMap(), groups=[],signature=[],lastWave=-1;
  function role(u){
    const secret=secretUnits[u.adv-firstSecretRecipe];
    if(secret)return secret.role;
    return u.adv>=0?(originalRoles[u.adv]||styleRoles[styles[u.adv-12]]):basicRoles[u.s][u.k];
  }
  function clear(){byMember=new WeakMap();formations=new WeakMap();groups=[];signature=[];lastWave=-1}
  function atFormation(team){
    return team.members.every((u,i)=>team.front.x-u.x<=i*spacing+slack);
  }
  function connect(members,role){
    const team={members,front:members[0],role};
    for(const u of members)byMember.set(u,team);
    changeHealth(team.front,0);
  }
  function sync(){
    const units=g.units;
    if(g.wave===lastWave&&signature.length===units.length&&signature.every((s,i)=>
      s.unit===units[i]&&s.star===units[i].star&&s.lane===units[i].lane&&s.alive===(units[i].hp>0)&&s.leaving===!!units[i].leavingGate&&s.familiar===!!units[i].familiar&&s.role===role(units[i])))return;
    const previous=g.wave===lastWave?byMember:new WeakMap();
    clear();lastWave=g.wave;
    const buckets=new Map();
    signature=units.map(unit=>{
      const type=role(unit);
      if(unit.hp>0&&!unit.familiar&&!unit.leavingGate){
        const key=[unit.lane,unit.star,type].join('/');
        if(!buckets.has(key))buckets.set(key,[]);
        buckets.get(key).push(unit);
      }
      return {unit,leaving:!!unit.leavingGate,star:unit.star,lane:unit.lane,alive:unit.hp>0,familiar:!!unit.familiar,role:type};
    });
    for(const bucket of buckets.values()){
      let offset=0;
      while(bucket.length-offset>=3){
        const left=bucket.length-offset;
        const size=left===6?3:left===7?4:Math.min(5,left);
        const members=bucket.slice(offset,offset+size).sort((a,b)=>b.x-a.x||a.id-b.id);
        const team={members,front:members[0],role:role(members[0]),steps:new Map()};
        groups.push(team);
        for(const u of members)formations.set(u,team);
        const old=previous.get(members[0]);
        team.ready=atFormation(team)||(old&&members.every(u=>previous.get(u)===old));
        if(team.ready)connect(members,team.role);
        else{
          // Keep an assembled squad's health pool while a new recruit catches up.
          const existing=members.find(u=>previous.get(u)?.members.filter(m=>members.includes(m)).length>=3);
          if(existing)connect(members.filter(u=>previous.get(u)===previous.get(existing)),team.role);
        }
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
  function planStep(u,step,target){
    const team=formations.get(u);
    if(!team)return false;
    team.steps.set(u,u===team.front&&target&&target.x<u.x?0:step);
    return true;
  }
  function advance(){
    for(const team of groups){
      const {front,members,steps}=team;
      let leadStep=steps.get(front)||0;
      for(let i=1;i<members.length;i++){
        const u=members[i];
        const gap=front.x-i*spacing-u.x;
        if(gap>slack){leadStep=0;break}
        leadStep=Math.min(leadStep,Math.max(0,(steps.get(u)||0)-gap));
      }
      const leadX=front.x+Math.min(leadStep,Math.max(0,914-front.x));
      for(let i=0;i<members.length;i++){
        const u=members[i];
        const step=Math.min(steps.get(u)||0,Math.max(0,leadX-i*spacing-u.x));
        u.moving=step>0;
        u.x+=step;
      }
      steps.clear();
      if(!team.ready&&members.every(u=>u.hp>0)&&atFormation(team)){
        connect(members,team.role);
        team.ready=true;
      }
    }
  }
  return {sync,clear,changeHealth,hit,targets,planStep,advance,of:u=>byMember.get(u)};
})();
