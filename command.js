const talentList=[
 ['紅心','列陣','首名新出場嘅紅心近戰兵獲得 60 點護盾。'],
 ['階磚','校射','射手首次命中會標記目標 3 秒，方便追蹤集火。'],
 ['葵扇','法術接力','連續以葵扇領牌，新召法師首次出手後即時再攻一次。'],
 ['梅花','破門手','首名新出場嘅攻城兵首次攻擊建築，額外造成 80% 傷害。']
];
const profileKey='dee-legion-v31';
const freeBasics = [0,1,2,4,5,6,8,9,10,12,13,14];
const profileBackupKey=profileKey+'-backup';
let patchGrantNotice=false;
let saveWarning='';
function freshProfile(){
  return {basics:[...freeBasics],recipes:[],discoveries:[],level:1,xp:0,ap:0,owned:[],paid:{},hint:false,sound:true,speed:1,interval:6,freeBasicsVersion:1,chapter1Cleared:false};
}
function readStoredProfile(){
  const records=[profileKey,profileBackupKey].map(key=>localStorage.getItem(key));
  if(records.every(raw=>raw===null))return freshProfile();
  const valid=[];
  for(const raw of records){
    if(!raw)continue;
    try{
      const p=JSON.parse(raw);
      if(!p||!Number.isSafeInteger(p.ap)||p.ap<0)continue;
      if(['basics','recipes','owned','discoveries'].some(k=>p[k]!==undefined&&!Array.isArray(p[k])))continue;
      valid.push(p);
    }catch{}
  }
  if(!valid.length)throw new Error('Unreadable legion save');
  valid.sort((a,b)=>(b.revision||0)-(a.revision||0));
  const saved=valid[0],p={...freshProfile(),...saved};
  if(!saved.freeBasicsVersion){
    const owned=new Set(saved.basics||[]);
    for(const id of freeBasics)if(id%4!==0&&owned.has(id))p.ap++;
    p.basics=[...new Set([...freeBasics,...owned])];
  }
  // Unlocks only grow. Preserve purchases present in either verified profile copy.
  for(const record of valid.slice(1)){
    if(record.chapter2Cleared===true)p.chapter2Cleared=true;
    if(record.chapter1Cleared===true)p.chapter1Cleared=true;
    p.discoveries=[...new Set([...p.discoveries,...(record.discoveries||[])])];
    p.recipes=[...new Set([...p.recipes,...(record.recipes||[])])];
    p.basics=[...new Set([...p.basics,...(record.basics||[])])];
  }
  return p;
}
function profile(){
  try{return readStoredProfile()}catch{saveWarning='未能讀取存檔';return freshProfile()}
}
// Run the entire read / modify / write sequence under the same origin-wide lock.
async function updateProfile(change){
  function commit(){
    const p=readStoredProfile();
    const grant=!p.patch3411Granted;
    if(grant){p.ap+=12;p.patch3411Granted=true}
    const changed=change(p);
    if(!grant && changed===false)return true;
    p.revision=(p.revision||0)+1;
    const bytes=JSON.stringify(p);
    localStorage.setItem(profileKey,bytes);
    if(localStorage.getItem(profileKey)!==bytes)throw new Error('Unverified save');
    try{localStorage.setItem(profileBackupKey,bytes)}catch{}
    if(grant)patchGrantNotice=true;
    saveWarning='';
    return true;
  }
  try{return navigator.locks?await navigator.locks.request(profileKey,commit):commit()}
  catch{saveWarning='自動儲存失敗，請確認瀏覽器允許此網站儲存資料再試';return false}
}
function threshold(l){return 100+40*(l-1)}
async function settle(){
  if(g.practice)return '練習戰 · 不計軍團經驗';
  const {runId,earned}=g;
  const chapterKey=g.wave===40?'chapter2Cleared':'chapter1Cleared';
  const cleared=(g.wave===20&&g.endReason===chapterVictory)||(g.wave===40&&g.endReason===secondVictory);
  let message='本局已結算';
  const ok=await updateProfile(p=>{
    const unlock=cleared&&!p[chapterKey];
    if(unlock)p[chapterKey]=true;
    if(p.paid[runId])return unlock;
    const before=p.level;p.xp+=earned;
    while(p.xp>=threshold(p.level)){p.xp-=threshold(p.level);p.level++;p.ap++}
    p.paid[runId]=true;
    message='戰績 +'+earned+' EXP　｜　軍團 Lv.'+before+(p.level>before?' → '+p.level+'　+'+(p.level-before)+' AP':'');
  });
  return ok?message:saveWarning;
}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}
function shell(title,subtitle='',back=null){const screen=$('screen');screen.hidden=false;screen.className='panelScreen';screen.scrollTop=0;screen.replaceChildren();const head=document.createElement('div');head.className='screenHead';const h=document.createElement('h1');h.textContent=title;head.append(h);if(back)head.append(button('返回',back));screen.append(head);if(subtitle){const p=document.createElement('p');p.textContent=subtitle;screen.append(p)}const body=document.createElement('div');body.className='panelBody';screen.append(body);return body}
let selectedMode=0;
function titleScreen(){g.mode='title';const p=profile(),b=shell('少女唔鋤鋤大DEE');$('screen').className='arcade';
 const heading=$('screen').querySelector('h1');
 const logo=new Image(1440,617);
 logo.className='titleLogo';
 logo.src='art/title-gold.webp';
 logo.alt=heading.textContent;
 heading.replaceChildren(logo);
 const actions=[()=>runSaves.campaign(),()=>runeBoard(),()=>gallery(titleScreen)];
 b.id='modeDeck';b.setAttribute('aria-label','主選單');
 const cards=['出陣','軍團符文','武將圖鑑'].map((name,i)=>{
   const entry=button(name,()=>{if(i===selectedMode)actions[i]();else select(i)}),meta=document.createElement('small');
   entry.className='modeCard';entry.style.setProperty('--art','url(menu'+i+'.webp)');
   meta.textContent=['第一章 · 20 關',saveWarning||('Lv.'+p.level+'　'+p.ap+' AP'),(136+p.discoveries.length)+' 位女將'][i];
   entry.append(meta);b.append(entry);if(i===0){if(p.chapter1Cleared)meta.textContent='第二章 · 戰役選擇';else runSaves.label(meta,false)}
   return entry;
 });
 function select(index){
   selectedMode=(index+cards.length)%cards.length;
   cards.forEach((card,i)=>{
     const offset=(i-selectedMode+cards.length)%cards.length;
     card.dataset.place=['front','right','left'][offset];
     card.tabIndex=offset===0?0:-1;
     card.setAttribute('aria-current',String(offset===0));
   });
 }
 for(const [step,name] of [[-1,'上一個選項'],[1,'下一個選項']]){
   const arrow=button('',()=>select(selectedMode+step));arrow.className='modeArrow';
   arrow.dataset.side=step===1?'right':'left';arrow.setAttribute('aria-label',name);b.append(arrow);
 }
 select(selectedMode);
 b.onkeydown=e=>{
   const step={ArrowLeft:-1,ArrowRight:1}[e.key];
   if(step){e.preventDefault();select(selectedMode+step);cards[selectedMode].focus()}
 };
 let start=null,skipClick=false;
 b.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   skipClick=false;start={id:e.pointerId,x:e.clientX,y:e.clientY};
 };
 b.onpointermove=e=>{
   if(start?.id===e.pointerId&&Math.abs(e.clientX-start.x)>12)b.setPointerCapture(e.pointerId);
 };
 b.onpointercancel=()=>{start=null};
 b.onpointerup=e=>{
   if(start?.id!==e.pointerId)return;
   const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;
   if(Math.abs(dx)>=35&&Math.abs(dx)>Math.abs(dy)){skipClick=true;select(selectedMode+(dx<0?1:-1))}
 };
 b.addEventListener('click',e=>{if(skipClick&&e.detail){skipClick=false;e.stopPropagation();e.preventDefault()}},true);
 $('screen').querySelector('.screenHead').append(button('⚙ 設定',settings))}
