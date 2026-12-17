const $=id=>document.getElementById(id),icon=name=>'<i data-lucide="'+name+'"></i>',icons=()=>lucide.createIcons(),range=n=>Array.from({length:n},(_,i)=>i),options=a=>a.map(n=>'<option>'+n+'</option>').join(''),esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const names=['Betty','Walter','Mabel','Ruby','Frank','Irene','Ella','Arthur','Clara'],types=['Kick','Snare','Hi-hat','Bass','Clap','Tom','Synth','Bell'],symbols=['circle-dot','drum','disc-3','audio-waveform','hand','drum','piano','bell'],colors=['#3df4ed','#ff65b0','#ffb35f','#69b6e8','#fd9873','#78b3ff','#ffe679','#93ffbf'],genres=['Reggae','Rock','Country','Pop','Hip-hop','Funk','Jazz','Blues','Classical','House','Drum and bass','Ambient','Afrobeat','Bossa nova','Experimental'],empty=n=>range(n).map(()=>Array(16).fill(0)),pick=a=>a[Math.floor(Math.random()*a.length)]
const track=t=>({t,m:false,solo:false,v:80,k:[50,60,45]}),fresh=(id=1)=>Arrangement.single({id,name:pick(names),genre:'House',section:'Intro',bpm:120,click:false,tracks:range(4).map(track)},'Intro',[empty(4)])
const primary=[8,9,10,11,4,5,7,6]
const slotOf=tr=>tr.slot??primary[tr.t]
let s=fresh(),bar=0,sel=0,undo=[],redo=[],volume=.72,ctx,playing=false,rec=false,replace=false,step=0,next=0,timer,epoch=0,toastTimer
let layouts={}
try{
 const saved=JSON.parse(localStorage.studioPadLayouts||'{}')
 for(const genre of genres){
   const layout=saved?.[genre]
   if(layout&&(layout.kit===undefined||genres.includes(layout.kit))&&(layout.pads===undefined||Arrangement.validPads(layout.pads)))layouts[genre]=layout
 }
}catch{}
function saveLayouts(){
 try{localStorage.studioPadLayouts=JSON.stringify(layouts);return true}catch{return false}
}
const recoveryKeys=[]
let autosaveBlocked=false
try{
  const raw=localStorage.studioV1
  for(const key of Object.keys(localStorage)){
    if(/^studioRecovery[0-9]+$/.test(key))recoveryKeys.push(key)
  }
  if(raw!==undefined){
    try{s=Arrangement.validate(JSON.parse(raw))}
    catch{
      // Never replace the only copy, even if the storage quota is exhausted.
      let key='studioRecovery'+Date.now()
      while(localStorage[key]!==undefined)key+='0'
      try{
        localStorage[key]=raw
        if(localStorage[key]!==raw)throw Error('Backup failed')
        recoveryKeys.push(key)
      }catch{
        autosaveBlocked=true
        recoveryKeys.push('studioV1')
      }
    }
  }
}catch{autosaveBlocked=true}
function toast(msg){$('toast').textContent=msg;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,2300)}
function save(){
 if(autosaveBlocked){$('saved').textContent='Autosave off · Save a copy';return}
 try{localStorage.studioV1=JSON.stringify(s);$('saved').innerHTML=icon('cloud-check')+'Saved locally'}catch{$('saved').textContent='Save failed'}icons()}
