import React,{useEffect,useRef,useState} from 'react'
import {api,permission,reason} from './api'
import {trainable} from './Practice'
import {Icon} from './Icons'
import type {Chat,Engine,Phrase} from '../../types/tutor'

type Props={
  entries:Chat[];engine:Engine;words:Phrase[];update:(words:Phrase[])=>void
  canLookup:boolean;looking:(active:boolean)=>void
  ready:boolean;practice:(word:string)=>void
  replay:(text:string,key:string)=>void;playing:string
}
type Picked={row:number;line:number;a:number;b:number;term:string;sentence:string}
const tokens=(s:string)=>s.split(/([a-z]+(?:['’\-][a-z]+)*)/gi)

const segments=new Intl.Segmenter(['en','ko'],{granularity:'sentence'})
function sentences(text:string){
  return text.split('\n').flatMap(line=>Array.from(segments.segment(line),s=>s.segment.trim())).filter(Boolean)
}

export function Transcript({entries,engine,words,update,ready,canLookup,looking,practice,replay,playing}:Props){
  const [pick,choose]=useState<Picked>(),[extend,selectEnd]=useState(false)
  const [meaning,define]=useState(''),[status,set]=useState(''),[busy,wait]=useState(false)
  const request=useRef<AbortController|null>(null)
  const id=useRef(0),log=useRef<HTMLDivElement>(null)
  useEffect(()=>{
    function showLatest(){
      const panel=log.current,last=panel?.lastElementChild
      if(!panel||!last)return
      // Keep the full-reply control visible even if a long turn exceeds the panel.
      panel.scrollTop=panel.scrollTop+last.getBoundingClientRect().top-panel.getBoundingClientRect().top-12
    }
    showLatest()
    window.addEventListener('resize',showLatest)
    return ()=>window.removeEventListener('resize',showLatest)
  },[entries])
  useEffect(()=>()=>{id.current++;request.current?.abort()},[])
  function clear(){
    if(request.current){request.current.abort();request.current=null;looking(false)}
    id.current++;choose(undefined);selectEnd(false);define('');set('');wait(false)}
  async function lookup(p:Picked){
    if(!canLookup||request.current)return
    const controller=request.current=new AbortController()
    looking(true)
    const n=++id.current
    wait(true);set('')
    try{
      const res=await api<{meaning:string}>({op:'meaning',term:p.term,sentence:p.sentence,
        ...permission(engine,'선택한 표현과 해당 영어 문장을')},controller.signal)
      if(id.current===n)define(res.meaning)
    }catch(e){if(id.current===n)set(reason(e))}
    finally{
      if(id.current===n){request.current=null;looking(false);wait(false)}
    }
  }
  function select(row:number,line:number,sentence:string,i:number,shift:boolean){
    const list=tokens(sentence)
    const start=(extend||shift)&&pick?.row===row&&pick.line===line?pick.a:i
    const a=Math.min(start,i),b=Math.max(start,i)
    const term=list.slice(a,b+1).join('').replace(/\s+/g,' ')
    clear()
    if(term.length>120){
      set('한 문장 안에서 120자 이내로 골라 주세요.');return
    }
    const p={a,b,term,sentence,row,line}
    choose(p)
    const word=words.find(w=>w.term.toLowerCase()===term.toLowerCase())
    if(word)define(word.meaning)
    else {
      const n=id.current
      void api<{meaning:string}>({op:'dictionary',term}).then(r=>{
        if(id.current===n)define(r.meaning)
      }).catch(()=>{})
    }
  }
  async function save(){
    if(!pick||!meaning)return
    const n=++id.current
    wait(true)
    try{
      const value=await api<Phrase[]>({op:'save',word:{term:pick.term,sentence:pick.sentence,meaning}})
      update(value)
    }catch(e){if(id.current===n)set(reason(e))}
    finally{if(id.current===n)wait(false)}
  }
  function listen(text:string,key:string,all=false){
    const active=playing===key
    const label=active?'다시 듣기 중지':all?'전체 듣기':'문장 듣기 · '+text
    return <button className={all?'t-play-all':'t-play-one'} data-playing={active}
      aria-label={label} title={label} disabled={!active&&!canLookup} onClick={()=>replay(text,key)}>
      <Icon id={active?'stop':'volume'} size={all?15:17}/>{all&&(active?'중지':'전체 듣기')}
    </button>
  }
  function english(text:string,row:number,line:number){
    return <span lang="en">{tokens(text).map((word,i)=>i%2===0?word:
      <button key={i} className="t-term" aria-pressed={pick?.row===row&&pick.line===line&&i>=pick.a&&i<=pick.b}
        onClick={event=>select(row,line,text,i,event.shiftKey)}>{word}</button>)}</span>
  }
  const saved=pick&&words.some(w=>w.term.toLowerCase()===pick.term.toLowerCase()&&w.meaning===meaning)
  return <section className="t-card t-transcript">
    <div className="t-log-title"><h2>수업 대화</h2><small><Icon id="book" size={16}/>표현 {words.length}개</small></div>
    <div ref={log} className="t-log" role="log" aria-label="수업 대화">
      {entries.map((e,row)=><div key={row} className={'t-line '+e.who}>
        <div className="t-speaker"><b>{e.who==='teacher'?'미아 선생님':'나'}</b>
          {e.who==='teacher'&&listen([e.ko,e.text].filter(Boolean).join('\n'),row+'-all',true)}
        </div>
        <div className="t-bubble">
          {e.ko&&sentences(e.ko).map((text,i)=><div className="t-sentence t-ko" key={i}>
            {listen(text,row+'-ko-'+i)}<span>{text}</span>
          </div>)}
          {sentences(e.text).map((text,i)=><div key={i} className="t-sentence">
            {e.who==='teacher'&&listen(text,row+'-en-'+i)}{english(text,row,i)}
          </div>)}
        </div>
      </div>)}
    </div>
    {!pick?<footer>{status||'스피커를 누르면 문장을 듣고, 단어를 누르면 뜻을 볼 수 있어요.'}</footer>:
    <div className="t-definition">
      <div className="t-between"><b>{pick.term}</b><button aria-label="선택 닫기" onClick={clear}><Icon id="close"/></button></div>
      <p role="status">{extend?'같은 문장에서 표현의 마지막 단어를 눌러 주세요.':busy?'확인하는 중…':status||meaning}</p>
      <div className="t-actions">
        <button disabled={busy} onClick={()=>selectEnd(!extend)}>{extend?'선택 취소':'끝 단어 선택'}</button>
        <button disabled={busy||!canLookup} onClick={()=>void lookup(pick)}>{meaning?'문맥 뜻 보기':'뜻 보기'}</button>
        {meaning&&<button disabled={busy||saved} className="t-primary" onClick={save}>{saved?'저장됨':'표현 저장'}</button>}
        {trainable(pick.term)&&<button disabled={!ready} onClick={()=>{clear();practice(pick.term)}}>발음 연습</button>}
      </div>
    </div>}
  </section>
}