function prepareFusionPractice(){
  if(!g.practice||g.practiceKitGranted)return;
  const stock=fusionStock();
  for(const {base} of secretUnits){
    for(let count=stock[base][3].length;count<2;count++)make(base>>2,base%4,3);
  }
  if(g.wave===1 && g.elapsed===0 && !g.enemies.length){
    // Give both ground routes a durable opponent so the first ranged volley
    // leaves time for the sword, healing seal and third dragon breath to play.
    for(const [lane,x] of [[0,395],[0,438],[1,411]]){
      const guard=enemy(1,true);
      Object.assign(guard,{name:'重甲陪練兵',x,lane,spd:6,hp:7200,max:7200,elite:false});
      g.enemies.push(guard);
    }
  }
  g.practiceKitGranted=true;
  g.mode='pause';
  log('四組 3★ 材料已齊。按「融合」組兵，再按「繼續」開戰。');
}
function launch(practice,wave=1){reset();const p=profile();g.wave=wave;g.practice=practice;g.basics=p.basics;g.recipes=p.recipes;g.runId=crypto.randomUUID();g.talents=p.owned.slice();g.interval=practice?1.5:2;g.charge=5;g.speed=p.speed;$('speed').textContent=g.speed+'×';$('hint').hidden=!p.hint;beginWave();$('screen').hidden=true;ui()}
const castCredits = [
  "Piper Plus:つくよみちゃん（CV.夢前黎）",
  "VOICEVOX Nemo 女声1（亜咲比 凛）",
  "VOICEVOX Nemo 女声2（透川ナナ）",
  "VOICEVOX Nemo 女声3（ゆう）",
  "VOICEVOX Nemo 女声4（ぬっぴぃ）",
  "VOICEVOX Nemo 女声5（たけだまり）",
  "VOICEVOX Nemo 女声6（藤田昌代）",
  "VOICEVOX:四国めたん（田中小雪）",
  "VOICEVOX:ずんだもん（伊藤ゆいな）",
  "VOICEVOX:九州そら（西田望見）"
];
function settings(){const p=profile(),b=shell('設定','',titleScreen);function opt(label,key,val){b.append(button(label,async()=>{if(await updateProfile(now=>{now[key]=val}))settings();else b.append(document.createTextNode(saveWarning))}))}opt('遊戲聲音　'+(p.sound?'開':'關'),'sound',!p.sound);opt('找牌型輔助　'+(p.hint?'開':'關'),'hint',!p.hint);opt('起始戰速　'+p.speed+'×','speed',3-p.speed);const practice=button('融合練習',()=>runSaves.enter(true));b.append(practice);runSaves.label(practice,true);b.append(button('日語配音名單',voiceCredits))}
function voiceCredits(){
  const b=shell('日語配音名單','141 個角色 · 10 個聲源',settings);
  for(const credit of castCredits){
    const line=document.createElement('div');line.textContent=credit;b.append(line);
  }
  const original=document.createElement('small');
  original.textContent='早期日語語音素材　音枝優日、藤堂れんげ、IC、瀬戸ちとせ、アズミ（効果音ラボ）';
  b.append(original);
}
function portrait(id){const tile=motionGallery(id);tile.classList.add('still','portrait');return tile}
function gallery(back,chosenId=0){const b=shell('武將圖鑑','16 基礎　／　120 進階　／　5 敵將',()=>{soundStage.clear();back()});b.className='gallery';const view=document.createElement('div'),list=document.createElement('div');list.className='galleryList';b.append(view,list);function select(i){view.replaceChildren();view.append(motionGallery(i));const name=document.createElement('h2');name.textContent=galleryNames[i];view.append(name);
 const secret=secretUnits[i-16-firstSecretRecipe],voiceId=secret?.base??i;
 const calls=document.createElement('div');calls.className='galleryCalls';view.append(calls);
 for(const [cue,label] of [[voiceId,'出陣'],[soundStage.combatCue(voiceId,false),'迎敵'],[soundStage.combatCue(voiceId,true),'負傷反擊']]){
   calls.append(button('▶ '+label+'　'+soundStage.intro(cue).line,()=>soundStage.audition(cue)));
 }
 const credit=document.createElement('small');credit.textContent='合成音声　'+castCredits[voiceCues[voiceId].speaker];view.append(credit);
const d=document.createElement('p');d.textContent=secret?'隱藏融合 · 3★　'+secret.skill:i>=136?'敵方部隊':i<16?'融合路線 · '+ADV.filter(a=>a[2]*4+a[3]===i||a[6]*4+a[4]===i).map(a=>a[0]).join('、'):ADV[i-16][5];view.append(d)};const galleryNames=[...N.flat(),...ADV.map(a=>a[0]),'狼女斥候','牛魔戰姬','赤羽鷹女','蛇槍妖姬','魔翼女皇'];
 const discovered=new Set([...profile().discoveries,...(g.discoveries||[])]);
 const section=document.createElement('h3');
 section.className='galleryHeading';
 const count=secretUnits.filter((_,i)=>discovered.has(firstSecretRecipe+i)).length;
 section.textContent='隱藏武將　'+count+'／'+secretUnits.length;
 list.append(section);
 function addEntry(name,id){
   const item=button(name,()=>{select(id);soundStage.audition(secretUnits[id-16-firstSecretRecipe]?.base??id)});
   const thumb=motionGallery(id);thumb.classList.add('still');item.prepend(thumb);list.append(item);
 }
 function lockedPortrait(id){
   const tile=document.createElement('span');tile.className='lockedPortrait';
   tile.style.setProperty('--secret-sheet','url("'+unitSheets[id].src+'")');
   tile.setAttribute('aria-hidden','true');
   const mark=document.createElement('b');mark.textContent='？';
   const lock=document.createElement('i');lock.className='galleryLock';tile.append(mark,lock);
   return tile;
 }
 function showLocked(id){
   view.replaceChildren(lockedPortrait(id));
   const name=document.createElement('h2');name.textContent='未解鎖';
   const info=document.createElement('p');info.textContent='首次成功融合呢位武將後解鎖。';
   view.append(name,info);
 }
 const standardCount=galleryNames.length;
 secretUnits.forEach((unit,i)=>{
   const recipe=firstSecretRecipe+i,id=16+recipe;
   if(discovered.has(recipe)){
     galleryNames[id]=unit.name;
     addEntry(unit.name,id);
   }else{
     const slot=button('',()=>showLocked(id));slot.className='lockedSlot';
     slot.append(lockedPortrait(id));
     slot.setAttribute('aria-label','隱藏武將 '+(i+1)+'，成功融合後解鎖');list.append(slot);
   }
 });
 const hint=document.createElement('small');hint.className='galleryHeading';
 hint.textContent='每位武將首次融合成功後解鎖';list.append(hint);
 galleryNames.slice(0,standardCount).forEach(addEntry);
 if(chosenId>=standardCount&&chosenId<standardCount+secretUnits.length&&!galleryNames[chosenId])showLocked(chosenId);
 else select(galleryNames[chosenId]?chosenId:0);
}
function chooseVanguard(){legionSquads.clear();g.mode='vanguard';const all=g.units.filter(u=>u.hp>0&&!u.familiar).sort((a,b)=>b.star-a.star||Number(b.adv>=0)-Number(a.adv>=0)||a.id-b.id),selected=new Set(g.vanguardIds?all.filter(u=>g.vanguardIds.includes(u.id)):all.length<=3?all:[]),b=shell('戰勝 · 挑選先鋒',stages[g.wave-1][0]+'　｜　最多帶三名生還者進入下一關');const next=button('',()=>{g.units=[...selected];delete g.vanguardIds;$('screen').hidden=true;g.wave++;beginWave()});b.append(next);const grid=document.createElement('div');grid.className='picks';b.append(grid);function refresh(){g.vanguardIds=[...selected].map(u=>u.id);runSaves.save(true);next.textContent='進軍第 '+(g.wave+1)+' 關　'+selected.size+'/3';[...grid.children].forEach((btn,i)=>{btn.classList.toggle('equipped',selected.has(all[i]));btn.disabled=selected.size===3&&!selected.has(all[i])})}all.forEach(u=>{let item=button(u.name+' '+u.star+'★　HP '+Math.ceil(u.hp),()=>{if(selected.has(u))selected.delete(u);else if(selected.size<3)selected.add(u);refresh()});item.prepend(portrait(rosterId(u)));grid.append(item)});refresh()}
async function results(reason){g.mode='end';g.endReason=reason;await runSaves.save(true);const msg=await settle();if(msg!==saveWarning)await runSaves.finish().catch(()=>{});const b=shell(reason,'第 '+g.wave+' 關 · '+stages[g.wave-1][0]+'　｜　擊殺 '+g.kills+'　｜　'+msg);b.append(button('返回主畫面',titleScreen),button(profile().chapter1Cleared?'選擇章節':'再開戰役',()=>runSaves.campaign()))}
function flying(u){return u.t===2||u.t===4||u.familiar||[5,6,11,15,21,27,31].includes(u.adv)||(u.adv>=32&&recipeMaterials(u.adv).some(n=>n>=14))||(u.adv===-1&&u.s===3&&u.k>=2)}
function bodyY(u){return u.leavingGate?gateBodyY(u):flying(u)?92:u.lane===1?244:174}
