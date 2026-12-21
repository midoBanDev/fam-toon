import {limit,serviceKey,serviceStatus} from '../config/services'
import {type Library,requireThat,InputError} from '../repo/storage'
import {reserve} from './receipts'

type Send=(provider:'OpenAI',key:string,path:string,body:object|undefined,
  receipt:{remote?:string},method:string,signal:AbortSignal)=>Promise<Response>
type Account={key:string; cap:number; model:string; manual:boolean}
type Job={input:string;system:string;schema:object}
const modelName=()=>process.env.FAMTOON_TUTOR_MODEL||'gpt-5.4'
const locked=()=>process.env.FAMTOON_EXTERNAL!==undefined&&process.env.FAMTOON_EXTERNAL!=='approved'

export function createTeacher(send:Send){
  // A key provided for this one local server never becomes a studio or process credential.
  const accounts=new WeakMap<Library,Account>()
  function settings(lib:Library){
    if(locked())return
    const session=accounts.get(lib)
    if(session?.manual)return session
    if(serviceStatus().OpenAI)
      return {key:serviceKey('OpenAI')!,cap:limit(),model:modelName(),manual:false}
  }
  function maximum(cap:number){
    const configured=process.env.FAMTOON_MONTHLY_CALL_LIMIT
    return configured===undefined?cap:Math.min(cap,limit())
  }
  function teacherInfo(lib:Library){
    const active=settings(lib),saved=accounts.get(lib)
    const month=new Date().toISOString().slice(0,7)
    const used=lib.load().receipts.filter(r=>r.when.startsWith(month)).length
    const cap=active?maximum(active.cap):0
    return {cloud:!!active&&cap>0,connection:{
      verified:!!active&&saved?.key===active.key&&saved.model===active.model,
      manual:!!active?.manual,locked:locked(),model:active?.model||modelName(),cap,used}}
  }
  async function connectTeacher(lib:Library,data:Record<string,unknown>,signal:AbortSignal){
    requireThat(!locked()&&data.confirm===true,'모델 접근 확인을 승인해 주세요.',403)
    const active=settings(lib)
    const manual=data.key!==undefined
    const key=manual?data.key:active?.key
    requireThat(typeof key==='string'&&/^[\x21-\x7e]{12,512}$/.test(key),'키 입력을 확인해 주세요.')
    const cap=manual?data.cap:active?.cap
    requireThat(typeof cap==='number'&&Number.isSafeInteger(cap)&&cap>0&&Number.isFinite(maximum(cap))&&maximum(cap)>0,
      '월 요청 한도를 양의 정수로 정해 주세요. 서버 한도도 확인해 주세요.')
    const model=modelName()
    requireThat(/^[a-z0-9][a-z0-9.:-]{0,100}$/i.test(model),'대화 모델 설정을 확인해 주세요.')
    const timer=AbortSignal.any([signal,AbortSignal.timeout(12000)])
    try{
      const response=await send('OpenAI',key,'/models/'+encodeURIComponent(model),undefined,{},'GET',timer)
      const json=await response.json()
      requireThat(json.id===model&&!timer.aborted,'모델 접근을 확인하지 못했습니다.',502)
    }catch{
      throw new InputError('연결을 확인하지 못했어요. 키와 모델 조회 권한, 인터넷 연결을 확인해 주세요.',502)
    }
    accounts.set(lib,{key,cap,model,manual:manual||!!active?.manual})
    return teacherInfo(lib)
  }
  function disconnectTeacher(lib:Library){
    accounts.delete(lib)
    return teacherInfo(lib)
  }
  async function teacherRequest(lib:Library,job:Job,approved:unknown,personal:unknown,signal:AbortSignal){
    const active=settings(lib)
    requireThat(approved===true&&personal===true&&active,
      '수업 자료 전송과 비용을 승인하고 연결을 확인해 주세요.',403)
    const state=lib.load()
    const receipt=reserve(lib,state,'OpenAI','개인 영어 수업',job.input.length+'자','tutor',maximum(active.cap))
    try{
      const response=await send('OpenAI',active.key,'/responses',{
        model:active.model,store:false,instructions:job.system,input:job.input,
        ...(active.model==='gpt-5.4'?{reasoning:{effort:'none'}}:{}),
        max_output_tokens:900,text:{format:{type:'json_schema',name:'lesson',strict:true,schema:job.schema}}
      },receipt,'POST',signal)
      const data=await response.json()
      const msg=data.output?.find((m:{type:string})=>m.type==='message')
      const body=msg?.content?.find((c:{type:string})=>c.type==='output_text')?.text
      requireThat(typeof body==='string','외부 답변을 읽지 못했어요.',502)
      let result
      try{result=JSON.parse(body)}catch{throw new InputError('수업 답변의 형식을 확인하지 못했어요.',502)}
      requireThat(result&&typeof result==='object','수업 답변을 확인하지 못했어요.',502)
      receipt.status='완료'
      return result
    } finally {lib.save(state)}
  }
  return {teacherRequest,connectTeacher,disconnectTeacher,teacherInfo}
}
