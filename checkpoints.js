// The database version describes the save format, independently of game releases.
// IndexedDB's structured clone keeps shared card/unit references and Sets intact.
const runSaves=(()=>{
 const owner=crypto.randomUUID();
 let opening,activeSlot=null,lastSaved=0;
 function database(){
   if(!opening)opening=new Promise((resolve,reject)=>{
     const request=indexedDB.open('dee-legion-runs',1);
     request.onupgradeneeded=()=>request.result.createObjectStore('runs');
     request.onsuccess=()=>resolve(request.result);
     request.onerror=()=>reject(request.error);
   }).catch(error=>{opening=null;throw error});
   return opening;
 }
 async function access(slot,mode,callback){
   const db=await database();
   return new Promise((resolve,reject)=>{
     const tx=db.transaction('runs',mode),store=tx.objectStore('runs'),read=store.get(slot);
     let result;
     read.onsuccess=()=>{result=callback(read.result,store)};
     tx.oncomplete=()=>resolve(result);tx.onabort=()=>reject(tx.error);
   });
 }
 const key=practice=>practice?'practice':'campaign';
 function failed(){if(g?.runId)$('log').textContent='戰役未能自動儲存，請檢查瀏覽器儲存空間。'}
 function snapshot(){
   return structuredClone({format:1,owner,state:g,selected:sel,first,uid});
 }
 const midpointKey='chapter1-after-10';
 const replayKey='chapter1-replay';
 let entering=false;
 async function campaign(){
   if(!profile().chapter1Cleared)return enter(false);
   const b=shell('戰役 · 選擇章節','揀關後重新派牌，部隊要重新召喚。上一局嘅增幅會清空，永久符文同已解鎖兵種照用。',titleScreen);
   const actions=document.createElement('div');actions.className='chapterChoices';b.append(actions);
   actions.append(button('第二章 · 出陣／續戰',()=>enter(false,'chapter2',21)),button('第一章 · 原戰役存檔',()=>enter(false)));
   let replay;
   try{replay=await access(replayKey,'readonly',row=>row&&({id:row.state.runId,wave:row.state.wave}))}
   catch{b.append(document.createTextNode('未能讀取重玩存檔，請返回再試。'));return}
   if(!b.isConnected)return;
   if(replay)actions.append(button('繼續重玩 · 第 '+replay.wave+' 關',()=>enter(false,'resumeReplay')));
   const list=document.createElement('div');list.className='chapterStages';b.append(list);
   stages.slice(0,profile().chapter2Cleared?40:20).forEach(([name],i)=>{
     const wave=i+1;
     const pick=button(name,()=>{
       if(replay&&!confirm('由第 '+wave+' 關重新出陣，取代第 '+replay.wave+' 關嘅重玩進度？'))return;
       enter(false,'newReplay',wave,replay?.id);
     });
     const number=document.createElement('strong');number.textContent=String(wave).padStart(2,'0');
     pick.prepend(number);pick.setAttribute('aria-label','第 '+wave+' 關 '+name);list.append(pick);
   });
 }
 async function enter(practice,choice,wave=1,previousId){
   if(entering)return;
   const replay=choice==='newReplay'||choice==='resumeReplay';
   if(replay&&(!profile().chapter1Cleared||!Number.isInteger(wave)||wave<1||wave>(profile().chapter2Cleared?40:20)))return;
   entering=true;
   const second=choice==='chapter2'||choice==='midpoint2'||choice==='fresh2';
   if(second&&!profile().chapter1Cleared){entering=false;return}
   const slot=second?'chapter2-campaign':replay?replayKey:key(practice);
   const checkpoint=second?'chapter2-after-30':midpointKey;
   try{
     const midpoint=practice||replay?null:await access(checkpoint,'readonly',saved=>saved);
     const row=await access(slot,'readwrite',(old,store)=>{
       if(old && old.format!==1)throw new Error('Unsupported run format');
       if(choice==='newReplay'){
         if(old&&old.state.runId!==previousId)return 'refresh';
         launch(false,wave);store.put(snapshot(),slot);return null;
       }
       if(choice==='resumeReplay'&&!old)return 'refresh';
       if(old){old.owner=owner;store.put(old,slot);return old}
       if(midpoint&&(!choice||choice==='chapter2'))return 'choose';
       if(midpoint&&(choice==='midpoint'||choice==='midpoint2')){
         midpoint.owner=owner;midpoint.state.runId=crypto.randomUUID();
         midpoint.state.earned=0; // The previous attempt's EXP was settled when it ended.
         store.put(midpoint,slot);return midpoint;
       }
       launch(practice,second?21:1);
       store.put(snapshot(),slot);
       return null;
     });
     if(row==='refresh'){await campaign();return}
     if(row==='choose'){
       const n=second?30:10;const b=shell('戰役 · 中途存檔','可從第 '+n+' 關戰後選增幅、帶先鋒進入下一關。',titleScreen);
       b.append(button('繼續 · 第 '+n+' 關戰後',()=>enter(false,second?'midpoint2':'midpoint')),button('由第 '+(second?21:1)+' 關重新出陣',()=>enter(false,second?'fresh2':'fresh')));
       return;
     }
     activeSlot=slot;
     if(row)restore(row);
   }catch{
     if(!g.runId||g.mode==='title'){
       const b=shell('無法開啟戰役存檔','請檢查瀏覽器儲存空間後再試。',titleScreen);
       b.append(button('今局暫不儲存',()=>{activeSlot=null;launch(practice,wave)}));
     }
     else failed();
   }finally{entering=false}
 }
 function restore(row){
   g=row.state;sel=row.selected;first=row.first;uid=row.uid;g.dealing=false;legionSquads.clear();placeLaneDefenses();restoreSeventhOrders();
   if(g.wave>20){
     for(const u of g.enemies)if(!u.chapterTroop)equipChapterTroop(u,u.envoy||u===g.boss||u.name==='祭壇蛇后');
   }
   for(const unit of g.units){
     if(airborneRecipes.has(unit.adv)&&(unit.route!==2||unit.lane!==2)){
       unit.route=unit.lane=2;unit.aim=null;unit.strike=0;
     }
   }
   if(g.cart){g.cart.lane=1;if(stageType(g.wave)===8)g.cart.x=Math.min(g.cart.x,ramGateX)}
   containSiegeLines();
   $('screen').hidden=true;$('overlay').hidden=true;$('flags').hidden=false;
   const p=profile();
   // An active campaign or midpoint can predate purchases made at the rune board.
   g.basics=[...new Set([...(g.basics||[]),...p.basics])];
   g.recipes=[...new Set([...(g.recipes||[]),...p.recipes])];
   g.talents=[...new Set([...(g.talents||[]),...p.owned])];
   $('hint').hidden=!p.hint;$('speed').textContent=g.speed+'×';
   if([3,4].includes(stageType(g.wave))){wagonArt.src='art/grain-wagon.webp';horseArt.src='art/draft-horse.webp'}
   renderHand();renderFlags();
   if(g.mode==='reward')showReward(g.rewardOffer);
   else if(g.mode==='vanguard')chooseVanguard();
   else if(g.mode==='end')results(g.endReason);
   else {
     g.mode='pause';
     if(g.practice&&!g.practiceKitGranted){prepareFusionPractice();save(true)}
     $('pause').textContent='繼續';
   }
   ui();
 }
 function save(force=false){
   if(!activeSlot||!g?.runId||g.mode==='title'||(!force&&performance.now()-lastSaved<2500))return;
   lastSaved=performance.now();
   const slot=activeSlot,row=snapshot();
   return access(slot,'readwrite',(old,store)=>{
     if(old?.owner!==owner||old.state.runId!==row.state.runId)return;
     store.put(row,slot);
     if(((slot==='campaign'&&row.state.wave===10)||(slot==='chapter2-campaign'&&row.state.wave===30))&&row.state.mode==='reward'&&row.state.rewardOffer?.after==='vanguard'){
       store.put(row,slot==='campaign'?midpointKey:'chapter2-after-30');
     }
   }).catch(failed);
 }
 async function finish(){
   const slot=activeSlot,id=g.runId;
   if(!slot)return;
   await access(slot,'readwrite',(old,store)=>{
     if(old?.owner===owner&&old.state.runId===id)store.delete(slot);
   });
   activeSlot=null;
 }
 async function label(el,practice){
   try{const row=await access(key(practice),'readonly',old=>old);
     if(!row&&!practice){
       const midpoint=await access(midpointKey,'readonly',saved=>!!saved);
       if(midpoint&&el.isConnected)el.textContent='中途存檔 · 第 10 關戰後';
     }
     if(row&&el.isConnected){
       if(practice)el.textContent='繼續練習 · 第 '+row.state.wave+' 關';
       else{el.parentElement.firstChild.nodeValue='繼續戰役';el.textContent='第 '+row.state.wave+' 關'}
     }
   }catch{}
 }
 document.addEventListener('click',()=>save(true));
 document.addEventListener('visibilitychange',()=>{if(document.hidden)save(true)});
 window.addEventListener('pagehide',()=>save(true));
 return {campaign,enter,save,finish,label};
})();
