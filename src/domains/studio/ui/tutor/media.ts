import type {Voice} from '../../types/tutor'
import {api} from './api'

export class Microphone {
  private rec?:MediaRecorder
  private timer?:number
  private clip?: Promise<Blob>
  private closed=false
  async start(onLimit:()=>void,onFail:()=>void) {
    if(!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) throw Error('마이크를 사용할 수 없어요. 글로도 답할 수 있어요.')
    const stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true}})
    const stop=()=>stream.getTracks().forEach(t=>t.stop())
    if(this.closed){stop();return}
    try{
      const rec=this.rec=new MediaRecorder(stream)
      const chunks:Blob[]=[]
      rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
      this.clip=new Promise(resolve=>{
        rec.onstop=()=>{stop();resolve(new Blob(chunks,{type:rec.mimeType}))}
      })
      rec.onerror=()=>{stop();onFail()}
      stream.getAudioTracks()[0].onended=()=>{if(rec.state==='recording')onLimit()}
      rec.start()
      this.timer=window.setTimeout(onLimit,89000)
    } catch(err){stop();throw err}
  }
  async stop(){
    clearTimeout(this.timer)
    const rec=this.rec
    if(rec?.state==='recording')rec.stop()
    rec?.stream.getTracks().forEach(t=>t.stop())
    return this.clip
  }
  dispose(){this.closed=true;void this.stop()}
}

type Pulse=(open:number,round:number)=>void

// Follow the decoded PCM clock even when the browser buffers or pauses.
export function mouthTrack(audio:string) {
  const raw=atob(audio),bytes=Uint8Array.from(raw,c=>c.charCodeAt(0))
  if(raw.slice(0,4)!=='RIFF'||raw.slice(8,12)!=='WAVE'||bytes.length<44)throw Error('선생님 음성을 읽지 못했어요.')
  const view=new DataView(bytes.buffer)
  const rate=view.getUint32(24,true)
  if(rate<8000||rate>96000||view.getUint16(34,true)!==16)return ()=>[0,0]
  let offset=12
  while(offset+8<=raw.length&&raw.slice(offset,offset+4)!=='data'){
    const length=view.getUint32(offset+4,true)
    offset+=8+length+(length%2)
  }
  offset+=8
  const stride=2*view.getUint16(22,true)
  if(!stride||offset>=raw.length)throw Error('선생님 음성 파일을 확인해 주세요.')
  return (time:number)=>{
    let sum=0,flips=0,last=0,n=0
    const first=offset+stride*Math.floor(time*rate)
    for(let p=first;p+1<raw.length&&p<first+stride*rate*.038;p+=stride){
      const sample=view.getInt16(p,true)/32768
      sum+=sample*sample
      if(last*sample<0)flips++
      last=sample;n++
    }
    const rms=n?Math.sqrt(sum/n):0
    return [Math.max(0,Math.min(1,Math.sqrt(rms*6)-.06)),n?Math.min(1,flips/n*6):0]
  }
}
export class Speaker {
  private sound?:HTMLAudioElement
  private token=0
  private request?:AbortController
  private reject?:()=>void
  private frame=0
  private cache=new Map<string,string>()
  cancel(){
    this.token++
    this.request?.abort()
    this.sound?.pause()
    cancelAnimationFrame(this.frame)
    this.reject?.()
    this.sound=undefined
    this.reject=undefined
  }
  async play(text:string,slow:boolean,playing:()=>void,voice:Voice,pulse:Pulse){
    this.cancel()
    const current=this.token
    this.request=new AbortController()
    const signal=this.request.signal
    const lines=text.split('\n').filter(v=>v.trim())
    // Prepare the English voice while Windows reads the Korean coaching.
    const groups:{voice:Voice;text:string}[]=[]
    for(const line of lines){
      const engine=voice==='neural'&&!/[가-힣]/.test(line)?'neural':'system'
      const last=groups.at(-1)
      if(last?.voice===engine&&(!slow||!/[가-힣]/.test(last.text)))last.text+='\n'+line
      else groups.push({voice:engine,text:line})
    }
    const get=async(part:typeof groups[number])=>{
      const key=JSON.stringify([part,slow])
      const cached=this.cache.get(key)
      if(cached)return cached
      const {audio}=await api<{audio:string}>({op:'speak',...part,slow},signal)
      if(current!==this.token)throw Error('취소했어요.')
      if(this.cache.size>=8)this.cache.delete(this.cache.keys().next().value!)
      this.cache.set(key,audio)
      return audio
    }
    let lastAudio=''
    try{
      // Exactly one outstanding request per synthesizer, even for mixed text.
      let next=get(groups[0])
      for(let i=0;i<groups.length;i++){
        const audio=lastAudio=await next
        const track=mouthTrack(audio)
        if(current!==this.token)throw Error('취소했어요.')
        if(groups[i+1]){
          next=get(groups[i+1])
          next.catch(()=>{})
        }
        const sound=this.sound=new Audio('data:audio/wav;base64,'+audio)
        const rest=()=>{
          if(current!==this.token)return
          cancelAnimationFrame(this.frame)
          pulse(0,0)
        }
        await new Promise<void>((resolve,reject)=>{
          this.reject=()=>reject(Error('재생을 중단했어요.'))
          const animate=()=>{
            if(current!==this.token||sound.paused||sound.ended){rest();return}
            const [open,round]=track(sound.currentTime)
            pulse(open,round)
            this.frame=requestAnimationFrame(animate)
          }
          sound.onplaying=()=>{if(current===this.token){playing();cancelAnimationFrame(this.frame);animate()}}
          sound.onwaiting=rest
          sound.onpause=()=>{
            rest()
            if(!sound.ended)reject(Error('재생이 멈췄어요. 다시 재생해 주세요.'))
          }
          sound.onended=()=>resolve()
          sound.onerror=()=>reject(Error('선생님 목소리를 재생하지 못했어요.'))
          sound.play().catch(()=>reject(Error('재생을 눌러 선생님 목소리를 들어 주세요.')))
        })
        cancelAnimationFrame(this.frame)
        this.reject=undefined
        pulse(0,0)
      }
      return lastAudio
    }catch(e){
      if(current===this.token){this.cache.clear();this.cancel();pulse(0,0)}
      throw e
    }
  }
}
