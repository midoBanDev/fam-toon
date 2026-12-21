import { InputError, requireThat, str } from '../../../utils/input'
import { speak, available, type TutorWorker } from '../../../providers/tutor/local'
import type { Library } from '../repo/storage'
import { saveWord, listWords } from '../repo/words'
import type { Lesson, Phrase } from '../types/tutor'
import { teacherRequest,teacherInfo,connectTeacher,disconnectTeacher } from './services'
import { makeLesson, prompt, replyFor, localReply, evaluate, glossary, type Task } from './teacher'

type Data=Record<string,unknown>

function question(data:unknown):Lesson{
  const q=data as Lesson
  requireThat(Array.isArray(q?.samples),'질문이 필요합니다.')
  return makeLesson({ask:q.ask,hint:q.hint,example:q.samples[0],other:q.samples[1]})
}

export async function handleTutor(lib:Library,worker:TutorWorker,data:Data,signal:AbortSignal) {
  const tools=available()
  async function infer(task:Task,content:Data):Promise<Data>{
    const {keys,system,input}=prompt(task,content)
    const choices:Record<string,string[]>={kind:['off_topic','correction','next'],verdict:['unrelated','fix','accept']}
    const properties=Object.fromEntries(keys.map(k=>[k,{type:'string',...(choices[k]?{enum:choices[k]}:{})}]))
    const schema={type:'object',properties,required:keys,additionalProperties:false}
    const job={system,input,schema}
    if(data.engine==='cloud') return teacherRequest(lib,job,data.approved,data.personal,signal)
    requireThat(data.engine==='local' && tools.local,'PC 대화 모델을 설치하거나 외부 AI를 선택해 주세요.',503)
    return worker.run(job,signal)
  }
  switch(data.op){
    case 'info':return {...tools,...teacherInfo(lib),words:listWords(lib.db)}
    case 'connect':return connectTeacher(lib,data,signal)
    case 'disconnect':return disconnectTeacher(lib)
    case 'save':return saveWord(lib.db,data.word as Phrase)
    case 'forget':{
      const term=str(data.term,120,true)
      listWords(lib.db)
      lib.db.prepare('DELETE FROM phrases WHERE term=?').run(term)
      return listWords(lib.db)
    }
    case 'speak':{
      const text=str(data.text,950,true),slow=data.slow===true
      if(data.voice==='neural'&&tools.neural&&!/[가-힣]/.test(text)){
        return worker.run({say:text,slow},signal)
      }
      return {audio:await speak(text,slow)}
    }
    case 'voice':{
      const audio=str(data.audio,16*1024**2,true)
      requireThat(audio.length>=100 && /^[a-zA-Z0-9+/]+=*$/.test(audio),'짧거나 손상된 녹음입니다.')
      const target=data.target?str(data.target,120,true):''
      requireThat(!target||(/^[a-z][a-z '’.,!?\-]*$/i.test(target)&&target.split(/\s+/).length<=16),'영어 단어나 짧은 문장을 골라 주세요.')
      const reference=data.reference?str(data.reference,8*1024**2,true):''
      requireThat(!reference||(/^UklGR[a-zA-Z0-9+/]+=*$/.test(reference)&&reference.length>=100),'참고음을 확인해 주세요.')
      requireThat(!target.includes(' ')||reference,'문장 참고음을 먼저 들어 주세요.')
      requireThat(tools.speech,'PC 음성 인식 모델 설치를 확인해 주세요.',503)
      return worker.run({audio,target,reference,source:data.source===true},signal)
    }
    case 'lesson':{
      const source=str(data.source,1000,true)
      return makeLesson(await infer('lesson',{source}))
    }
    case 'dictionary':{
      const term=str(data.term,120,true).toLowerCase()
      return {meaning:Object.hasOwn(glossary,term)?glossary[term]:''}
    }
    case 'meaning':{
      const term=str(data.term,120,true).toLowerCase()
      const sentence=str(data.sentence,1200,true)
      const res=await infer('meaning',{term,sentence})
      return {meaning:str(res.meaning,200,true)}
    }
    case 'reply':{
      const q=question(data.question)
      const text=str(data.text,500,true)
      const source=str(data.source??'',1000)
      const attempt=typeof data.attempt==='number'&&Number.isInteger(data.attempt)?Math.max(1,Math.min(10,data.attempt)):1
      if(data.engine==='local'){
        const fast=evaluate(q,text,attempt)
        if(fast)return fast
      }
      const recent=Array.isArray(data.recent)?data.recent.slice(-4).map(item=>str(item,320)):[]
      if(data.engine==='local')return localReply(q,text,attempt,{source,recent,answers:q.samples},infer)
      const res=await infer('reply',{source,recent,question:q.ask,answers:q.samples,answer:text,attempt})
      return replyFor(q,res,text,attempt)
    }
    default:throw new InputError('지원하지 않는 수업 요청입니다.')
  }
}
