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
    kick_punch:'Punch kick',kick_round:'Round kick',kick_deep:'Deep kick',kick_bap:'Boom bap',
    kick_short:'Short kick',kick_soft:'Soft kick',kick_hard:'Hard kick',
    sn_tight:'Tight snare',sn_fat:'Fat snare',sn_crack:'Crack snare',sn_room:'Room snare',
    sn_rim:'Rim snare',sn_snap:'Snap snare',hat_tight:'Tight hat',hat_dark:'Dark hat',
    hat_bright:'Bright hat',hat_open:'Open hat',clap_wide:'Wide clap',snap:'Snap',ride:'Ride',
    tom_low:'Low tom',tom_high:'High tom',clave:'Clave',rim:'Rim',sub808:'808 sub',
    gm_electric_bass_pick:'Pick bass',gm_slap_bass_1:'Slap bass',gm_fretless_bass:'Fretless',
    gm_synth_bass_2:'Analog bass',gm_acoustic_guitar_nylon:'Nylon guitar',gm_overdriven_guitar:'Drive guitar',
    gm_electric_piano_1:'Tine piano',gm_electric_piano_2:'Reed piano',gm_drawbar_organ:'Drawbar organ',
    gm_string_ensemble_1:'Strings',gm_pizzicato_strings:'Pizzicato',gm_pad_2_warm:'Warm pad',
    gm_vibraphone:'Vibraphone',synth:'Synthesized'
  }
  const categories=[
    'kick_punch kick_deep kick_short kick_round kick_bap kick_soft kick_hard bassdrum1 cajon conga tom_stick',
    'sn_tight sn_fat sn_crack sn_room sn_rim sn_snap rim snare_modern snare_hi snare_low clap conga',
    'hat_tight hat_dark hat_bright hat_open ride hihat shaker_small cabasa tambourine',
    'sub808 gm_electric_bass_pick gm_slap_bass_1 gm_fretless_bass gm_synth_bass_2 gm_acoustic_bass gm_electric_bass_finger gm_synth_bass_1 clavisynth',
    'clap_wide snap clap tambourine cabasa','tom_low tom_high tom_stick conga cajon',
    'gm_electric_piano_1 gm_electric_piano_2 gm_drawbar_organ gm_string_ensemble_1 gm_pizzicato_strings gm_pad_2_warm gm_acoustic_guitar_nylon gm_overdriven_guitar gm_vibraphone steinway fmpiano gm_acoustic_guitar_steel gm_electric_guitar_clean organ_full harp marimba',
    'ride clave cowbell agogo tambourine'
  ].map(row=>row.split(' '))
  const roots=Object.fromEntries([...categories[3],...categories[6]].map(id=>[id,categories[3].includes(id)?36:id==='harp'?59:60]))
  // Kick, snare, hats, bass and keys. Other pads share the percussion bank.
  const kits={
    Reggae:'kick_round rim hat_dark gm_electric_bass_finger gm_drawbar_organ',
    Rock:'kick_punch sn_room hat_bright gm_electric_bass_pick gm_overdriven_guitar',
    Country:'kick_short sn_tight hihat gm_acoustic_bass gm_acoustic_guitar_steel',
    Pop:'kick_punch sn_snap hat_tight gm_electric_bass_finger gm_electric_piano_1',
    'Hip-hop':'kick_bap sn_fat hat_dark sub808 gm_electric_piano_2',
    Funk:'kick_short sn_crack hat_tight gm_slap_bass_1 gm_electric_guitar_clean',
    Jazz:'kick_soft sn_rim ride gm_acoustic_bass steinway',
    Blues:'kick_round sn_room hihat gm_fretless_bass gm_drawbar_organ',
    Classical:'bassdrum1 snare_hi shaker_small gm_acoustic_bass steinway',
    House:'kick_deep sn_tight hat_open gm_synth_bass_2 gm_electric_piano_1',
    'Drum and bass':'kick_hard sn_crack hat_tight sub808 gm_pad_2_warm',
    Ambient:'kick_soft sn_room shaker_small gm_fretless_bass gm_pad_2_warm',
    Afrobeat:'kick_round sn_rim cabasa gm_electric_bass_finger marimba',
    'Bossa nova':'kick_soft rim shaker_small gm_acoustic_bass gm_acoustic_guitar_nylon',
    Experimental:'cajon sn_snap tambourine clavisynth gm_vibraphone'
  }
  const choices=t=>[...categories[t],'synth']
  function defaultId({t},genre){
    const [kick,snare,hat,bass,keys]=kits[genre].split(' ')
    return [kick,snare,hat,bass,'clap_wide','tom_low',keys,hat==='ride'?'clave':'ride'][t]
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
  function ready(song){
    if(typeof OfflineAudioContext==='undefined')return null
    const keys=song.tracks.map(tr=>id(tr,song.genre))
    const missing=keys.filter(key=>key!=='synth'&&!buffers.has(key))
    return missing.length?Promise.all(missing.map(load)):null
  }
  // Share a gentle master compressor across overlapping hits.
  const masters=new WeakMap()
  function output(context){
    if(!masters.has(context)){
      const bus=context.createDynamicsCompressor()
      bus.threshold.value=-9
      bus.knee.value=6
      bus.ratio.value=5
      bus.attack.value=.003
      bus.release.value=.12
      bus.connect(context.destination)
      masters.set(context,bus)
    }
    return masters.get(context)
  }
  // Hold pitched voices through rests, then taper into the next attack.
  function envelope(t,key,decay,gap,available=Infinity){
    const keys=t===6,bass=t===3
    const ringing=key==='ride'||key==='hat_open'
    const sustained=['gm_pad_2_warm','gm_string_ensemble_1','organ_full','gm_drawbar_organ'].includes(key)
    if(!keys&&!bass){
      const end=Math.min(available,decay*(ringing?10:t===7?2:1.85))
      return {hold:end*.5,end}
    }
    const sustain=Math.min(gap*.9,decay*(bass?1.55:sustained?4:2.6))
    const release=Math.min(decay*(bass?.85:sustained?2.6:2),gap*.65+(bass?.06:.12))
    const end=Math.min(available,sustain+release)
    return {hold:Math.min(sustain,end*.8),end}
  }
  function shape(param,start,level,{hold,end},attack){
    param.setValueAtTime(attack?0:level,start)
    if(attack)param.linearRampToValueAtTime(level,start+Math.min(.009,hold*.5))
    param.linearRampToValueAtTime(level*.78,start+hold)
    param.linearRampToValueAtTime(level*.18,start+hold+(end-hold)*.62)
    param.linearRampToValueAtTime(0,start+end)
  }
  function play(context,key,start,t,note,tune,amp,decay,gain,gap){
    const buffer=buffers.get(key)
    if(!buffer)return null
    const source=context.createBufferSource()
    source.buffer=buffer
    const shift=roots[key]===undefined?0:(t===3?36:60)+note-1-roots[key]
    const rate=tune*2**(shift/12)
    source.playbackRate.value=rate
    const env=envelope(t,key,decay,gap,buffer.duration/rate)
    const level=amp*([.86,.53,.29,.51,.42,.54,.4,.31][t])
    source.connect(gain)
    gain.connect(output(context))
    shape(gain.gain,start,level,env,false)
    source.start(start)
    source.stop(start+env.end+.003)
    return source
  }
  function exportId(tr,genre,files,alias){
    const key=id(tr,genre)
    if(key==='synth')return null
    const name='studio_'+alias
    const note={36:'C2',59:'B3',60:'C4'}[roots[key]]
    files[name]=note?{[note]:key+'.wav'}:key+'.wav'
    return name
  }
  function prelude(files){
    if(!Object.keys(files).length)return ''
    // Strudel parses double-quoted strings as patterns, including object keys.
    const entries=Object.entries(files).map(([name,file])=>"  "+name+": "+JSON.stringify(file).replaceAll('"',"'"))
    return "samples({\n"+entries.join(",\n")+"\n}"+", 'https://raw.githubusercontent.com/timconradinc/strudel-studio/main/web/dist/samples/')\n\n"
  }
  return {names,choices,id,defaultId,load,warm,ready,envelope,shape,play,output,exportId,prelude}
})()
