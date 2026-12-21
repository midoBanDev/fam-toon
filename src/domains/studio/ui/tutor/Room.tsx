import React,{useEffect,useRef,useState} from 'react'
import {describe,englishText, type Chat, type Feedback, type Info, type Phrase, voiceText} from '../../types/tutor'
import {Teacher} from './Teacher'
import {Transcript} from './Transcript'
import {Microphone,Speaker} from './media'
import {api,encode,permission,reason} from './api'
import {Icon} from './Icons'
import {practiceResult,trainable,ComparisonCard,type Heard} from './Practice'
import type {Start} from './Home'

type Props={start:Start;info:Info;words:(items:Phrase[])=>void}
const labels={looking:'뜻을 찾는 중',waiting:'선생님이 준비 중',speaking:'선생님이 말하는 중',ready:'내 차례',opening:'마이크 준비 중',
  recording:'녹음 중',stopping:'녹음 정리 중',thinking:'답변을 만드는 중',failed:'재생 확인',hearing:'들어 보는 중'}
type Phase=keyof typeof labels
export function Room({start,info,words}:Props){
  const [report,compare]=useState<{target:string;result:NonNullable<Heard['prosody']>}>()
  const reference=useRef(''),attempt=useRef(1),picture=useRef<HTMLDivElement>(null)
  const reply=useRef<AbortController|null>(null)
  const [mood,express]=useState('')
  const [seconds,time]=useState(0)
  const [q,question]=useState(start.q),[chat,history]=useState<Chat[]>([{who:'teacher',text:q.ask}])
  const [phase,show]=useState<Phase>('waiting'),state=useRef<Phase>('waiting')
  const [clip,recorded]=useState<Blob>(),[draft,write]=useState(''),[note,tell]=useState('')
  const [target,practice]=useState(''),[hint,hints]=useState(false),[error,warn]=useState('')
  const speaker=useRef(new Speaker()),mic=useRef<Microphone|null>(null),controller=useRef(new AbortController())
  const [playing,mark]=useState('')
  const playback=useRef(0)
  const last=useRef({text:q.ask,slow:false,key:''})
  const live=()=>!controller.current.signal.aborted
  function change(value:Phase){state.current=value;show(value)}
  useEffect(()=>{
    if(phase!=='thinking')return
    time(0)
    const timer=setInterval(()=>time(n=>n+1),1000)
    return ()=>clearInterval(timer)
  },[phase])
  function pulse(open:number,round:number){
    picture.current?.style.setProperty('--jaw',String(open))
    picture.current?.style.setProperty('--round',String(round))
  }
  async function play(text:string,slow=false,system=false,key=''){
    if(!live())return
    const n=++playback.current
    const current=()=>live()&&n===playback.current
    last.current={text,slow,key};warn('');mark(key);change('waiting')
    try{
      const wav=await speaker.current.play(text,slow,()=>{if(current())change('speaking')},system?'system':start.voice,pulse)
      if(!current())return
      // Listening to a past sentence must not replace the pronunciation reference.
      if(!key&&wav)reference.current=wav
      mark('');change('ready')
    }catch(e){if(current()){mark('');warn(reason(e));change('failed')}}
  }
  function replay(text:string,key:string){
    if(playing===key){
      playback.current++;speaker.current.cancel();pulse(0,0);mark('');change('ready')
    }else if(state.current==='ready')void play(text,false,false,key)
  }
  useEffect(()=>{
    const cleanup=()=>{controller.current.abort();reply.current?.abort();mic.current?.dispose();speaker.current.cancel()}
    const resume=(event:PageTransitionEvent)=>{if(event.persisted)location.reload()}
    window.addEventListener('pageshow',resume)
    window.addEventListener('pagehide',cleanup)
    void play(q.ask)
    return ()=>{window.removeEventListener('pageshow',resume);window.removeEventListener('pagehide',cleanup);cleanup()}
  },[])
  async function stop(){
    change('stopping')
    const blob=await mic.current?.stop()
    mic.current=null
    if(!live())return
    if(blob?.size)recorded(blob)
    else warn('녹음이 비어 있어요. 다시 시도해 주세요.')
    change('ready')
    return blob?.size?blob:undefined
  }
  async function record(){
    if(state.current==='recording'){await stop();return}
    if(state.current!=='ready'||clip||draft.trim())return
    write('')
    change('opening');warn('');tell('녹음 중 표시가 뜨면 말해 주세요.');compare(undefined)
    const m=mic.current=new Microphone()
    const failed=()=>{
      if(!live()||mic.current!==m)return
      mic.current=null;m.dispose();tell('');warn('마이크 권한을 확인하거나 글로 답해 주세요.');change('ready')
    }
    try{
      await m.start(()=>{if(live()&&state.current==='recording')void stop()},failed)
      if(live()&&mic.current===m){tell('');change('recording')}
    }catch{failed()}
  }
  const ready=phase==='ready',recording=phase==='recording'
  const hasText=!!draft.trim()
  const startMic=!hasText&&!clip&&!recording&&info.speech
  const canSend=recording||(ready&&(hasText||!!clip))
  const guide=recording?'말을 마치면 전송을 누르세요. 89초가 되면 녹음만 멈춰요.':
    !ready?(playing?'다시 듣기를 마치거나 중지하면 내 차례예요.':labels[phase]+'…'):
    clip?'녹음이 끝났어요. 전송을 누르면 선생님이 들어요.':
    hasText?'전송을 누르면 작성한 답변을 보내요.':
    !info.speech?'답변을 입력하면 전송할 수 있어요.':
    target?'녹음 시작을 누르면 전송 버튼이 나타나요.':
    '녹음을 시작하거나 글을 입력하면 전송 버튼이 나타나요.'
  async function send(){
    if((state.current!=='ready'&&state.current!=='recording')||!canSend)return
    warn('');tell('');compare(undefined)
    const signal=controller.current.signal
    let text=draft.trim()
    try{
      const blob=state.current==='recording'?await stop():clip
      if(!live())return
      if(blob?.size){
        change('hearing')
        const heard=await api<Heard>({op:'voice',target,reference:target?reference.current:undefined,audio:await encode(blob)},signal)
        if(!live())return
        text=heard.text.trim()
        if(target){
          const {ok,phrase}=practiceResult(target,heard)
          history(rows=>[...rows,...(text?[{who:'student' as const,text}]:[]),{who:'teacher',text:ok?q.ask:target,ko:phrase}])
          tell(phrase);recorded(undefined)
          if(heard.prosody)compare({target,result:heard.prosody})
          if(ok)practice('')
          await play(phrase+'\n'+(ok?q.ask:target),!ok)
          return
        }
        if(heard.uncertain||heard.weak?.length||!text||text.length>500){
          write(text.slice(0,500));recorded(undefined)
          tell((heard.weak?.length?'다시 들을 부분 · '+heard.weak.join(', ')+' · ':'정확히 듣지 못했어요. ')+(text.length>500?'500자가 넘어 뒷부분이 잘렸어요. ':'')+'받아쓴 글을 확인하고 직접 전송하거나 글을 지운 뒤 다시 녹음해 주세요.')
          change('ready');return
        }
        write(text);recorded(undefined)
      }
      if(!text||target){change('ready');return}
      const job=reply.current=new AbortController()
      change('thinking')
      const feedback=await api<Feedback>({op:'reply',text,attempt:attempt.current,source:start.source,question:q,
        recent:chat.slice(-4).map(c=>c.text.slice(0,320)),
        ...permission(start.engine,'현재 답변, 질문과 예시, 최근 대화 최대 4건과 사용한 일상 대본을')},job.signal)
      if(!live())return
      job.signal.throwIfAborted()
      reply.current=null
      attempt.current=feedback.kind==='retry'?attempt.current+1:1
      express(feedback.kind==='retry'?'help':'happy')
      const english=englishText(feedback)
      history(rows=>[...rows,{who:'student',text},{who:'teacher',text:english,ko:feedback.ko}])
      question(describe(feedback));write('');hints(false)
      await play(voiceText(feedback))
    }catch(e){
      if(live()){
        warn(reply.current?.signal.aborted?'요청을 멈췄어요. 답변을 확인하고 다시 전송해 주세요.':reason(e))
        reply.current=null;change('ready')
      }
    }
  }
  const canPractice=ready&&info.speech&&!hasText&&!clip
  function drill(text:string){
    if(!canPractice)return
    reference.current='';compare(undefined);hints(false);practice(text)
    tell('발음 연습 중이에요. 질문에 답하려면 발음 연습을 끝내세요.')
    void play(text,true)
  }
  return <div className="t-wrap t-grid t-room">
    <div className="t-left">
      <div className="t-art" ref={picture} data-mood={mood}>
        <Teacher topic={start.board} speaking={phase==='speaking'} listening={recording}/>
        <span className="t-chip">Mia · AI 선생님</span>
        <span role="status" className={'t-chip t-phase '+phase}><i/>{labels[phase]}</span>
      </div>
      <div className="t-prompt">
        <div className="t-between">
          <strong lang="en">{target||q.ask}</strong>
          <button aria-label="천천히 다시 듣기" title="천천히 다시 듣기" disabled={!ready} onClick={()=>void play(target||q.ask,true)}><Icon id="volume"/></button>
        </div>
        {target?<button disabled={!ready} onClick={()=>{practice('');recorded(undefined);compare(undefined);tell('')}}>발음 연습 끝내기</button>:
          <div className="t-role">
            <button className="t-hint" onClick={()=>hints(!hint)}>{hint?'힌트 접기':'뜻과 힌트 보기'}</button>
            {trainable(q.ask)&&<button className="t-drill" disabled={!canPractice} onClick={()=>drill(q.ask)}>문장 연습</button>}
          </div>}
        {report&&<ComparisonCard result={report.result} ready={!!canPractice} again={()=>drill(report.target)}/>}
        {hint&&!target&&<p>{q.hint}<br/>{q.samples.join(' / ')}</p>}
      </div>
      <div className="t-compose">
        {phase==='thinking'&&<div className="t-between"><small>답변 준비 중 · {seconds}초</small>
          <button className="t-quiet" onClick={()=>reply.current?.abort()}>요청 멈추기</button></div>}
        {note&&<p role="status">{note}</p>}
        {error&&<p className="t-error" role="alert">{error}</p>}
        {phase==='failed'?<div className="t-actions">
          <button className="t-primary" onClick={()=>void play(last.current.text,last.current.slow,false,last.current.key)}>다시 재생</button>
          {start.voice==='neural'&&<button onClick={()=>void play(last.current.text,last.current.slow,true,last.current.key)}>기본 음성으로 듣기</button>}
          <button onClick={()=>{speaker.current.cancel();warn('');if(target&&!reference.current)practice('');change('ready')}}>글로 확인했어요</button>
        </div>:<>
        <div className="t-controls">
          {recording&&<button className="t-mic recording" aria-label="녹음 멈추기" title="녹음 멈추기" onClick={record}>
            <Icon id="stop" size={23}/>
          </button>}
          {clip?<div className="t-clip">녹음 완료 <button disabled={!ready} aria-label="녹음 지우기" onClick={()=>recorded(undefined)}><Icon id="close"/></button></div>:
            <textarea value={draft} onChange={e=>write(e.target.value)} aria-label="내 답변" rows={1} maxLength={500}
              disabled={!ready||!!target} placeholder={recording?'듣고 있어요…':target?'따라 말해 주세요':ready?'답변을 입력하세요':labels[phase]}/>}
          {startMic?<button key="record" className="t-primary t-start-mic" aria-label="녹음 시작" aria-describedby="send-guide"
            onClick={record} disabled={!ready}><Icon id="mic" size={19}/>녹음 시작</button>:
            <button key="send" className="t-primary" aria-label="전송" onClick={send}
              aria-describedby="send-guide" disabled={!canSend}>전송 <Icon id="send" size={18}/></button>}
        </div>
        <small id="send-guide">{guide}</small></>}
      </div>
    </div>
    <Transcript entries={chat} engine={start.engine} words={info.words} update={words} ready={canPractice} playing={playing} replay={replay}
      canLookup={ready} looking={active=>change(active?'looking':'ready')}
      practice={drill}/>
  </div>
}
