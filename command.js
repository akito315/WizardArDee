const talentList=[
 ['紅心','列陣','首名新出場嘅紅心近戰兵獲得 60 點護盾。'],
 ['階磚','校射','射手首次命中會標記目標 3 秒，方便追蹤集火。'],
 ['葵扇','法術接力','連續以葵扇領牌，新召法師首次出手後即時再攻一次。'],
 ['梅花','破門手','首名新出場嘅攻城兵首次攻擊建築，額外造成 80% 傷害。']
];
const profileKey='dee-legion-v31';
const freeBasics = [0,1,2,4,5,6,8,9,10,12,13,14];
function profile() {
  const defaults={basics:[...freeBasics],recipes:[],level:1,xp:0,ap:0,owned:[],equipped:[],paid:{},hint:false,sound:true,speed:1,interval:6,freeBasicsVersion:1};
  try {
    const saved=JSON.parse(localStorage.getItem(profileKey));
    if(!saved)return defaults;
    const p={...defaults,...saved};
    if(!saved.freeBasicsVersion){
      const owned=new Set(Array.isArray(saved.basics)?saved.basics:[]);
      for(const id of freeBasics)if(id%4!==0&&owned.has(id))p.ap++;
      p.basics=[...new Set([...freeBasics,...owned])];
      p.freeBasicsVersion=1;
      persist(p);
    }
    return p;
  }catch{return defaults;}
}
function persist(p){try{localStorage.setItem(profileKey,JSON.stringify(p));return true}catch{return false}}
function threshold(l){return 100+40*(l-1)}
function settle(){if(g.practice)return '練習戰 · 不計軍團經驗';const p=profile();if(p.paid[g.runId])return '本局已結算';const before=p.level;p.xp+=g.earned;while(p.xp>=threshold(p.level)){p.xp-=threshold(p.level);p.level++;p.ap++}p.paid[g.runId]=true;return persist(p)?'戰績 +'+g.earned+' EXP　｜　軍團 Lv.'+before+(p.level>before?' → '+p.level+'　+'+(p.level-before)+' AP':''):'無法儲存軍團進度'}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;return b}
function shell(title,subtitle='',back=null){const screen=$('screen');screen.hidden=false;screen.className='panelScreen';screen.scrollTop=0;screen.replaceChildren();const head=document.createElement('div');head.className='screenHead';const h=document.createElement('h1');h.textContent=title;head.append(h);if(back)head.append(button('返回',back));screen.append(head);if(subtitle){const p=document.createElement('p');p.textContent=subtitle;screen.append(p)}const body=document.createElement('div');body.className='panelBody';screen.append(body);return body}
function titleScreen(){g.mode='title';const p=profile(),b=shell('少女唔鋤鋤大DEE');$('screen').className='arcade';
 const heading=$('screen').querySelector('h1');
 const logo=new Image(1440,617);
 logo.className='titleLogo';
 logo.src='art/title-gold.webp';
 logo.alt=heading.textContent;
 heading.replaceChildren(logo);
 const actions=[()=>launch(false),()=>runeBoard(),()=>gallery(titleScreen)];
 ['出陣','軍團符文','武將圖鑑'].forEach((name,i)=>{
   const entry=button(name,actions[i]),meta=document.createElement('small');
   meta.textContent=['九關戰役','Lv.'+p.level+'　'+p.ap+' AP','136 位女將'][i];
   entry.append(meta);b.append(entry);
 });
 $('screen').querySelector('.screenHead').append(button('⚙ 設定',settings))}
