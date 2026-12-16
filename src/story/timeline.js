export const names=['BLACKHOLE','EXPLODE','COLLAPSE','ASTEROID','STORM','SHATTER','IMPLODE',
  'FREEZE','INFERNO','ABYSS','ECLIPSE','ZERO-G','SLOWMO','GLITCH','WIRE','MIRROR',
  'RAVE','BASS','VINYL','TRON','MANISH','2024','GODMODE','SELFDESTRUCT','HYPERDRIVE']
export function sequence(command,reverse=false){
  const mode=names.indexOf(command)+1
  if(!mode)throw Error('Unknown effect')
  const duration=mode===1?10:mode===24?12:8
  let phase=reverse?1:0, hold=0
  return {
    command,mode,reverse,phase,power:phase,seconds:phase*duration*.6,
    rewind(){this.reverse=true},
    step(dt){
      if(this.reverse)phase=Math.max(0,phase-dt/(duration*.34))
      else if(phase<1)phase=Math.min(1,phase+dt/(duration*.6))
      else if((hold+=dt)>duration*.06)this.reverse=true
      this.phase=phase
      this.seconds=phase*duration*.6
      const k=Math.min(1,phase/.21)
      this.power=k*k*(3-2*k)
      return this.reverse && phase<=0
    }
  }
}
