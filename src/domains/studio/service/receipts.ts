import { randomUUID } from 'node:crypto'
import { limit, type Provider } from '../config/services'
import type { Studio, Receipt } from '../types/model'
import { Library, requireThat } from '../repo/storage'

export function reserve(lib:Library,state:Studio,provider:Provider,action:string,units:string,owner:string, ceiling=limit()){
  const when = new Date().toISOString()
  requireThat(
    state.receipts.filter((r) => r.when.slice(0, 7) === when.slice(0, 7))
      .length < ceiling,
    '이번 달 외부 호출 한도에 도달했습니다.',
  )
  const r: Receipt = {
    id: randomUUID(),
    provider,
    action,
    owner,
    when,
    units,
    status: '요청 중 · 서비스 기록 확인',
  }
  state.receipts.push(r)
  lib.save(state)
  return r
}
