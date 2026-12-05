// Every row has five authored poses: ready, anticipation, advance, impact, recovery.
const unitSheets = voiceCues.map((_, id) => {
  const image = new Image();
  image.src = 'art/u' + String(id).padStart(2, '0') + '.webp';
  return image;
});
function rosterId(u) {
  if (u.t !== undefined) return 48 + u.t;
  return u.adv >= 0 ? 16 + u.adv : u.s * 4 + u.k;
}
function paintUnit(c,u,x,y,r,phase) {
  const sheet = unitSheets[rosterId(u)];
  if (!sheet?.naturalWidth) return false;
  let pose = u.death ? 4 : u.strike > 0 ? Math.min(4,Math.floor((1-u.strike/.38)*5)) : 0;
  if(g.warning&&(u===g.boss||u.name==='祭壇蛇后'))pose=g.warning.time>1?1:2;
  if(g.spellImpact&&(u===g.boss||u.name==='祭壇蛇后'))pose=g.spellImpact.life>.3?3:4;
  const ride = u.s===0 && u.k===2 && u.chargeHit && u.moving;
  c.save();
  const direction = u.t !== undefined ? -1 : 1;
  const stride = u.moving ? Math.sin(phase) : 0;
  c.translate(x,y+r+stride*1.4);
  if (u.death) {c.globalAlpha=Math.min(1,u.death*2);c.rotate(direction*(.55-u.death));}
  const size=r*2.75;
  if(u.t!==undefined&&u.aim!=null&&(u.hit||0)%4===3){
    c.strokeStyle=['#f4c2ff','#ffd382','#cff7ff','#bae88c','#edbeff'][u.t];c.lineWidth=2;
    c.beginPath();c.arc(0,-r, r+4, -2.7,-.4);c.stroke();
  }
  if (ride){c.strokeStyle='#ffe2a1';for(let j=0;j<3;j++){c.globalAlpha=.5-j*.1;c.beginPath();c.moveTo(-r-j*3,-5-j*6);c.lineTo(-r-9-j*5,-5-j*6);c.stroke();}c.globalAlpha=1;}

  if(ride){for(let i=3;i>0;i--){c.globalAlpha=.07*i;c.drawImage(sheet,0,0,128,128,-size/2-i*6,-size,size,size);}c.globalAlpha=1;}
  c.drawImage(sheet,pose*128,0,128,128,-size/2,-size,size,size);
  c.restore();return true;
}
function motionGallery(id) {
  const tile=document.createElement('div');tile.className='motionPortrait';
  tile.style.backgroundImage='url('+unitSheets[id].src+')';return tile;
}
function enemyTechnique(u,v) {
  if (u.t===undefined || (u.hit||0)%4!==3 || v.structure) return 1;
  u.signature=.38;
  if(u.t===0){u.x=Math.max(45,u.x-10);return 1.25;}
  if(u.t===1){v.x=Math.max(42,v.x-12);return 1.35;}
  if(u.t===2)return 1.35;
  if(u.t===3){v.bleed=2;v.bleedD=u.atk*.16;}
  return 1.2;
}
function drawSpell(c,h,progress,impact) {
  const x=h.at, p=Math.max(0,Math.min(1,progress)), y=h.y||180;
  c.save();c.translate(x,0);
  const poison=h.kind==='毒霧', arrows=h.kind==='箭雨', rush=h.kind==='衝鋒';
  const color=poison?'#c8ff82':arrows?'#ffd08b':rush?'#ff9070':'#d5a5ff';
  c.strokeStyle=color;c.fillStyle=color;c.lineWidth=2;
  if(!impact){c.globalAlpha=.28+.2*Math.sin(p*18)**2;c.fillRect(-110,260,220,3);
    for(const sign of [-1,1]){c.beginPath();c.moveTo(sign*110,260);c.lineTo(sign*(115-9*p),255);c.stroke();}}
  if(arrows){for(let i=0;i<14;i++){const xx=-95+(i*47%193), yy=impact?148+(i*37%108):12+(150+(i*37%80))*p*p;
    c.globalAlpha=impact?1-p:.45+.55*p;c.beginPath();c.moveTo(xx+12,yy-30);c.lineTo(xx,yy);c.lineTo(xx,yy-8);c.stroke();}}
  else if(poison){for(let i=0;i<10;i++){const xx=(i*43%194)-97, yy=178+(i*23%63)-24*p;
    c.globalAlpha=(impact?.33*(1-p):.12+.15*p);c.beginPath();c.ellipse(xx*Math.min(1,p*2+.2),yy,13+18*p,12+17*p,0,0,Math.PI*2);c.fill();}}
  else {for(let i=0;i<6;i++){c.globalAlpha=impact?(1-p)*.8:.22+p*.36;c.beginPath();
    if(rush){const xx=100-175*p+i*4;c.moveTo(xx+30,y+i*3);c.lineTo(xx,y+i*3+3);}
    else c.arc(65,y+25,32+i*9+p*32,Math.PI+.15,Math.PI*1.85);c.stroke();}}
  if(impact){c.globalAlpha=1-p;c.beginPath();c.ellipse(0,y+8,10+p*84,5+p*20,0,0,Math.PI*2);c.stroke();}
  c.restore();
}
