import React,{useEffect,useRef,useState} from 'react'
import type {Info} from '../../types/tutor'
import {api,reason} from './api'

type Status=Pick<Info,'connection'|'cloud'>
export function Connect({info,close,update}:{info:Info;close:()=>void;update:(s:Status)=>void}){
  const modal=useRef<HTMLDialogElement>(null)
  const input=useRef<HTMLInputElement>(null)
  const cap=useRef<HTMLInputElement>(null)
  const [error,warn]=useState(''),[busy,set]=useState(false)
  const account=info.connection
  useEffect(()=>{modal.current?.showModal()},[])
  async function submit(disconnect=false){
    if(busy)return
    const key=input.current?.value.trim()
    if(input.current)input.current.value=''
    warn('');set(true)
    try{
      const response=await api<Status>(disconnect?{op:'disconnect'}:{
        op:'connect',confirm:true,...(!info.cloud?{key,cap:cap.current?.valueAsNumber}:{})})
      update(response)
    }catch(e){warn(reason(e))}
    finally{set(false)}
  }
  return <dialog ref={modal} className="t-connect" aria-labelledby="connect-title"
    onCancel={e=>{if(busy)e.preventDefault()}} onClose={close}>
    <div className="t-between"><h2 id="connect-title">OpenAI 연결</h2>
      <button disabled={busy} aria-label="닫기" onClick={close}>✕</button></div>
    <p>PC 수업은 무료예요. OpenAI를 선택하면 승인한 글만 보내고, 녹음과 목소리는 이 PC에서 처리해요.</p>
    {account?.locked?<p role="status">서버에서 외부 연결을 꺼 두었어요. PC 수업을 이용해 주세요.</p>:<>
    {info.cloud?<div className="t-check">
      <strong>{account?.verified?'모델 접근 확인됨':'서버에 설정됨 · 접근 확인 전'}</strong>
      <p>{account?.model} · 이번 달 {account?.used} / {account?.cap}회</p>
      <small>모델 조회로는 실제 대화 가능 여부와 잔액을 알 수 없어요.</small>
    </div>:<>
      <p className="t-cost">ChatGPT 구독과 API 사용료는 별도로 관리돼요. <a href="https://platform.openai.com/settings/organization/billing/overview" target="_blank" rel="noreferrer">크레딧 확인 ↗</a></p>
      <label>개인 API 키 <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">키 관리 ↗</a>
        <input ref={input} type="password" aria-label="개인 API 키" autoComplete="off" placeholder="여기에만 붙여 넣으세요" maxLength={512} disabled={busy}/></label>
      <label>월 요청 한도 <input ref={cap} type="number" min="1" step="1" aria-label="월 요청 한도" disabled={busy} placeholder="횟수 입력"/></label>
      <small>영상 작업실을 포함한 요청 횟수예요. 금액 한도와는 달라요. 수업 키는 이 PC의 앱 서버를 종료하거나 연결을 해제할 때까지 메모리에만 남아요.</small>
    </>}
    {error&&<p className="t-error" role="alert">{error}</p>}
    <small>아래 버튼을 누르면 키로 OpenAI에 모델 접근 권한만 조회해요. 수업 내용은 보내지 않아요.</small>
    <button className="t-primary t-wide" disabled={busy} onClick={()=>void submit()}>{busy?'처리 중…':'모델 접근 확인'}</button>
    {account?.manual&&<button className="t-quiet" disabled={busy} onClick={()=>void submit(true)}>수업 연결 해제</button>}
    </>}
  </dialog>
}
