function fusionStock() {
  const stock = Array.from({length: 16}, () => [[],[],[],[]]);
  for (const unit of g.units) {
    if (unit.hp > 0 && unit.adv < 0 && !unit.familiar) {
      stock[unit.s * 4 + unit.k][unit.star].push(unit);
    }
  }
  return stock;
}

function matchingStars(ids,stock){
  if(ids[0]===ids[1])return stock[ids[0]][3].length>=2?[3]:[];
  return [0,1,2,3].filter(star=>ids.every(id=>stock[id][star].length>0));
}

function readyFusionCount() {

  const stock = fusionStock();
  const ready = i => matchingStars(recipeMaterials(i),stock).length>0;
  const regular=g.practice?ADV.reduce((n,_,i)=>n+Number(ready(i)),0):(g.recipes||[]).filter(ready).length;
  return regular+secretUnits.filter(unit=>stock[unit.base][3].length>=2).length;
}

function fuseMenu(){
  if(!active())return;
  const book=$('fusionBook'),list=$('recipeList'),detail=$('recipeDetail'),info=$('recipeInfo');
  const state=$('recipeState'),material=$('recipeMaterial'),star=$('recipeStar'),confirm=$('recipeConfirm');
  const prior=g.mode,stock=fusionStock(),names=N.flat();
  g.mode='menu';
  const recipes=ADV.map((recipe,i)=>{
    const ids=recipeMaterials(i),learned=learnt(i),stars=matchingStars(ids,stock);
    return {i,recipe,ids,learned,stars,ready:learned&&stars.length>0};
  });
  const discovered=new Set([...profile().discoveries,...(g.discoveries||[])]);
  for(const [index,unit] of secretUnits.entries()){
    const i=firstSecretRecipe+index,ids=[unit.base,unit.base],stars=matchingStars(ids,stock);
    const known=discovered.has(i);
    if(known||stars.length)recipes.push({i,recipe:fusionEntry(i),ids,learned:known,stars,ready:!!stars.length,secret:true});
  }
  recipes.sort((a,b)=>Number(b.ready)-Number(a.ready)||Number(!!b.secret)-Number(!!a.secret)||Number(b.learned)-Number(a.learned)||a.i-b.i);
  const mystery=r=>r.secret&&!r.learned;
  const label=r=>mystery(r)?'未知融合 · '+names[r.ids[0]]+' ×2':r.recipe[0];
  const ready=recipes.filter(r=>r.ready).length,learned=recipes.filter(r=>r.learned).length;
  state.replaceChildren(new Option('全部配方 · '+recipes.length,'all'),new Option('已學 · '+learned,'learned'),new Option('可融合 · '+ready,'ready'));
  state.value=ready?'ready':learned?'learned':'all';
  material.replaceChildren(new Option('全部材料兵',-1),...names.map((name,id)=>new Option(name,id)));
  let current=null,lastButton=null;
  function selectRecipe(r,row){
    current=r;
    if(lastButton)lastButton.setAttribute('aria-pressed','false');
    lastButton=row;row.setAttribute('aria-pressed','true');
    detail.hidden=false;info.replaceChildren();info.scrollTop=0;
    const title=document.createElement('h3');title.textContent=label(r);if(!mystery(r))title.prepend(portrait(16+r.i));
    const materials=document.createElement('div');materials.className='recipeIngredients';
    for(const id of r.ids){
      const ingredient=document.createElement('div'),name=document.createElement('strong'),held=document.createElement('small');
      name.textContent=names[id];const ranks=stock[id].flatMap((units,n)=>units.length?[n+'★']:[]);
      held.textContent=ranks.length?'在場 '+ranks.join('、'):'未上陣';
      ingredient.append(portrait(id),name,held);materials.append(ingredient);
    }
    const skill=document.createElement('p');skill.textContent=mystery(r)?'兩名滿星同袍產生共鳴。':r.recipe[5];
    info.append(title,materials,skill);
    const note=document.createElement('p');note.className='recipeNote';
    note.textContent=r.secret?'消耗兩名同款 3★ 基礎兵。':!r.learned?'未解鎖 · 可到軍團符文學習':r.ready?'消耗兩名同星材料兵，成品繼承星數。':'需要兩種材料兵各一名，並達到相同星數。';
    info.append(note);
    star.replaceChildren(...r.stars.map(n=>new Option(n+'★',n)));star.hidden=!r.ready;
    confirm.disabled=!r.ready;confirm.textContent=r.ready?'融合出陣':r.learned?'等待同星材料':'配方未解鎖';
  }
  function filter(){
    list.replaceChildren();lastButton=current=null;detail.hidden=true;
    for(const r of recipes){
      if(material.value!=='-1'&&!r.ids.includes(Number(material.value)))continue;
      if(state.value==='ready'&&!r.ready||state.value==='learned'&&!r.learned)continue;
      const row=button(label(r),()=>selectRecipe(r,row)),status=document.createElement('small');
      row.setAttribute('aria-pressed','false');
      status.textContent=r.ready?'可融合':r.learned?'已學':'未解鎖';row.append(status);list.append(row);
      if(!current)selectRecipe(r,row);
    }
    if(!current)list.textContent='冇符合條件嘅配方。';
    list.scrollTop=0;
  }
  state.onchange=material.onchange=filter;
  confirm.onclick=()=>{if(current?.ready&&fuseUnit(current.i,Number(star.value)))book.close()};
  $('fusionBack').onclick=()=>book.close();
  book.onclose=()=>{g.mode=prior;ui();if(!discoveryDialog)$('fuse').focus({preventScroll:true})};
  filter();book.showModal();ui();
}

