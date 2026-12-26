// Local seats can dress independently. In a room only your own portrait
// opens this dialog. The draft stays local until you choose Use look.
night.wardrobe = (() => {
  const original={hat:0,face:0,suit:0,color:0}
  const presets=[
    ['Captain',9,2,3],['Agent',8,3,1],['Royal hero',7,1,2],['Orbit',10,4,4]
  ].map(([name,hat,face,suit])=>({name,hat,face,suit}))
  const labels={hat:'Hat',face:'Face',suit:'Outfit',color:'Colour'}
  let refresh
  function bind(portrait,i,name,team,look,wear) {
    let b=portrait.closest('.dress')
    if (!b) {
      b=document.createElement('button')
      b.className='dress'
      b.type='button'
      b.setAttribute('aria-haspopup','dialog')
      portrait.replaceWith(b)
      b.append(portrait)
    }
    b.title='Customise '+name+' (player '+(i+1)+')'
    b.setAttribute('aria-label',b.title)
    b.onclick=()=>open(i,name,team,look,wear)
    // A team switch or seat change can arrive while a guest is editing.
    if (online && refresh) refresh(i,team)
  }
  function open(i,name,team,look,wear) {
    const dialog=document.createElement('dialog')
    dialog.id='wardrobe'
    dialog.setAttribute('aria-labelledby','wear-name')
    dialog.innerHTML='<header><h1 id="wear-name"></h1><span id="wear-seat"></span></header>'+
      '<section><figure><canvas width="440" height="400"></canvas><figcaption></figcaption></figure>'+
      '<article><div id="looks" role="group" aria-label="Complete looks"></div></article></section>'+
      '<footer><button id="cancel-look">Cancel</button><button id="reset-look">Reset</button>'+
      '<button id="wear">Use look</button></footer>'
    panel.after(dialog)
    $('wear-name').textContent=name
    let draft={...(look||original)}
    const model=dialog.querySelector('canvas').getContext('2d')
    const caption=dialog.querySelector('figcaption')
    const cards=presets.map(p=>{
      const button=document.createElement('button')
      const icon=document.createElement('img')
      icon.alt=''
      button.append(icon,p.name)
      button.onclick=()=>{
        draft={hat:p.hat,face:p.face,suit:p.suit,color:draft.color}
        render()
      }
      $('looks').append(button)
      return button
    })
    const controls={}
    for (const [key,label] of Object.entries(labels)) {
      const row=document.createElement('div')
      const values=night.styles[key]
      row.className='feature'
      row.innerHTML='<label for="look-'+key+'">'+label+'</label>'+
        '<button aria-label="Previous '+label+'">‹</button><select id="look-'+key+'"></select>'+
        '<button aria-label="Next '+label+'">›</button>'
      const select=row.querySelector('select')
      values.forEach((v,j)=>select.add(new Option(v,j)))
      select.onchange=()=>{draft[key]=Number(select.value);render()}
      row.querySelectorAll('button').forEach((b,j)=>{
        b.onclick=()=>{
          draft[key]=(draft[key]+(j?1:-1)+values.length)%values.length
          render()
        }
      })
      controls[key]=select
      dialog.querySelector('article').append(row)
    }
    function render() {
      $('wear-seat').textContent='Player '+(i+1)
      const kit=night.teams.kits[team]
      caption.textContent=kit?night.teams.label(team)+' team colour':night.styles.color[draft.color||i+1]
      caption.style.color=kit?.ink||night.shades[draft.color?draft.color-1:i][0]
      controls.color.parentElement.hidden=!!kit
      for(const [key,select] of Object.entries(controls)) select.value=draft[key]
      cards.forEach((b,j)=>{
        const p=presets[j]
        b.firstChild.src=night.portrait(i,team,{...p,color:draft.color})
        b.setAttribute('aria-pressed',p.hat===draft.hat && p.face===draft.face && p.suit===draft.suit)
      })
      model.clearRect(0,0,440,400)
      night.modelAt(model,220,222,9.4,i,team,draft)
    }
    refresh=(seat,nextTeam)=>{i=seat;team=nextTeam;render()}
    $('cancel-look').onclick=()=>dialog.close()
    $('reset-look').onclick=()=>{draft={...original};render()}
    $('wear').onclick=()=>{dialog.close();wear(draft)}
    dialog.onclose=()=>{refresh=null;dialog.remove()}
    render()
    dialog.showModal()
  }
  return {bind}
})()
