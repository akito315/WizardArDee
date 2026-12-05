const soundStage=(()=>{
  let ctx,bank,loading,voice,pending=null,muted=false,nextLine=0,lastHit=0;
  const tracks=['court','battle'].map(name=>{const a=new Audio('art/'+name+'.mp3');a.loop=true;a.volume=0;return a;});
  let scene=0;
  function activate(){
    if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();window.battleAudio=ctx;}
    ctx.resume().catch(()=>{});
    if(!loading)loading=fetch('art/battle-cast.mp3?v=346').then(r=>{if(!r.ok)throw new Error('Voice bank '+r.status);return r.arrayBuffer()}).then(b=>ctx.decodeAudioData(b)).then(b=>bank=b).catch(()=>{loading=null;});
    if(profile().sound)tracks[scene].play().catch(()=>{});
  }
  function tone(f,to,len,volume,wave='triangle',delay=0){
    if(!ctx||ctx.state!=='running'||muted||document.hidden)return;
    const o=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime+delay;
    o.type=wave;o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(to,now+len);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+len);
    o.connect(gain).connect(ctx.destination);o.start(now);o.stop(now+len+.01);
  }
  function skillRite(kind){
    if(!profile().sound)return;
    if(kind==='promotion'){
      tone(138,470,.48,.065,'triangle');tone(196,620,.43,.05,'sine',.17);
      tone(554,554,.32,.06,'triangle',.68);tone(831,831,.48,.046,'sine',.76);
    }else{
      [480,640,960].forEach((f,i)=>tone(f,f*1.015,.12,.075,'sine',i*.18));
      tone(160,980,.27,.05,'sawtooth',.47);tone(1152,768,.45,.045,'sine',.75);
    }
  }
  const roleBySuit = ['swordwoman','princess','witch','princess'];
  const previous = new Map();
  function roleFor(id) {
    if (id >= 136) return ['swordwoman','princess','witch','necromancer-oldwoman','necromancer-oldwoman'][id-136];
    const adv = id-16;
    if (id===8 || adv===3 || adv===7 || (adv>=12 && styles[adv-12]===2)) return 'healer';
    const suit = adv<0 ? id>>2 : ADV[adv][2];
    return roleBySuit[suit];
  }
  function intro(id) {
    return recordedCast[roleFor(id)][id%2 ? 'start2' : 'start1'];
  }
  function call(role, events, priority) {
    if(!ctx || muted || document.hidden || (pending && priority<pending.priority))return;
    if(priority===0 && (voice || pending || ctx.currentTime<nextLine))return;
    const key=role+events[0];
    const options=events.filter(e=>e!==previous.get(key) && recordedCast[role][e]);
    const choice=options.length ? options[Math.floor(Math.random()*options.length)] : events[0];
    previous.set(key,choice);
    pending={cue:recordedCast[role][choice],priority,expires:ctx.currentTime+(priority>0?2.2:.8)};
  }
  function deploy(u){
    if(!ctx||muted)return;
    tone(u.t===undefined?440:160,u.t===undefined?660:115,.12,.035);
    if(u.t===undefined)call(roleFor(rosterId(u)),['start1','start2'],1);
  }
  function enemyCue(t){call(roleFor(136+t),['start1','start2'],3);}
  function heal(u){if(roleFor(rosterId(u))==='healer')call('healer',['special1'],2);}
  function technique(u){
    const role=roleFor(rosterId(u));
    if(role==='swordwoman')call(role,['special1','special3'],2);
    else if(role==='princess')call(role,['special3'],2);
    else if(role==='witch')call(role,['attack2','attack3'],2);
  }
  function strike(u){if(!ctx||ctx.currentTime<lastHit)return;lastHit=ctx.currentTime+.09;
    if(u.t===undefined && !u.familiar && u.hit%3===0)call(roleFor(rosterId(u)),['attack1','attack2','attack3'],0);
    if(u.s===0&&u.k===2)tone(115,40,.19,.1);
    else if(u.range<80)tone(320,55,.095,.055,'sawtooth');
    else if(u.s===2)tone(490,880,.19,.045,'sine');
    else tone(1000,160,.1,.035);
  }
  function clear(){pending=null;preview=null;nextLine=0;if(voice){try{voice.stop();}catch{}voice=null;}}
  let lastMode='';
  let preview=null;
  function audition(id){activate();clear();preview=intro(id);}
  function update(){
    if(!ctx||!g)return;
    muted=!profile().sound||document.hidden;
    const mode=g.mode;
    if(lastMode&&(mode==='end'||mode==='title')&&mode!==lastMode)clear();
    lastMode=mode;scene=['title','ready','end'].includes(mode)?0:1;
    tracks.forEach((a,i)=>{const target=muted||i!==scene?0:(voice?.09:.25)*(mode==='pause'?.45:1);
      a.volume=Math.max(0,Math.min(1,a.volume+Math.sign(target-a.volume)*Math.min(.04,Math.abs(target-a.volume))));
      if(target&&a.paused)a.play().catch(()=>{});if(!target&&!a.volume&&!a.paused)a.pause();});
    if(muted){clear();return;}
    if(!bank||voice)return;
    if(pending && ctx.currentTime>pending.expires)pending=null;
    if(!preview && (!pending || mode!=='battle' || ctx.currentTime<nextLine))return;
    const cue=preview || pending.cue,source=ctx.createBufferSource(),gain=ctx.createGain();
    pending=null;
    preview=null;voice=source;source.buffer=bank;gain.gain.value=.94;source.connect(gain).connect(ctx.destination);
    source.onended=()=>{if(voice===source)voice=null;};source.start(0,cue.start,cue.duration);nextLine=ctx.currentTime+cue.duration+1.5;
  }
  document.addEventListener('pointerdown',activate,{once:true});document.addEventListener('keydown',activate,{once:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){tracks.forEach(a=>a.pause());clear();}});
  return {intro,enemyCue,skillRite,deploy,strike,technique,heal,tone,clear,update,audition};
})();
