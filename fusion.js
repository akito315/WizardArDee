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
  return [0,1,2,3].filter(star=>ids.every(id=>stock[id][star].length>0));
}

function readyFusionCount() {
  if (!g.practice && !g.recipes?.length) return 0;
  const stock = fusionStock();
  const ready = i => matchingStars(recipeMaterials(i),stock).length>0;
  return g.practice ? ADV.reduce((sum, _, i) => sum + Number(ready(i)), 0)
                    : g.recipes.filter(ready).length;
}

function fuseMenu() {
  if (!active()) return;
  const priorMode = g.mode;
  g.mode = 'menu';
  const stock = fusionStock();
  const recipes = ADV.map((recipe, i) => {
    const ids = recipeMaterials(i);
    const learned = learnt(i);
    const stars=matchingStars(ids,stock);
    return {i, recipe, ids, learned, stars, ready: learned && stars.length>0};
  }).sort((a,b) => Number(b.ready) - Number(a.ready) || Number(b.learned) - Number(a.learned) || a.i - b.i);
  const available = recipes.filter(entry => entry.ready).length;
  const learned = recipes.filter(entry => entry.learned).length;
  function leave() {
    g.mode = priorMode;
    $('overlay').hidden = true;
    list.remove();
    ui();
  }
  overlay('進階融合', '兩名指定基礎兵同星就可以融合。揀想用嘅星數，消耗兩兵，進階兵繼承星數。', [['返回戰場', leave]]);
  const list = document.createElement('div');
  list.className = 'fusionList';
  const filters = document.createElement('div');
  filters.className = 'fusionFilters';
  function select(label, options) {
    const el = document.createElement('select');
    el.setAttribute('aria-label', label);
    for (const [value, text] of options) el.add(new Option(text, value));
    el.onchange = render;
    filters.append(el);
    return el;
  }
  const state = select('配方狀態', [['all', '全部配方 · '+recipes.length], ['learned','已學配方 · '+learned], ['ready','可立即融合 · '+available]]);
  state.value = available ? 'ready' : learned ? 'learned' : 'all';
  const material = select('材料兵種', [[-1,'全部材料兵'], ...N.flat().map((name,i) => [i,name])]);
  function render() {
    list.replaceChildren(filters);
    const chosen = Number(material.value);
    const visible = recipes.filter(r => (chosen < 0 || r.ids.includes(chosen)) &&
      (state.value === 'all' || (state.value === 'ready' ? r.ready : r.learned)));
    function addCard(r,star) {
      const card = button('', () => { if (fuseUnit(r.i,star)) leave(); });
      card.disabled = !r.ready;
      card.className = r.ready ? 'readyFusion' : '';
      const heading = document.createElement('b');
      heading.textContent = r.recipe[0]+(star===null?'':'　'+star+'★');
      const status = document.createElement('small');
      status.textContent = r.ready ? '融合出陣' : r.learned ? '等待同星材料' : '未學配方 · 於軍團符文解鎖';
      const art = document.createElement('div');
      art.className = 'fusionPortraits';
      for (const id of r.ids) {
        const tile = portrait(id);
        if (!stock[id].some(row=>row.length)) tile.classList.add('missing');
        art.append(tile);
        art.append(id === r.ids[0] ? '＋' : '→');
      }
      art.append(portrait(16 + r.i));
      const requirements = document.createElement('small');
      requirements.textContent = r.ids.map(id => N.flat()[id]+(star===null?'':' '+star+'★')).join(' ＋ ');
      const skill = document.createElement('small');
      skill.textContent = r.recipe[5];
      card.append(heading, art, requirements, skill, status);
      list.append(card);
    }
    for(const r of visible){
      if(r.ready)r.stars.forEach(star=>addCard(r,star));
      else addCard(r,null);
    }
    if (!visible.length) {
      const message = document.createElement('p');
      message.textContent = '目前冇符合條件嘅配方。可以切換配方狀態或材料兵種。';
      list.append(message);
    }
    list.scrollTop = 0;
  }
  render();
  $('choices').before(list);
  ui();
}
