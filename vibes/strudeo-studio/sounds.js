// Embedded catalog. Only explicitly listed files can be loaded by an imported project.
const Sounds=(()=>{
  const names={
    bassdrum1:'Concert kick',cajon:'Cajón',snare_modern:'Studio snare',snare_hi:'High snare',
    snare_low:'Low snare',hihat:'Closed hat',clap:'Hand clap',tom_stick:'Stick tom',
    cowbell:'Cowbell',agogo:'Agogô',cabasa:'Cabasa',conga:'Conga',shaker_small:'Shaker',
    tambourine:'Tambourine',clavisynth:'Clavi bass',fmpiano:'FM piano',steinway:'Grand piano',
    harp:'Concert harp',organ_full:'Pipe organ',marimba:'Marimba',gm_acoustic_bass:'Upright bass',
    gm_electric_bass_finger:'Finger bass',gm_synth_bass_1:'Synth bass',
    gm_acoustic_guitar_steel:'Steel guitar',gm_electric_guitar_clean:'Clean guitar',
    synth:'Synthesized'
  }
  const pitch=['gm_acoustic_bass','gm_electric_bass_finger','gm_synth_bass_1','clavisynth','steinway','fmpiano','gm_acoustic_guitar_steel','gm_electric_guitar_clean','organ_full','harp','marimba']
  const roots=Object.fromEntries(pitch.map((id,i)=>[id,i<4?36:id==='harp'?59:60]))
  const categories=[
    ['bassdrum1','cajon','conga','tom_stick'],
    ['snare_modern','snare_hi','snare_low','clap','conga'],
    ['hihat','shaker_small','cabasa','tambourine'],
    pitch.slice(0,4),['clap','tambourine','cabasa'],['tom_stick','conga','cajon'],
    pitch.slice(4),['cowbell','agogo','tambourine']
  ]
  // Index into each track's sample list, in song-type order.
  const kits={
    Reggae:'01200030',Rock:'00010030',Country:'02000020',Pop:'00010010',
    'Hip-hop':'02020010',Funk:'01010030',Jazz:'02100000',Blues:'00010020',
    Classical:'01000000',House:'00020010','Drum and bass':'01020010',Ambient:'12130050',
    Afrobeat:'14210161','Bossa nova':'14100121',Experimental:'23332141'
  }
  const choices=t=>[...categories[t],'synth']
  function defaultId(track,genre){
    const {t}=track
    return categories[t][Number(kits[genre][t])]||categories[t][0]
  }
  function id(track,genre){
    return choices(track.t).includes(track.sample)?track.sample:defaultId(track,genre)
  }
  const buffers=new Map(),pending=new Map()
  let decoder
  function load(key){
    if(key==='synth'||typeof OfflineAudioContext==='undefined')return Promise.resolve(null)
    if(pending.has(key))return pending.get(key)
    const request=fetch('samples/'+key+'.wav').then(async res=>{
      if(!res.ok)throw Error('Sample unavailable')
      decoder ||= new OfflineAudioContext(1,1,44100)
      const buffer=await decoder.decodeAudioData(await res.arrayBuffer())
      buffers.set(key,buffer)
      return buffer
    }).catch(()=>null)
    pending.set(key,request)
    return request
  }
  function warm(song){
    for(const tr of song.tracks)load(id(tr,song.genre))
  }
  function play(context,key,start,t,note,tune,amp,decay,gain){
    const buffer=buffers.get(key)
    if(!buffer)return null
    const source=context.createBufferSource()
    source.buffer=buffer
    const shift=roots[key]===undefined?0:(t===3?36:60)+note-1-roots[key]
    const rate=tune*2**(shift/12)
    source.playbackRate.value=rate
    const duration=Math.min(buffer.duration/rate,decay*(roots[key]?2.2:1.6))
    const level=amp*(t===2?.42:.8)
    source.connect(gain)
    gain.connect(context.destination)
    gain.gain.setValueAtTime(level,start)
    gain.gain.setValueAtTime(level,start+duration*.55)
    gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
    source.start(start)
    source.stop(start+duration+.003)
    return source
  }
  function exportId(tr,genre,files){
    const key=id(tr,genre)
    if(key==='synth')return null
    const name='studio_'+key
    const note={36:'C2',59:'B3',60:'C4'}[roots[key]]
    files[name]=note?{[note]:key+'.wav'}:key+'.wav'
    return name
  }
  function prelude(files){
    if(!Object.keys(files).length)return ''
    return "samples("+JSON.stringify(files,null,2)+", 'https://raw.githubusercontent.com/timconradinc/strudel-studio/main/web/dist/samples/')\n\n"
  }
  return {names,choices,id,defaultId,load,warm,play,exportId,prelude}
})()