function before(){undo.push(structuredClone({song:s,layouts}));if(undo.length>80)undo.shift();redo=[]}
function change(f){before();f();draw();save();if(showingCode)renderCode()}
function historyMove(forward){
 const from=forward?redo:undo,to=forward?undo:redo
 if(!from.length)return
 stopSong()
 to.push({song:s,layouts})
 const previous=from.pop()
 s=previous.song
 layouts=previous.layouts
 saveLayouts()
 draw()
 save()
 if(showingCode)renderCode()
}
$('genre').innerHTML=options(genres);$('section').innerHTML=options(Arrangement.roles)
$('genre').onchange=()=>resetType($('genre').value,playing&&!rec)
$('section').onchange=()=>change(()=>part().role=$('section').value)
$('voice').onchange=()=>{sel=$('voice').selectedIndex;instrument()}
function tempo(n){change(()=>s.bpm=Math.min(220,Math.max(45,Math.round(+$('bpm').value+n)||120)))}
let live=false
function liveMode(){
 live=!live
 $('toast').hidden=true
 $('studio').classList.toggle('live',live)
 $('live').setAttribute('aria-pressed',String(live))
 $('live').textContent=live?'Studio':'Live'
 $('live').title=live?'Return to the editor':'Show the performance view'
 if(live)switchView('studio')
 window.scrollTo(0,0)
}
const genreArt={
  'Reggae':['scenes/island.svg?v=3f29e755a336', 'scenes/dub.svg?v=fbe65517b218'],
  'Rock':['scenes/stage.svg?v=492634fe8f7e', 'scenes/amp.svg?v=e3fc9f599311'],
  'Country':['scenes/desert.svg?v=ba0789d6d7d9', 'scenes/prairie.svg?v=ab0d0f9b3e4f'],
  'Pop':['scenes/mixtape.svg?v=d44302b5541b', 'scenes/starburst.svg?v=d1cb3d5a63a3'],
  'Hip-hop':['scenes/city.svg?v=28384e8f0744', 'scenes/decks.svg?v=6e9180e794f3'],
  'Funk':['scenes/groove.svg?v=12643dc498d0', 'scenes/brass.svg?v=f66fdfe5e377'],
  'Jazz':['scenes/club.svg?v=f95ba76f441c', 'scenes/sax.svg?v=9248989cf26f'],
  'Blues':['scenes/delta.svg?v=635fa1e09ece', 'scenes/slide.svg?v=6df175a47c43'],
  'Classical':['scenes/hall.svg?v=795608003090', 'scenes/sonata.svg?v=a7222ab06fd6'],
  'House':['scenes/coast.svg?v=2f248820089c', 'scenes/clubhouse.svg?v=cce5e86ae816'],
  'Drum and bass':['scenes/breakbeat.svg?v=e333e1a45a76', 'scenes/tunnel.svg?v=79b72c394347'],
  'Ambient':['scenes/aurora.svg?v=ce172af1e43b', 'scenes/lake.svg?v=6a58f4541f89'],
  'Afrobeat':['scenes/djembe.svg?v=8dddfb80a6ba', 'scenes/savanna.svg?v=6c2bd2668ba2'],
  'Bossa nova':['scenes/lagoon.svg?v=390804c94c4a', 'scenes/nylon.svg?v=de81f729dda5'],
  'Experimental':['scenes/ridge.svg?v=dca083c4fe44', 'scenes/phase.svg?v=82a76382181a']
}
const presetArt={
  joy:'scenes/joy.svg?v=ab369ae1f1c9',
  elise:'scenes/elise.svg?v=0dae185975cf',
  canon:'scenes/canon.svg?v=54d462016fcd',
  spring:'scenes/spring.svg?v=40849079dabb',
  twinkle:'scenes/twinkle.svg?v=4bdde6309ae9',
  king:'scenes/king.svg?v=76f4257705b9',
  prelude:'scenes/prelude.svg?v=33e84b8b2abf',
  fifth:'scenes/fifth.svg?v=24576b901112',
  largo:'scenes/largo.svg?v=3ba2c214bfbb',
  surprise:'scenes/surprise.svg?v=e70a3ea1342c'
}
function artwork(genre,backdrop,scene){
  return presetArt[scene]??genreArt[genre][Number(backdrop)===1?1:0]
}
function draw(){
 $('studio').setAttribute('data-genre',s.genre)
 $('studio').setAttribute('data-backdrop',String(s.backdrop??0))
 const scene=typeof Classical==='undefined'?'':Classical.scene(s)
 $('studio').setAttribute('data-scene',scene)
 const src=artwork(s.genre,s.backdrop,scene)
 const banner=$('bannerArt')
 if(banner.getAttribute('src')!==src){
   banner.src=src
   $('studio').style.setProperty('--scene','url("'+src+'")')
 }
 $('liveName').textContent=s.name
 $('liveGenre').textContent=s.genre
 Sounds.warm(s.tracks.map(tr=>padVoice(tr)),s.genre)
 bar=Math.min(bar,part().bars.length-1);sel=Math.min(sel,s.tracks.length-1)
 $('song').textContent=s.id+' - '+s.name;$('genre').value=s.genre;$('bpm').value=s.bpm;$('section').value=part().role;drawOrder()
 $('click').innerHTML=icon('timer')+(s.click?'Click on':'Click off');$('click').title='Metronome click';$('click').classList.toggle('active',s.click)
 $('undo').disabled=!undo.length;$('redo').disabled=!redo.length;$('bar').textContent=(bar+1)+' / '+part().bars.length
 $('play').innerHTML=icon(playing?'pause':'play')
 const groups=f=>range(4).map(g=>'<div class="group">'+range(4).map(j=>f(g*4+j)).join('')+'</div>').join('')
 $('grid').innerHTML='<div class="line numbers"><div class="scroll-hint">Swipe steps ↔</div>'+groups(j=>'<span data-step="'+j+'">'+(j+1)+'</span>')+'</div>'+s.tracks.map(tr=>padVoice(tr)).map(({t,m,solo},i)=>`<div class="line track" style="--c:${colors[t]}"><div class="row trackname"><button class="voice" onclick="choose(${i})"><b class="chip">${icon(symbols[t])}</b>${trackName(s.tracks[i])}</button><button class="ms end ${m?'muted':''}" title="Mute ${types[t]}" onclick="change(()=>s.tracks[${i}].m=!s.tracks[${i}].m)">M</button><button class="ms ${solo?'solo':''}" title="Solo ${types[t]}" onclick="change(()=>s.tracks[${i}].solo=!s.tracks[${i}].solo)">S</button></div>${groups(j=>`<button aria-label="${trackName(s.tracks[i])} step ${j+1}" aria-pressed="${!!part().bars[bar][i][j]}" data-step="${j}" class="step ${part().bars[bar][i][j]?'on':''}" onclick="edit(${i},${j})"></button>`)}</div>`).join('')
 $('voice').innerHTML=options(s.tracks.map(trackName))
 drawPads()
 instrument();icons()
}
function choose(i){sel=i;instrument();hit(i)}
function edit(i,j){let row=part().bars[bar][i];sel=i;change(()=>row[j]=row[j]?0:1);if(row[j]&&!playing)hit(i)}
function extend(copy){let current=bar;stopSong();bar=current;change(()=>{part().bars.splice(bar+1,0,copy?structuredClone(part().bars[bar]):empty(s.tracks.length));bar++;step=bar*16})}
function clearAll(){
  stopSong()
  change(()=>Arrangement.single(s,'Intro',[empty(s.tracks.length)]))
  toast('All bars cleared · Undo to restore')
}
function clearBar(){change(()=>part().bars[bar]=empty(s.tracks.length))}
function go(n){if(rec)return;playIndex=s.cursor;bar=(bar+n+part().bars.length)%part().bars.length;step=bar*16;draw()}
function wave(id,c,k){
 const canvas=$(id),g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;g.clearRect(0,0,w,h);g.fillStyle=c
 for(let x=0;x<w;x+=4){let z=x/w,v=Math.exp(-z*2.7)*(.3+.7*Math.abs(Math.sin(x*k+.3)*Math.cos(z*14)))*Math.min(1,z*20);g.fillRect(x,h*(1-v)/2,2,Math.max(2,h*v))}
}
function instrument(){
 $('instrumentSample').textContent=voiceName(padVoice(s.tracks[sel]))
 const {t,k}=padVoice(s.tracks[sel]);$('voice').selectedIndex=sel;wave('wave',colors[t],.3+t*.04+k[0]*.001)
 let labels=[['Tune','Punch','Decay'],['Tone','Snap','Decay'],['Tone','Open','Decay'],['Tune','Drive','Release']][t]||['Tune','Level','Decay']
 $('knobs').innerHTML=labels.map((n,j)=>`<label><div tabindex="0" role="slider" aria-label="${n}" aria-valuenow="${k[j]}" class="knob" style="--c:${colors[t]};--v:${k[j]*2.8}deg"></div>${n}</label>`).join('')
 document.querySelectorAll('.knob').forEach((el,j)=>{
 const set=v=>{k[j]=Math.max(0,Math.min(100,v));el.style.setProperty('--v',k[j]*2.8+'deg');el.title=k[j];el.setAttribute('aria-valuenow',k[j]);wave('wave',colors[t],.3+t*.04+k[0]*.001)}
 el.onpointerdown=e=>{before();el.setPointerCapture(e.pointerId);let y=e.clientY,start=k[j];el.onpointermove=p=>set(Math.round(start+y-p.clientY));el.onlostpointercapture=()=>{el.onpointermove=null;save();$('undo').disabled=false;$('redo').disabled=true;if(!playing)hit(sel)}}
 el.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();change(()=>set(k[j]+(['ArrowUp','ArrowRight'].includes(e.key)?5:-5)))}}
 })
}
function meter(context){
 const analyser=context.createAnalyser()
 analyser.fftSize=1024
 analyser.smoothingTimeConstant=.65
 Sounds.output(context).connect(analyser)
 const canvas=$('scope'),g=canvas.getContext('2d'),bins=new Uint8Array(analyser.frequencyBinCount)
 const gradient=g.createLinearGradient(0,0,0,84)
 gradient.addColorStop(0,'#ff4d47')
 gradient.addColorStop(.48,'#ffc955')
 gradient.addColorStop(1,'#3bfff4')
 function paint(){
   if(context.state==='running'&&canvas.offsetWidth){
     analyser.getByteFrequencyData(bins)
     g.clearRect(0,0,420,84)
     g.fillStyle=gradient
     for(let x=0;x<42;x++){
       const n=Math.floor(1.15**x)
       const h=Math.max(1,Math.round(bins[n]/20))
       for(let y=0;y<h;y++)g.fillRect(x*10,78-y*6,7,4)
     }
   }
   requestAnimationFrame(paint)
 }
 paint()
}
function audio(){if(!ctx){ctx=new AudioContext();meter(ctx)}if(ctx.state==='suspended')ctx.resume();return ctx}
const voices=new Set()
function silencePlayback(){
  if(!ctx)return
  for(const src of voices)src.stop(ctx.currentTime)
  voices.clear()
}
function hit(i,time,notes=1,preview=null,voice=null,gap=90/s.bpm){
 let a=audio(),start=time||a.currentTime,tr=voice||(s.tracks[i]&&padVoice(s.tracks[i]))
 if(preview===null&&i>=0&&(!tr||tr.m||(!tr.solo&&s.tracks.some(x=>x.solo))))return
 let {t,k,v}=tr||{t:-1,k:[50,50,0],v:75},gain=a.createGain(),src,amp=volume*v/100*(.3+k[1]/100),tune=2**((k[0]-50)/80),dur=[.45,.18,.08,.32,.14,.27,.26,.6][t]||.035;dur*=.4+k[2]/70
 if(tr){
   const key=preview??Sounds.id(tr,s.genre)
   const sampled=Sounds.play(a,key,start,t,notes,tune,amp,dur,gain,gap)
   if(sampled){
     if(time!==undefined){voices.add(sampled);sampled.onended=()=>voices.delete(sampled)}
     return
   }
 }
 if([1,2,4].includes(t)){
 let b=a.createBuffer(1,Math.ceil(a.sampleRate*dur),a.sampleRate),d=b.getChannelData(0);for(let j=0;j<d.length;j++)d[j]=Math.random()*2-1
 src=a.createBufferSource();src.buffer=b;let filter=a.createBiquadFilter();filter.type=t===2?'highpass':'bandpass';filter.frequency.value=(t===2?6400:1700)*tune;src.connect(filter);filter.connect(gain);amp*=t===2?.32:.68
 }else{
 src=a.createOscillator();src.type=t===3||t===6?'triangle':'sine';let hz=t<0?1180:[155,0,0,65.406,0,210,261.6,784][t]*tune*2**((notes-1)/12)
 src.frequency.setValueAtTime(hz,start);if(t===0||t===5)src.frequency.exponentialRampToValueAtTime(hz*.29,start+.07);src.connect(gain);amp*=t===0?1.2:t<0?.4:.65
 }
 gain.connect(Sounds.output(a))
 if(t===3||t===6||t===7){
   const env=Sounds.envelope(t,'synth',dur,gap)
   Sounds.shape(gain.gain,start,amp*.72,env,true)
   dur=env.end
 }else{
   // Keep drum transients and the metronome crisp.
   gain.gain.setValueAtTime(0,start)
   gain.gain.linearRampToValueAtTime(amp,start+.003)
   if(t>=0)gain.gain.linearRampToValueAtTime(amp*.35,start+dur*.22)
   gain.gain.exponentialRampToValueAtTime(.0001,start+dur)
 }
 if(time!==undefined){voices.add(src);src.onended=()=>voices.delete(src)}src.start(start);src.stop(start+dur+.003)
}
let last=-1
function mark(n,index,repeat){
 if(rec&&replacePending&&n===0){
   part().bars=part().bars.map(()=>empty(s.tracks.length))
   replacePending=false
   draw()
   if(showingCode)renderCode()
 }
 heardPass=repeat
 if(s.cursor!==index){s.cursor=index;bar=0;draw()}
 last=n;document.querySelectorAll('.now').forEach(e=>e.classList.remove('now'));let j=n%16
 if(n>=0){
 if(bar!==Math.floor(n/16)){bar=Math.floor(n/16);draw()}
 const solo=s.tracks.some(tr=>tr.solo)
 part().bars[bar].forEach((row,i)=>{
   const tr=s.tracks[i]
   if(row[j]&&!tr.m&&(!solo||tr.solo)){
     flashPad(slotOf(tr))
     flashKey(slotOf(tr),row[j])
   }
 })
 document.querySelectorAll('[data-step="'+j+'"]').forEach(e=>e.classList.add('now'))
 $('pos').textContent=[bar+1,Math.floor(j/4)+1,j%4+1].map(n=>String(n).padStart(2,'0')).join('.')
 }
 document.querySelectorAll('.beats i').forEach((e,i)=>e.classList.toggle('lit',i===Math.floor((j+16)%16/4)))
 updateLocation(n,repeat)
 $('state').textContent=n<0?'Count in '+(5+Math.floor(n/4)):rec?'Recording':part().role+' · '+(repeat+1)+'/'+s.order[index].times
}
function noteGap(index,repeat,n,i){
 const limit=padVoice(s.tracks[i]).t===3?4:8
 let bars=Arrangement.pattern(s,index).bars
 for(let offset=1;offset<limit;offset++){
   n++
   if(n===bars.length*16){
     if(!rec)[index,repeat]=Arrangement.nextPosition(s,index,repeat,loopPart)
     bars=Arrangement.pattern(s,index).bars
     n=0
   }
   if(bars[Math.floor(n/16)][i][n%16])return offset*15/s.bpm
 }
 return limit*15/s.bpm
}
// Scheduling can cross the downbeat before the audio clock does.
let recordingEnd=Infinity,replacePending=false
function finishRecording(){
 rec=false
 replacePending=false
 recordingEnd=Infinity
 save()
 $('record').classList.remove('armed')
}
function tick(){
 let a=ctx
 while(next<a.currentTime+.055){
 let n=step,stamp=epoch
 if(n>=Arrangement.pattern(s,playIndex).bars.length*16){
   if(rec&&recordingEnd===Infinity)recordingEnd=next
   else [playIndex,pass]=Arrangement.nextPosition(s,playIndex,pass,loopPart)
   n=step=0
 }
 const index=playIndex,repeat=pass
 if(n%4===0&&(n<0||s.click))hit(-1,next)
 if(n>=0&&!replacePending)Arrangement.pattern(s,index).bars[Math.floor(n/16)].forEach((r,i)=>{
   if(!r[n%16])return
   const t=padVoice(s.tracks[i]).t
   hit(i,next,r[n%16],null,null,t===3||t===6?noteGap(index,repeat,n,i):undefined)
 })
 setTimeout(()=>{if(epoch===stamp&&playing)mark(n,index,repeat)},Math.max(0,(next-a.currentTime)*1000))
 next+=15/s.bpm;step++
 }
 if(rec&&a.currentTime>=recordingEnd)finishRecording()
}
function toggle(){
 if(playing){
   playing=false
   clearInterval(timer)
   epoch++
   silencePlayback()
   if(rec){
     if(last<0)step=0
     finishRecording()
   }
   $('state').textContent='Paused'
   draw()
   return
 }
 playIndex=s.cursor
 playing=true
 const context=audio(),stamp=epoch
 draw()
 const begin=()=>{
   if(!playing||epoch!==stamp)return
   next=context.currentTime+.04
   timer=setInterval(tick,20)
   tick()
 }
 // A new kit may still be decoding. Keep Stop responsive and bound the wait offline.
 const pending=Sounds.ready(s.tracks.map(tr=>padVoice(tr)),s.genre)
 if(!pending)return begin()
 $('state').textContent='Loading sounds'
 Promise.race([pending,new Promise(resolve=>setTimeout(resolve,500))]).then(begin)
}
function stopSong(){if(playing)toggle();heardPass=0;pass=step=bar=0;last=-1;$('state').textContent='Bar · Beat · Step';$('pos').textContent='01.01.01';document.querySelectorAll('.lit,.now').forEach(e=>e.classList.remove('lit','now'));draw()}
function arm(){if(rec){stopSong();return}stopSong();before();replacePending=replace;rec=true;step=-16;$('record').classList.add('armed');toggle()}
// Each pad keeps its own lane, created on the first recorded hit.
// Keep the composition lane stable while changing the sound played by a physical pad.
const padKeys='1234QWERASDFZXCV'
const extraSlots=[0,1,2,3,12,13,14,15]
const families=['Kick','Snare','Hi-hat & cymbals','Bass','Clap','Tom','Keys, strings & guitars','Bells & percussion']
const highlights={
 Reggae:'gm_electric_guitar_clean gm_electric_piano_1 conga shaker_small',
 Rock:'gm_electric_guitar_clean gm_electric_bass_finger gm_drawbar_organ hat_open',
 Country:'gm_acoustic_guitar_nylon gm_electric_guitar_clean steinway tambourine',
 Pop:'steinway gm_pad_2_warm gm_acoustic_guitar_steel snap',
 'Hip-hop':'gm_electric_piano_1 gm_synth_bass_1 gm_string_ensemble_1 sn_snap',
 Funk:'gm_drawbar_organ gm_electric_piano_1 gm_electric_bass_finger conga',
 Jazz:'gm_vibraphone gm_electric_piano_1 gm_electric_guitar_clean hihat',
 Blues:'gm_electric_guitar_clean steinway gm_overdriven_guitar hat_open',
 Classical:'harp gm_string_ensemble_1 gm_pizzicato_strings organ_full',
 House:'gm_pad_2_warm gm_synth_bass_1 gm_drawbar_organ hat_tight',
 'Drum and bass':'gm_synth_bass_2 gm_electric_piano_2 gm_string_ensemble_1 hat_open',
 Ambient:'harp gm_vibraphone gm_string_ensemble_1 gm_electric_piano_2',
 Afrobeat:'gm_electric_guitar_clean gm_drawbar_organ conga agogo',
 'Bossa nova':'steinway gm_vibraphone gm_electric_piano_1 conga',
 Experimental:'gm_synth_bass_1 gm_pad_2_warm marimba agogo'
}
function extraVoice(slot,genre){
 const extras=[genre==='Hip-hop'?'kick_hard':'kick_bap','tom_high',Sounds.defaultId({t:1},genre)==='sn_room'?'sn_fat':'sn_room','cowbell']
 const key=[...highlights[genre].split(' '),...extras][extraSlots.indexOf(slot)]
 const t=types.findIndex((_,i)=>Sounds.choices(i).includes(key))
 return {t,sample:key}
}
function padVoice(tr,song=s){
 const slot=slotOf(tr)
 const custom=song.pads?.[slot]
 if(custom)return {...tr,slot,t:custom.t,sample:custom.sample}
 if(song.kit){
   const sound=extraSlots.includes(slot)?extraVoice(slot,song.kit):{sample:Sounds.defaultId(tr,song.kit)}
   return {...tr,...sound}
 }
 return tr
}
const voiceName=tr=>tr.sample==='synth'?types[tr.t]:Sounds.names[Sounds.id(tr,s.genre)]
const trackName=tr=>voiceName(padVoice(tr))
function padBank(){
 const bank=[],used=new Set()
 for(const slot of [...primary,...extraSlots]){
   const i=s.tracks.findIndex(tr=>slotOf(tr)===slot)
   let base=s.tracks[i]
   if(!base){
     if(extraSlots.includes(slot)){
       const {t,sample}=extraVoice(slot,s.genre)
       base={...track(t),slot,sample}
     }else base=track(primary.indexOf(slot))
     if(s.synthPads)base.sample='synth'
   }
   // Resolve clashes in the genre defaults before applying personal assignments.
   const original=Sounds.id(base,s.genre)
   if(i<0&&!s.kit&&original!=='synth'&&used.has(original)){
     base.sample=Sounds.choices(base.t).find(k=>k!=='synth'&&!used.has(k))||original
   }
   used.add(Sounds.id(base,s.genre))
   const tr=padVoice(base)
   const key=Sounds.id(tr,s.genre)
   bank[slot]={i,tr,base,key}
 }
 return bank
}
function drawPads(){
 const rack=$('pads')
 const bank=padBank()
 drawKeyboard(bank)
 const markup=bank.map(({tr,key},slot)=>{
   Sounds.load(key)
   const label=key==='synth'?types[tr.t]:Sounds.names[key]
   return `<button class="pad" aria-label="Play ${label}" style="--c:${colors[tr.t]}" onpointerdown="if(event.button===0)pad(${slot},event.timeStamp)" onclick="if(event.detail===0)pad(${slot})"><small>${padKeys[slot]}</small>${icon(symbols[tr.t])}<b>${label}</b></button>`
 }).join('')
 if(markup!==rack.lastMarkup){rack.innerHTML=markup;rack.lastMarkup=markup}
}
function toggleKeyboard(){
 const button=$('expandKeys')
 const closed=$('pianoKeys').hidden=!$('pianoKeys').hidden
 button.setAttribute('aria-expanded',String(!closed))
 button.setAttribute('aria-label',closed?'Show keyboard':'Hide keyboard')
 button.textContent=closed?'▼':'▲'
}
const keyNames=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
function drawKeyboard(bank=padBank()){
 const select=$('keyVoice'),keys=$('pianoKeys')
 const choices=[]
 for(const slot of [primary[6],primary[3],...range(16).filter(i=>i!==primary[6]&&i!==primary[3])]){
   const {tr,base}=bank[slot]
   if(tr.t!==6&&tr.t!==3)continue
   // Saved lanes support 24 pitches for synth and 12 for all other families.
   for(const offset of tr.t===6&&base.t===6?[0,12]:[0]){
     const octave=(tr.t===3?2:4)+offset/12
     choices.push({value:slot+':'+offset,octave,label:voiceName(tr)+' · C'+octave+' · Pad '+(slot+1)})
   }
 }
 const choice=choices.find(c=>c.value===select.value)||choices[0]
 const options=choices.map(c=>'<option value="'+c.value+'">'+esc(c.label)+'</option>').join('')
 if(select.lastMarkup!==options){
   select.innerHTML=options
   select.lastMarkup=options
 }
 select.disabled=!choice
 if(!choice){
   keys.innerHTML=btn('Assign a keyboard sound','showPad(7,6)')
   keys.octave=null
   return
 }
 select.value=choice.value
 if(keys.octave===choice.octave)return
 keys.octave=choice.octave
 let white=0
 keys.innerHTML=keyNames.map((name,i)=>{
   const sharp=name.includes('♯')
   const position=sharp?'class="sharp" style="left:'+white*100/7+'%"':'class="natural"'
   if(!sharp)white++
   const label=name+choice.octave
   return '<button '+position+' aria-label="Play '+label+'" onpointerdown="if(event.button===0)playKey('+(i+1)+',event.timeStamp)" onclick="if(event.detail===0)playKey('+(i+1)+')">'+(sharp?'':i?name:label)+'</button>'
 }).join('')
}
function flashKey(slot,note){
 const [selected,offset]=$('keyVoice').value.split(':').map(Number)
 if(slot!==selected)return
 const key=$('pianoKeys').children?.[note-offset-1]
 if(key){
   key.classList.add('hit')
   clearTimeout(key.release)
   key.release=setTimeout(()=>key.classList.remove('hit'),150)
 }
}
function playKey(note,timeStamp){
 const [slot,offset]=$('keyVoice').value.split(':').map(Number)
 pad(slot,timeStamp,note+offset)
}
function appendTrack(tr){
 const i=s.tracks.push(tr)-1
 for(const p of Object.values(s.patterns))for(const b of p.bars)b.push(Array(16).fill(0))
 return i
}
function flashPad(slot){
 const el=$('pads').children?.[slot]
 if(el){
   el.classList.add('hit')
   clearTimeout(el.release)
   el.release=setTimeout(()=>el.classList.remove('hit'),135)
 }
}
let touchFrame
function pad(slot,timeStamp,note=1){
 const at=rec?ctx.currentTime:0
 let {i,tr,key,base}=padBank()[slot]
 flashPad(slot)
 flashKey(slot,note)
 hit(i,undefined,note,key,tr)
 if(!rec||last<0)return
 const length=part().bars.length*16
 // The final step may have been queued before a delayed scheduler tick.
 if(at>=recordingEnd||(step===length&&at>=next))return
 if(i<0){
   if(s.tracks.length>=16)return
   i=appendTrack(base)
 }
 // Browsers dispatch one pointer event per finger in the same touch frame.
 // The nearest grid point at the end belongs to the next pass.
 const snapped=step+Math.round((at-next)*s.bpm/15)
 let n=recordingEnd!==Infinity?length-1:Math.max(0,Math.min(length-1,snapped))
 if(timeStamp!==undefined){
   if(touchFrame?.timeStamp===timeStamp&&touchFrame.epoch===epoch)n=touchFrame.n%length
   else touchFrame={timeStamp,epoch,n}
 }
 part().bars[Math.floor(n/16)][i][n%16]=note
 draw()
 if(showingCode)renderCode()
}

