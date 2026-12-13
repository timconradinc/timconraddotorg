// Short, editable studio arrangements of public-domain themes in 4/4.
// One character per pulse. Uppercase starts at C4, lowercase at C5.
// X = C sharp, J = E flat, K = F sharp, L = G sharp, T = B flat.
const Classical=(()=>{
  const keys='CXDJEFKGLATB'
  const notes=keys+keys.toLowerCase()
  const chords={
    C:'CEG',D:'DKA',E:'ELB',F:'FAc',G:'GBd',A:'AXe',
    a:'Ace',b:'Bdk',e:'EGB',d:'DFA',g:'GTd',c:'CJG',J:'JGT',K:'KAX'
  }
  const sounds={p:'steinway',s:'gm_string_ensemble_1',h:'harp',z:'gm_pizzicato_strings',o:'organ_full'}
  // Two chords per bar, with a lead phrase on a 4, 8 or 16 pulse grid.
  const pieces=[
    ['Ode to Joy','Beethoven',108,'psh',
      'CC GG Ca CG CC GG CF GC',
      'EEFG GFED CCDE E..DD... EEFG GFED CCDE D..CC...','joy'],
    ['Für Elise','Beethoven',94,'phs',
      'aE aa EE aa aE aa EE aa',
      'ejejeBdc A..CEAB. L..ELBc. A..E.e.j ejejeBdc A..CEAB. L..EcBA. A...','elise'],
    ['Canon in D','Pachelbel',78,'shz',
      'DA bK GD GA DA bK GD GA',
      'k.e. d.x. B.A. B.x. d.x. B.A. G.K. G.E.','canon'],
    ['Spring','Vivaldi',112,'zsp',
      'CC CG CF GG CC CG FG CC',
      'C.EEE.D. C.GGG.F. E.EFF.E. D... C.EEE.D. C.GGG.F. E.FED.C. C...','spring'],
    ['Twinkle Variations','Mozart',110,'phz',
      'CC FC FC GC CF CG FC GC',
      'CCGG AAG. FFEE DDC. GGFF EED. FFEE DDC.','twinkle'],
    ['In the Hall of the Mountain King','Grieg',124,'zpo',
      'aa aa cc GG aa aa aE aa',
      'ABcd e.ce j.cj d.Bd ABcd e.ce a.geceg. a...','king'],
    ['Prelude in C','J. S. Bach',72,'pho',
      'CC dd GG CC aa DD GG CC',
      'CEGceGceCEGceGce CDAdfAdfCDAdfAdf BDFdfFdfBDFdfFdf CEGceGceCEGceGce CEGAeGAeCEGAeGAe DKAcdAcdDKAcdAcd DGBdgdgdDGBdgdgd CEGceGceCEGceGce','prelude'],
    ['Symphony No. 5','Beethoven',120,'osz',
      'cc cJ gg GG cc JJ gG cc',
      '.GGGJ... J... .FFFD... D... .GGGJ... .TTTG... .dddB... c...','fifth'],
    ['New World Symphony · Largo','Dvořák',76,'sph',
      'CC CC FF CG CC CC FG CC',
      'E..GG... E..DD... E..GA..c A..GG... E..GG... E..DD... E..GD..E C...','largo'],
    ['Surprise Symphony','Haydn',102,'pzs',
      'CC CC GG GG CC CC GG CC',
      'CCEE GGE. FFDD BBG. CCEE GGE. FFDD C...','surprise']
  ]
  function line(text){
    if(![4,8,16].includes(text.length))throw Error('Invalid pulse count '+text)
    const row=Array(16).fill(0)
    ;[...text].forEach((n,i)=>{
      if(n!=='.'&&!notes.includes(n))throw Error('Unknown note '+n)
      row[i*16/text.length]=notes.indexOf(n)+1
    })
    return row
  }
  function score(index,id){
    const [name,,bpm,voices,harmony,melody,preset]=pieces[index]
    const song=fresh(id)
    Object.assign(song,{name,bpm,preset,genre:'Classical',order:[],patterns:{}})
    const voice=(t,sample,v,release,slot)=>({
      ...track(t),sample,v,k:[50,60,release],...(slot===undefined?{}:{slot})
    })
    song.tracks=[voice(6,sounds[voices[0]],94,68),voice(6,sounds[voices[1]],43,93,3),
      voice(6,sounds[voices[2]],39,52,15),voice(3,'gm_acoustic_bass',54,83)]
    const changes=harmony.split(' '),bars=melody.split(' ')
    function render(i,variation){
      const rows=[line(bars[i]),...empty(3)]
      ;[...changes[i]].forEach((symbol,half)=>{
        const chord=chords[symbol],start=half*8
        const [root,third,fifth]=[...chord].map(n=>notes.indexOf(n)+1)
        rows[3][start]=root
        rows[1][start]=third
        if(variation){
          rows[2][start+2]=fifth
          rows[2][start+4]=third
          rows[2][start+6]=root
        }else if(i>1)rows[2][start+4]=fifth
      })
      return rows
    }
    function section(role,rows){
      const key=song.order.length+1
      song.patterns[key]={role,bars:rows}
      song.order.push({key,times:1})
    }
    section('Theme',bars.slice(0,4).map((_,i)=>render(i,false)))
    section('Movement',bars.slice(4).map((_,i)=>render(i+4,true)))
    section('Variation',bars.slice(0,4).map((_,i)=>{
      const rows=render(i,true)
      // Hand the theme to the second instrument and answer it in the lead.
      return [rows[1],rows[0],rows[2],rows[3]]
    }))
    const [root,third,fifth]=chords[changes[0][0]]
    section('Finale',[render(6,true),render(7,false),
      [line(root+third+fifth+root.toLowerCase()),line(third+'...'),line('..'+fifth+'.'),line(root+'...')]])
    return song
  }
  function scene(song){
    if(song.genre!=='Classical')return ''
    if(song.preset)return pieces.find(piece=>piece[6]===song.preset)?.[6]||''
    // Older preset saves have a title and three melodic voices, but no preset ID.
    if(song.tracks.filter(tr=>tr.t===6).length===3)return pieces.find(piece=>piece[0]===song.name)?.[6]||''
    return ''
  }
  return {pieces,score,scene}
})()
