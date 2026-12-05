// Each attack lists its arrival time, route (0 upper, 1 lower, 2 air), and roster.
const chapterEncounters=[
 {name:'玄甲虎牢',goal:'擋住衝鋒，擊破小王',type:3,realm:3,duel:true,
  attacks:[[2,1,[0,0,0]],[8,0,[1,1]],[14,2,[2,2]],[22,0,[1]]]},
 {name:'赤羽封空',goal:'擊破空堡，清除三波飛兵',type:7,realm:2,
  attacks:[[2,2,[2,2,2,2]],[15,1,[0,1,0,1,0]],[29,2,[2,2,2,2,2,2]]]},
 {name:'南北連營',goal:'先拔近營，再斷下路援軍',type:5,realm:5,
  attacks:[[2,0,[1,1,1]],[9,1,[0,0,0,0,0]],[24,2,[2,2,2]]]},
 {name:'伏兵棧道',goal:'護糧過棧道，提防近身伏兵',type:4,realm:4,
  attacks:[[2,0,[1,1,0]],[20,1,[0,0,0],true],[39,0,[3,0,0],true],[55,1,[1,1,0],true]]},
 {name:'落箭長堤',goal:'引開箭雨，拆毀雙箭塔',type:2,realm:2,secondTower:true,
  attacks:[[2,1,[0,0,0,0]],[13,0,[1,3,1]],[24,2,[2,2,2,2]]]},
 {name:'雙咒祭城',goal:'截斷毒霧，追擊蛇后',type:6,realm:6,
  attacks:[[2,0,[3,3]],[12,1,[0,0,0,0]],[19,2,[2,2,2]],[29,1,[3,3,0]]]},
 {name:'三面烽火',goal:'應付轉路，守住四波',type:7,realm:7,
  attacks:[[2,0,[1,1,1,1]],[13,2,[2,2,2,2]],[22,1,[0,0,0,0,0,0]],[34,0,[3,1,3,1,0]]]},
 {name:'斷橋擒將',goal:'截住下路主將，擊破追兵',type:3,realm:1,duel:true,
  attacks:[[2,0,[1,1,1,1]],[13,2,[2,2]],[18,1,[0,0,3]]]},
 {name:'鐵輪夜襲',goal:'空、上路可攻城，護槌抵城門',type:8,realm:8,
  attacks:[[2,2,[2,2,2]],[18,1,[0,0,0],true],[40,0,[3,0,0],true],[63,1,[1,1,0],true]]},
 {name:'禁軍雙寨',goal:'斷兩寨援兵，留兵迎禁軍',type:5,realm:5,
  attacks:[[2,1,[3,1,3]],[11,0,[0,0,0,0]],[21,2,[2,2,2,2]],[35,1,[3,3,1]]]},
 {name:'天門決戰',goal:'拆空堡、雙塔，討伐天門女皇',type:9,realm:9,
  attacks:[[2,2,[2,2,2,2]],[13,0,[1,3,1]],[20,1,[0,0,0,0,0]],[30,2,[2,2,2]]]}
];
const encounter=w=>chapterEncounters[w-10];
const stageType=w=>encounter(w)?.type??w;
// Each entry is one squad: battle time, assigned lane and marching order.
const seventhSquads=[
 [2,0,[0,0,0,1]], [7,1,[1,0,0,0]],
 [26,0,[1,1,0,0,3]], [26,1,[1,0,1,0,3]],
 [32,2,[2,2,2,2,2]], [32,0,[0,1,0,1,3]],
 [50,1,[1,1,0,0,3]], [50,2,[2,2,2,2,2]],
 [54,0,[1,0,1,0,3]], [58,1,[0,1,0,1,3]], [58,0,[1,1,0,0,3]]
];
function seventhOrders(){
 return seventhSquads.flatMap(([start,lane,types],squad)=>types.map((type,i)=>({
   time:start+i*.32,lane,type,squad,assault:start>=26
 }))).sort((a,b)=>a.time-b.time);
}
function restoreSeventhOrders(){
 if(g.wave!==7||g.seventhPlan||!Array.isArray(g.spawn))return;
 // Finish the old wave already in progress and replace only untouched later waves.
 const next=[26,50].find(time=>g.elapsed<time);
 if(next!==undefined)g.spawn=g.spawn.filter(o=>o.time<next).concat(seventhOrders().filter(o=>o.time>=next));
 g.seventhPlan=true;
}
function fieldObjective(){
 const spec=encounter(g.wave),next=g.spawn[0];
 if(g.wave===7&&next?.assault&&next.time-g.elapsed<=7){
   const name=next.time<50?'中段合擊':'總攻';
   const lanes=[...new Set(g.spawn.filter(o=>o.squad!==undefined&&o.time<=next.time+1.3).map(o=>['上路','下路','空路'][o.lane]))];
   return name+' · '+lanes.join('＋')+'　'+Math.max(0,Math.ceil(next.time-g.elapsed))+'秒';
 }
 const fort=g.structures.find(v=>v.structure==='skyfort'&&v.hp>0&&v.pulseIn<=2);
 if(fort)return '空堡全軍脈衝　'+Math.ceil(fort.pulseIn)+' 秒';
 if(spec&&next&&next.time-g.elapsed<=7){
   const route=['上路','下路','空路'][next.lane];
   const force=next.commander|| (next.ambush?'伏兵':next.type===2?'空襲':'敵援');
   return route+' · '+force+'　'+Math.max(1,Math.ceil(next.time-g.elapsed))+'秒';
 }
 return stages[g.wave-1][1];
}
function spawnArrival(order){
 const u=enemy(order.type);
 if(order.lane!==undefined)u.lane=order.lane;
 leaveGate(u,u.lane);
 if(order.assault){
   u.spd=order.lane===2?29:30;
   u.rallyX=545;
   if(u.t===3){u.name='投槍妖姬';u.range=125}
 }
 if(order.ambush&&g.cart)u.rallyX=Math.min(870,g.cart.x+185);
 if(order.commander){
   u.name=order.commander;u.elite=true;u.hp=u.max=Math.round(u.max*5);
   u.atk*=1.2;g.boss=u;soundStage.enemyCue(u.t);log(u.name+' 出陣');
 }
 g.enemies.push(u);
}
const stages=[
 ['烽火城門','拆塔破城'],['赤羽箭谷','避開齊射，攻陷關城'],['碎角堡','擊退牛魔守將，攻陷石堡'],
 ['月蝕渡口','護送糧車到達對岸'],['雙營爭鋒','用軍旗揀路，拆除兩營'],['蛇后祭壇','摧毀發光祭壇，打斷毒霧'],
 ['逆火孤城','守住三輪攻勢，提防中段兩路合擊'],['黑鐵破門','拆塔破盾，護送攻城槌撞門'],['魔翼王座','拆翼塔、攻城，引魔后落地'],
 ...chapterEncounters.map(e=>[e.name,e.goal])
];
// A healthy starter swordswoman contributes one point. Wounded units contribute less.
function enemyPressure(){
 const starterPower=Math.sqrt(120*18*1.1);
 let power=0;
 for(const u of g.units){
   if(u.hp<=0||u.familiar)continue;
   power+=Math.sqrt(u.hp*u.atk*u.rate)/starterPower;
 }
 const budget=3+.45*g.wave;
 return Math.min(1,Math.max(0,(power-budget)/(budget*2)));
}
function reinforceOrders(orders){
 const extra=[];
 let index=0;
 for(const order of orders){
   if(order.commander)continue;
   if(index++%3===1)extra.push({...order,time:order.time+1.15});
 }
 return orders.concat(extra).sort((a,b)=>a.time-b.time);
}
function drawRamField(c){
 const castle=g.structures.find(v=>v.structure==='castle');
 if(!castle||castle.hp<=0)return;
 const active=g.structures.some(v=>v.structure==='tower'&&v.hp>0);
 const fade=active?1:Math.max(0,1-(g.elapsed-(g.ramFieldDownAt??-1))/.6);
 if(!fade)return;
 const pulse=(Math.sin(g.elapsed*3)+1)/2;
 c.save();c.translate(castle.x-60,0);c.globalAlpha=fade;
 const glow=c.createLinearGradient(-32,0,18,0);
 glow.addColorStop(0,'#57d1f300');glow.addColorStop(.6,'#53dff53b');glow.addColorStop(1,'#538bff06');
 c.beginPath();c.moveTo(15,54);c.bezierCurveTo(-35,94,-38,219,8,266);
 c.quadraticCurveTo(-15,160,15,54);c.fillStyle=glow;c.fill();
 c.beginPath();c.moveTo(15,54);c.bezierCurveTo(-35,94,-38,219,8,266);
 c.strokeStyle='#208fbd99';c.lineWidth=6;c.stroke();
 c.strokeStyle='#bafaff';c.lineWidth=1.5+pulse;c.stroke();
 for(let j=0;j<4;j++){
   const t=(g.elapsed*.22+j/4)%1,y=58+t*202,x=11-37*Math.sin(t*Math.PI);
   c.fillStyle='#c7ffff';c.fillRect(x-2,y-2,4,4);
 }
 c.restore();
}
function placeLaneDefenses(){
 const towers=g.structures.filter(t=>t.structure==='tower');
 if(towers.length===2)towers.forEach((t,i)=>{t.lane=i;t.name=i?'下路箭塔':'上路箭塔'});
 for(const altar of g.structures.filter(t=>t.structure==='altar'))altar.name=altar.lane===1?'下路祭壇':'上路祭壇';
}
// Coordinates measured from each side's edge. The body sits 21px above the road.
const gateFork=153, upperRoad=227, airDeck=148,enemyAirDeck=105;
function leaveGate(u,route){
 const enemySide=u.t!==undefined;
 u.route=flying(u)?2:route===1?1:0;
 u.lane=u.route===2?2:1;
 const start=u.route===2?(enemySide?enemyAirDeck:airDeck):enemySide?116:95;
 u.x=enemySide?960-start:start;
 u.leavingGate=true;
}
function gateBodyY(u){
 const x=u.t===undefined?u.x:960-u.x;
 if(u.route===2)return 109-17*Math.min(1,Math.max(0,(x-(u.t===undefined?airDeck:enemyAirDeck))/45));
 if(u.route===0&&x>gateFork)return 244-70*Math.min(1,(x-gateFork)/(upperRoad-gateFork));
 return 244;
}
function marchFromGate(u,dt){
 const enemySide=u.t!==undefined,x=enemySide?960-u.x:u.x;
 const end=u.route===2?(enemySide?enemyAirDeck:airDeck)+45:u.route===0?upperRoad:gateFork;
 const climbing=u.route===0&&x>=gateFork;
 const next=Math.min(end,x+u.spd*.70*dt*(climbing?.73:1));
 u.x=enemySide?960-next:next;u.moving=true;
 if(u.route===0&&next>=(gateFork+upperRoad)/2)u.lane=0;
 if(next>=end){u.lane=u.route;delete u.leavingGate}
}
const keepDefence={boundary:480,interval:4,damage:18,flight:.32,duration:.70};
function defendKeep(base,troops,dt,hostile){
 if(base.hp<=0){delete base.volley;return}
 const localX=u=>hostile?960-u.x:u.x;
 const limit=hostile?960-base.x+140:keepDefence.boundary;
 const inRange=u=>u.hp>0&&(hostile?localX(u)<=limit:localX(u)<limit);
 base.cd=Math.max(0,(base.cd||0)-dt);
 const volley=base.volley;
 if(volley){
   const age=g.elapsed-volley.at;
   if(!volley.impacts&&age>=keepDefence.flight){
     const inside=troops.filter(inRange);
     volley.impacts=inside.map(u=>({x:localX(u),y:bodyY(u)}));
     for(const u of legionSquads.targets(inside))harm(u,hostile?42:keepDefence.damage,base);
     if(hostile)for(const u of inside)if(u.hp>0)u.x=Math.max(42,u.x-30);
   }
   if(age>=keepDefence.duration)delete base.volley;
 }
 if(base.cd||base.volley)return;
 const aim=[null,null,null];
 for(const u of troops){
   if(!inRange(u))continue;
   const x=localX(u);
   const lane=flying(u)?2:u.lane;
   if(aim[lane]===null||x<aim[lane])aim[lane]=x;
 }
 if(aim.every(x=>x===null))return;
 base.volley={at:g.elapsed,aim:aim.map(x=>x??limit-20)};
 base.cd=keepDefence.interval;
 soundStage.tone(hostile?92:125,hostile?38:49,.18,.06);
}
function setupStage(){
 const spec=encounter(g.wave),w=stageType(g.wave),scale=1+.14*(g.wave-1);
 Object.assign(g,{mode:'battle',elapsed:0,enemies:[],spawn:[],structures:[],fallen:[],shots:[],fx:[],bolts:[],spellImpact:null,reserve:'ready',reserveClock:0,route:null,cart:null,boss:null,ramFieldDownAt:null,pulse:8,warning:null,warningCount:0,barrackReward:false,pendingReward:false,reinforce:7});
 function add(type,name,x,hp,lane=-1){const t=structure(name,x,hp*scale,type==='tower'?17*scale:0,165,type);t.lane=lane;g.structures.push(t);return t}
 if(!spec?.duel&&![4,7].includes(w))add('castle',w===9?'魔翼王座':'敵方主城',916,950);
 if(!spec?.duel&&[1,2,3,8,9].includes(w))add('tower',w===9?'西翼塔':'前線箭塔',685,440);
 if(w===9||spec?.secondTower)add('tower','東翼塔',793,530);
 if(g.wave===11||g.wave===20){
   const fort=add('skyfort','浮空敵城',g.wave===11?755:742,g.wave===11?260:370,2);
   fort.pulseIn=12;fort.sortieIn=7;
 }
 if(w===5){add('barracks','上路牛魔營',688,650,0);add('barracks','下路赤羽營',809,650,1)}
 if(w===6){add('altar','西祭壇',665,430,0);add('altar','東祭壇',790,540,1)}
 if(w===6){let priest=enemy(3);priest.name='祭壇蛇后';leaveGate(priest,priest.lane);priest.hp=priest.max*=3;g.enemies.push(priest)}
 if(w===4||w===8){g.cart=structure(w===4?'糧車':'攻城槌',90,w===4?700:1200,0,0,'cart');g.cart.ramCd=0}
 if(w===3||w===4){
   if(!wagonArt.src)wagonArt.src='art/grain-wagon.webp';
   if(!horseArt.src)horseArt.src='art/draft-horse.webp';
 }
 if(g.cart)g.cart.speed=0;
 const waves=w===7?3:2;
 if(spec){
   spec.attacks.forEach(([time,lane,types,ambush],band)=>types.forEach((type,i)=>{
     const commander=spec.duel&&band===spec.attacks.length-1&&i===types.length-1;
     g.spawn.push({time:time+i*.9,type,lane,ambush,commander:commander?(g.wave===10?'玄甲虎將':'斷橋蛇將'):null});
   }));
 }else if(g.wave===7){g.spawn=seventhOrders();g.seventhPlan=true}
 else for(let band=0;band<waves;band++)for(let i=0;i<6+w;i++)g.spawn.push({time:2+band*(w===7?24:13)+i*.72,type:(i+band)%((w<3)?3:4)});
 if(g.wave!==7)g.spawn=reinforceOrders(g.spawn);
 g.units.forEach(u=>{delete u.rallyX;leaveGate(u,u.route??u.lane)});g.base.hp=g.hp;g.base.cd=0;delete g.base.volley;
 placeLaneDefenses();renderFlags();$('overlay').hidden=true;
 log(stages[g.wave-1].join(' · '));ui()
}
function callReserve(castle){
 if(g.reserve!=='ready')return;
 g.reserve='warning';g.reserveClock=2;pop(castle.x-50,1,'擂鼓！守城預備軍','#ffdb6b',2);log('城樓舉旗！預備軍即將出門');
 try{const ac=window.battleAudio;if(profile().sound&&ac&&ac.state==='running')for(let i=0;i<3;i++){let o=ac.createOscillator(),gain=ac.createGain(),at=ac.currentTime+i*.27;o.frequency.setValueAtTime(106,at);o.frequency.exponentialRampToValueAtTime(40,at+.16);gain.gain.setValueAtTime(.12,at);gain.gain.exponentialRampToValueAtTime(.001,at+.19);o.connect(gain);gain.connect(ac.destination);o.start(at);o.stop(at+.2)}}catch{}
}
function releaseReserve(){
 g.reserve='deployed';const w=stageType(g.wave),types=g.wave===19?[1,3,2,3,1]:w===1?[0,0,0]:w===3?[1,1,1,1]:w===9?[1,2,3,4]:[1,0,2,0];
 types.forEach((type,i)=>{let u=enemy(type);leaveGate(u,u.lane);u.reserve=true;if((w===3&&i===3)||type===4){u.name=w===3?'碎角守將':g.wave===20?'天門女皇':'魔翼女皇';u.hp=u.max*=w===3?4:1.15;g.boss=u;soundStage.enemyCue(u.t)}g.enemies.push(u)});
 log('城門開啟 · '+types.length+' 名守軍出擊')
}
function stageTick(dt){
 const w=stageType(g.wave);
 const fort=g.structures.find(v=>v.structure==='skyfort'&&v.hp>0);
 if(fort){
   fort.pulseIn-=dt;fort.sortieIn-=dt;
   if(fort.sortieIn<=0){
     const flyer=enemy(2);flyer.x=fort.x-30;g.enemies.push(flyer);fort.sortieIn+=10;
   }
   if(fort.pulseIn<=0){
     for(const u of legionSquads.targets(g.units))if(u.hp>0)harm(u,g.wave===11?14:21,fort);
     fort.pulseIn+=12;fort.lastPulse=g.elapsed;soundStage.tone(260,65,.35,.06);
   }
 }
 if(g.spellImpact&&(g.spellImpact.life-=dt)<=0)g.spellImpact=null;
 if(g.reserve==='warning'&&(g.reserveClock-=dt)<=0)releaseReserve();
 if(w===5){g.reinforce-=dt;if(g.reinforce<=0){g.reinforce=7;for(let t of g.structures.filter(t=>t.structure==='barracks'&&t.hp>0)){let u=enemy(g.wave===19?(t.lane===0?2:3):(t.lane===0?1:0));leaveGate(u,t.lane);u.rallyX=t.x;g.enemies.push(u)}}}
 if(w===7){const plan=encounter(g.wave)?.attacks;const band=plan?Math.max(1,plan.filter(([t])=>g.elapsed>=t).length):(g.elapsed>=50?3:g.elapsed>=26?2:1);if(g.band!==band){g.band=band;pop(720,1,'第 '+band+' 輪攻勢','#ffdd9b',2)}}
 const cart=g.cart;
 if(cart&&cart.hp>0){
 const escorted=g.units.some(u=>u.hp>0&&Math.abs(u.x-cart.x)<150);
 if(w===4){
   const maxSpeed=g.wave===4?11.25:12.5;
   cart.speed=escorted?Math.min(maxSpeed,(cart.speed||0)+maxSpeed*dt/2):0;
   cart.x=Math.min(900,cart.x+cart.speed*dt);
 }else advanceRam(cart,escorted,dt);
 }
 let hazard=w===2?'箭雨':w===6?'毒霧':g.boss?.hp>0?(w===3?'衝鋒':'翼掃'):null;
 if(g.warning?.altar&&g.warning.altar.hp<=0){pop(g.warning.at,0,'咒印破除','#d5ffa1',.8);g.warning=null;}
 if(hazard&&!g.warning&&(g.pulse-=dt)<=0){
 let altars=g.structures.filter(v=>v.structure==='altar'&&v.hp>0);
 if(hazard==='毒霧'&&!altars.length)return;
 let front=g.units.reduce((x,u)=>Math.max(x,u.x),120);
 soundStage.enemyCue(({箭雨:2,毒霧:3,衝鋒:1,翼掃:4})[hazard]);
 g.warning={kind:hazard,time:2,at:g.boss?g.boss.x-60:front,altar:altars[g.warningCount++%Math.max(1,altars.length)]};g.pulse=g.wave===15?6:8
 }
 if(g.warning&&(g.warning.time-=dt)<=0){let h=g.warning;g.warning=null;
 if(!h.altar||h.altar.hp>0){g.spellImpact={...h,life:.65};soundStage.tone(h.kind==='毒霧'?660:160,45,.45,.09);let targets=legionSquads.targets(g.units.filter(u=>Math.abs(u.x-h.at)<110&&(h.kind!=='翼掃'||withinAirReach(g.boss,u))));
 if(h.kind==='毒霧')targets.forEach(u=>{u.bleed=2;u.bleedD=4});if(h.kind==='衝鋒'&&targets.some(u=>u.max>=160)){g.boss.cd=3;pop(g.boss.x,2,'失衡','#ffe695',1.2)}
 else {targets.forEach(u=>{harm(u,36+g.wave*3);if(h.kind==='衝鋒'||h.kind==='翼掃')u.x=Math.max(42,u.x-20)});pop(h.at,2,h.kind,'#ff947e',1)}}
 }
}
const ramGateX=871, ramWindup=.85, ramRecovery=1.15;
function advanceRam(cart,escorted,dt){
 if(cart.x<ramGateX){
   cart.speed=escorted?Math.min(9,(cart.speed||0)+3*dt):0;
   cart.x=Math.min(ramGateX,cart.x+cart.speed*dt);
   if(cart.x<ramGateX)return;
 }
 cart.speed=0;
 const door=g.structures.find(t=>t.structure==='castle');
 if(!door||door.hp<=0||g.structures.some(t=>t.structure==='tower'&&t.hp>0))return;
 if(cart.windup>0){
   cart.windup=Math.max(0,cart.windup-dt);
   if(!cart.windup){
     harm(door,door.max*.26,cart);
     cart.ramCd=ramRecovery;
     pop(cart.x,2,'撞門！','#ffcb65',1);
   }
 }else if((cart.ramCd=Math.max(0,(cart.ramCd||0)-dt))===0)cart.windup=ramWindup;
}
function canSiegeCastle(attacker){
 if(g.wave===8)return !!g.cart&&attacker===g.cart&&g.cart.hp>0&&g.cart.x>=ramGateX;
 if(stageType(g.wave)!==8)return true;
 return attacker===g.cart || (attacker?.s!==undefined && (flying(attacker)||attacker.lane===0));
}
function ramObjective(cart){
 if(g.wave===8&&cart.x<ramGateX&&g.structures.some(t=>t.structure==='tower'&&t.hp>0))return '護槌前進 · 拆塔破盾';
 if(cart.x<ramGateX)return g.units.some(u=>u.hp>0&&Math.abs(u.x-cart.x)<150)?'護送攻城槌':'派兵靠近攻城槌';
 if(g.structures.some(t=>t.structure==='tower'&&t.hp>0))return '力場展開 · 拆塔破盾';
 return g.structures.some(t=>t.structure==='castle'&&t.hp>0)?'攻城槌撞門中':'擊退城門守軍';
}
function stageWon(){const w=stageType(g.wave);if(encounter(g.wave)?.duel)return !g.spawn.length&&g.boss?.hp<=0&&!g.enemies.some(u=>u.hp>0);
 if(w===4)return g.cart.x>=899&&g.cart.hp>0;
 if(w===7)return !g.spawn.length&&!g.enemies.length&&!g.structures.some(v=>v.structure==='skyfort'&&v.hp>0);
 if(w===8&&(!g.cart||g.cart.hp<=0||g.cart.x<ramGateX))return false;
 return g.reserve==='deployed'&&!g.enemies.some(u=>u.reserve&&u.hp>0)&&g.structures.find(t=>t.structure==='castle')?.hp<=0
}
const wagonArt=new Image(),horseArt=new Image();
function drawSupplyWagon(c,cart){
 const travel=cart.x-90;
 const scale=.24, ground=205, moving=cart.speed>0;
 const sway=moving?Math.sin(travel*.44)*2.4:0;
 c.save();
 const displayScale=.52;
 c.translate(cart.x,ground);c.scale(displayScale,displayScale);c.translate(-cart.x,-ground);
 c.save();
 const artX=cart.x-7;
 c.translate(artX,ground);
 if(horseArt.naturalWidth){
   const frame=moving?Math.floor(travel/3.8)%4:0;
   c.fillStyle='rgba(30,20,24,.20)';c.beginPath();c.ellipse(74,-1,21,2.4,0,0,2*Math.PI);c.fill();
   c.drawImage(horseArt,192*frame,0,192,160,44,-52,63,52);
 }
 c.fillStyle='rgba(30,20,24,.24)';
 c.beginPath();c.ellipse(-6,-1,45,3.2,0,0,Math.PI*2);c.fill();
 if(wagonArt.naturalWidth){
   c.scale(scale,scale);
   c.translate(-200,-277);
   c.drawImage(wagonArt,0,0,480,277,0,sway,480,277);
   // Each wheel turns by the actual distance travelled, including at 2x speed.
   for(const [i,axle] of [78,301].entries()){
     c.save();c.translate(axle,226+sway);c.rotate(travel/(49*scale*displayScale));
     c.drawImage(wagonArt,i*84,277,84,84,-42,-42,84,84);
     c.fillStyle='#ffd57f';c.fillRect(-3,-38,6,13);c.restore();
   }
   // Anchor the pennant to its pole. Motion increases towards the free end.
   for(let x=0;x<86;x+=6){
     const strip=Math.min(6,86-x);
     const flutter=Math.sin(g.elapsed*4-x*.04)*3*x/86;
     c.drawImage(wagonArt,168+x,277,strip,56,29+x,sway+flutter,strip,56);
   }
 }
 c.restore();
 c.save();
 if(horseArt.naturalWidth){
   // Near-side leather trace spans the shaft and the ring on the horse's collar.
   c.beginPath();c.moveTo(artX+39,ground-14);c.quadraticCurveTo(artX+66,ground-17,artX+85,ground-28);
   c.strokeStyle='#40251b';c.lineWidth=2.4;c.stroke();c.strokeStyle='#d3a361';c.lineWidth=.8;c.stroke();
 }
 c.fillStyle='#251a21';c.fillRect(artX-24,ground+3,48,4);
 c.fillStyle='#d4ae65';c.fillRect(artX-23,ground+4,46*Math.max(0,cart.hp/cart.max),2);
 c.restore();c.restore();
}

