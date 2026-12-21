import {localRequest} from '../../../../providers/connectors/local'
import type {Engine} from '../../types/tutor'
export async function api<T>(payload:object,signal?:AbortSignal):Promise<T>{
  const response=await localRequest('/api/tutor',{
    method:'POST',headers:{'Content-Type':'application/json','X-FamToon':'studio'},
    body:JSON.stringify(payload),signal,
  })
  const json=await response.json()
  if(!response.ok) throw Error(json.error||'요청을 처리할 수 없어요.')
  return json
}
export function permission(engine:Engine,scope:string) {
  if(engine==='local')return {engine}
  if(!window.confirm('OpenAI에 '+scope+' 전송합니다. 이 요청에는 API 요금이 발생할 수 있어요. 본인의 자료이며 전송 권한과 비용을 확인했나요?'))
    throw Error('전송을 취소했어요. 이 PC에서 수업할 수도 있어요.')
  return {engine,approved:true,personal:true}
}
export function encode(blob:Blob):Promise<string> {
  if(blob.size>12*1024**2)throw Error('12MB 이내의 녹음을 선택해 주세요.')
  return new Promise((resolve,reject)=>{
    const r=new FileReader()
    r.onerror=()=>reject(Error('녹음을 읽을 수 없어요.'))
    r.onload=()=>resolve(String(r.result).split(',')[1])
    r.readAsDataURL(blob)
  })
}
export const reason=(e:unknown)=>e instanceof Error?e.message:'연결을 확인하고 다시 시도해 주세요.'
