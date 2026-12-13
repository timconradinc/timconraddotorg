// Segment IDs identify shared patterns. Each position owns its repeat count.
const Arrangement = (() => {
  const labels = {
    I:'Intro', V:'Verse', P:'Pre-chorus', C:'Chorus', H:'Hook',
    B:'Bridge', S:'Solo', F:'Fill', O:'Outro', U:'Build', D:'Drop',
    K:'Breakdown', L:'Interlude', T:'Theme', A:'Variation', E:'Finale',
    X:'Break', R:'Refrain', M:'Movement', J:'Head', W:'Coda'
  }
  const roles = Object.values(labels)
  // Tempo, two forms, kick, snare, bass rhythm, melodic scale.
  // Rhythm strings encode zero-based sixteenth-note positions in hexadecimal.
  const catalog = {
    Reggae:[78,'IVCVCBCO','IVCVO','8','8','036ac','0357a'],
    Rock:[124,'IVCVCBSCO','IVCBO','08a','4c','048a','0357a'],
    Country:[104,'IVCVCSCO','IVCVO','08','4c','08','02479'],
    Pop:[112,'IVPCVPCBCO','IVPCO','068a','4c','068c','02479'],
    'Hip-hop':[88,'IHVHVHBO','IVHO','0378b','4c','038b','0357a'],
    Funk:[106,'IVCXVCSCO','IVXCO','036ab','4c','03679e','0357a'],
    Jazz:[136,'IJSJSJW','JSJW','08','4c','048c','02357a'],
    Blues:[92,'IVRVRSRO','IVRSO','08','4c','048c','03567a'],
    Classical:[108,'ITATALE','TTLE','', '', '08','024579b'],
    House:[124,'IUDKUDO','IUDO','048c','4c','26ae','0357a'],
    'Drum and bass':[172,'IUDKUDO','IUDKO','0a','4c','06ab','02357a'],
    Ambient:[72,'ITLATW','ITAW','','','0','02479'],
    Afrobeat:[108,'IVHSLVHO','IVHSO','0368b','4ac','0368be','02479'],
    'Bossa nova':[116,'IVRSLVRO','IVRO','068e','369c','068e','024579b'],
    Experimental:[100,'ITXADLE','IXAE','059e','3b','05ae','01368a']
  }
  function single(song, role, bars) {
    song.patterns={1:{role,bars}}
    song.order=[{key:1,times:1}]
    song.cursor=0
    delete song.bars
    delete song.section
    return song
  }
  function pattern(song,i=song.cursor){return song.patterns[song.order[i].key]}
  function uses(song,i=song.cursor){return song.order.filter(p=>p.key===song.order[i].key).length}
  function store(song,part){
    const key=Math.max(0,...Object.keys(song.patterns).map(Number))+1
    song.patterns[key]=part
    return key
  }
  function insert(song,mode,role,index=song.cursor){
    const key=mode==='link'?song.order[index].key:store(song,mode==='clone'?
      structuredClone(pattern(song,index)):{role,bars:[empty(song.tracks.length)]})
    song.order.splice(++song.cursor,0,{key,times:1})
  }
  function unlink(song){
    if(uses(song)>1)song.order[song.cursor].key=store(song,structuredClone(pattern(song)))
  }
  function remove(song){
    if(song.order.length===1)return
    const [removed]=song.order.splice(song.cursor,1)
    if(!song.order.some(p=>p.key===removed.key))delete song.patterns[removed.key]
    song.cursor=Math.min(song.cursor,song.order.length-1)
  }
  function move(song,delta){
    const target=song.cursor+delta
    if(!song.order[target])return
    const [entry]=song.order.splice(song.cursor,1)
    song.order.splice(target,0,entry)
    song.cursor=target
  }
  function total(song){
    return song.order.reduce((n,p)=>n+p.times*song.patterns[p.key].bars.length,0)
  }
  function flatten(song){
    return song.order.flatMap(p=>Array(p.times).fill(song.patterns[p.key].bars).flat())
  }
  function nextPosition(song,index,pass,loop){
    if(pass+1<song.order[index].times)return [index,pass+1]
    return [loop?index:(index+1)%song.order.length,0]
  }
  // Keep each genre's rhythmic anchors. Pick a contrasting groove and lead voice once per song.
  const alternatives={
    Reggae:['68','8','0268b','gm_electric_guitar_clean','26ae'],
    Rock:['028b','4c','02468ac','gm_electric_guitar_clean','048ac'],
    Country:['08a','4c','048c','gm_acoustic_guitar_nylon','0468c'],
    Pop:['038a','4c','0368b','gm_pizzicato_strings','0368c'],
    'Hip-hop':['06b','4c','069b','gm_vibraphone','037a'],
    Funk:['03a','47c','0369ac','gm_drawbar_organ','269be'],
    Jazz:['08b','7c','048c','gm_vibraphone','047bc'],
    Blues:['07b','4c','0478bc','gm_electric_guitar_clean','047bc'],
    Classical:['','','048c','gm_pizzicato_strings','02468ace'],
    House:['048c','4c','236ace','gm_electric_piano_2','26ae'],
    'Drum and bass':['03a','4c','03a','gm_electric_piano_2','037bc'],
    Ambient:['','','08','harp','06c'],
    Afrobeat:['038b','36ac','0368ae','gm_electric_guitar_clean','0369ce'],
    'Bossa nova':['068e','369b','0678e','gm_electric_piano_1','0368b'],
    Experimental:['03bf','28d','157e','marimba','0259f']
  }
  function songStyle(type){
    const [, , ,kick,snare,bass,scale]=catalog[type]
    const alt=alternatives[type]
    return {
      kick:pick([kick,alt[0]]),snare:pick([snare,alt[1]]),bass:pick([bass,alt[2]]),
      hats:pick(type==='Jazz'||type==='Blues'?['0478cf','0478bcf']:['26ae','02468ace','0268ae','247ace']),
      lead:pick([alt[3],null]),rhythm:pick([alt[4],alt[4],'048c','036ac']),
      intro:pick(['08','069','048e','028ac','4ac']),
      contour:pick([[0,2,1,3,2,1,0],[0,1,2,1,4,3],[2,0,3,1,0],[0,3,4,2,3,1]]),
      roots:pick([[0,3,4,0],[0,2,1,3],[0,0,3,2],[0,4,2,1],[0,1,2,3]]),
      offset:Math.floor(Math.random()*scale.length),stride:pick([1,2,3]),answer:pick([1,2,3])
    }
  }
  function compose(type,letter,b,style){
    const [, , ,kick,snare,bass,scale]=catalog[type]
    const rows=empty(5)
    const soft='IOKL'.includes(letter),big='CDHES'.includes(letter)
    const notes=[...scale].map(x=>parseInt(x,16)+1)
    const root=(Object.keys(labels).indexOf(letter)+(style?style.offset+style.roots[b%4]:b))%notes.length
    const set=(row,steps,value)=>[...steps].forEach((x,i)=>rows[row][parseInt(x,16)]=value(i))
    if(!soft){
      set(0,style?.kick??kick,()=>1)
      set(1,style?.snare??snare,()=>1)
      if(kick)set(2,big?'02468ace':style?.hats??(type==='Jazz'?'0478cf':'26ae'),()=>1)
      if(style&&kick&&b%4===3)set(1,style.answer===1?'ef':'de',()=>1)
    }
    if(letter==='U')set(1,b?'0489abcdef':'048c',()=>1)
    set(3,soft?'08':style?.bass??bass,i=>notes[(root+i*(style?.stride??2))%notes.length])
    const rhythm=type==='Reggae'?'26ae':soft?style?.intro??'08':big?'02468ac':style?.rhythm??(letter==='V'?'036ac':'048c')
    const contour=style?.contour??[0,2,1,3,2,1,0]
    set(4,rhythm,i=>{
      const answer=style&&b%2&&i>0?style.answer:0
      return notes[(root+contour[i%contour.length]+answer)%notes.length]
    })
    return rows
  }
  // Pick once per role so all linked occurrences share a length.
  function lengths(type,form,previousTotal=0){
    const letters=[...catalog[type][form]]
    const short=Number(form)===2
    const sizes={}
    const core=letters.find(c=>'VCTJDHA'.includes(c))||letters[1]
    for(const c of new Set(letters)){
      const small='IOKLXBPUWE'.includes(c)
      sizes[c]=pick(small?(short?[1,2]:[2,4]):(short?[2,4]:[4,8]))
    }
    const total=()=>letters.reduce((sum,c)=>sum+sizes[c],0)
    // Ensure a new duration in bars even when two genres share a form.
    const choices=(short?[2,3,4]:[4,6,8]).filter(n=>{
      const candidate=total()+(n-sizes[core])*letters.filter(c=>c===core).length
      return candidate!==previousTotal && letters.some(c=>c!==core&&sizes[c]!==n)
    })
    if(!letters.some(c=>sizes[c]!==sizes[core])||total()===previousTotal)sizes[core]=pick(choices)
    return sizes
  }
  function template(song,type,form,playable,sizes=lengths(type,form)){
    const spec=catalog[type]
    delete song.kit
    delete song.preset
    song.genre=type
    song.bpm=spec[0]
    song.tracks=[0,1,2,3,6].map(track)
    song.patterns={}
    song.cursor=0
    const style=songStyle(type)
    if(playable&&style.lead)song.tracks[4].sample=style.lead
    const ids={}
    song.order=[...spec[form]].map(letter=>{
      if(!ids[letter]){
        const bars=range(sizes[letter]).map(b=>playable?compose(type,letter,b,style):empty(5))
        ids[letter]=store(song,{role:labels[letter],bars})
      }
      return {key:ids[letter],times:1}
    })
    return song
  }
  // Reuse the genre's rhythmic anchors and pitch set for local variations.
  function vary(song,feel){
    unlink(song)
    const p=pattern(song)
    const letter=Object.keys(labels).find(k=>labels[k]===p.role)
    const pitches=[...catalog[song.genre][6]].map(n=>parseInt(n,16)+1)
    const offset=pick([1,2,3])
    p.bars=p.bars.map((bar,b)=>{
      const reference=compose(song.genre,letter,b)
      return song.tracks.map(({t},i)=>{
        const rowIndex=[0,1,2,3,6].indexOf(t)
        const base=reference[rowIndex]||[]
        const melodic=t===3||t===6
        const row=bar[i].some(Boolean)?bar[i].slice():Array.from(base.length?base:bar[i])
        if(feel==='original')return base.length?base.slice():row
        if(feel==='light'){
          let hits=0
          return row.map(n=>n&&hits++%2===0?n:0)
        }
        if(feel==='lift'){
          // Keep existing hits and fill in offbeats using the current scale.
          const positions=t===2?[2,6,10,14]:t===6?[2,10]:t===3?[6,14]:[]
          for(const j of positions)if(!row[j])row[j]=melodic?pitches[(b+offset+j)%pitches.length]:1
          if(t===0&&catalog[song.genre][3])row[0]=1
          return row
        }
        if(!melodic)return row
        return row.map(n=>n?pitches[(Math.max(0,pitches.indexOf(n))+offset)%pitches.length]:0)
      })
    })
  }
  function validPads(pads){
    return pads&&typeof pads==='object'&&!Array.isArray(pads)&&Object.entries(pads).every(([slot,p])=>
      /^(?:[0-9]|1[0-5])$/.test(slot)&&p&&Number.isInteger(p.t)&&p.t>=0&&p.t<8&&Sounds.choices(p.t).includes(p.sample))
  }
  function validate(o){
    const int=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b
    const check=v=>{if(!v)throw Error('Invalid studio project')}
    check(int(o.id,1,1e8)&&typeof o.name==='string'&&genres.includes(o.genre)&&int(o.bpm,45,220))
    if(o.backdrop!==undefined)check(int(o.backdrop,0,1))
    if(o.synthPads!==undefined)check(typeof o.synthPads==='boolean')
    if(o.pads!==undefined)check(validPads(o.pads))
    if(o.kit!==undefined)check(genres.includes(o.kit))
    check(Array.isArray(o.tracks)&&int(o.tracks.length,4,16)&&o.tracks.every(t=>int(t.t,0,7)&&int(t.v,0,100)&&Array.isArray(t.k)&&t.k.length===3&&t.k.every(n=>int(n,0,100))))
    const slots=new Set()
    for(const tr of o.tracks){
      if(tr.slot!==undefined)check([0,1,2,3,12,13,14,15].includes(tr.slot))
      const lane=tr.slot===undefined?'track'+tr.t:tr.slot
      check(!slots.has(lane))
      slots.add(lane)
    }
    // Legacy kits saved individual sound choices directly on tracks.
    if(o.kit&&!o.pads){
      o.pads={}
      for(const tr of o.tracks){
        if(Sounds.choices(tr.t).includes(tr.sample)&&
          (tr.slot!==undefined||tr.sample!==Sounds.defaultId(tr,o.kit))){
          o.pads[slotOf(tr)]={t:tr.t,sample:tr.sample}
        }
      }
    }
    if(!o.order)single(o,o.section,o.bars)
    check(Array.isArray(o.order)&&o.order.length&&int(o.cursor,0,o.order.length-1))
    check(o.patterns&&Object.keys(o.patterns).every(k=>String(+k)===k&&int(+k,1,1e8)))
    check(o.order.every(p=>int(p.key,1,1e8)&&o.patterns[p.key]&&int(p.times,1,16)))
    for(const p of Object.values(o.patterns)){
      check(roles.includes(p.role)&&Array.isArray(p.bars)&&p.bars.length)
      check(p.bars.every(b=>Array.isArray(b)&&b.length===o.tracks.length&&b.every((r,i)=>Array.isArray(r)&&r.length===16&&r.every(n=>int(n,0,o.tracks[i].t===6?24:12)))))
    }
    return o
  }
  return {catalog,labels,roles,single,pattern,uses,insert,unlink,move,remove,total,flatten,nextPosition,lengths,template,vary,validPads,validate}
})()
