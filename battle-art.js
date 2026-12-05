// Every row has five authored poses: ready, anticipation, advance, impact, recovery.
const sheetCache = new Map();
function loadSprite(path) {
  if (!sheetCache.has(path)) {
    const sprite = new Image();
    sprite.src = 'art/' + path;
    sheetCache.set(path, sprite);
  }
  return sheetCache.get(path);
}
function sheetRow(id) { return id >= 48 && id < 136 ? (id - 48) % 8 : 0; }
const unitSheets = Array.from({length:141}, (_, id) => {
  if (id === 12) return loadSprite('catapult34.webp?v=3415');
  if (id >= 48 && id < 136) return loadSprite('fusion' + Math.floor((id-48)/8) + '.webp');
  const fileId = id >= 136 ? id - 88 : id;
  return loadSprite('u' + String(fileId).padStart(2, '0') + '.webp');
});
function rosterId(u) {
  if (u.t !== undefined) return 136 + u.t;
  return u.adv >= 0 ? 16 + u.adv : u.s * 4 + u.k;
}
// Local coordinates are measured from the axle midpoint at ground level.
const catapultParts=loadSprite('catapult-parts.webp');
const stoneFlight=.46;
function drawCatapultRig(c,angle,loaded,travel){
  const sheet=catapultParts;
  c.drawImage(sheet,0,0,150,96,-25,-37,50,32);
  for(const axle of [-15,16]){
    c.save();c.translate(axle,-6);c.rotate(travel/6);
    c.drawImage(sheet,150,0,42,42,-6,-6,12,12);c.restore();
  }
  c.save();c.translate(1,-32);c.rotate(angle);
  c.drawImage(sheet,0,96,141,30,-33,-4.8,47,10);
  if(loaded)c.drawImage(sheet,150,45,40,34,-32,-9,11,9);
  c.restore();
}
function paintCatapult(c,u,x,y,r){
  const elapsed=g.elapsed-(u.stoneReleasedAt??-10);
  const ready=-.42, cocked=-.72, raised=1.58;
  let angle=ready, loaded=true;
  if(elapsed>=0&&elapsed<.72){
    // Hold the empty arm upright before the winch pulls it back to reload.
    const returnTime=Math.max(0,(elapsed-.15)/.57);
    angle=raised+(ready-raised)*returnTime;
    loaded=false;
  }else if(u.aim!=null&&u.strike>0){
    const p=Math.max(0,Math.min(1,(.38-u.strike)/.23));
    angle=p<.55?ready+(cocked-ready)*p/.55:cocked+(raised-cocked)*((p-.55)/.45)**2;
  }
  const recoil=elapsed>=0&&elapsed<.16?2*(1-elapsed/.16):0;
  c.save();c.translate(x-recoil,y+r);
  if(u.death){c.globalAlpha=Math.min(1,u.death*2);c.rotate(.55-u.death)}
  drawCatapultRig(c,angle,loaded,u.x);c.restore();
}
function drawStone(c,p){
  const t=Math.max(0,Math.min(1,1-p.time/stoneFlight));
  const x=p.x+(p.to-p.x)*t,arc=Math.min(50,15+Math.abs(p.to-p.x)*.13);
  const y=p.y+(p.ty-p.y)*t-4*arc*t*(1-t);
  c.save();c.translate(x,y);c.rotate(t*4);
  if(catapultParts.naturalWidth)c.drawImage(catapultParts,150,45,40,34,-5,-4.25,10,8.5);
  else {c.fillStyle='#aaa8ab';c.beginPath();c.arc(0,0,4,0,2*Math.PI);c.fill()}
  c.restore();
}
function paintUnit(c,u,x,y,r,phase) {
  if(u.familiar){
    const sprite=loadSprite('moon-familiar.webp');
    if(!sprite.naturalWidth)return false;
    const frame=Math.floor(g.elapsed*7+u.id)%4;
    const frameSize=sprite.naturalHeight;
    const size=r*(u.owner!=null?2.25:2);
    const bob=Math.sin(g.elapsed*4+u.id)*2.4;
    const lunge=u.strike>0?6*Math.sin(Math.PI*u.strike/.38):0;
    c.save();
    c.translate(x+lunge,y+bob);
    if(u.death){c.globalAlpha=Math.min(1,u.death*2);c.rotate(.55-u.death)}
    c.drawImage(sprite,frame*frameSize,0,frameSize,frameSize,-size/2,-size/2,size,size);
    c.restore();return true;
  }
  const id=rosterId(u), sheet=unitSheets[id], row=sheetRow(id)*128;
  if(id===12&&catapultParts.naturalWidth){paintCatapult(c,u,x,y,r);return true}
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

  if(ride){for(let i=3;i>0;i--){c.globalAlpha=.07*i;c.drawImage(sheet,0,row,128,128,-size/2-i*6,-size,size,size);}c.globalAlpha=1;}
  c.drawImage(sheet,pose*128,row,128,128,-size/2,-size,size,size);
  c.restore();return true;
}
function motionGallery(id) {
  const tile=document.createElement('div');tile.className='motionPortrait';
  if(id>=48&&id<136){tile.style.backgroundSize='500% 800%';tile.style.setProperty('--row',sheetRow(id)*100/7+'%');}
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

const roads = loadSprite('roads.webp');
const chain = loadSprite('chain.webp');
function drawKillChain(c,count,remaining) {
  c.save();
  const scale=1+.12*Math.max(0,1-(2-remaining)/.16);
  c.translate(480,28);c.scale(scale,scale);
  c.globalAlpha=Math.min(1,Math.max(0,remaining/.22));
  c.font='italic bold 37px Georgia, serif';c.textAlign='right';c.textBaseline='middle';
  const gold=c.createLinearGradient(0,-18,0,17);
  gold.addColorStop(0,'#fff9cc');gold.addColorStop(.5,'#ffde85');gold.addColorStop(1,'#d08429');
  c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#571e28';c.strokeText(count,-14,2);
  c.fillStyle=gold;c.fillText(count,-14,2);
  if(chain.naturalWidth)c.drawImage(chain,-10,-16,71,33);
  else {c.font='bold 22px serif';c.textAlign='left';c.fillText('連斬',-10,0);}
  c.restore();
}
const realmAtlas = loadSprite('nine-realms.webp');
const weatherAtlas = loadSprite('atmosphere.webp');
function paintRealm(c,w,h,wave,time) {
  wave=encounter(wave)?.realm??wave;
  if(!realmAtlas.naturalWidth)return;
  const rowH = realmAtlas.height/9;
  const cropWidth=Math.min(realmAtlas.width, rowH*w/h*1.25);
  const cropX=(realmAtlas.width-cropWidth)*[.48,.25,.66,.49,.52,.77,.72,.52,.53][wave-1];
  c.drawImage(realmAtlas,cropX,(wave-1)*rowH+2,cropWidth,rowH-4,0,0,w,158);
  if(roads.naturalWidth)c.drawImage(roads,0,148,w,h-148);
  c.save();
  c.fillStyle='#10132438';c.fillRect(0,0,w,h);
  function effect(row,x,y,width,height,rate,offset,alpha) {
    if(!weatherAtlas.naturalWidth)return;
    const frame=(Math.floor(time*rate)+offset)%6, fw=weatherAtlas.width/6, fh=weatherAtlas.height/4;
    c.globalAlpha=alpha;c.drawImage(weatherAtlas,frame*fw,row*fh,fw,fh,x,y,width,height);
  }
  for(let i=0;i<3;i++)effect(0,(time*(3+i)+i*w/3)%(w+170)-140,4+12*i,184,47,2,i,.32);
  const type=[3,1,1,3,3,2,1,1,2][wave-1];
  for(let i=0;i<3;i++)effect(type,210+i*233,112+(i%2)*9,48,37,type===1?7:4,i*2,.8);
  const snow=wave===8,rain=wave===3;
  c.fillStyle=snow?'#effbff':wave===6||wave===9?'#dab2ff':'#ffca82';
  c.strokeStyle='#c4ddef';c.lineWidth=1;
  for(let i=0;i<26;i++){
    const x=(i*137+time*(rain?21:7))%w, y=(i*73+time*(rain?102:snow?17:-9)+100000)%h;
    c.globalAlpha=.32+.14*Math.sin(i+time);
    if(rain){c.beginPath();c.moveTo(x,y);c.lineTo(x-3,y+9);c.stroke();}
    else c.fillRect(x,y,snow?2:1.4,snow?2:1.4);
  }
  c.restore();
}

const skyFortArt=loadSprite('sky-fort.webp');
const enemyKeeps=loadSprite('enemy-keeps.webp');
function buildingFoot(v){
  return v.lane===0?197:v.lane===1?264:253;
}
function buildingAimY(v){
  if(v.structure==='skyfort')return 66;
  return v.lane===0?164:v.lane===1?231:150;
}
function paintBuilding(c,v){
  if(v.structure==='skyfort'){
    if(v.hp<=0)return;
    const y=68+3*Math.sin(g.elapsed*2),x=v.x;
    c.save();
    if(skyFortArt.naturalWidth)c.drawImage(skyFortArt,x-43,y-34,86,68);
    c.fillStyle='#291c32';c.fillRect(x-28,y-35,56,4);
    c.fillStyle='#d495f7';c.fillRect(x-28,y-35,56*v.hp/v.max,4);
    if(v.pulseIn<=2){
      c.strokeStyle='#f4ccff';c.lineWidth=2;
      c.beginPath();c.ellipse(x,y+22,7+v.pulseIn*11,4+v.pulseIn*5,0,0,Math.PI*2);c.stroke();
    }
    const p=(g.elapsed-(v.lastPulse??-2))/.65;
    if(p>=0&&p<1){
      c.globalAlpha=1-p;c.strokeStyle='#dcadff';c.lineWidth=3;
      c.beginPath();c.ellipse(x,y+17,8+900*p,6+330*p,0,0,Math.PI*2);c.stroke();
    }
    c.restore();return;
  }
  const k={base:0,castle:1,tower:2,barracks:3,altar:4}[v.structure];
  const large=k<2, x=large?(k===0?63:897):v.x, foot=buildingFoot(v);
  const size=large?215:v.lane>=0?82:k===2?107:94;
  c.save();c.textAlign='center';
  if(v.hp<=0){
    c.fillStyle='#444854';c.fillRect(x-18,foot-7,36,7);
    c.fillStyle='#dfdacf';c.font='11px system-ui';c.fillText('已摧毀',x,foot-9);
  }else{
    if(k>0&&enemyKeeps.naturalWidth){
      c.drawImage(enemyKeeps,(k-1)*256,0,256,256,x-size/2,foot-size,size,size);
    }else if(forts.naturalWidth){
      c.save();c.translate(x,foot);if(k>0)c.scale(-1,1);
      c.drawImage(forts,k*256,0,256,256,-size/2,-size,size,size);c.restore();
    }
    const hx=Math.max(40,Math.min(920,v.x)), hy=Math.max(12,foot-size-7);
    c.fillStyle='#121b29';c.fillRect(hx-36,hy,72,5);
    c.fillStyle=k===0?'#7be6a0':'#fc777f';c.fillRect(hx-36,hy,72*v.hp/v.max,5);
    c.font='bold 11px system-ui';c.fillStyle='#fff4dc';c.strokeStyle='#242333';c.lineWidth=3;
    const label=v.structure==='castle'&&g.reserve==='warning'?'⚑ 擂鼓':v.name;
    c.strokeText(label,hx,hy-2);c.fillText(label,hx,hy-2);
    if(large){c.font='11px system-ui';const hp=Math.ceil(v.hp)+'/'+Math.ceil(v.max);c.strokeText(hp,hx,hy+16);c.fillText(hp,hx,hy+16)}
  }
  c.restore();
}