const modal=$('modal')
function show(title,body){modal.innerHTML='<div class="row"><h2>'+title+'</h2><button aria-label="Close" class="icon end" onclick="modal.close()">'+icon('x')+'</button></div>'+body;icons();modal.showModal()}
function btn(label,action){return '<button class="light" onclick="'+action+'">'+label+'</button>'}
function morePads(){
 const all=$('padRack').classList.toggle('all')
 $('morePads').setAttribute('aria-expanded',String(all))
 $('morePads').textContent=all?'−4 pads':'+4 pads'
}
function togglePads(){
 const expanded=$('padRack').classList.toggle('expanded')
 const toggle=$('expandPads')
 toggle.setAttribute('aria-expanded',String(expanded))
 toggle.title=expanded?'Hide pads':'Show pads'
 toggle.setAttribute('aria-label',toggle.title)
 toggle.textContent=expanded?'▲':'▼'
}
function rememberPads(){
 const {genre,kit,pads}=s
 if(!kit&&!Object.keys(pads||{}).length)delete layouts[genre]
 else layouts[genre]=structuredClone({kit,pads})
 return saveLayouts()
}
function applyLayout(song){
 const layout=layouts[song.genre]
 if(!layout)return
 if(layout.kit&&!song.synthPads){song.kit=layout.kit;song.pads={}}
 if(layout.pads){
   song.pads=structuredClone(layout.pads)
   if(song.synthPads)for(const pad of Object.values(song.pads))pad.sample='synth'
 }
}
function useKit(genre){
 change(()=>{
   s.kit=genre
   s.pads??={}
 })
 const saved=rememberPads()
 modal.close()
 toast(saved?genre+' kit for '+s.genre+' · Custom pads kept':'Kit applied · Preferences unavailable')
}
function resetPads(){
 change(()=>{
   delete s.pads
   delete s.kit
 })
 const saved=rememberPads()
 modal.close()
 toast(saved?s.genre+' defaults · Undo to restore':'Reset this song · Preferences unavailable')
}
function soundBrowser(index=sel){showPad(slotOf(s.tracks[index]))}
function showPad(slot,family){
 const bank=padBank()
 const {tr,key:current}=bank[slot]
 const t=family??tr.t
 const keys=Sounds.choices(t)
 if(t===tr.t)keys.unshift(...keys.splice(keys.indexOf(current),1))
 const rows=keys.map(key=>{
   const selected=current===key&&t===tr.t
   const label=key==='synth'?types[t]+' synth':Sounds.names[key]
   return `<div class="sound-choice ${selected?'selected':''}">
   <strong>${label}</strong>
   <button class="light" aria-label="Preview ${label}" onclick="previewSample(${slot},'${key}',this,${t})">${icon('play')}Preview</button>
   <button class="${selected?'light':'green'}" aria-label="Assign ${label}" onclick="assignSample(${slot},'${key}',${t})" ${selected?'disabled':''}>${selected?'In use':'Use'}</button></div>`
 }).join('')
 show('Pad sounds',`<div class="pad-settings">
 <label>Pad<select id="padChoice" onchange="showPad(this.selectedIndex)">${bank.map(({tr},i)=>'<option>'+ (i+1)+' · '+padKeys[i]+' · '+voiceName(tr)+'</option>').join('')}</select></label>
 <label>Instrument<select id="padFamily" onchange="showPad(${slot},this.selectedIndex)">${options(families)}</select></label>
 <small>Changes are remembered for ${s.genre} on this device.</small>
 <div class="kit-picker"><label for="kit">Kit</label><select id="kit">${options(genres)}</select><button class="green" onclick="useKit($('kit').value)">Use kit</button></div>
 <button class="light" id="resetPads" onclick="resetPads()">Reset to genre defaults</button>
 </div>${rows}<p class="sample-footer"><a href="samples/credits.txt" target="_blank" rel="noopener">Sample credits</a></p>`)
 $('padChoice').selectedIndex=slot
 $('padFamily').selectedIndex=t
 $('kit').value=s.kit||s.genre
 modal.scrollTop=0
}
async function previewSample(slot,key,button,t){
 audio()
 const buffer=await Sounds.load(key)
 if(!modal.open||!button.isConnected)return
 if(!buffer&&key!=='synth')button.textContent='Synth fallback'
 const {i,tr}=padBank()[slot]
 hit(i,undefined,1,key,{...tr,t})
}
function assignSample(slot,key,t){
 const {i,tr,base}=padBank()[slot]
 t??=Sounds.choices(tr.t).includes(key)?tr.t:types.findIndex((_,i)=>Sounds.choices(i).includes(key))
 if(t<0||!Sounds.choices(t).includes(key))return
 change(()=>{
   sel=i<0?appendTrack(base):i
   s.pads??={}
   s.pads[slot]={t,sample:key}
 })
 const saved=rememberPads()
 modal.close()
 toast('Pad '+(slot+1)+' · '+voiceName(padVoice(base))+(saved?' · '+s.genre:' · Song only'))
}
function recordOptions(){show('Pad recording','<p>Four clicks count you in. Play one pass with the pads or keyboard. New sounds get their own tracks. Hits snap to the nearest step.</p><label><input type="checkbox" style="width:auto" '+(replace?'checked':'')+' onchange="replace=this.checked"> Replace the entire pattern instead of overdubbing</label>'+btn('Record pads','modal.close();arm()'))}
function addTrack(){show('Add instrument',types.map((n,i)=>s.tracks.some(t=>t.t===i&&t.slot===undefined)?'':btn(icon(symbols[i])+n,'add('+i+')')).join('')||'All eight instruments are in use.')}
function add(i){change(()=>{sel=appendTrack(padBank()[primary[i]].base)});hit(sel);modal.close()}
function mixer(){show('Mixer',s.tracks.map(tr=>padVoice(tr)).map(({t,v},i)=>`<div class="row">${icon(symbols[t])}${trackName(s.tracks[i])}<input class="end" aria-label="${types[t]} volume" type="range" value="${v}" onchange="change(()=>s.tracks[${i}].v=+this.value);hit(${i})"></div>`).join('')+'<label>Master <input type="range" value="'+volume*100+'" oninput="volume=this.value/100;document.querySelector(\'.volume input\').value=this.value"></label>')}
function renameSong(){show('Rename song','<input maxlength="48" id="nameInput" aria-label="Song name" value="'+esc(s.name)+'">'+btn('Another name','newName()')+btn('Save','renameDone()'))}
function newName(){$('nameInput').value=pick(names.filter(n=>n!==$('nameInput').value))}
function renameDone(){change(()=>s.name=$('nameInput').value.trim()||s.name);modal.close()}
function starterRow(t){
 return range(16).map(j=>([[0,4,8,12],[4,12],[2,6,10,14],[0,6,8,14]][t]||[]).includes(j)?1:0)
}
function randomize(example=false){
 const g=s.genre
 let d=genres.indexOf(g)
 change(()=>{
 Arrangement.unlink(s)
 if(example){
   for(const t of [0,1,2,3]){
     if(!s.tracks.some(tr=>tr.t===t&&tr.slot===undefined))appendTrack(padBank()[primary[t]].base)
   }
 }
 part().bars[bar]=s.tracks.map(({t,slot})=>example?starterRow(slot===undefined?t:-1):range(16).map(j=>{
 let chance=[j%4===0?.94:.11,[4,12].includes(j)?.98:.055,j%2===0?.91:.16,j%4===0?.72:.12,.12,.1,.18,.08][t]
 if(t===0&&[0,4,5,6,10].includes(d))chance=[0,6,8,11].includes(j)?.96:.06
 if(t===1&&d===0)chance=j===8?1:.04
 if(d===11)chance*=.5
 return Math.random()<chance?(t===3||t===6?pick([1,4,6,8,11]):1):0
 }))
 });modal.close();if(!playing)toggle()
}
function presets(){
  if(typeof Classical==='undefined'){
    show('Classical presets','<p>The preset library could not load. Check your connection and try again.</p><button class="green" onclick="retryPresets(this)">Retry</button>')
    return
  }
  show('Classical presets',`<p class="preset-intro">Choose a short arrangement to play and edit. Each has four sections and four instruments. <button onclick="download(JSON.stringify(s),'.json')">Save a copy first</button> or use Undo to restore your song.</p>
    <div id="program">${Classical.pieces.map(([title,composer,bpm],i)=>
      `<button class="light" onclick="classicalPreset(${i})" aria-label="Play ${title}"><b>${String(i+1).padStart(2,'0')}</b><span>${title}<small>${composer} · ${bpm} BPM</small></span>${icon('play')}</button>`).join('')}</div>`)
  modal.scrollTop=0
  // Opening the list should never depend on audio availability.
  for(const key of ['steinway','gm_string_ensemble_1','harp','gm_pizzicato_strings','organ_full','gm_acoustic_bass'])Sounds.load(key)
}
let presetRequest
function retryPresets(button){
  if(typeof Classical!=='undefined')return presets()
  button.disabled=true
  button.textContent='Loading…'
  if(!presetRequest){
    const script=document.createElement('script')
    const url=new URL($('presetLibrary').src)
    url.searchParams.set('retry',Date.now())
    script.src=url.href
    presetRequest=new Promise(resolve=>{
      script.onload=script.onerror=()=>{script.remove();presetRequest=null;resolve()}
      document.head.append(script)
    })
  }
  presetRequest.then(()=>{if(button.isConnected&&modal.open)presets()})
}
function classicalPreset(index){
  const song=Classical.score(index,s.id+1)
  loadArrangement(song,true)
  toast(song.name+' · Undo to restore')
}
// A section is one reusable stack. A lane only needs the bars before it cycles.
function scoreCode(song,formatted=false){
 const files={},solo=song.tracks.some(tr=>tr.solo)
 const span=(cls,text)=>formatted?'<span class="'+cls+'">'+esc(text)+'</span>':text
 const fn=name=>span('fn',name)
 const comment=text=>span('comment','// '+text)
 const sections=new Map(),counts={}
 for(const {key} of song.order){
   if(sections.has(key))continue
   const {role,bars}=song.patterns[key]
   const number=counts[role]=(counts[role]||0)+1
   const label=role+(number>1?' '+number:'')
   sections.set(key,{bars,label,id:'s_'+label.toLowerCase().replace(/[^a-z0-9]+/g,'_')})
 }
 const scales={minor:[0,2,3,5,7,8,10],major:[0,2,4,5,7,9,11],chromatic:range(12)}
 const lanes=song.tracks.flatMap((lane,i)=>{
   const tr=padVoice(lane,song)
   if(tr.m||(solo&&!tr.solo))return []
   const {t}=tr,pitch=t===3||t===6,key=Sounds.id(tr,song.genre)
   const notes=new Set()
   for(const {bars} of sections.values())for(const rows of bars)
     for(const value of rows[i])if(value)notes.add((value-1)%12)
   if(!notes.size)return []
   const scale=Object.keys(scales).find(name=>[...notes].every(n=>scales[name].includes(n)))
   const degrees=scales[scale]
   const degree=value=>degrees.indexOf((value-1)%12)+degrees.length*Math.floor((value-1)/12)
   const drum=['bd','sd','hh','','cp','lt','','cb'][t]
   const alias=drum+(tr.slot===undefined?'':tr.slot+1)
   const sample=Sounds.exportId(tr,song.genre,files,pitch?key:alias)
   const label=key==='synth'?types[t]:t===6?Sounds.names[key]:types[t]+' · '+Sounds.names[key]
   const suffix=pitch?'.'+fn('scale')+'("C'+(t===3?2:4)+':'+scale+'").'+fn('s')+'("'+span('sound',sample||'triangle')+'")'
     :sample?'.'+fn('bank')+'("studio")':''
   const release=Number(((t===3?.18:.32)*(.4+tr.k[2]/70)).toFixed(2))
   const effects=pitch?'.'+fn('release')+'('+release+').'+fn('room')+'('+(t===3?.08:.24)+')':''
   const gain=Number((tr.v/100*(.3+tr.k[1]/100)).toFixed(2))
   return [{i,t,pitch,label,token:value=>pitch?String(degree(value)):sample?alias:drum,
     suffix:suffix+effects+'.'+fn('gain')+'('+gain+')'}]
 })
 function line({i,t,pitch,label,token,suffix},bars){
   const rows=bars.map(b=>b[i])
   if(!rows.some(row=>row.some(Boolean)))return []
   const period=rows.findIndex((_,j)=>rows.length%(j+1)===0&&rows.every((row,b)=>row.every((v,k)=>v===rows[b%(j+1)][k])))+1
   const cycle=rows.slice(0,period)
   // Coarsen the drum grid only when every attack still lands on its original step.
   const stride=pitch?1:[4,2,1].find(d=>cycle.every(row=>row.every((v,j)=>!v||j%d===0)))
   const runs=[]
   for(const row of cycle){
     const prev=runs.at(-1)
     if(prev&&row.every((v,i)=>v===prev.row[i]))prev.count++
     else runs.push({row,count:1})
   }
   const patterns=runs.map(({row,count})=>{
     let hold=0
     const tokens=[]
     for(let j=0;j<16;j+=stride){
       const value=row[j]
       const text=value?token(value):hold?'_':'~'
       if(value&&pitch)hold=t===3?3:7
       else if(hold)hold--
       const sep=j===0?'':j%4===0&&stride<4?'  ':' '
       tokens.push(sep+(formatted?'<i data-tick="'+j+'" class="'+(text==='~'?'rest':'note')+'">'+text+'</i>':text))
     }
     const body=tokens.join('')
     const events=formatted?'<span class="events" data-count="'+count+'">'+body+'</span>':body
     return period===1?events:'['+events+']'+(count>1?'!'+count:'')
   })
   const pattern=period===1?patterns[0]:(formatted?'&lt;':'<')+patterns.join(' ')+(formatted?'&gt;':'>')
   const call=fn(pitch?'n':'s')+'("'+pattern+'")'
   const code=formatted?'<span class="lane" data-stride="'+stride+'" data-period="'+period+'" style="--voice:'+colors[t]+'">'+call+'<span class="suffix">'+suffix+'</span></span>':call+suffix
   return ['  '+comment(label)+'\n  '+code]
 }
 const blocks=[]
 for(const [key,{bars,label,id}] of sections){
   const lines=lanes.flatMap(lane=>line(lane,bars))
   const body=lines.length?fn('stack')+'(\n'+lines.join(',\n\n')+'\n)':'silence'
   const block=comment(label+' · '+bars.length+(bars.length===1?' bar':' bars'))+'\nconst '+id+' = '+body
   blocks.push(formatted?'<span class="code-bar" data-section="'+key+'">'+block+'</span>':block)
 }
 const order=song.order.map(({key,times},index)=>{
   const {bars,label,id}=sections.get(key)
   return '  ['+bars.length*times+', '+id+']'+(index===song.order.length-1?'':',')+'  '+comment(label)
 })
 const title=song.name.replace(/[\r\n\u2028\u2029]+/g,' ')
 return comment(title+' · '+song.genre+' · Strudel Studio')+'\n'+fn('setcpm')+'('+song.bpm+' / 4)\n\n'+
   span('setup',Sounds.prelude(files))+blocks.join('\n\n')+'\n\n'+
   comment('Song: '+song.order.map(({key})=>sections.get(key).label).join(' → '))+'\n'+fn('arrange')+'(\n'+order.join('\n')+'\n)'
}
let showingCode=false,codeBar=null,editingOrder=false,arranging=false
function switchView(view){
 const studio=$('studio')
 showingCode=view==='code'
 studio.classList.toggle('coding',showingCode)
 arranging=view==='arrangement'
 studio.classList.toggle('arranging',arranging)
 for(const name of ['studio','arrangement','code']){
   const tab=$(name+'Tab')
   tab.classList.toggle('active',name===view)
   tab.setAttribute('aria-pressed',String(name===view))
 }
 $('toast').hidden=true
 if(showingCode)renderCode()
 else{$('score').textContent='';codeBar=null}
 window.scrollTo(0,0)
}
function renderCode(){
 $('scoreTitle').textContent=s.name
 $('score').innerHTML=scoreCode(s,true)
 codeBar=null
 followCode(last,heardPass)
}
function absoluteBar(song,index,pass,b){
 let offset=b+pass*Arrangement.pattern(song,index).bars.length
 for(let i=0;i<index;i++)offset+=Arrangement.pattern(song,i).bars.length*song.order[i].times
 return offset
}
function alignCode(){
 if(!showingCode||!codeBar)return
 const panel=$('score')
 panel.scrollTop+=codeBar.getBoundingClientRect().top-panel.getBoundingClientRect().top-3
}
if(typeof ResizeObserver!=='undefined')new ResizeObserver(alignCode).observe($('score'))
function followCode(n,repeat){
 if(!showingCode)return
 const current=absoluteBar(s,s.cursor,repeat,bar)
 const panel=$('score')
 const block=panel.querySelector('[data-section="'+s.order[s.cursor].key+'"]')
 if(!block)return
 if(block!==codeBar){
   codeBar?.querySelectorAll('.pulse').forEach(node=>node.classList.remove('pulse'))
   codeBar?.classList.remove('current')
   codeBar=block
   block.classList.add('current')
   alignCode()
 }
 block.querySelectorAll('.pulse').forEach(node=>node.classList.remove('pulse'))
 if(playing&&n>=0)for(const lane of block.querySelectorAll('.lane')){
   const cycles=lane.querySelectorAll('.events')
   const tick=n%16
   const step=tick-tick%Number(lane.dataset.stride)
   let offset=bar%Number(lane.dataset.period)
   for(const cycle of cycles){
     offset-=Number(cycle.dataset.count)
     if(offset<0){
       cycle.querySelector('[data-tick="'+step+'"]').classList.add('pulse')
       break
     }
   }
 }
 const info=part().role+' · '+(current+1)+' / '+Arrangement.total(s)
 if($('scorePosition').textContent!==info)$('scorePosition').textContent=info
}
function exportCode(){
 show('Export Strudel code','<p>Each section is defined once. Edit the bar counts in arrange() to change the song. Track gain and melodic releases are included.</p><textarea readonly id="source">'+esc(scoreCode(s))+'</textarea>'+btn('Copy code','copyCode()')+btn('Download .strudel','downloadCode()'))
}
async function copyCode(){$('source').select();try{await navigator.clipboard.writeText($('source').value)}catch{if(!document.execCommand('copy'))return}modal.close();toast('Code copied')}
function download(data,ext){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data]));a.download=s.name+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)}
function downloadCode(){download($('source').value,'.strudel')}
function files(){
 const recovery=recoveryKeys.length?'<p>Studio could not read a previous save. Download the original data for recovery.</p>'+
   recoveryKeys.map((key,i)=>btn('Download recovery copy '+(i+1),'download(localStorage.'+key+',&quot;-recovery-'+(i+1)+'.json&quot;)')).join(''):''
 const status=autosaveBlocked?'Autosave is off. Use Save a copy to keep your work.':'Your current song saves automatically on this device. Save a copy before switching songs.'
 show('Song files',btn('Rename song','renameSong()')+btn('Save a copy','download(JSON.stringify(s),&quot;.json&quot;)')+btn('New song','templates()')+'<label>Import a saved song<input type="file" accept=".json" onchange="readSong(this.files[0])"></label><p class="sub">'+status+'</p>'+recovery)
}
async function readSong(file){try{
 const o=Arrangement.validate(JSON.parse(await file.text()))
 stopSong();change(()=>s=o);modal.close()
 }catch{show('Import failed','Choose a valid Studio JSON project. Your song has not changed.')}}
