const stages=[
 ['烽火城門','拆塔破城'],['赤羽箭谷','避開齊射，攻陷關城'],['碎角堡','擊退牛魔守將，攻陷石堡'],
 ['月蝕渡口','護送糧車到達對岸'],['雙營爭鋒','用軍旗揀路，拆除兩營'],['蛇后祭壇','摧毀發光祭壇，打斷毒霧'],
 ['逆火孤城','守住基地，擊退三輪攻勢'],['黑鐵破門','護衛攻城槌撞破城門'],['魔翼王座','拆翼塔、攻城，引魔后落地']
];
function setupStage(){
 const w=g.wave, scale=1+.14*(w-1);
 Object.assign(g,{mode:'battle',elapsed:0,enemies:[],spawn:[],structures:[],fallen:[],shots:[],fx:[],bolts:[],spellImpact:null,reserve:'ready',reserveClock:0,route:null,cart:null,boss:null,pulse:8,warning:null,warningCount:0,barrackReward:false,pendingReward:false,reinforce:7});
 function add(type,name,x,hp,lane=-1){const t=structure(name,x,hp*scale,type==='tower'?17*scale:0,165,type);t.lane=lane;g.structures.push(t);return t}
 if(![4,7].includes(w))add('castle',w===9?'魔翼王座':'敵方主城',916,950);
 if([1,2,3,8,9].includes(w))add('tower',w===9?'西翼塔':'前線箭塔',685,440);
 if(w===9)add('tower','東翼塔',793,530);
 if(w===5){add('barracks','上路牛魔營',688,650,0);add('barracks','下路赤羽營',809,650,1)}
 if(w===6){add('altar','西祭壇',665,430,0);add('altar','東祭壇',790,540,1)}
 if(w===6){let priest=enemy(3);priest.name='祭壇蛇后';priest.x=807;priest.hp=priest.max*=3;g.enemies.push(priest)}
 if(w===4||w===8){g.cart=structure(w===4?'糧車':'攻城槌',90,w===4?700:1200,0,0,'cart');g.cart.ramCd=0}
 if(w===3||w===4){
   if(!wagonArt.src)wagonArt.src='art/grain-wagon.webp';
   if(!horseArt.src)horseArt.src='art/draft-horse.webp';
 }
 if(g.cart)g.cart.speed=0;
 const waves=w===7?3:2;
 for(let band=0;band<waves;band++)for(let i=0;i<6+w;i++)g.spawn.push({time:2+band*(w===7?24:13)+i*.72,type:(i+band)%((w<3)?3:4)});
 g.units.forEach((u,i)=>{u.x=85+Math.min(100,i*7);u.lane=flying(u)?2:u.lane===1?1:0;u.route=u.lane});g.base.hp=g.hp;
 renderFlags();$('overlay').hidden=true;
 log(stages[w-1].join(' · '));ui()
}
function callReserve(castle){
 if(g.reserve!=='ready')return;
 g.reserve='warning';g.reserveClock=2;pop(castle.x-50,1,'擂鼓！守城預備軍','#ffdb6b',2);log('城樓舉旗！預備軍即將出門');
 try{const ac=window.battleAudio;if(profile().sound&&ac&&ac.state==='running')for(let i=0;i<3;i++){let o=ac.createOscillator(),gain=ac.createGain(),at=ac.currentTime+i*.27;o.frequency.setValueAtTime(106,at);o.frequency.exponentialRampToValueAtTime(40,at+.16);gain.gain.setValueAtTime(.12,at);gain.gain.exponentialRampToValueAtTime(.001,at+.19);o.connect(gain);gain.connect(ac.destination);o.start(at);o.stop(at+.2)}}catch{}
}
function releaseReserve(){
 g.reserve='deployed';const w=g.wave,types=w===1?[0,0,0]:w===3?[1,1,1,1]:w===9?[1,2,3,4]:[1,0,2,0];
 types.forEach((type,i)=>{let u=enemy(type);u.x=896-i*4;u.reserve=true;if((w===3&&i===3)||type===4){u.name=w===3?'碎角守將':'魔翼女皇';u.hp=u.max*=w===3?4:1.15;g.boss=u;soundStage.enemyCue(u.t)}g.enemies.push(u)});
 log('城門開啟 · '+types.length+' 名守軍出擊')
}
function stageTick(dt){
 if(g.spellImpact&&(g.spellImpact.life-=dt)<=0)g.spellImpact=null;
 if(g.reserve==='warning'&&(g.reserveClock-=dt)<=0)releaseReserve();
 if(g.wave===5){g.reinforce-=dt;if(g.reinforce<=0){g.reinforce=7;for(let t of g.structures.filter(t=>t.structure==='barracks'&&t.hp>0)){let u=enemy(t.lane===0?1:0);u.x=t.x;u.lane=t.lane;g.enemies.push(u)}}}
 if(g.wave===7){const band=Math.min(3,1+Math.floor(g.elapsed/24));if(g.band!==band){g.band=band;pop(720,1,'第 '+band+' 輪攻勢','#ffdd9b',2)}}
 const cart=g.cart;
 if(cart&&cart.hp>0){
 const escorted=g.units.some(u=>u.hp>0&&Math.abs(u.x-cart.x)<150);
 if(g.wave===4){
   cart.speed=escorted?Math.min(12.5,cart.speed+6.25*dt):0;
   cart.x=Math.min(900,cart.x+cart.speed*dt);
 }else advanceRam(cart,escorted,dt);
 }
 let hazard=g.wave===2?'箭雨':g.wave===6?'毒霧':g.boss?.hp>0?(g.wave===3?'衝鋒':'翼掃'):null;
 if(g.warning?.altar&&g.warning.altar.hp<=0){pop(g.warning.at,0,'咒印破除','#d5ffa1',.8);g.warning=null;}
 if(hazard&&!g.warning&&(g.pulse-=dt)<=0){
 let altars=g.structures.filter(v=>v.structure==='altar'&&v.hp>0);
 if(hazard==='毒霧'&&!altars.length)return;
 let front=g.units.reduce((x,u)=>Math.max(x,u.x),120);
 soundStage.enemyCue(({箭雨:2,毒霧:3,衝鋒:1,翼掃:4})[hazard]);
 g.warning={kind:hazard,time:2,at:g.boss?g.boss.x-60:front,altar:altars[g.warningCount++%Math.max(1,altars.length)]};g.pulse=8
 }
 if(g.warning&&(g.warning.time-=dt)<=0){let h=g.warning;g.warning=null;
 if(!h.altar||h.altar.hp>0){g.spellImpact={...h,life:.65};soundStage.tone(h.kind==='毒霧'?660:160,45,.45,.09);let targets=g.units.filter(u=>Math.abs(u.x-h.at)<110&&(h.kind!=='翼掃'||withinAirReach(g.boss,u)));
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
function ramObjective(cart){
 if(cart.x<ramGateX)return g.units.some(u=>u.hp>0&&Math.abs(u.x-cart.x)<150)?'護送攻城槌':'派兵靠近攻城槌';
 if(g.structures.some(t=>t.structure==='tower'&&t.hp>0))return '拆除箭塔，再撞城門';
 return g.structures.some(t=>t.structure==='castle'&&t.hp>0)?'攻城槌撞門中':'擊退城門守軍';
}
function stageWon(){if(g.wave===4)return g.cart.x>=899&&g.cart.hp>0;
 if(g.wave===7)return !g.spawn.length&&!g.enemies.length;
 return g.reserve==='deployed'&&!g.enemies.some(u=>u.reserve&&u.hp>0)&&g.structures.find(t=>t.structure==='castle')?.hp<=0
}
const wagonArt=new Image(),horseArt=new Image();
function drawSupplyWagon(c,cart){
 const travel=cart.x-90;
 const scale=.24, ground=205, moving=cart.speed>0;
 const sway=moving?Math.sin(travel*.44)*2.4:0;
 c.save();
 const artX=cart.x-42;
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
     c.save();c.translate(axle,226+sway);c.rotate(travel/(49*scale));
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
 c.restore();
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
 if(g.cart&&g.wave===4)drawSupplyWagon(c,g.cart);
 else if(g.cart&&g.wave===8)drawSiegeRam(c,g.cart);
 if(g.warning){let h=g.warning;c.fillStyle='rgba(242,85,64,.23)';c.fillRect(h.at-110,95,220,173);c.fillStyle='#ffe0a1';c.textAlign='center';c.fillText((h.altar?h.altar.name+' · ':'')+h.kind+' '+Math.ceil(h.time),h.at,92)}
 for(let bolt of g.bolts||[]){let t=1-bolt.life/.65;c.strokeStyle=t<.6?'#b7fdff':'#fff8ab';c.lineWidth=3;c.beginPath();for(let j=0;j<=10;j++){let f=j/10,x=bolt.x+(bolt.to-bolt.x)*f,y=bolt.y+(bolt.ty-bolt.y)*f+(j%2?8:-5)*Math.sin(Math.PI*f);if(j)c.lineTo(x,y);else c.moveTo(x,y)}c.stroke()}
}
