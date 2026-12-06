const soundStage=(()=>{
  let ctx,voice,pending=null,muted=false,nextLine=0,lastHit=0;
  const tracks=['court','battle'].map(name=>{const a=new Audio('art/'+name+'.mp3');a.loop=true;a.volume=0;return a;});
  let scene=0;
  const banks=new Map(),loading=new Set();
  function loadBank(key){
    if(banks.has(key)){
      const bank=banks.get(key);banks.delete(key);banks.set(key,bank);
      return;
    }
    if(loading.has(key))return;
    loading.add(key);
    const path=key==='sword'?'art/sword-jp.mp3':'art/cast-'+key+'.mp3?v=3449';
    fetch(path).then(r=>{if(!r.ok)throw Error('Voice bank '+r.status);return r.arrayBuffer()})
      .then(b=>ctx.decodeAudioData(b)).then(b=>{
        banks.set(key,b);
        if(banks.size>8)banks.delete(banks.keys().next().value);
      })
      .catch(()=>{}).finally(()=>loading.delete(key));
  }
  function activate(){
    if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();window.battleAudio=ctx;}
    ctx.resume().catch(()=>{});

    if(profile().sound)tracks[scene].play().catch(()=>{});
  }
  function tone(f,to,len,volume,wave='triangle',delay=0){
    if(!ctx||ctx.state!=='running'||muted||document.hidden)return;
    const o=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime+delay;
    o.type=wave;o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(to,now+len);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+len);
    o.connect(gain).connect(ctx.destination);o.start(now);o.stop(now+len+.01);
  }
  let bladeNoise;
  function ambush(){
    if(!ctx||ctx.state!=='running'||muted||document.hidden||!profile().sound)return;
    if(!bladeNoise){
      bladeNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.19),ctx.sampleRate);
      const samples=bladeNoise.getChannelData(0);
      for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
    }
    const now=ctx.currentTime,blade=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
    blade.buffer=bladeNoise;filter.type='bandpass';filter.Q.value=1.2;
    filter.frequency.setValueAtTime(780,now);filter.frequency.exponentialRampToValueAtTime(4100,now+.075);
    filter.frequency.exponentialRampToValueAtTime(1450,now+.18);
    gain.gain.setValueAtTime(.001,now);gain.gain.exponentialRampToValueAtTime(.22,now+.045);
    gain.gain.exponentialRampToValueAtTime(.001,now+.18);
    blade.connect(filter);filter.connect(gain);gain.connect(ctx.destination);blade.start(now);
    tone(164,54,.23,.14,'sine',.048);
    tone(372,114,.11,.065,'triangle',.05);
    tone(1820,1300,.12,.026,'sine',.065);
  }
  function skillRite(kind){
    if(!profile().sound)return;
    if(kind==='fusion'){
      tone(138,470,.48,.065,'triangle');tone(196,620,.43,.05,'sine',.17);
      tone(554,554,.32,.06,'triangle',.68);tone(831,831,.48,.046,'sine',.76);
    }else{
      [480,640,960].forEach((f,i)=>tone(f,f*1.015,.12,.075,'sine',i*.18));
      tone(160,980,.27,.05,'sawtooth',.47);tone(1152,768,.45,.045,'sine',.75);
    }
  }
  function intro(id){return voiceCues[id]}
  // IDs 0–140 are deployments; the original sword cues keep IDs 141–142 in saves.
  function combatCue(id,wounded){return 141+2*id+Number(wounded)}
  function call(id,priority){
    if(!ctx||muted||document.hidden||!voiceCues[id]||g.spokenLines?.includes(id))return;
    if(pending&&priority<=pending.priority)return;
    if(priority===0&&(voice||ctx.currentTime<nextLine))return;
    loadBank(intro(id).bank);
    pending={id,priority,expires:ctx.currentTime+(priority>0?2.2:.8)};
  }
  function voiceId(u){return secretUnits[u.adv-firstSecretRecipe]?.base??rosterId(u)}
  function deploy(u,withTone=true){
    if(!ctx||muted)return;
    if(withTone)tone(u.t===undefined?440:160,u.t===undefined?660:115,.12,.035);
    call(voiceId(u),1);
  }
  function enemyCue(t){call(136+t,3)}
  function heal(u){call(voiceId(u),2)}
  function technique(u){call(voiceId(u),2)}
  function strike(u){
    if(!ctx)return;
    if(!u.familiar){
      const wounded=u.hp<=u.max/2;
      call(combatCue(voiceId(u),wounded),wounded?2:0);
    }
    if(ctx.currentTime<lastHit)return;
    lastHit=ctx.currentTime+.09;
    if(u.s===0&&u.k===2)tone(115,40,.19,.1);
    else if(u.range<80)tone(320,55,.095,.055,'sawtooth');
    else if(u.s===2)tone(490,880,.19,.045,'sine');
    else tone(1000,160,.1,.035);
  }
  function clear(){pending=null;preview=null;nextLine=0;if(voice){try{voice.stop();}catch{}voice=null;}}
  let lastMode='';
  let preview=null;
  function audition(id){activate();clear();if(profile().sound){preview=intro(id);loadBank(preview.bank)}}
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
    if(voice)return;
    if(pending && ctx.currentTime>pending.expires)pending=null;
    if(!preview && (!pending || mode!=='battle' || ctx.currentTime<nextLine))return;
    const id=preview?null:pending.id;
    const cue=preview || intro(id),bank=banks.get(cue.bank);
    if(!bank)return;
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    pending=null;
    preview=null;voice=source;source.buffer=bank;gain.gain.value=.94;source.connect(gain).connect(ctx.destination);
    source.onended=()=>{if(voice===source)voice=null;};source.start(0,cue.start,cue.duration);
    if(id!==null)(g.spokenLines??=[]).push(id);
    nextLine=ctx.currentTime+cue.duration+1.5;
  }
  document.addEventListener('pointerdown',activate,{once:true});document.addEventListener('keydown',activate,{once:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){tracks.forEach(a=>a.pause());clear();}});
  return {intro,combatCue,enemyCue,skillRite,ambush,deploy,strike,technique,heal,tone,clear,update,audition};
})();
