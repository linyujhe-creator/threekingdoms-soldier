// 戰鬥配樂與號角共用既有的 Web Audio context、war/fx 音量與靜音設定。
export function addBattlefieldMusic(music, {loop, signal}) {
  const baseWant=music.want.bind(music), baseUnlock=music.unlock.bind(music),
    baseSetVolume=music.setVolume.bind(music), baseState=music.state.bind(music);
  const tracks={loop:{encoded:loop},signal:{encoded:signal}};
  let desired=baseState().want, score=null, cue=null, pendingSignal=false;
  const level=k=>(music.volume(k)/100)**2*.8;
  const bytes=base64=>Uint8Array.from(atob(base64),ch=>ch.charCodeAt(0)).buffer;

  function load(track,ctx) {
    if(track.buffer||track.pending||track.failed)return;
    track.pending=true;
    Promise.resolve().then(()=>ctx.decodeAudioData(bytes(track.encoded))).then(
      buffer=>{track.pending=false;track.buffer=buffer;sync();},
      ()=>{track.pending=false;track.failed=true;},
    );
  }

  function stop(record,fade) {
    if(!record)return;
    const time=music.context().currentTime;
    record.gain.gain.cancelScheduledValues(time);
    record.gain.gain.setTargetAtTime(0,time,fade/4);
    record.source.stop(time+fade);
  }

  function play(ctx,buffer,volume,looped,fade) {
    const source=ctx.createBufferSource(),gain=ctx.createGain(),time=ctx.currentTime;
    source.buffer=buffer;source.loop=looped;source.connect(gain);gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0,time);
    gain.gain.linearRampToValueAtTime(volume,time+fade);
    const record={source,gain};
    source.onended=()=>{
      source.disconnect();gain.disconnect();
      if(cue===record)cue=null;
      if(score===record)score=null;
    };
    source.start();
    return record;
  }

  function sync() {
    const ctx=music.context();
    if(desired!=='war'||!ctx||ctx.state==='closed')return;
    if(music.volume('war')>0){
      load(tracks.loop,ctx);
      if(tracks.loop.buffer && !score) {
        baseWant(null);
        score=play(ctx,tracks.loop.buffer,level('war')*.86,true,.62);
      }
    } else if(score){stop(score,.22);score=null;}
    if(pendingSignal&&music.volume('fx')>0){
      load(tracks.signal,ctx);
      if(tracks.signal.buffer){
        pendingSignal=false;
        cue=play(ctx,tracks.signal.buffer,level('fx')*.56,false,.035);
      }
    }
  }

  music.want=next=>{
    if(next===desired)return;
    desired=next;
    if(next==='war'){
      pendingSignal=music.volume('fx')>0;
      baseWant(tracks.loop.buffer?null:'war');
      sync();
    } else {
      pendingSignal=false;
      stop(score,.55);score=null;
      stop(cue,.14);cue=null;
      baseWant(next);
    }
  };
  music.unlock=()=>{
    baseUnlock();
    sync();
  };
  music.setVolume=(key,value)=>{
    baseSetVolume(key,value);
    if(key==='war'&&score&&level(key)>0){
      score.gain.gain.setTargetAtTime(level(key)*.86,music.context().currentTime,.05);
    }
    if(key==='fx'){
      if(!level(key))pendingSignal=false;
      if(cue)cue.gain.gain.setTargetAtTime(level(key)*.56,music.context().currentTime,.05);
    }
    sync();
  };
  music.state=()=>{
    const old=baseState();
    return {...old,want:desired,playing:score?'war':old.playing};
  };
  return music;
}
