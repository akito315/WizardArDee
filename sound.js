const soundStage=(()=>{
  let ctx,bank,loading,voice,queue=[],muted=false,nextLine=0,lastHit=0;
  const tracks=['court','battle'].map(name=>{const a=new Audio('art/'+name+'.mp3');a.loop=true;a.volume=0;return a;});
  let scene=0;
  function activate(){
    if(!ctx){ctx=new (window.AudioContext||window.webkitAudioContext)();window.battleAudio=ctx;}
    ctx.resume().catch(()=>{});
    if(!loading)loading=fetch('art/voices.mp3').then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(b=>bank=b).catch(()=>{loading=null;});
    if(profile().sound)tracks[scene].play().catch(()=>{});
  }
  function tone(f,to,len,volume,wave='triangle'){
    if(!ctx||ctx.state!=='running'||muted||document.hidden)return;
    const o=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
    o.type=wave;o.frequency.setValueAtTime(f,now);o.frequency.exponentialRampToValueAtTime(to,now+len);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+len);
    o.connect(gain).connect(ctx.destination);o.start();o.stop(now+len+.01);
  }
  function deploy(u){const id=rosterId(u);if(!ctx||muted)return;
    tone(u.t===undefined?440:160,u.t===undefined?660:115,.12,.035);
    if(!queue.includes(id)){if(u.t===undefined)queue.splice(queue.findIndex(x=>x>=48)<0?queue.length:queue.findIndex(x=>x>=48),0,id);else queue.push(id);}
    queue=queue.slice(0,7);
  }
  function strike(u){if(!ctx||ctx.currentTime<lastHit)return;lastHit=ctx.currentTime+.09;
    if(u.s===0&&u.k===2)tone(115,40,.19,.1);
    else if(u.range<80)tone(320,55,.095,.055,'sawtooth');
    else if(u.s===2)tone(490,880,.19,.045,'sine');
    else tone(1000,160,.1,.035);
  }
  function clear(){queue=[];if(voice){try{voice.stop();}catch{}voice=null;}}
  let lastMode='';
  let preview=null;
  function audition(id){activate();clear();preview=id;}
  function update(){
    if(!ctx||!g)return;
    muted=!profile().sound||document.hidden;
    const mode=g.mode;
    if((mode==='end'||mode==='title')&&mode!==lastMode)clear();
    lastMode=mode;scene=['title','ready','end'].includes(mode)?0:1;
    tracks.forEach((a,i)=>{const target=muted||i!==scene?0:(voice?.14:.28)*(mode==='pause'?.45:1);
      a.volume=Math.max(0,Math.min(1,a.volume+Math.sign(target-a.volume)*Math.min(.04,Math.abs(target-a.volume))));
      if(target&&a.paused)a.play().catch(()=>{});if(!target&&!a.volume&&!a.paused)a.pause();});
    if(muted){clear();return;}
    if(!bank||voice)return;
    if(preview===null&&(!queue.length||mode!=='battle'||ctx.currentTime<nextLine))return;
    const cue=voiceCues[preview??queue.shift()],source=ctx.createBufferSource(),gain=ctx.createGain();
    preview=null;voice=source;source.buffer=bank;gain.gain.value=.65;source.connect(gain).connect(ctx.destination);
    source.onended=()=>{if(voice===source)voice=null;};source.start(0,cue.start,cue.duration);nextLine=ctx.currentTime+cue.duration+.12;
  }
  document.addEventListener('pointerdown',activate,{once:true});document.addEventListener('keydown',activate,{once:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){tracks.forEach(a=>a.pause());clear();}});
  return {deploy,strike,tone,clear,update,audition};
})();
