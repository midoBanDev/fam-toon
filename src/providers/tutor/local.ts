import {spawn, type ChildProcessWithoutNullStreams} from 'node:child_process'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {InputError,requireThat} from '../../utils/input'

const dir=fileURLToPath(new URL('./', import.meta.url))
const home=process.env.FAMTOON_TUTOR_HOME||join(process.env.LOCALAPPDATA||'', 'FamToon/models/tutor-v1')
const python=join(home,'runtime/Scripts/python.exe')
export const available=()=>({
  neural:existsSync(python)&&existsSync(join(home,'voice/en_US-ljspeech-medium.onnx'))&&existsSync(join(home,'voice/en_US-ljspeech-medium.onnx.json')),
  local:existsSync(python)&&existsSync(join(home,'weights/Qwen3-4B-Q4_K_M.gguf')),
  speech:existsSync(python)&&existsSync(join(home,'speech/model.bin')),
})
export function speak(text:string, slow:boolean){
  return new Promise<string>((resolve,reject)=>{
    const ps=spawn('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','RemoteSigned','-File',join(dir,'voice.ps1')],{
      windowsHide:true,timeout:35000,stdio:['pipe','pipe','ignore'],
    })
    let wav=''
    const fail=()=>reject(new InputError('PC의 영어와 한국어 음성을 확인해 주세요.',503))
    ps.once('error',fail)
    ps.stdin.on('error',fail)
    ps.stdout.setEncoding('ascii').on('data',v=>{wav+=v})
    ps.once('close',code=>code===0&&wav.startsWith('UklGR')?resolve(wav):fail())
    ps.stdin.end(Buffer.from(JSON.stringify({text,slow})).toString('base64')+'\n')
  })
}

type Result=Record<string,unknown>
export class TutorWorker {
  private child?:ChildProcessWithoutNullStreams
  private idle?:NodeJS.Timeout
  private pending?:{resolve:(v:Result)=>void;reject:(e:Error)=>void;timer:NodeJS.Timeout}
  private start(){
    const child=spawn(python,['-I','-B','-X','utf8','-u',join(dir,'worker.py')],{
      windowsHide:true,env:{...process.env,FAMTOON_TUTOR_HOME:home,HF_HUB_OFFLINE:'1',
        HF_HUB_DISABLE_TELEMETRY:'1',OMP_NUM_THREADS:'4',OPENBLAS_NUM_THREADS:'1'}
    })
    this.child=child
    const stop=()=>{if(this.child===child)this.close()}
    child.once('error',stop)
    child.once('exit',stop)
    child.stdin.on('error',stop)
    child.stderr.resume()
    let buffer=''
    child.stdout.setEncoding('utf8').on('data',part=>{
      if(this.child!==child||!this.pending)return
      buffer+=part
      if(!buffer.includes('\n'))return
      const {resolve,reject,timer}=this.pending
      clearTimeout(timer)
      this.pending=undefined
      try {
        const row=JSON.parse(buffer)
        if(!row.value) throw Error()
        resolve(row.value)
      } catch {
        reject(new InputError('PC에서 처리하지 못했어요. 녹음 형식·길이나 AI 설치를 확인해 주세요.',422))
      }
      buffer=''
      this.idle=setTimeout(()=>this.close(),300000)
      this.idle.unref()
    })
    return child
  }
  async run(job:object,signal?:AbortSignal){
    signal?.throwIfAborted()
    requireThat(!this.pending,'먼저 시작한 PC 수업 요청이 처리 중입니다.',409)
    clearTimeout(this.idle)
    const child=this.child||this.start()
    const abort=()=>this.close()
    signal?.addEventListener('abort',abort,{once:true})
    return new Promise<Result>((resolve,reject)=>{
      this.pending={resolve,reject,timer:setTimeout(()=>this.close(),180000)}
      child.stdin.write(JSON.stringify(job)+'\n')
    }).finally(()=>signal?.removeEventListener('abort',abort))
  }
  close(){
    clearTimeout(this.idle)
    clearTimeout(this.pending?.timer)
    this.pending?.reject(new InputError('PC 모델이 응답하지 않아요. 다시 시도해 주세요.',503))
    this.pending=undefined
    const child=this.child
    this.child=undefined
    child?.kill()
  }
}