function drawSiegeRam(c,cart){
 const sheet=loadSprite('siege-ram.webp');
 if(!sheet.naturalWidth)return;
 const travel=cart.x-90, moving=cart.speed>0;
 const bob=moving?Math.sin(travel*.45)*.6:0;
 const swing=moving?Math.sin(travel*.22)*1.8:0;
 let thrust=swing;
 if(cart.windup>0){
   const p=1-cart.windup/ramWindup;
   thrust=p<.72?-10*Math.sin(p/.72*Math.PI/2):-10+24*((p-.72)/.28)**2;
 }else if(cart.x>=ramGateX&&cart.ramCd>0){
   thrust=14*Math.max(0,1-(ramRecovery-cart.ramCd)/.42);
 }
 c.save();c.translate(cart.x,205);
 c.fillStyle='#21191c55';c.beginPath();c.ellipse(0,-1,46,3,0,0,Math.PI*2);c.fill();
 for(const axle of [-30,30]){
   c.save();c.translate(axle,-8);c.rotate(travel/8);
   c.drawImage(sheet,0,128,68,68,-8,-8,16,16);c.restore();
 }
 c.translate(0,bob);
 c.drawImage(sheet,0,0,384,128,-48,-44,96,34);
 // Both slings follow the log from fixed anchors under the roof.
 for(const x of [-20,18]){
   c.beginPath();c.moveTo(x,-34);c.lineTo(x+thrust,-21);
   c.strokeStyle='#38262a';c.lineWidth=2.2;c.stroke();
   c.strokeStyle='#d7b77c';c.lineWidth=.8;c.stroke();
 }
 c.drawImage(sheet,68,131,316,55,-37+thrust,-29,84,15);
 const sinceImpact=ramRecovery-cart.ramCd;
 if(cart.x>=ramGateX&&sinceImpact>=0&&sinceImpact<.22){
   c.save();c.globalAlpha=1-sinceImpact/.22;c.strokeStyle='#ffdb81';c.lineWidth=1.8;
   for(let j=0;j<6;j++){
     const a=(j-2.5)*.63,dx=Math.cos(a),dy=Math.sin(a),len=4+sinceImpact*55;
     c.beginPath();c.moveTo(54+dx*len,-23+dy*len);c.lineTo(54+dx*(len+4),-23+dy*(len+4));c.stroke();
   }
   c.restore();
 }
 c.fillStyle='#251a21';c.fillRect(-24,3,48,4);
 c.fillStyle='#d4ae65';c.fillRect(-23,4,46*Math.max(0,cart.hp/cart.max),2);
 c.restore();
}

function stageDraw(c){
 if(g.cart&&stageType(g.wave)===4)drawSupplyWagon(c,g.cart);
 else if(g.cart&&stageType(g.wave)===8){drawRamField(c);drawSiegeRam(c,g.cart)}
 if(g.warning){let h=g.warning;c.fillStyle='rgba(242,85,64,.23)';c.fillRect(h.at-110,95,220,173);c.fillStyle='#ffe0a1';c.textAlign='center';c.fillText((h.altar?h.altar.name+' · ':'')+h.kind+' '+Math.ceil(h.time),h.at,92)}
 for(let bolt of g.bolts||[]){let t=1-bolt.life/.65;c.strokeStyle=t<.6?'#b7fdff':'#fff8ab';c.lineWidth=3;c.beginPath();for(let j=0;j<=10;j++){let f=j/10,x=bolt.x+(bolt.to-bolt.x)*f,y=bolt.y+(bolt.ty-bolt.y)*f+(j%2?8:-5)*Math.sin(Math.PI*f);if(j)c.lineTo(x,y);else c.moveTo(x,y)}c.stroke()}
}
