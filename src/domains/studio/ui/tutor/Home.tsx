import React, {useEffect,useRef,useState} from 'react'
import {ThemeSwitch} from '../ThemeSwitch'
import {Connect} from './Connect'
import type {Engine,Info,Lesson,Phrase,Voice} from '../../types/tutor'
import {lessons,describe} from '../../types/tutor'
import {Teacher} from './Teacher'
import {Icon,type IconName} from './Icons'
import {api,encode,permission,reason} from './api'
import {Room} from './Room'
import './tutor.css'

export type Start={q:Lesson;source:string;title:string;board:string;engine:Engine;voice:Voice}
const symbols:IconName[]=['toast','sun','animal','calendar','cup','plane']
const board=['Breakfast','Weather','Animals','Weekend','Café','Travel']
const empty:Info={words:[],speech:false,cloud:false,local:false}
export function Home(){
  const [info,update]=useState(empty),[mode,setMode]=useState<'topics'|'mine'|'words'>('topics')
  const [index,select]=useState(0), [source,edit]=useState(''),[start,begin]=useState<Start>()
  const [engine,setEngine]=useState<Engine>('local'),[busy,wait]=useState(''),[error,warn]=useState('')
  const [dialog,open]=useState(false),[voice,selectVoice]=useState<Voice>('system')
  const loading=useRef(false)
  const words=(value:Phrase[])=>update(i=>({...i,words:value}))
  useEffect(()=>{api<Info>({op:'info'}).then(i=>{update(i);if(i.cloud)setEngine('cloud');if(i.neural)selectVoice('neural')}).catch(e=>warn(reason(e)))},[])
  async function run(label:string,action:()=>Promise<void>){
    if(loading.current)return
    loading.current=true;warn('');wait(label)
    try{await action()}catch(e){warn(reason(e))}finally{loading.current=false;wait('')}
  }
  function manage(){
    void run('연결을 확인하고 있어요',async()=>{
      const status=await api<Info>({op:'info'})
      update(status)
      if(!status.cloud)setEngine('local')
      open(true)
    })
  }
  function launch(){
    if(mode==='topics'){
      begin({q:describe(lessons[index]),source:'',title:lessons[index].title,board:board[index],engine,voice})
      return
    }
    void run('내 이야기로 질문을 만들고 있어요',async()=>{
      const q=await api<Lesson>({op:'lesson',source,...permission(engine,'아래 일상 대본을')})
      begin({q,source,title:'나의 일상',board:'My day',engine,voice})
    })
  }
  function upload(file:File){
    void run('이 PC에서 녹음을 받아쓰고 있어요',async()=>{
      const result=await api<{text:string;uncertain:boolean}>({op:'voice',source:true,audio:await encode(file)})
      if(!result.text)throw Error('말소리를 듣지 못했어요. 다른 파일을 선택해 주세요.')
      edit(result.text)
      if(result.uncertain)warn('분명하게 들리지 않은 부분이 있어요. 수업 전에 대본을 확인해 주세요.')
    })
  }
  const saved=mode==='words'
  return <div className="tutor">
    {dialog&&<Connect info={info} close={()=>open(false)} update={patch=>{
      update(i=>({...i,...patch}));setEngine(patch.cloud?'cloud':'local');open(false)
    }}/>}
    <div className="t-top"><div className="t-wrap">
      <div className="t-logo"><i><Icon id="chat" size={24}/></i>FamToon</div>
      {start?<><span className="t-title">{start.title} · {engine==='local'?'이 PC':'OpenAI'}</span>
        <button className="t-quiet" onClick={()=>{begin(undefined);edit('');warn('')}}>수업 끝내기</button></>:
      <div role="navigation" className="t-nav">
        <button className={!saved?'active':''} disabled={!!busy} onClick={()=>{setMode('topics');warn('')}}><Icon id="chat"/>영어 수업</button>
        <button className={saved?'active':''} disabled={!!busy} onClick={()=>{setMode('words');warn('');void run('불러오는 중',async()=>update(await api<Info>({op:'info'})))}}><Icon id="book"/>표현장</button>
        <a href="/?studio"><Icon id="studio"/>영상 작업실</a>
      </div>}
      <ThemeSwitch/>
    </div></div>
    {start?<Room start={start} info={info} words={words}/>:saved?
      <div className="t-wrap t-notes">
        <h1>나의 표현장 <small>{info.words.length}</small></h1>
        {error&&<p role="alert">{error}</p>}
        {!info.words.length&&<p>수업 중 대화에서 단어나 숙어를 골라 여기에 저장해 보세요.</p>}
        {info.words.map(w=><div key={w.term}>
          <div><b lang="en">{w.term}</b><strong>{w.meaning}</strong><p>{w.sentence}</p></div>
          <button className="t-quiet" disabled={!!busy} onClick={()=>{
            if(confirm('표현장에서 “'+w.term+'”을 지울까요?'))void run('저장 중',async()=>words(await api<Phrase[]>({op:'forget',term:w.term})))
          }}>삭제</button>
        </div>)}
      </div>:
      <div className="t-wrap t-grid t-start">
        <div className="t-cover">
          <div className="t-kicker"><i/> 1:1 영어 회화</div>
          <h1>오늘은 어떤 이야기를<br/>나눠 볼까요?</h1>
          <div className="t-art"><Teacher topic="Hello!"/></div>
          <div className="t-intro"><strong>Mia</strong> 미아 선생님<span>AI 영어 선생님</span></div>
        </div>
        <section className="t-card t-setup">
          <div className="t-tabs">
            {(['topics','mine'] as const).map((m,i)=><button key={m} aria-pressed={mode===m} disabled={!!busy}
              onClick={()=>{setMode(m);warn('')}}>{i?'나의 일상':'기본 주제'}</button>)}
          </div>
          {mode==='topics'?<>
            <h2>수업 주제 선택</h2>
            <div className="t-topics">{lessons.map((lesson,i)=>
              <button key={lesson.title} onClick={()=>select(i)} aria-pressed={index===i}>
                <i><Icon id={symbols[i]} size={23}/></i>{lesson.title}{index===i&&<Icon id="check" size={16}/>}
              </button>)}</div>
            <div className="t-preview"><small>첫 질문</small><p lang="en">{lessons[index].ask}</p></div>
          </>:<>
            <h2>내 이야기로 수업하기</h2>
            <label className="t-upload">일상 녹음 불러오기
              <input type="file" accept="audio/*" disabled={!!busy||!info.speech} onChange={e=>{
                const f=e.target.files?.[0];e.target.value='';if(f)upload(f)
              }}/>
            </label>
            <small>3분·12MB까지. 대본은 이 PC에서 받아쓴 뒤 고칠 수 있어요.</small>
            <textarea aria-label="일상 대본" disabled={!!busy} value={source} rows={5} onChange={e=>edit(e.target.value)}
              placeholder="한국어나 영어로 일상 대화를 적어 주세요. 예) 오늘 퇴근길에 비가 와서 친구와 우산을 같이 썼어."/>
            <small>{source.length.toLocaleString()} / 1,000자 · 수업에 필요한 부분만 남겨 주세요.</small>
          </>}
          <div className="t-config"><div className="t-engine"><label htmlFor="t-model">대화 선생님</label>
            <select id="t-model" disabled={!!busy} value={engine} onChange={e=>setEngine(e.target.value as Engine)}>
              <option value="local">이 PC · 무료</option>
              <option value="cloud" disabled={!info.cloud}>OpenAI · {info.cloud?'개인 API':'설정 필요'}</option>
            </select></div>
          <div className="t-engine"><label htmlFor="t-voice">영어 목소리</label>
            <select id="t-voice" disabled={!!busy} value={voice} onChange={e=>selectVoice(e.target.value as Voice)}>
              <option value="neural" disabled={!info.neural}>미아 · AI 음성{!info.neural?' (설치 필요)':''}</option>
              <option value="system">Windows 음성</option>
            </select></div>
          <div className="t-engine t-account">
            <span>{info.connection?.verified?'모델 접근 확인됨':info.cloud?'서버 설정 있음':'키 없이 PC 수업 가능'}</span>
            <button className="t-link" disabled={!!busy} onClick={manage}>{info.cloud?'연결 관리':'OpenAI 연결'}</button>
          </div></div>
          {engine==='cloud'&&<small>받아쓰기는 PC에서 해요. 외부 AI에는 승인한 글만 보내며 요금이 발생할 수 있어요.</small>}
          {(!info.local||!info.speech)&&<details><summary>PC 모델 설치 안내</summary>프로젝트 폴더에서 python tools/dev/install-tutor.py 를 실행한 다음 새로 고침하세요. 설치 전에는 기본 주제의 일부 답과 글 입력을 쓸 수 있습니다.</details>}
          {error&&<p className="t-error" role="alert">{error}</p>}
          <button className="t-primary t-wide" disabled={!!busy||(mode==='mine'&&(!source.trim()||source.length>1000))} onClick={launch}>
            {busy||'수업 시작'}<Icon id="arrow"/></button>
        </section>
      </div>}
  </div>
}