// Visual time continues through tactical pause. The presentation never blocks battle input.
function showSkillRite(kind,materials,result,count=1){
  document.querySelector('.skillRite')?.remove();
  const rite=document.createElement('div');
  rite.className='skillRite '+kind;
  rite.style.left=Math.max(17,Math.min(83,result.x/9.6))+'%';
  rite.style.top=Math.max(30,Math.min(68,bodyY(result)/3))+'%';
  const field=document.createElement('div');field.className='riteField';
  for(let i=0;i<3;i++){
    const band=document.createElement('i');band.className='riteBand';band.style.setProperty('--n',i);field.append(band);
  }
  for(const [i,unit] of materials.entries()){
    const carrier=document.createElement('div');carrier.className='riteMaterial';carrier.style.setProperty('--side',i?1:-1);
    carrier.append(portrait(rosterId(unit)));field.append(carrier);
  }
  const burst=document.createElement('i');burst.className='riteBurst';field.append(burst);
  const outcome=document.createElement('div');outcome.className='riteResult';
  const label=document.createElement('b');
  label.textContent=result.name+' '+result.star+'★'+(count>1?' · 升星 ×'+count:'');
  outcome.append(portrait(rosterId(result)),label);field.append(outcome);rite.append(field);
  $('fieldbox').append(rite);soundStage.skillRite(kind);
  setTimeout(()=>rite.remove(),1530);
}

// The gallery and the discovery ceremony share the same silhouette and seal.
function makeLockedPortrait(id,revealing=false){
  const tile=document.createElement('span');tile.className='lockedPortrait';
  tile.style.setProperty('--secret-sheet','url("'+unitSheets[id].src+'")');
  tile.setAttribute('aria-hidden','true');
  function layer(className){
    const part=document.createElement('span');part.className=className;tile.append(part);
    return part;
  }
  if(revealing){
    layer('revealColor');
    layer('mysterySeal sealLeft');layer('mysterySeal sealRight');
    const sparks=layer('sealSparks');
    for(let i=0;i<8;i++){
      const spark=document.createElement('i');spark.style.setProperty('--ray',(i*45+15)+'deg');sparks.append(spark);
    }
  }else layer('mysterySeal');
  return tile;
}

let discoveryDialog=null;
function revealSecret(unit){
  const panel=document.createElement('dialog');
  panel.id='secretReveal';panel.setAttribute('aria-label','隱藏武將解鎖');
  const stage=document.createElement('div');stage.className='revealStage';
  stage.append(makeLockedPortrait(rosterId(unit),true));
  const caption=document.createElement('div');caption.className='revealCaption';
  const label=document.createElement('small');label.textContent='隱藏武將解鎖';
  const name=document.createElement('strong');name.textContent=unit.name;
  caption.append(label,name);
  const close=button('×',()=>panel.close());close.className='revealDismiss';
  close.setAttribute('aria-label','略過解鎖動畫');
  panel.append(stage,caption,close);document.body.append(panel);
  discoveryDialog=panel;panel.showModal();soundStage.skillRite('fusion');
  const timer=setTimeout(()=>{if(panel.open)panel.close()},3000);
  panel.onclose=()=>{
    clearTimeout(timer);panel.remove();discoveryDialog=null;
    if($('screen').hidden)$('fuse').focus({preventScroll:true});
  };
}
