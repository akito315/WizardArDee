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
 async function enter(practice,choice){
   const slot=key(practice);
   try{
     const midpoint=practice?null:await access(midpointKey,'readonly',saved=>saved);
     const row=await access(slot,'readwrite',(old,store)=>{
       if(old && old.format!==1)throw new Error('Unsupported run format');
       if(old){old.owner=owner;store.put(old,slot);return old}
       if(midpoint&&!choice)return 'choose';
       if(midpoint&&choice==='midpoint'){
         midpoint.owner=owner;midpoint.state.runId=crypto.randomUUID();
         midpoint.state.earned=0; // The previous attempt's EXP was settled when it ended.
         store.put(midpoint,slot);return midpoint;
       }
       launch(practice);
       store.put(snapshot(),slot);
       return null;
     });
     if(row==='choose'){
       const b=shell('第一章 · 中途存檔','玄甲虎將已擊破。可從戰後選增幅、帶先鋒進入第 11 關。',titleScreen);
       b.append(button('繼續 · 第 10 關戰後',()=>enter(false,'midpoint')),button('由第 1 關重新出陣',()=>enter(false,'fresh')));
       return;
     }
     activeSlot=slot;
     if(row)restore(row);
   }catch{
     if(!g.runId||g.mode==='title'){
       const b=shell('無法開啟戰役存檔','請檢查瀏覽器儲存空間後再試。',titleScreen);
       b.append(button('今局暫不儲存',()=>{activeSlot=null;launch(practice)}));
     }
     else failed();
   }
 }
 function restore(row){
   g=row.state;sel=row.selected;first=row.first;uid=row.uid;g.dealing=false;legionSquads.clear();placeLaneDefenses();restoreSeventhOrders();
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
   else {g.mode='pause';$('pause').textContent='繼續'}
   ui();
 }
 function save(force=false){
   if(!activeSlot||!g?.runId||g.mode==='title'||(!force&&performance.now()-lastSaved<2500))return;
   lastSaved=performance.now();
   const slot=activeSlot,row=snapshot();
   return access(slot,'readwrite',(old,store)=>{
     if(old?.owner!==owner||old.state.runId!==row.state.runId)return;
     store.put(row,slot);
     if(slot==='campaign'&&row.state.wave===10&&row.state.mode==='reward'&&row.state.rewardOffer?.after==='vanguard'){
       store.put(row,midpointKey);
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
 return {enter,save,finish,label};
})();
