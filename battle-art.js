// Standard sheets use five columns; the four secret units have eight-frame attack sheets.
const sheetCache = new Map();
function loadSprite(path) {
  if (!sheetCache.has(path)) {
    const sprite = new Image();
    sprite.src = 'art/' + path;
    sheetCache.set(path, sprite);
  }
  return sheetCache.get(path);
}
// Each siege company page shares one texture between combat and the gallery.
const siegePages=[[12,13,200,15],[20,21,26,31],[40,44,55,56],[68,76,77,86],
  [93,101,102,107],[113,123,124,128],[129,131,132,133],[134,14]];
const updatedHeights={"141":91,"142":101,"143":101,"144":81,"12":94,"13":76,"200":86,"15":75,"20":67,"21":60,"26":65,"31":63,"40":59,"44":50,"55":50,"56":55,"68":54,"76":55,"77":55,"86":60,"93":71,"101":62,"102":72,"107":72,"113":80,"123":73,"124":78,"128":73,"129":66,"131":63,"132":73,"133":63,"134":48,"14":54};
const siegeRows=new Map(siegePages.flatMap((ids,page)=>ids.map((id,row)=>[id,{page,row,rows:ids.length}])));
function siegeSheet(id){return loadSprite('siege-company-'+siegeRows.get(id).page+'.webp')}
function sheetRow(id){return siegeRows.get(id)?.row??(id>=48&&id<136?(id-48)%8:0)}
function drawSiegeOperator(c,id,pose,x,foot,visibleHeight){
  const sheet=siegeSheet(id);
  if(!sheet.naturalWidth)return;
  const scale=visibleHeight/updatedHeights[id];
  c.drawImage(sheet,128*pose,sheetRow(id)*128,128,128,x-64*scale,foot-122*scale,128*scale,128*scale);
}
// The first eight expansion units share an atlas with a pale matte in every pose.
// Prepare it once, then use the same texture for canvas units and CSS portraits.
function loadFirstFusionSheet() {
  const source = new Image(), sheet = new Image();
  function useTexture(url) {
    sheet.src = url;
    document.documentElement.style.setProperty('--first-fusion-sheet', 'url("' + url + '")');
  }
  source.onload = () => {
    const canvas = document.createElement('canvas');
    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    const ctx = canvas.getContext('2d');
    try {
      ctx.drawImage(source, 0, 0);
      const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const rgba = pixels.data;
      const ramp = new Uint8Array(256);
      for (let a = 0; a < 256; a++) {
        const t = Math.max(0, Math.min(1, (a - 48) / 104));
        ramp[a] = Math.round(a * t * t * (3 - 2 * t));
      }
      // A few spell glows also end on the straight top edge of their source crop.
      // Feather translucent pixels along that edge without trimming solid weapons.
      for (let tileY = 0; tileY < canvas.height; tileY += 128) {
        for (let tileX = 0; tileX < canvas.width; tileX += 128) {
          let top = -1;
          for (let y = 0; y < 128; y++) {
            const start = 4 * ((tileY + y) * canvas.width + tileX) + 3;
            for (let x = 0; x < 128; x++) {
              const i = start + 4 * x, a = rgba[i];
              if (top < 0 && a > 4) top = y;
              let value = ramp[a];
              if (top >= 0 && y - top < 5 && a < 230) {
                const edge = (y - top) / 5;
                const solid = Math.max(0, (a - 165) / 65);
                value *= edge + solid * (1 - edge);
              }
              rgba[i] = value;
            }
          }
        }
      }
      ctx.putImageData(pixels, 0, 0);
      canvas.toBlob(blob => useTexture(blob ? URL.createObjectURL(blob) : source.src));
    } catch {
      useTexture(source.src);
    }
  };
  source.src = 'art/fusion0.webp';
  return sheet;
}
const firstFusionSheet = loadFirstFusionSheet();
// The first two atlas exports use production sheet numbers, not catalogue order.
const legacySheetIds = [
  0,1,2,3,4,5,18,31,32,33,34,35,12,13,14,15,
  30,17,10,19,20,21,22,23,42,43,44,45,46,47,11,9,
  8,16,6,7,24,25,26,27,28,29,36,37,38,39,40,41
];
const unitSheets = Array.from({length:141}, (_, id) => {
  if(id===12)return loadSprite('catapult-crew.webp');
  if(siegeRows.has(id))return siegeSheet(id);
  if (id >= 48 && id < 56) return firstFusionSheet;
  if (id >= 48 && id < 136) return loadSprite('fusion' + Math.floor((id-48)/8) + '.webp');
  const fileId = id >= 136 ? id - 88 : legacySheetIds[id];
  return loadSprite('u' + String(fileId).padStart(2, '0') + '.webp');
});
for(const unit of secretUnits)unitSheets.push(loadSprite(unit.art+'-eight.webp?v=3457'));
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
// Effects follow the actual impact point. Stones retain the modular rig's flight time.
const siegeImpactStyles=new Map([
  ...[12,40,55,56,77,86,102,124,132,134].map(id=>[id,'crush']),
  ...[20,44,93,123,128,129].map(id=>[id,'fire']),
  ...[21,26,31,68,76,101,107,113,131,133].map(id=>[id,'pierce']),
  [13,'crush']
]);
function launchSiegeImpact(u,v){
  const id=rosterId(u),style=siegeImpactStyles.get(id);
  if(!style)return;
  const duration=style==='crush'?.38:.31;
  g.shots.push({siege:style,to:v.x,ty:v.structure?buildingAimY(v):bodyY(v),
    time:duration+(id===12?stoneFlight:.03),duration});
}
function paintSiegeImpact(c,p){
  const t=1-p.time/p.duration;
  if(t<0||t>1)return;
  const calm=trailMotionPreference.matches;
  const ramp=1-(1-t)**2;
  const count=calm?3:7;
  c.save();c.translate(p.to,p.ty);c.globalAlpha*=1-t*t;
  for(let i=0;i<count;i++){
    const a=i*Math.PI*2/count-.55,d=(i%2?22:15)*ramp;
    const x=Math.cos(a)*d,y=Math.sin(a)*d;
    if(p.siege==='crush'){
      c.fillStyle=i%2?'#f1cb89':'#a87559';
      c.beginPath();c.moveTo(x,y+t*6);c.lineTo(x+3,y-3+t*6);c.lineTo(x+5,y+1+t*6);c.lineTo(x+1,y+3+t*6);c.fill();
    }else if(p.siege==='fire'){
      c.fillStyle=i%2?'#ffac48':'#fa7957';c.beginPath();c.moveTo(x*1.35,y*1.35);
      c.quadraticCurveTo(x*.2-3,y*.5-3,x*.45,y*.45);c.lineTo(x*.74+2,y*.75+2);c.fill();
    }else{
      c.strokeStyle=i%2?'#99defb':'#fff3ae';c.lineWidth=1.5;c.beginPath();c.moveTo(x*.63,y*.63);c.lineTo(x+3,y);c.stroke();
    }
  }
  if(p.siege==='crush'){
    c.strokeStyle='#ffe2ab';c.lineWidth=2*(1-t)+.25;c.beginPath();c.ellipse(0,4,4+18*ramp,2+6*ramp,0,0,2*Math.PI);c.stroke();
  }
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
  drawCatapultRig(c,angle,loaded,u.x);
  const pose=elapsed>=0&&elapsed<.32?3:u.aim!=null&&u.strike>0?1:0;
  drawSiegeOperator(c,12,pose,-26,0,35);
  c.restore();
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
// Rest-pose opaque centre, foot and visible height for each roster sheet (128px cells).
const spriteBounds=[
  [52,122,83],[62,122,80],[61,123,73],[59,123,79],[51,121,70],[64,118,71],[55,123,58],[63,120,50],[67,123,56],[58,123,54],
  [79,120,76],[58,123,61],[68,112,69],[65,109,77],[65,110,86],[59,107,82],[57,123,58],[60,113,93],[62,123,57],[68,123,74],
  [71,117,72],[63,121,69],[57,117,70],[63,108,70],[62,116,88],[67,113,85],[58,116,92],[63,120,77],[60,117,87],[57,109,86],
  [65,103,86],[62,123,61],[59,122,56],[56,123,57],[52,122,52],[60,119,52],[55,123,58],[57,123,50],[46,123,50],[55,123,55],
  [45,123,54],[50,122,42],[61,122,55],[52,123,59],[57,123,56],[59,122,55],[60,123,59],[63,121,55],[65,124,86],[63,124,88],
  [63,124,63],[63,123,79],[63,124,83],[63,124,67],[63,124,71],[63,124,69],[64,124,77],[63,124,75],[64,124,71],[64,124,72],
  [64,124,77],[63,124,76],[63,124,73],[63,124,75],[63,124,73],[63,124,72],[63,124,73],[63,124,70],[63,124,66],[63,124,73],
  [63,124,71],[64,124,71],[63,124,73],[63,124,75],[63,124,73],[63,124,71],[63,124,69],[64,124,69],[64,124,73],[64,124,75],
  [63,124,77],[63,124,71],[64,124,74],[63,124,72],[63,124,72],[63,124,70],[64,124,68],[64,124,67],[64,124,78],[64,124,74],
  [64,124,72],[64,124,69],[63,124,70],[64,124,60],[64,124,65],[63,124,69],[63,124,89],[63,124,87],[63,124,82],[63,124,85],
  [63,124,80],[63,124,77],[63,124,74],[64,124,75],[63,124,95],[63,124,78],[63,124,76],[63,124,76],[63,124,79],[63,124,77],
  [64,124,84],[64,124,79],[63,123,105],[63,124,95],[64,124,83],[64,124,83],[64,124,78],[63,124,85],[64,124,88],[63,124,76],
  [63,124,88],[63,124,84],[64,124,84],[63,124,77],[64,124,74],[64,124,67],[64,124,84],[64,124,78],[64,124,78],[64,124,91],
  [64,124,74],[63,124,74],[64,124,88],[63,124,75],[63,124,66],[59,124,76],[60,109,93],[60,117,93],[56,115,83],[64,121,95],
  [62,122,87],
  [64,122,94],[64,122,106],[64,122,101],[64,122,86]
];
// Ground debris or feathers mark the actual lane. The slash leads left, towards the player.
function paintAmbushBurst(c,u,t){
  c.save();
  if(trailMotionPreference.matches){
    c.globalAlpha*=1-t;
    c.strokeStyle='#ffcf84';c.lineWidth=2;
    c.beginPath();c.moveTo(-13,-4);c.lineTo(-21,-8);c.lineTo(-13,-12);c.stroke();
  }else{
    const air=flying(u),spread=1-(1-t)**3;
    c.globalAlpha*=1-t*t;
    if(!air){
      c.save();c.globalAlpha*=.62*(1-t);
      for(let i=0;i<6;i++){
        const dir=i%2?1:-1, flank=Math.floor(i/2);
        const x=dir*(5+(16+7*flank)*spread),y=-2-(4-flank)*Math.sin(t*Math.PI);
        c.fillStyle=flank===0?'#514135':flank===1?'#ae8d61':'#e0c79c';
        c.beginPath();c.ellipse(x,y,(5+flank*2)*(.55+spread),2+4*Math.sin(t*Math.PI),dir*.17,0,Math.PI*2);c.fill();
      }
      c.restore();
    }
    for(let i=0;i<8;i++){
      const dir=i%2?1:-1;
      const distance=9+(i*13+u.id)%28, rise=8+(i*7)%18;
      const dx=dir*(6+distance*spread),dy=(air?-13:-2)-4*rise*t*(1-t);
      const width=air?8:4+i%3;
      c.fillStyle=air?(i%2?'#eee4ca':'#9c86b0'):(i%2?'#d6b67d':'#725438');
      c.beginPath();c.moveTo(dx,dy);c.lineTo(dx+dir*width,dy-3);
      c.lineTo(dx+dir*(width-2),dy+1);c.lineTo(dx+dir*2,dy+2);c.fill();
    }
    if(t<.65){
      const p=t/.65,tip=-9-46*Math.min(1,p*3),tail=35-27*p,y=-23;
      c.globalAlpha*=1-p;
      c.fillStyle='#992e37';c.beginPath();c.moveTo(tail,y-18);
      c.quadraticCurveTo(-5,y-8,tip,y+11);c.quadraticCurveTo(-3,y+6,tail+8,y-15);c.fill();
      c.strokeStyle='#fff0be';c.lineWidth=2;c.beginPath();c.moveTo(tail,y-15);
      c.quadraticCurveTo(-7,y-2,tip,y+10);c.stroke();
    }
  }
  c.restore();
}
function paintUnit(c,u,x,y,r,phase,afterimage=false) {
  if(u.familiar){
    const sprite=loadSprite('moon-familiar.webp');
    if(!sprite.naturalWidth)return false;
    const frame=Math.floor(g.elapsed*7+u.id)%4;
    const frameSize=sprite.naturalHeight;
    const size=54;
    const bob=Math.sin(g.elapsed*4+u.id)*2.4;
    const lunge=u.strike>0?6*Math.sin(Math.PI*u.strike/.38):0;
    c.save();
    c.translate(x+lunge,y+bob);
    if(u.death){c.globalAlpha=Math.min(1,u.death*2);c.rotate(.55-u.death)}
    c.drawImage(sprite,frame*frameSize,0,frameSize,frameSize,-size/2,-size/2,size,size);
    c.restore();return true;
  }
  const id=rosterId(u),chapter=u.chapterTroop;
  const sheet=chapter?loadSprite('chapter-two-enemies.webp'):unitSheets[id];
  const row=(chapter?u.t:sheetRow(id))*128;
  if(id===12&&catapultParts.naturalWidth){paintCatapult(c,u,x,y,r);return true}
  if (!sheet?.naturalWidth) return false;
  let pose = u.death ? 4 : u.strike > 0 ? Math.min(4,Math.floor((1-u.strike/.38)*5)) : 0;
  const secret=secretUnits[u.adv-firstSecretRecipe];
  if(secret)pose=secretAttackPose(u);
  if(g.warning&&(u===g.boss||u.name==='祭壇蛇后'))pose=g.warning.time>1?1:2;
  if(g.spellImpact&&(u===g.boss||u.name==='祭壇蛇后'))pose=g.spellImpact.life>.3?3:4;
  const ride = !afterimage && u.s===0 && u.k===2 && u.chargeHit && u.moving;
  c.save();
  const direction = u.t !== undefined ? -1 : 1;
  const stride = u.moving ? Math.sin(phase) : 0;
  const glide=secret?.base===14&&!u.death&&!u.aim&&g.elapsed-(u.secretRelease??-10)>.5
    ?Math.sin(phase*.68)*2:0;
  c.translate(x,y+r+stride*1.4+glide);
  if (u.death) {c.globalAlpha=Math.min(1,u.death*2);c.rotate(direction*(.55-u.death));}
  const [center,foot,height]=chapter?[64,122,chapterTroops[u.t].height]:updatedHeights[id]?[64,122,updatedHeights[id]]:spriteBounds[legacySheetIds[id]??id];
  const scale=(secret?.size??40)/height,size=128*scale;
  const left=-center*scale,top=-foot*scale;
  if(u.ambushBand!=null){
    if(u.ambushReveal==null)c.globalAlpha*=.65;
    else if(!afterimage){
      const t=(g.elapsed-u.ambushReveal)/.72;
      if(t>=0&&t<1){
        paintAmbushBurst(c,u,t);
        if(!u.death&&!trailMotionPreference.matches){
          if(t<.36){
            c.save();c.globalAlpha*=.42*(1-t/.36);
            c.drawImage(sheet,2*128,row,128,128,left+14+14*t,top,size,size);
            c.restore();
          }
          c.translate(12*(1-t)**3-9*Math.sin(Math.PI*t),-5*Math.sin(Math.PI*t));
          if(!u.strike)pose=t<.28?2:t<.65?3:4;
        }
      }
    }
  }
  if(!afterimage&&u.t!==undefined&&u.aim!=null&&(u.hit||0)%4===3){
    c.strokeStyle=['#f4c2ff','#ffd382','#cff7ff','#bae88c','#edbeff'][u.t];c.lineWidth=2;
    c.beginPath();c.arc(0,-r, r+4, -2.7,-.4);c.stroke();
  }
  if (ride){c.strokeStyle='#ffe2a1';for(let j=0;j<3;j++){c.globalAlpha=.5-j*.1;c.beginPath();c.moveTo(-r-j*3,-5-j*6);c.lineTo(-r-9-j*5,-5-j*6);c.stroke();}c.globalAlpha=1;}

  if(ride){for(let i=3;i>0;i--){c.globalAlpha=.07*i;c.drawImage(sheet,0,row,128,128,left-i*6,top,size,size);}c.globalAlpha=1;}
  if(chapter&&u.detachment!=null&&!afterimage&&!u.death){
    c.fillStyle=chapterTroops[u.t].color;
    for(let i=0;i<2;i++){c.beginPath();c.moveTo(-7+7*i,1);c.lineTo(-4+7*i,-2);c.lineTo(-1+7*i,1);c.lineTo(-4+7*i,4);c.fill()}
  }
  c.drawImage(sheet,pose*128,row,128,128,left,top,size,size);
  c.restore();return true;
}
// Sample movement in battle time so a held formation never leaves a silhouette.
const trailMotionPreference=matchMedia('(prefers-reduced-motion: reduce)');
let trailOrigins=null;
function paintBulletTrails(c){
  if(!choosingCards()||trailMotionPreference.matches){trailOrigins=null;return}
  if(!trailOrigins)trailOrigins=new WeakMap();
  c.save();
  c.imageSmoothingEnabled=false;
  c.globalAlpha=.21;
  function soldier(u){
    const x=u.x,y=bodyY(u),last=trailOrigins.get(u);
    if(!last){trailOrigins.set(u,{x,y});return}
    const dx=x-last.x,dy=y-last.y;
    last.x=x;last.y=y;
    const step=Math.hypot(dx,dy);
    if(!u.moving||u.hp<=0||!step||step>8)return;
    const offset=7/step;
    paintUnit(c,u,x+((u.id%3)-1)*2-dx*offset,y-dy*offset,21.25,g.elapsed*10+u.id-.5,true);
  }
  g.units.forEach(soldier);
  g.enemies.forEach(soldier);
  c.globalAlpha=1;
  for(const p of g.shots){
    if(p.chapter||p.siege||p.stone||p.magic||p.dragon||p.secret!=null)continue;
    const t=1-p.time/.24,dx=p.to-p.x,dy=p.ty-p.y;
    const slope=dy-9*Math.PI*Math.cos(Math.PI*t);
    const speed=Math.hypot(dx,slope);
    if(!speed||t<=0)continue;
    const x=p.x+dx*t,y=p.y+dy*t-9*Math.sin(Math.PI*t);
    const length=Math.min(27,t*speed),tx=x-length*dx/speed,ty=y-length*slope/speed;
    const ink=c.createLinearGradient(tx,ty,x,y);
    ink.addColorStop(0,'transparent');ink.addColorStop(1,p.enemy?'#ffafa289':'#ffe7ac99');
    c.strokeStyle=ink;c.lineWidth=2;c.beginPath();c.moveTo(tx,ty);c.lineTo(x,y);c.stroke();
  }
  c.restore();
}
function motionGallery(id) {
  const tile=document.createElement('div');tile.className='motionPortrait';
  if(id>=141){tile.classList.add('secretPortrait');tile.style.backgroundSize='800% 100%'}
  else if(id!==12&&siegeRows.has(id)){
    const {row,rows}=siegeRows.get(id);tile.style.backgroundSize='500% '+(100*rows)+'%';
    tile.style.setProperty('--row',100*row/(rows-1)+'%');
  }else if(id>=48&&id<136){tile.style.backgroundSize='500% 800%';tile.style.setProperty('--row',sheetRow(id)*100/7+'%');}
  tile.style.backgroundImage=unitSheets[id]===firstFusionSheet?'var(--first-fusion-sheet)':'url('+unitSheets[id].src+')';return tile;
}
function enemyTechnique(u,v) {
  if(u.chapterTroop)return chapterTechnique(u,v);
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
const calmScenery=matchMedia('(prefers-reduced-motion: reduce)');
const realmFocus=[.48,.25,.66,.49,.52,.77,.72,.52,.53];
function paintRealm(c,w,h,wave,time) {
  if(calmScenery.matches)time=0;
  wave=encounter(wave)?.realm??wave;
  if(!realmAtlas.naturalWidth)return;
  const rowH=realmAtlas.height/9;
  const viewWidth=realmAtlas.width-Math.round(realmAtlas.width*.10);
  const cropWidth=Math.min(viewWidth,rowH*w/h*1.25);
  const cropX=(viewWidth-cropWidth)*realmFocus[wave-1];
  c.drawImage(realmAtlas,cropX,(wave-1)*rowH+2,cropWidth,rowH-4,0,0,w,158);
  if(roads.naturalWidth)c.drawImage(roads,0,148,w,h-148);
  c.save();
  c.fillStyle='#10132438';c.fillRect(0,0,w,h);
  function effect(row,frame,x,y,width,height,alpha) {
    if(!weatherAtlas.naturalWidth)return;
    const fw=weatherAtlas.width/6,fh=weatherAtlas.height/4;
    c.globalAlpha=alpha;c.drawImage(weatherAtlas,frame*fw,row*fh,fw,fh,x,y,width,height);
  }
  const type=[3,1,1,3,3,2,1,1,2][wave-1];
  for(let i=0;i<3;i++)effect(type,i*2,210+i*233,104+(i%2)*11,70,49,.95);

  // Only sky effects use the battle clock. The painted skyline and both roads stay anchored.
  const skyHeight=84,cloudWidth=255;
  c.beginPath();c.rect(0,0,w,skyHeight);c.clip();
  for(let i=0;i<4;i++){
    const x=(time*(8+i*2)+i*(w+cloudWidth)/4)%(w+cloudWidth)-cloudWidth;
    effect(0,(Math.floor(time*4)+i)%6,x,3+i*7,cloudWidth,59,.65);
  }
  const snow=wave===8,rain=wave===3;
  c.fillStyle=snow?'#effbff':wave===6||wave===9?'#dab2ff':'#ffca82';
  c.strokeStyle='#c4ddef';c.lineWidth=1;
  if(wave!==4)for(let i=0;i<12;i++){
    const x=(i*137+time*(rain?48:19))%w;
    const phase=i*73+time*(rain?124:snow?39:-23);
    const y=(phase%skyHeight+skyHeight)%skyHeight;
    c.globalAlpha=.52+.20*Math.sin(i+time);
    if(rain){c.beginPath();c.moveTo(x,y);c.lineTo(x-3,y+9);c.stroke();}
    else c.fillRect(x,y,snow?2.5:2,snow?2.5:1.8);
  }
  c.restore();
}

let trailLayer;
function paintGateRoads(c){
  if(!trailLayer){
    trailLayer=document.createElement('canvas');trailLayer.width=260;trailLayer.height=300;
    const t=trailLayer.getContext('2d');
    t.lineCap='round';t.beginPath();t.moveTo(gateFork-23,265);
    t.bezierCurveTo(gateFork+9,265,upperRoad-12,195,upperRoad+5,195);t.lineTo(upperRoad+16,195);
    for(const [width,color] of [[15,'#6b574738'],[10,'#bea48247'],[5,'#b8a07b52']]){
      t.lineWidth=width;t.strokeStyle=color;t.stroke();
    }
  }
  c.drawImage(trailLayer,0,0);c.save();c.translate(960,0);c.scale(-1,1);c.drawImage(trailLayer,0,0);c.restore();
}
function paintFlightDeck(c,hostile){
  c.save();if(hostile){c.translate(960,0);c.scale(-1,1)}
  c.translate(hostile?enemyAirDeck:airDeck,130);
  c.strokeStyle='#443c34';c.lineWidth=4;
  for(const x of [-23,-12]){c.beginPath();c.moveTo(x,0);c.lineTo(-34,hostile?38:18);c.stroke()}
  c.fillStyle=hostile?'#834d42':'#496f77';
  c.beginPath();c.moveTo(-38,-7);c.lineTo(-3,-7);c.lineTo(7,-2);c.lineTo(-32,-2);c.fill();
  c.fillStyle='#ceab67';c.fillRect(-32,-2,39,3);
  c.strokeStyle='#bc9451';c.lineWidth=2;c.beginPath();c.moveTo(-37,-6);c.lineTo(-37,-14);c.lineTo(-9,-14);c.lineTo(-9,-7);c.stroke();
  c.restore();
}
function paintEnemyKeep(c,keep){
  if(enemyKeeps.naturalWidth)c.drawImage(enemyKeeps,0,0,256,256,782,85,178,180);
  else if(forts.naturalWidth){c.save();c.translate(960,85);c.scale(-1,1);c.drawImage(forts,256,0,256,256,0,0,178,180);c.restore()}
  paintFlightDeck(c,true);
  if(keep){c.save();c.translate(960,0);c.scale(-1,1);paintKeepGuns(c,keep.volley);c.restore()}
}
// Separate mounts let all three guns recoil and fire in the same frame.
const keepGuns=[
  {x:52,y:156,aimY:174,arc:26},
  {x:75,y:164,aimY:244,arc:30},
  {x:34,y:143,aimY:92,arc:19}
];
function gunAngle(gun,targetX){
  return Math.atan2(gun.aimY-gun.arc*Math.PI-gun.y,targetX-gun.x);
}
function paintKeepGuns(c,volley){
  const age=volley?g.elapsed-volley.at:1;
  keepGuns.forEach((gun,lane)=>{
    const angle=gunAngle(gun,volley?.aim[lane]??410);
    const kick=age<.19?4*(1-age/.19):0;
    c.save();c.translate(gun.x,gun.y);
    c.fillStyle='#444850';c.strokeStyle='#302d35';c.lineWidth=1.5;
    c.fillRect(-7,0,15,6);c.strokeRect(-7,0,15,6);
    c.rotate(angle);c.translate(-kick,0);
    const metal=c.createLinearGradient(0,-3,0,3);
    metal.addColorStop(0,'#e3c180');metal.addColorStop(.36,'#9c8050');metal.addColorStop(1,'#493e34');
    c.fillStyle=metal;c.fillRect(-4,-3,22,6);
    c.fillStyle='#e1b971';c.fillRect(1,-4,3,8);c.fillRect(15,-4,4,8);
    c.fillStyle='#382e2e';c.fillRect(18,-2,2,4);
    if(age<.14){
      const flare=1-age/.14;
      c.fillStyle='#ffd067';c.beginPath();c.moveTo(19,-2);
      c.lineTo(26,-5*flare);c.lineTo(22+18*flare,0);c.lineTo(26,5*flare);c.lineTo(19,2);c.fill();
      c.fillStyle='#fff9ce';c.fillRect(19,-1,10*flare,2);
    }
    c.restore();
  });
}
function paintKeepVolley(c,volley,hostile=false){
  const age=g.elapsed-volley.at;
  c.save();if(hostile){c.translate(960,0);c.scale(-1,1)}c.lineCap='round';
  if(age<keepDefence.flight){
    const t=Math.max(0,age/keepDefence.flight),tail=Math.max(0,t-.12);
    keepGuns.forEach((gun,lane)=>{
      const end=volley.aim[lane],angle=gunAngle(gun,end);
      const startX=gun.x+19*Math.cos(angle),startY=gun.y+19*Math.sin(angle);
      const y=p=>startY+(gun.aimY-startY)*p-gun.arc*Math.sin(Math.PI*p);
      const x=startX+(end-startX)*t;
      c.beginPath();c.moveTo(startX+(end-startX)*tail,y(tail));c.lineTo(x,y(t));
      c.strokeStyle='#864b2c';c.lineWidth=4;c.stroke();c.strokeStyle=hostile?'#ff8475':'#ffd277';c.lineWidth=2;c.stroke();
      c.fillStyle='#fff5be';c.beginPath();c.arc(x,y(t),2.7,0,2*Math.PI);c.fill();
    });
  }else{
    const p=Math.min(1,(age-keepDefence.flight)/(keepDefence.duration-keepDefence.flight));
    c.globalAlpha=1-p;
    const burst=(x,y,r)=>{
      c.beginPath();c.ellipse(x,y,3+r*p,3+r*p*.62,0,0,Math.PI*2);
      c.fillStyle='rgba(255,148,47,.32)';c.fill();c.strokeStyle='#ffdf9e';c.lineWidth=2.5-p;c.stroke();
      c.fillStyle='#fff4c8';
      for(let i=0;i<5;i++){
        const a=i*2.4;c.fillRect(x+Math.cos(a)*(5+r*p),y+Math.sin(a)*(5+r*p)-4*p,2,2);
      }
    };
    volley.aim.forEach((x,lane)=>burst(x,keepGuns[lane].aimY,21));
    for(const hit of volley.impacts||[])burst(hit.x,hit.y,9);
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
    if(k===0){
      if(forts.naturalWidth)c.drawImage(forts,0,0,256,256,0,85,180,180);
      paintFlightDeck(c,false);
      paintKeepGuns(c,v.volley);
    }else if(k===1){paintEnemyKeep(c,v)
    }else if(enemyKeeps.naturalWidth){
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
