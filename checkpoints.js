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
 async function enter(practice){
   const slot=key(practice);
   try{
     const row=await access(slot,'readwrite',(old,store)=>{
       if(old && old.format!==1)throw new Error('Unsupported run format');
       if(old){old.owner=owner;store.put(old,slot);return old}
       launch(practice);
       store.put(snapshot(),slot);
       return null;
     });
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
   g=row.state;sel=row.selected;first=row.first;uid=row.uid;g.dealing=false;
   $('screen').hidden=true;$('overlay').hidden=true;$('flags').hidden=false;
   const p=profile();
   g.talents=[...new Set([...(g.talents||[]),...p.owned])];
   $('hint').hidden=!p.hint;$('speed').textContent=g.speed+'×';
   if(g.wave===3||g.wave===4){wagonArt.src='art/grain-wagon.webp';horseArt.src='art/draft-horse.webp'}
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
     if(old?.owner===owner&&old.state.runId===row.state.runId)store.put(row,slot);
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
