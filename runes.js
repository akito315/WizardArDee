const starters=freeBasics;
const baseSkills=[
 '前排守衛｜受到敵方普攻時減傷 15%。','近戰流血｜命中後 3 秒，每秒造成攻擊力 20% 傷害；再命中刷新時間。','衝鋒｜每次登場首次普攻造成 180% 傷害。','反擊｜受到敵方普攻時有 25% 機率完全格擋，反擊 130% 攻擊力。',
 '後排射擊｜每箭對單一目標造成普通傷害。','標槍壓制｜命中使敵人攻擊傷害降低 28%，持續 4 秒，再命中刷新。','十字弩｜每箭波及附近最多 4 個目標，造成 55% 傷害。','騎射｜每第三次命中追加 50% 傷害。',
 '治療｜每 3 秒回復附近血量比例最低一名友軍 160% 攻擊力嘅 HP。','暗咒｜命中令目標攻擊傷害降低 28%，持續 4 秒。','元素爆發｜命中波及附近最多 4 敵，各受 55% 傷害。','召喚｜每 10 秒召出一隻 45 HP、12 攻擊力嘅使魔，場上友軍達 70 時暫停召喚。',
 '拋石｜對建築造成 160% 傷害；命中波及附近最多 4 敵，各受 55% 傷害。','破城槌｜對建築造成 160% 傷害。','龍息｜命中波及附近最多 4 敵，各受 55% 傷害。','天翼支援｜每第五擊治療附近最多 3 名友軍各 8% 最大 HP，縮短 0.5 秒攻擊冷卻。'
];
const starNames=['列陣','校射','法術接力','破門手','護衛','接陣','踏陣','破陣','追標','齊射','藏箭','伏擊','蓄咒','雙詠','護符','轉生印','架炮','轟門','工兵','隨軍修繕','盾後齊射','魔刃接力','撞門先鋒','咒印追矢','烽火校炮','雷鑄融合'];
const starText=[...talentList.map(t=>t[2]),'每關一次，紅心前排代身後鄰近隊友承受一擊。','每關一次，前排紅心兵倒下，下一名紅心兵移到倒下位置並得 40 護盾。','每關首名騎兵首次接敵令目標停頓 0.8 秒。','每關首名騎兵擊中預備軍時，額外打出一次 180% 攻擊力衝鋒。','階磚命中會標記 3 秒；新射手優先攻擊射程內已標記敵人。','兩名不同射手先後於 3 秒內命中同一目標，追加 60% 傷害並清除標記。','用留過嘅階磚出兵，射手首次命中會穿透附近一敵，造成 75% 傷害。','用留過嘅階磚出兵，對守城預備軍首次命中追加一箭。','用留過嘅葵扇出兵，法師首次命中追加 50% 法術傷害。','用留過嘅葵扇出兵，法師首次出手後即時再攻。','每關首次召出法師，為一名生還先鋒加 80 護盾。','每關一次，首名獲符先鋒遇致命一擊後保留 1 HP。','梅花投石車接敵架炮時射程增加 30 距離。','梅花炮手連續三擊命中同一建築，第三擊追加 80% 傷害。','每拆一座敵塔，基地回復 80 HP。','拆塔時回復護送車 120 HP；無車時基地回復 100 HP。','每關一次，紅心兵承傷時身後一名階磚射手向攻擊者還射。','葵扇兵命中後，最前紅心兵下一擊附加 45% 劍氣傷害。','紅心兵在附近時，梅花兵首擊城門獲 80 護盾並追加 50% 傷害。','階磚命中標記 3 秒，法師擊中標記時對附近另一敵追加 65% 傷害。','階磚射中敵塔時標記 4 秒，梅花兵優先炮擊射程內該塔。','融合葵扇＋梅花材料時，落雷打斷結果位置附近敵人 1.2 秒。'];
const links=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
function requirements(i){if(i<4)return [];if(i>=20)return links[i-20];let s=(i-4)>>2;return [(i-4)%2?i-1:s]}
function starCost(i){return i>=20||(i>=4&&i%2===1)?2:1}
function readyRecipe(i,p){return recipeMaterials(i).every(k=>p.basics.includes(k))}
function recipeMaterials(i){const a=fusionEntry(i);return [a[2]*4+a[3],a[6]*4+a[4]]}
function basicKind(s,k){return !g.basics||g.practice||g.basics.includes(s*4+k)?k:0}
function learnt(i){return g.practice||g.recipes?.includes(i)}
function houseUnit(){const pool=g.practice?ADV.map((_,i)=>i):g.recipes||[],star=g.mods.has('house')?1+random(3):random(4);if(pool.length){const i=pool[random(pool.length)],a=ADV[i];return make(a[2],a[3],star,i)}const basic=g.basics||starters,id=basic[random(basic.length)];return make(id>>2,id%4,star)}
function statLine(id){const isAdv=id>=16,t=isAdv?ADV[id-16][7]:T[id>>2][id%4],mult=isAdv?2.1:1;
return '0★　HP '+ +(t[0]*mult).toFixed(1)+'　攻擊 '+ +(t[1]*mult).toFixed(1)+'\n攻擊間隔 '+(1/t[2]).toFixed(2)+' 秒　射程 '+(t[4]*1.12).toFixed(1)+'\n移速 '+(t[3]*1.5*.7).toFixed(1)+' 距離／戰鬥秒'}
const advancedFilters=['全部','空中','近攻','射手','魔法','攻城','回復'];
function advancedRoles(i){
 const materials=recipeMaterials(i),style=styles[i-12],tags=new Set();
 if(flying({adv:i}))tags.add('空中');
 if(ADV[i][7][4]<=80)tags.add('近攻');
 if(materials.some(k=>k>=4&&k<=7)&&ADV[i][7][4]>80)tags.add('射手');
 if(materials.some(k=>k>=8&&k<=11)||style===4)tags.add('魔法');
 if([4,5,10].includes(i)||style===3)tags.add('攻城');
 if([3,7].includes(i)||style===2||style===5)tags.add('回復');
 if(!tags.size)tags.add('近攻');
 return advancedFilters.filter(role=>tags.has(role));
}
function addUnlockedRoster(board){
 const panel=document.createElement('dialog');
 panel.id='unlockedRoster';panel.setAttribute('aria-labelledby','unlockedTitle');
 const trigger=button('已解鎖兵種',()=>{
   const saved=profile();
   const names=N.flat();
   const types=[
     {label:'基礎兵',ids:names.map((_,i)=>i).filter(i=>saved.basics.includes(i)),total:names.length},
     {label:'進階兵',ids:ADV.map((_,i)=>i).filter(i=>saved.recipes.includes(i)),total:ADV.length}
   ];
   panel.replaceChildren();
   const head=document.createElement('header'),title=document.createElement('h2');
   title.id='unlockedTitle';title.textContent='已解鎖兵種';
   head.append(title,button('收起',()=>panel.close()));
   const nav=document.createElement('div'),list=document.createElement('div');
   nav.className='ownedFilters';list.className='ownedUnits';
   function show(kind){
     const type=types[kind];list.replaceChildren();list.scrollTop=0;
     for(const [i,el] of Array.from(nav.children).entries())el.setAttribute('aria-pressed',String(i===kind));
     if(!type.ids.length){list.textContent='暫未解鎖'+type.label;return}
     for(const id of type.ids){
       const entry=button(kind?ADV[id][0]:names[id],()=>{
         panel.close();
         runeBoard(type.label,id,kind?-1:id>>2);
       });
       entry.prepend(portrait(kind?16+id:id));list.append(entry);
     }
   }
   types.forEach((type,i)=>nav.append(button(type.label+' '+type.ids.length+'/'+type.total,()=>show(i))));
   panel.append(head,nav,list);show(types[1].ids.length?1:0);panel.showModal();
 });
 trigger.id='unlockedEdge';trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls',panel.id);
 board.append(trigger,panel);
}
function runeBoard(tab='星盤',selected=0,suit=0,role='全部',trail=[]){
 const p=profile(),b=shell('軍團符文','Lv.'+p.level+'　'+p.xp+'/'+threshold(p.level)+' EXP　｜　'+p.ap+' AP　｜　常駐天賦 '+p.owned.length+' / '+starNames.length,titleScreen);
 b.className='runeLayout';addUnlockedRoster(b);const nav=document.createElement('div');nav.className='runeTabs';b.append(nav);
 function option(parent,label,pressed,onClick){
   const el=button(label,onClick);el.setAttribute('aria-pressed',String(pressed));parent.append(el);return el;
 }
 for(const name of ['星盤','基礎兵','進階兵']){
   option(nav,name,tab===name,()=>runeBoard(name,name==='進階兵'?-1:0,name==='進階兵'?-1:0));
 }
 if(tab!=='星盤'){
   const sub=document.createElement('div');sub.className='runeSubcategories';nav.append(sub);
   if(tab==='基礎兵'){
     ['紅心','階磚','葵扇','梅花'].forEach((name,i)=>{
       option(sub,S[i]+' '+name,i===suit,()=>runeBoard(tab,i*4,i)).classList.toggle('redSuit',i<2);
     });
   }else for(const name of advancedFilters)option(sub,name,role===name,()=>runeBoard(tab,-1,-1,name));
 }
 const pane=document.createElement('div'),card=document.createElement('div');pane.className='runeViewport';card.className='runeDetail';b.append(pane,card);
 const field=document.createElement('div');pane.append(field);
 function detail(i){selected=i;const q=profile();card.replaceChildren();let head=document.createElement('h2'),desc=document.createElement('p'),meta=document.createElement('p');
 let known,eligible,cost,action;
 if(tab==='星盤'){known=q.owned.includes(i);eligible=requirements(i).every(n=>q.owned.includes(n));cost=starCost(i);head.textContent=starNames[i];desc.textContent=starText[i];meta.textContent='前置　'+(requirements(i).map(n=>starNames[n]).join('＋')||'中央軍旗');
 action=now=>{
   if(now.owned.includes(i)||now.ap<cost||!requirements(i).every(n=>now.owned.includes(n)))return false;
   now.ap-=cost;now.owned.push(i);
 };
 }
 else {const basic=tab==='基礎兵',id=basic?i:i+16,arr=basic?q.basics:q.recipes;known=arr.includes(i);eligible=basic||readyRecipe(i,q);cost=basic?1:2;card.append(portrait(id));head.textContent=basic?N.flat()[i]:ADV[i][0];if(!basic){const tags=document.createElement('small');tags.className='roleTags';tags.textContent=advancedRoles(i).join(' · ');head.append(tags)}desc.textContent=(basic?baseSkills[i]:ADV[i][5])+'\n\n'+statLine(id);meta.textContent=basic?'永久加入該花色召兵池':recipeMaterials(i).map(k=>N.flat()[k]).join(' ＋ ')+' → '+ADV[i][0]+'（同星融合，繼承星數）';
 action=now=>{const arr=basic?now.basics:now.recipes;if(arr.includes(i)||now.ap<cost||(!basic&&!readyRecipe(i,now)))return false;arr.push(i);now.ap-=cost;}}
 async function save(){
   btn.disabled=true;
   const ok=await updateProfile(action);
   if(!card.isConnected)return;
   if(!ok){meta.textContent=saveWarning;btn.disabled=false;return}
   runeBoard(tab,i,suit,role,trail);
 }
 const unlocked=tab==='星盤'?'已生效 · 常駐被動':tab==='基礎兵'&&freeBasics.includes(i)?'初始開放':'已解鎖';
 const btn=button(known?unlocked:!eligible?'需要前置符文':'解鎖　'+cost+' AP',save);
 btn.disabled=known||!eligible||q.ap<cost;
 if(!known&&eligible&&q.ap<cost)meta.textContent+='　｜　尚欠 '+(cost-q.ap)+' AP，戰役結算升級可獲 AP。';
 if(tab==='星盤')head.prepend(runeIcon(i));
 card.append(head,desc,meta);
 const here=[tab,i,suit,role];
 if(!known&&!eligible){
   const talent=tab==='星盤';
   const missing=talent?requirements(i).filter(n=>!q.owned.includes(n)):recipeMaterials(i).filter(n=>!q.basics.includes(n));
   const targetName=n=>talent?starNames[n]:N.flat()[n];
   function visit(n){
     const targetSuit=talent?(n<4?n:(n-4)>>2):n>>2;
     runeBoard(talent?'星盤':'基礎兵',n,targetSuit,'全部',[...trail,here]);
   }
   const paths=document.createElement('div');paths.className='prerequisitePaths';
   const choices=()=>paths.replaceChildren(...missing.map(n=>button('前往 '+targetName(n),()=>visit(n))));
   const jump=button(missing.length===1?'前置符文 · '+targetName(missing[0])+' ›':'查看前置符文（欠 '+missing.length+' 項）',missing.length===1?()=>visit(missing[0]):choices);
   card.append(jump,paths);
 }else card.append(btn);
 if(trail.length){
   const [priorTab,priorId,priorSuit,priorRole]=trail[trail.length-1];
   const label=priorTab==='星盤'?starNames[priorId]:ADV[priorId][0];
   card.append(button('‹ 返回 '+label,()=>runeBoard(priorTab,priorId,priorSuit,priorRole,trail.slice(0,-1))));
 }
 field.querySelectorAll('button').forEach(el=>el.classList.toggle('equipped',+el.value===i))}
 if(tab==='星盤'){
 field.className='skyMap';let drag=null;pane.onpointerdown=e=>{if(e.pointerType==='mouse'&&e.target.tagName!=='BUTTON'){drag=[e.clientX,e.clientY,pane.scrollLeft,pane.scrollTop];pane.setPointerCapture(e.pointerId)}};pane.onpointermove=e=>{if(drag){pane.scrollLeft=drag[2]+drag[0]-e.clientX;pane.scrollTop=drag[3]+drag[1]-e.clientY}};pane.onpointerup=pane.onpointercancel=()=>{drag=null};const centre=[340,250],coords=[],dirs=[[0,-1],[1,0],[0,1],[-1,0]];
 dirs.forEach(([x,y],s)=>{coords[s]=[340+x*95,250+y*65];for(let k=0;k<4;k++){let len=k%2?196:130,off=k<2?-52:52;coords[4+4*s+k]=[340+x*len+y*off,250+y*len+x*off]}});
 const portals=[[450,152],[340,98],[230,152],[450,350],[427,289],[230,350]];coords.push(...portals);
 coords.forEach(point=>{point[0]*=2;point[1]*=2});centre[0]*=2;centre[1]*=2;
 const canvas=document.createElement('canvas');canvas.width=1360;canvas.height=1000;field.append(canvas);let c=canvas.getContext('2d');
 coords.forEach(([x,y],i)=>{for(let parent of requirements(i).length?requirements(i):[-1]){let [a,b]=parent<0?centre:coords[parent];c.strokeStyle=p.owned.includes(i)?'#f5c879':'#4c6986';c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke()}});
 const core=document.createElement('b');core.textContent='博弈思維';core.className='mapCore';field.append(core);
 coords.forEach(([x,y],i)=>{let n=button(starNames[i],()=>detail(i));n.prepend(runeIcon(i));n.title=starText[i];n.setAttribute('aria-label',starNames[i]);n.value=i;n.style.left=x+'px';n.style.top=y+'px';if(p.owned.includes(i))n.className='lit';field.append(n)});
 requestAnimationFrame(()=>{pane.scrollLeft=coords[selected][0]-pane.clientWidth/2;pane.scrollTop=coords[selected][1]-pane.clientHeight/2})
 }else{
 field.className='runeList';const basic=tab==='基礎兵';const ids=basic?[0,1,2,3].map(k=>suit*4+k):ADV.map((a,i)=>(suit===-1||recipeMaterials(i).some(id=>(id>>2)===suit))&&(role==='全部'||advancedRoles(i).includes(role))?i:-1).filter(i=>i>=0);
 if(!basic){
   const canBuy=i=>!p.recipes.includes(i)&&readyRecipe(i,p);
   ids.sort((a,b)=>Number(canBuy(b))-Number(canBuy(a))||a-b);
   b.previousElementSibling.textContent='已學 '+p.recipes.length+' / '+ADV.length+'　｜　顯示 '+ids.length+' 款　｜　'+p.ap+' AP';
 }
 if(!ids.length){field.textContent='呢個花色暫時冇'+role+'進階兵';card.hidden=true;return}
 if(!ids.includes(selected))selected=ids[0];ids.forEach(i=>{
   const known=(basic?p.basics:p.recipes).includes(i);
   const n=button(basic?N.flat()[i]:ADV[i][0],()=>detail(i));
   const status=document.createElement('small');
   status.textContent=basic&&freeBasics.includes(i)?'初始開放':known?'已解鎖':basic?'1 AP':readyRecipe(i,p)?'2 AP':'欠前置';
   n.prepend(portrait(basic?i:i+16));n.append(status);n.value=i;field.append(n);
 })}
 detail(selected);
 if(tab!=='星盤')field.querySelector('.equipped')?.scrollIntoView({block:'nearest'});
 if(saveWarning||patchGrantNotice)b.previousElementSibling.textContent+='　｜　'+(saveWarning||'已補發 12 AP');
}
const moraleCost={'單張':1,'對子':2,'三條':3,'順子':4,'同花':5,'俘虜':6,'四條':7,'同花順':8};
const hasStar=i=>!!g.talents?.includes(i);
function onDeploy(made,cards){for(const u of made){if(!u)continue;
 if(u.s===0&&g.relief){leaveGate(u,g.relief.lane);u.rallyX=g.relief.x;u.shield=(u.shield||0)+40;g.relief=null}
 if(u.s===0&&u.k===2&&!g.usedTalents.has('ride')){u.firstRider=true;g.usedTalents.add('ride')}
 const kept=cards.some(c=>c.s===u.s&&g.returning?.has(c.id));
 if(kept&&u.s===1){u.pierce=hasStar(10);u.ambush=hasStar(11)}
 if(kept&&u.s===2){u.stored=hasStar(12);if(hasStar(13))u.echo=true}
 if(u.s===2&&!g.usedTalents.has('sigil')){const v=g.units.find(v=>v.vanguard&&v.hp>0);if(v&&(hasStar(14)||hasStar(15))){g.usedTalents.add('sigil');if(hasStar(14))v.shield=(v.shield||0)+80;if(hasStar(15))v.revive=true}}
}}
function preStrike(u,v,n){
 if(u.firstRider&&hasStar(6)&&!u.hit&&!v.structure)v.freeze=.8;
 if(u.firstRider&&hasStar(7)&&v.reserve&&!u.recharged){n+=u.atk*1.8;u.recharged=true}
 if(u.s===1&&(hasStar(8)||hasStar(9)||hasStar(23))){if(hasStar(9)&&v.markUntil>g.elapsed&&v.archer!==u.id){n+=u.atk*.6;v.markUntil=0}else v.markUntil=g.elapsed+3;v.archer=u.id}
 if(u.s===1&&v.structure==='tower'&&hasStar(24))v.beacon=g.elapsed+4;
 if(u.pierce){const other=g.enemies.find(e=>e!==v&&e.hp>0&&withinAirReach(u,e)&&Math.abs(e.x-v.x)<100);if(other)harm(other,u.atk*.75,u);u.pierce=false}
 if(u.ambush&&v.reserve){n+=u.atk;u.ambush=false}
 if(u.stored){n+=u.atk*.5;u.stored=false}
 if(u.s===3&&hasStar(17)&&v.structure){u.cannonHits=u.lastBuilding===v?(u.cannonHits||0)+1:1;u.lastBuilding=v;if(u.cannonHits%3===0)n+=u.atk*.8}
 if(u.s===2&&hasStar(21)){const front=g.units.filter(x=>x.s===0&&x.hp>0).sort((a,b)=>b.x-a.x)[0];if(front)front.magicBlade=true}
 if(u.magicBlade){n+=u.atk*.45;u.magicBlade=false}
 if(hasStar(22)&&u.s===3&&!u.atGate&&v.structure==='castle'&&g.units.some(x=>x.s===0&&Math.abs(x.x-u.x)<95)){u.atGate=true;u.shield=(u.shield||0)+80;n*=1.5}
 if(hasStar(23)&&u.s===2&&v.markUntil>g.elapsed){const other=g.enemies.find(x=>x!==v&&x.hp>0&&withinAirReach(u,x)&&Math.abs(x.x-v.x)<100);if(other)harm(other,u.atk*.65,u)}
 return n
}
function damageGuard(v,n,attacker){
 if(v.s!==undefined&&attacker?.t!==undefined){
 if(hasStar(4)&&!g.usedTalents.has('guard')){const guard=g.units.find(u=>u!==v&&u.s===0&&u.hp>0&&withinAirReach(attacker,u)&&u.x>=v.x&&u.x-v.x<65);if(guard){g.usedTalents.add('guard');harm(guard,n,attacker);return 0}}
 if(hasStar(20)&&v.s===0&&!g.usedTalents.has('volley')){const archer=g.units.find(u=>u.s===1&&u.hp>0&&withinAirReach(u,attacker)&&u.x<=v.x&&Math.abs(u.x-attacker.x)<=u.range);if(archer){g.usedTalents.add('volley');harm(attacker,archer.atk,archer)}}
 }return n
}

function runeIcon(i){
 const icons=['⚑','➶','✧','⚒','⛨','⚕','♞','⚔','◎','➷','➳','✥','☾','✶','⬡','☀','⚙','⚒','⚜','✚','➴','✷','♘','✵','⌖','ϟ'];
 const badge=document.createElement('i');badge.className='runeIcon';badge.textContent=icons[i];
 const suit=i<4?i:i<20?(i-4)>>2:links[i-20][0];badge.style.setProperty('--sigil',['#ec887d','#efc778','#c4a6f3','#90d1b3'][suit]);return badge;
}