document.onkeydown=e=>{if(modal.open||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)||e.repeat)return
 if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();historyMove(e.shiftKey);return}
 if(e.ctrlKey||e.metaKey||e.altKey)return
 if(e.code==='Space'&&e.target.closest?.('#keyboard'))return
 if(e.code==='Space'){e.preventDefault();toggle()}else if(!showingCode&&e.key.length===1){let i=padKeys.indexOf(e.key.toUpperCase());if(i>=0)pad(i)}
}

const part=()=>Arrangement.pattern(s)
let pass=0,loopPart=false,playIndex=0
let heardPass=0
function updateLocation(n,repeat){
  followCode(n,repeat)
  const i=s.cursor,entry=s.order[i],p=part()
  const label=playing?(rec?'Recording':'Playing'):'Editing'
  const title=label+' · '+(i+1)+'/'+s.order.length+' '+p.role
  const info='Bar '+(bar+1)+'/'+p.bars.length+(entry.times>1?' · Repeat '+(repeat+1)+'/'+entry.times:'')
  if($('where').textContent!==title)$('where').textContent=title
  if($('measure').textContent!==info)$('measure').textContent=info

  const progress=playing&&n>=0?(repeat*p.bars.length*16+n+1)/(entry.times*p.bars.length*16):0
  $('timeline').children?.[i]?.style.setProperty('--progress',100*progress+'%')
  if(arranging)$('orderList').children?.[i]?.style.setProperty('--progress',100*progress+'%')
}
function sectionAction(i,role){
  return (i===s.cursor?'Stop and edit ':'Play from ')+role+' · position '+(i+1)
}
function drawTimeline(){
  const lane=$('timeline')
  const markup=s.order.map(({key,times},i)=>{
    const role=s.patterns[key].role,active=i===s.cursor
    return `<button title="${sectionAction(i,role)}" aria-current="${active}" class="${active&&playing?'running':''}" onclick="jumpToSection(${i})"><span>${active&&playing?'▶':i+1}</span>${role}${Arrangement.uses(s,i)>1?icon('link'):''}<small>${s.patterns[key].bars.length} bar${s.patterns[key].bars.length===1?'':'s'}${times>1?' × '+times:''}</small></button>`
  }).join('')
  if(lane.lastMarkup===markup)return
  lane.lastMarkup=markup
  lane.innerHTML=markup
  const el=lane.children?.[s.cursor]
  if(el){
    const x=el.getBoundingClientRect(),box=lane.getBoundingClientRect()
    if(x.left<box.left||x.right>box.right)lane.scrollLeft+=x.left-box.left-(box.width-x.width)/2
  }
}
function drawOrder(){
  drawTimeline()
  const total=Arrangement.total(s)
  const seconds=Math.round(total*240/s.bpm)
  const duration=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
  $('lengthInfo').textContent=total+' bar'+(total===1?'':'s')+' · '+duration
  drawSongOrder(total,duration)
  $('jump').textContent=playing?'Stop & edit':'Go to editor'
  updateLocation(last,heardPass)
}
function orderControls(i){
 const uses=Arrangement.uses(s,i)
 const action=(name,click,disabled=false)=>'<button class="light" onclick="'+click+'" '+(disabled?'disabled':'')+'>'+name+'</button>'
 return `<div class="order-details">
   <div class="section-fields">
     <label>Section<select id="orderRole" onchange="change(()=>Arrangement.pattern(s).role=this.value)">${Arrangement.roles.map(role=>'<option '+(role===part().role?'selected':'')+'>'+role+'</option>').join('')}</select></label>
     <label>Repeats<select id="orderRepeat" onchange="arrange(()=>s.order[s.cursor].times=Number(this.value))">${range(16).map(n=>'<option '+(s.order[i].times===n+1?'selected':'')+'>'+(n+1)+'</option>').join('')}</select></label>
     <button class="green" onclick="selectPart(s.cursor)">Edit notes</button>
   </div>
   <div class="section-actions">
     ${action('↑ Earlier','arrange(()=>Arrangement.move(s,-1))',!i)}
     ${action('↓ Later','arrange(()=>Arrangement.move(s,1))',i===s.order.length-1)}
     ${action('Clone',"insertPart('clone')")}
     ${action('Link',"insertPart('link')")}
     ${action('Vary section','variationMenu()')}
     ${action('Remove','arrange(()=>Arrangement.remove(s))',s.order.length===1)}
   </div>
   <div class="link-note">${uses>1?'<small>Linked to '+s.order.map((item,j)=>item.key===s.order[i].key&&i!==j?'#'+(j+1):'').filter(Boolean).join(', ')+'. Edits affect all copies.</small>'+action('Unlink','arrange(()=>Arrangement.unlink(s))'):'<small>Clone makes an independent copy. Link shares notes and the section name.</small>'}</div>
 </div>`
}
function drawSongOrder(total,duration){
 $('orderTitle').textContent=s.name+' · '+s.genre
 $('orderInfo').textContent=s.order.length+(s.order.length===1?' section':' sections')+' · '+total+' bars · '+duration
 $('orderUndo').disabled=!undo.length
 $('orderRedo').disabled=!redo.length
 let first=1
 const counts=new Map()
 for(const item of s.order)counts.set(item.key,(counts.get(item.key)||0)+1)
 const longest=s.order.reduce((max,e)=>Math.max(max,s.patterns[e.key].bars.length*e.times),1)
 const markup=s.order.map(({key,times},i)=>{
   const {role,bars}=s.patterns[key],length=bars.length*times
   const active=i===s.cursor,running=active&&playing,opened=active&&editingOrder&&!playing
   const start=first
   first+=length
   const position=length===1?'Bar '+start:'Bars '+start+'–'+(first-1)
   const size=bars.length+(bars.length===1?' bar':' bars')+(times>1?' × '+times:'')
   return `<div class="order-row" aria-current="${active}">
    <div class="order-summary">
     <button class="preview-section" aria-label="${running?'Stop':'Play'} ${role} ${i+1}" onclick="previewSection(${i})">${icon(running?'square':'play')}</button>
     <button class="section-name" aria-expanded="${opened}" onclick="editOrder(${i})"><span>${String(i+1).padStart(2,'0')}</span><b>${role}</b>${counts.get(key)>1?icon('link'):''}<small>${position}</small></button>
     <div class="bar-strip" aria-hidden="true"><div style="width:${100*length/longest}%;--tile:${100/Math.min(length,32)}%"></div></div>
     <span class="section-size">${size}</span>
     <button class="light edit-section" aria-expanded="${opened}" onclick="editOrder(${i})">${opened?'Done':'Edit'}</button>
    </div>${opened?orderControls(i):''}
   </div>`
 }).join('')
 const list=$('orderList')
 if(list.lastMarkup!==markup){list.innerHTML=markup;list.lastMarkup=markup}
}
function previewSection(i){
 if(playing&&i===s.cursor){stopSong();return}
 editingOrder=false
 stopSong()
 s.cursor=playIndex=i
 save()
 toggle()
}
function editOrder(i){
 const close=i===s.cursor&&editingOrder&&!playing
 stopSong()
 editingOrder=!close
 s.cursor=playIndex=i
 draw();save()
 if(editingOrder)$('orderList').children?.[i]?.scrollIntoView({block:'nearest'})
}
function fromStart(){stopSong();loopPart=false;$('loopMode').value='Song';s.cursor=0;toggle()}
function jumpToSection(i){
  if(i===s.cursor)return selectPart(i)
  previewSection(i)
}
function selectPart(i){
  const keep=i===s.cursor
  const targetBar=keep?bar:0, targetPass=keep?heardPass:0
  stopSong()
  s.cursor=playIndex=i
  bar=targetBar
  step=bar*16
  pass=heardPass=Math.min(targetPass,s.order[i].times-1)
  $('pos').textContent=String(bar+1).padStart(2,'0')+'.01.01'
  $('state').textContent='Editing '+part().role
  draw();save()
  if(live)liveMode()
  if(showingCode||arranging)switchView('studio')
  const editor=$('editor')
  if(editor.getBoundingClientRect){
    const panel=document.querySelector('.performance')
    const pinned=getComputedStyle(panel).position==='sticky'?panel.offsetHeight:0
    const y=editor.getBoundingClientRect().top-pinned-$('nowPlaying').offsetHeight-8
    window.scrollBy({top:y,behavior:'instant'})
  }
}
function arrange(fn){
  stopSong()
  change(fn)
  modal.close()
}
function insertPart(mode,role,source=s.cursor){
  editingOrder=true
  arrange(()=>Arrangement.insert(s,mode,role,source))
  $('orderList').children?.[s.cursor]?.scrollIntoView({block:'nearest'})
  toast(mode==='link'?'Linked · edits are shared':mode==='clone'?'Independent clone added':'Empty segment added')
}
function newSegment(){
  show('New segment','<p>Insert an empty segment after '+part().role+'.</p><div class="actions">'+Arrangement.roles.map((role,i)=>btn(role,'insertPart(&quot;new&quot;,Arrangement.roles['+i+'])')).join('')+'</div><h3>Reuse an existing segment</h3><label class="field">Source<select id="reuse">'+s.order.map(({key},i)=>'<option value="'+i+'" '+(i===s.cursor?'selected':'')+'>'+(i+1)+' · '+s.patterns[key].role+'</option>').join('')+'</select></label><div class="actions">'+btn('Clone independently','reusePart(false)')+btn('Link edits','reusePart(true)')+'</div>')
}
function reusePart(link){insertPart(link?'link':'clone',null,Number($('reuse').value))}
function variationMenu(){
  if(playing)selectPart(s.cursor)
  const choices=[
    ['light','Simplify','Thin out the hits and notes.'],
    ['lift','Add energy','Fill in offbeats and add movement.'],
    ['melody','Change melody','Move bass and synth notes within the song scale.'],
    ['original','Use genre pattern','Rebuild this section using the song type.']
  ]
  show('Vary '+part().role,'<p>'+s.genre+' · '+s.bpm+' BPM · All bars in this section</p>'+
    (Arrangement.uses(s)>1?'<p>This occurrence will become independent. Other linked sections stay unchanged.</p>':'')+
    choices.map(([kind,title,detail])=>`<button class="light variation" onclick="varyPart('${kind}')">${title}<small>${detail}</small></button>`).join(''))
}
function varyPart(kind){
  const target=bar
  arrange(()=>{Arrangement.vary(s,kind);bar=target;step=bar*16})
  toast(part().role+' updated · '+s.genre+' · Undo to restore')
}
const sampleSwitch=$('useSamples')
sampleSwitch.checked=true
try{sampleSwitch.checked=localStorage.studioSamples!=='off'}catch{}
sampleSwitch.onchange=()=>{
  const enabled=sampleSwitch.checked
  try{localStorage.studioSamples=enabled?'on':'off'}catch{}
  toast(enabled?'New music will use samples':'New music will use synths')
}
let genreLocked=false
function toggleGenreLock(){
  genreLocked=!genreLocked
  const lock=$('genreLock')
  lock.setAttribute('aria-pressed',String(genreLocked))
  lock.title=genreLocked?'Unlock genre when randomizing':'Lock genre when randomizing'
  lock.setAttribute('aria-label',lock.title)
  lock.innerHTML=icon(genreLocked?'lock':'lock-open')
  $('rollSong').title=genreLocked?'Regenerate every section in this genre':'Generate a new genre, tempo and arrangement'
  icons()
  toast(genreLocked?'Randomize will keep the genre':'Randomize will change the genre')
}
function otherGenre(current){return pick(genres.filter(type=>type!==current))}
function randomSong(){
  resetType(genreLocked?s.genre:otherGenre(s.genre),true)
}
function templates(){
  show('New song',`<div id="draft">
  <label class="field">Song name<input type="text" id="draftName" maxlength="48" value="${pick(names.filter(n=>n!==s.name))}"></label>
  <div class="field"><label for="stylePick">Genre</label><div class="genre-choice"><select id="stylePick" onchange="previewForm()">${options(genres)}</select>
  <button class="light" onclick="rollDraftGenre()">${icon('dices')}Random genre</button></div></div>
  <img id="draftArt" alt="">
  <details class="quick-styles"><summary>Explore genres</summary>
  <p>Choose a genre to create and play a complete song using the name above. Undo restores the current song.</p>
  <div class="actions">${genres.map((name,i)=>btn(name,'quickSong('+i+')')).join('')}</div></details>
  <label class="field">Song structure<select id="formPick" onchange="previewForm()"><option value="1">Full song</option><option value="2">Short song</option><option value="3">Starter beat</option><option value="0">One blank bar</option></select></label>
  <div id="formPreview" class="form-preview"></div><small id="formTime" aria-live="polite"></small>
  <p class="note">Creating a song replaces the current arrangement. <button class="backup" onclick="download(JSON.stringify(s),'.json')">Save a copy first</button> or use Undo to go back.</p>
  <div class="actions"><button id="createMusic" class="green" onclick="useForm(true)">${icon('play')}Create & play</button>
  <button id="createEmpty" class="light" onclick="useForm(false)">Create empty structure</button></div>
  <details><summary>Try a beat in the current song</summary><p>Replace only the selected bar. The rest of your arrangement stays intact.</p>
  <button class="light" onclick="randomize(true)">Apply starter beat to this bar</button></details></div>`)
  modal.scrollTop=0
  $('stylePick').value=s.genre
  $('formPick').value='1'
  previewForm()
}
function quickSong(index){
  $('stylePick').value=genres[index]
  $('formPick').value='1'
  previewForm()
  useForm(true)
}
function rollDraftGenre(){
  $('stylePick').value=otherGenre($('stylePick').value)
  previewForm()
}
function nextBackdrop(genre){
  return genre===s.genre?1-(s.backdrop??0):pick([0,1])
}
let previewSizes
function previewForm(){
  const type=$('stylePick').value,form=Number($('formPick').value)
  const spec=Arrangement.catalog[type]
  const art=$('draftArt')
  if(art.dataset.genre!==type){
    art.dataset.genre=type
    art.dataset.backdrop=String(nextBackdrop(type))
    art.src=artwork(type,art.dataset.backdrop)
  }
  $('createMusic').hidden=!form
  $('createMusic').style.display=form?'':'none'
  $('createEmpty').textContent=form?'Create empty structure':'Create blank song'
  $('createEmpty').className=form?'light':'green'
  if(form===3){
    $('formPreview').textContent='Intro · 1 bar · Kick, snare, hi-hat and bass'
    $('formTime').textContent=type+' · '+spec[0]+' BPM'
    $('createEmpty').textContent='Create blank song'
    return
  }
  if(!form){
    $('formPreview').textContent='Intro · 1 empty bar'
    $('formTime').textContent=type+' · '+spec[0]+' BPM · 4 tracks'
    return
  }
  const letters=[...spec[form]]
  previewSizes=Arrangement.lengths(type,form,Arrangement.total(s))
  const total=letters.reduce((n,l)=>n+previewSizes[l],0)
  $('formPreview').innerHTML=letters.map(l=>'<span>'+Arrangement.labels[l]+' · '+previewSizes[l]+(previewSizes[l]===1?' bar':' bars')+'</span>').join('')
  $('formTime').textContent=spec[0]+' BPM · '+total+' bars · '+Math.round(total*240/spec[0])+'s'
}
function loadArrangement(song,resume){
  if(!sampleSwitch.checked){
    song.synthPads=true
    for(const tr of song.tracks)tr.sample='synth'
  }
  applyLayout(song)
  if(!song.preset)song.backdrop??=nextBackdrop(song.genre)
  arrange(()=>{
    s=song
    sel=playIndex=0
    loopPart=replace=false
    $('loopMode').value='Song'
  })
  if(resume)toggle()
}
function resetType(type,resume){
  const form=pick([1,2])
  const sizes=Arrangement.lengths(type,form,Arrangement.total(s))
  const song=Arrangement.template(fresh(s.id),type,form,true,sizes)
  song.name=s.name
  loadArrangement(song,resume)
  toast(type+' · '+Arrangement.total(s)+' bars · Undo to restore')
}
function useForm(playable){
  const type=$('stylePick').value,form=Number($('formPick').value)
  const song=fresh(s.id+1)
  song.name=$('draftName').value.trim()||song.name
  song.genre=type
  song.bpm=Arrangement.catalog[type][0]
  if(form===3){
    if(playable)Arrangement.pattern(song).bars[0]=song.tracks.map(tr=>starterRow(tr.t))
  }else if(form)Arrangement.template(song,type,form,playable,previewSizes)
  song.backdrop=Number($('draftArt').dataset.backdrop)
  loadArrangement(song,Boolean(form&&playable))
  toast('New song · '+song.name+' · '+type)
}

if(typeof ResizeObserver!=='undefined'){
 const syncLayout=()=>{
   const transport=$('transportPanel')
   const top=getComputedStyle(transport).position==='sticky'?transport.offsetHeight:0
   $('studio').style.setProperty('--pinned',top+'px')
   document.documentElement.style.scrollPaddingTop=(top+$('nowPlaying').offsetHeight+8)+'px'
 }
 const layout=new ResizeObserver(syncLayout)
 window.addEventListener('resize',syncLayout)
 layout.observe($('transportPanel'))
 layout.observe($('nowPlaying'))
}
draw();save()
if(autosaveBlocked)files()
else if(recoveryKeys.length)toast('Previous save available for recovery in Song files')