function launch(practice){reset();const p=profile();g.practice=practice;g.basics=p.basics;g.recipes=p.recipes;g.runId=crypto.randomUUID();g.talents=practice?[]:p.equipped.slice();g.interval=practice?1.5:2;g.charge=5;g.speed=p.speed;$('speed').textContent=g.speed+'×';$('hint').hidden=!p.hint;beginWave();$('screen').hidden=true;if(practice){[[0,0],[0,1],[1,2],[3,0]].forEach(([s,k])=>make(s,k,3))}ui()}
function talents(){const p=profile(),b=shell('軍團天賦','軍團 Lv.'+p.level+'　　'+p.xp+' / '+threshold(p.level)+' EXP　　可用 '+p.ap+' AP　　已裝備 '+p.equipped.length+'/2',titleScreen);b.className='talentBoard';talentList.forEach(([s,n,desc],i)=>{let unlocked=p.owned.includes(i),on=p.equipped.includes(i);let node=button(s+' · '+n+'\n'+desc+'\n'+(on?'已裝備 · 點擊卸下':unlocked?'裝備':'解鎖 · 1 AP'),()=>{const q=profile();if(!q.owned.includes(i)){if(q.ap<1)return;q.ap--;q.owned.push(i);if(q.equipped.length<2)q.equipped.push(i)}else if(q.equipped.includes(i))q.equipped=q.equipped.filter(v=>v!==i);else if(q.equipped.length<2)q.equipped.push(i);persist(q);talents()});node.style.backgroundImage='url(crest'+i+'.webp)';node.className=on?'equipped':'';node.disabled=(!unlocked&&!p.ap)||(unlocked&&!on&&p.equipped.length===2);b.append(node)})}
function settings(){const p=profile(),b=shell('設定','',titleScreen);function opt(label,key,val){b.append(button(label,()=>{p[key]=val;persist(p);settings()}))}opt('遊戲聲音　'+(p.sound?'開':'關'),'sound',!p.sound);opt('找牌型輔助　'+(p.hint?'開':'關'),'hint',!p.hint);opt('起始戰速　'+p.speed+'×','speed',3-p.speed);b.append(button('融合練習',()=>launch(true)));const credit=document.createElement('small');credit.textContent='日語演出　音枝優日、藤堂れんげ、IC、瀬戸ちとせ、アズミ（効果音ラボ）';b.append(credit)}
function art(i){return i<28?['legion.webp',6,i]:['fusions.webp',4,i-28]}
function portrait(i){if(i>=48){const tile=motionGallery(i);tile.classList.add('still','portrait');return tile}const [src,cols,n]=art(i),el=document.createElement('span');el.className='portrait';el.style.backgroundImage='url('+src+')';el.style.backgroundSize=(cols*100)+'% '+(cols===6?600:500)+'%';el.style.backgroundPosition=(n%cols/(cols-1)*100)+'% '+(Math.floor(n/cols)/(cols===6?5:4)*100)+'%';return el}
function gallery(back,chosenId=0){const b=shell('軍團圖鑑','16 基礎　／　120 進階　／　5 敵將',back);b.className='gallery';const view=document.createElement('div'),list=document.createElement('div');list.className='galleryList';b.append(view,list);function select(i){view.replaceChildren();view.append(motionGallery(i));const name=document.createElement('h2');name.textContent=galleryNames[i];view.append(name,button('▶　'+soundStage.intro(i).line,()=>soundStage.audition(i)));const d=document.createElement('p');d.textContent=i>=136?soundStage.intro(i).line:i<16?'融合路線 · '+ADV.filter(a=>a[2]*4+a[3]===i||a[6]*4+a[4]===i).map(a=>a[0]).join('、'):ADV[i-16][5];view.append(d)};const galleryNames=[...N.flat(),...ADV.map(a=>a[0]),'狼女斥候','牛魔戰姬','赤羽鷹女','蛇槍妖姬','魔翼女皇'];galleryNames.forEach((name,i)=>{let item=button(name,()=>select(i));const thumb=motionGallery(i);thumb.classList.add('still');item.prepend(thumb);list.append(item)});select(chosenId)}
function chooseVanguard(){g.mode='vanguard';const all=g.units.filter(u=>u.hp>0&&!u.familiar).sort((a,b)=>b.star-a.star||Number(b.adv>=0)-Number(a.adv>=0)||a.id-b.id),selected=new Set(all.length<=3?all:[]),b=shell('戰勝 · 挑選先鋒',stages[g.wave-1][0]+'　｜　最多帶三名生還者進入下一關');const next=button('',()=>{g.units=[...selected];$('screen').hidden=true;g.wave++;beginWave()});b.append(next);const grid=document.createElement('div');grid.className='picks';b.append(grid);function refresh(){next.textContent='進軍第 '+(g.wave+1)+' 關　'+selected.size+'/3';[...grid.children].forEach((btn,i)=>{btn.classList.toggle('equipped',selected.has(all[i]));btn.disabled=selected.size===3&&!selected.has(all[i])})}all.forEach(u=>{let item=button(u.name+' '+u.star+'★　HP '+Math.ceil(u.hp),()=>{if(selected.has(u))selected.delete(u);else if(selected.size<3)selected.add(u);refresh()});item.prepend(portrait(u.adv>=0?16+u.adv:u.s*4+u.k));grid.append(item)});refresh()}
function results(reason){g.mode='end';const msg=settle(),b=shell(reason,'第 '+g.wave+' 關 · '+stages[g.wave-1][0]+'　｜　擊殺 '+g.kills+'　｜　'+msg);b.append(button('返回主畫面',titleScreen),button('再開戰役',()=>launch(false)))}
function flying(u){return u.t===2||u.t===4||u.familiar||[5,6,11,15,21,27,31].includes(u.adv)||(u.adv>=32&&recipeMaterials(u.adv).some(n=>n>=14))||(u.adv===-1&&u.s===3&&u.k>=2)}
function bodyY(u){return flying(u)?92:u.lane===1?244:174}
