import { names,sequence } from './timeline.js'
import { soundscape } from './audio.js'
import './commands.css'

const get=id=>document.getElementById(id)
export function initCommands({motion,lock,restore,run}){
  const menu=get('library'), panel=get('cinema'), message=get('scene-message')
  const title=get('scene-name'), progress=get('scene-meter'), search=get('command-search')
  const bank=get('effects')
  const secret=new Set(['MANISH','2024','GODMODE','SELFDESTRUCT'])
  let last='BLACKHOLE', fx=null, sound, typed=''
  for(const name of [...names,'REWIND','RESET']){
    const b=document.createElement('button')
    b.textContent=name
    b.dataset.command=name
    if(secret.has(name))b.hidden=true
    bank.append(b)
  }
  function show(open){
    get('help-key').setAttribute('aria-expanded',String(open))
    if(open && !menu.open){
      lock(true)
      menu.showModal()
      search.value=''
      search.focus({preventScroll:true})
    }else if(!open && menu.open){
      menu.close()
      lock(false)
    }
  }
  menu.addEventListener('cancel',e=>{e.preventDefault();show(false)})
  menu.onclick=e=>{
    if(e.target===menu || e.target.closest('.dismiss'))return show(false)
    const button=e.target.closest('button')
    if(button)run(button.dataset.command || button.textContent.toUpperCase())
  }
  search.onkeydown=e=>{
    if(e.key==='Enter'){
      e.preventDefault()
      const command=search.value.trim().toUpperCase()
      show(false)
      run(command)
    }
  }
  function stop(){
    if(!fx)return
    fx=null
    sound?.stop()
    sound=null
    panel.close()
    restore()
    lock(false)
    get('story').focus({preventScroll:true})
    get('terminal-output').textContent='System restored'
  }
  panel.addEventListener('cancel',e=>{e.preventDefault();stop()})
  get('skip-scene').onclick=stop
  get('reverse-scene').onclick=()=>fx?.rewind()
  panel.onpointermove=e=>{
    if(fx){fx.x=e.clientX/innerWidth-.5;fx.y=e.clientY/innerHeight-.5}
  }
  panel.onkeydown=e=>{
    if(e.repeat || e.altKey || e.ctrlKey || e.metaKey)return
    if(/^[a-z]$/i.test(e.key))typed=(typed+e.key.toUpperCase()).slice(-6)
    if(typed.endsWith('RESET'))stop()
    if(typed==='REWIND')fx?.rewind()
  }
  motion.addEventListener('change',stop)
  function start(input){
    const command=input.replaceAll(' ','').replace('ZEROG','ZERO-G').replace('ASTROID','ASTEROID')
    if(command==='RESET'){stop();return 'System ready'}
    const reverse=command==='REWIND'
    if(!reverse && !names.includes(command))return null
    if(motion.matches)return 'Effects paused by reduced motion'
    if(fx)return fx.command
    if(!reverse)last=command
    fx=sequence(last,reverse)
    typed=''
    const button=bank.querySelector('[data-command="'+last+'"]')
    if(button)button.hidden=false
    title.textContent=last
    message.textContent=''
    progress.value=fx.phase
    lock(true)
    panel.showModal()
    sound=soundscape()
    return last
  }
  function tick(dt){
    if(!fx)return null
    if(fx.step(Math.min(dt,.1))){stop();return null}
    sound?.update(fx)
    const t=fx.phase
    progress.value=t
    const text=fx.reverse?'SYSTEM RESTORING':t>.91?'SIGNAL LOST':
      fx.mode===24 && t<.32?String(Math.ceil(5-t/.32*5)):
      fx.mode===21?'MANISH KUMAR':fx.mode===22?'2024  /  Hello, world!':
      fx.mode===23?'Move the pointer to explore':t<.2?'INITIALIZING':''
    if(message.textContent!==text)message.textContent=text
    return fx
  }
  return {start,show,stop,tick,get active(){return !!fx}}
}
