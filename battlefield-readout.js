// Pressure describes the approach to the player's castle, independently for each route.
function routeDanger(enemies, allies, baseX) {
  const danger = [0, 0, 0];
  for (const attacker of enemies) {
    if (attacker.hp <= 0) continue;
    const lane = flying(attacker) ? 2 : attacker.lane;
    const gap = attacker.x - baseX - attacker.range - 22;
    if (gap > 290 || danger[lane] === 2) continue;
    const covered = allies.some(guard => guard.hp > 0 && canTarget(guard, attacker) &&
      guard.x >= baseX && guard.x <= attacker.x + guard.range &&
      attacker.x - guard.x <= Math.max(80, guard.range + 25));
    const level = gap <= 0 || (gap <= 145 && !covered) ? 2 : 1;
    danger[lane] = Math.max(danger[lane], level);
  }
  return danger;
}
function updateRouteReadout() {
  const levels = routeDanger(g.enemies, g.units, g.base?.x ?? 34);
  const labels = ['平穩', '受壓', '告急'];
  for (const el of $('routeReadout').children) {
    const level = String(levels[el.dataset.lane]);
    if (el.dataset.level === level) continue;
    el.dataset.level = level;
    el.lastElementChild.textContent = labels[level];
  }
}

// Measure once per distinct label. Unit tags and health share the same footprint.
const tagWidths = new Map();
function fitTag(group, context, fieldWidth) {
  const solo = group.count === 1;
  const name = group.sameName ? group.name : group.bossName || (group.enemy ? '敵軍' : '友軍');
  const star = group.sameStar && group.star ? ' '+group.star+'★' : '';
  const text = (group.elite && solo ? '✦ ' : '') + name + star + (solo ? '' : ' ×'+group.count);
  let width = tagWidths.get(text);
  if (width === undefined) {
    width = Math.ceil(context.measureText(text).width) + 10;
    if (tagWidths.size > 1024) tagWidths.clear();
    tagWidths.set(text, width);
  }
  group.text = text;
  group.width = width;
  group.left = Math.max(2, Math.min(fieldWidth-width-2, (group.firstX+group.lastX-width)/2));
}
function groupUnitTags(sorted, context, fieldWidth) {
  // Each team has its own band on each lane. Merge only tags that would collide.
  const rows = Array.from({length:6}, () => []);
  for (const [unit, enemy] of sorted) {
    if (unit.hp <= 0 || unit.death) continue;
    const lane = flying(unit) ? 2 : unit.lane;
    const row = rows[lane*2+Number(enemy)];
    let group = {firstX:unit.x, lastX:unit.x, name:unit.name, star:unit.star||0,
      sameName:true, sameStar:true, count:1, hp:unit.hp, max:unit.max, enemy,
      elite:unit.elite, bossName:unit===g.boss ? unit.name : ''};
    fitTag(group,context,fieldWidth);
    while (row.length && row[row.length-1].left+row[row.length-1].width+4 > group.left) {
      const prev = row.pop();
      group.firstX = prev.firstX;
      group.sameName = group.sameName && prev.sameName && group.name===prev.name;
      group.sameStar = group.sameStar && prev.sameStar && group.star===prev.star;
      group.bossName ||= prev.bossName;
      group.count += prev.count;
      group.hp += prev.hp;
      group.max += prev.max;
      fitTag(group,context,fieldWidth);
    }
    row.push(group);
  }
  return rows;
}
function paintUnitTags(c, sorted) {
  c.save();c.font='bold 13px system-ui';c.textAlign='left';c.textBaseline='top';
  const rows=groupUnitTags(sorted,c,c.canvas.width);
  const tops=[191,136,264,214,111,52];
  for (const [index,row] of rows.entries()) {
    const y=tops[index];
    for (const tag of row) {
      const x=Math.round(tag.left), w=tag.width;
      c.fillStyle=tag.enemy?'#391e29ed':'#102c31ed';
      c.fillRect(x,y,w,18);
      c.fillStyle=tag.enemy?'#ffe0d4':'#e1fff0';
      c.fillText(tag.text,x+5,y+1);
      c.fillStyle='#090f16';c.fillRect(x,y+15,w,3);
      c.fillStyle=tag.enemy?'#ff917d':'#76e2ae';
      c.fillRect(x,y+15,w*Math.min(1,tag.hp/tag.max),3);
    }
  }
  c.restore();
}
