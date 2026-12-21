import React, {
  useId,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import type { Asset, Consent, Line, Member, Studio } from '../types/model'
export type Command = { kind: string; [key: string]: unknown }
export type Act = (command: Command) => Promise<boolean>
export type Status = {
  studio: Studio
  services: Record<string, boolean>
  limit: number
  lips: string
  busy: boolean
  job: { state: string; progress: number; project?: string; error?: string }
}
export const fileUrl = (a: Asset) => '/media/' + a.file
export const seconds = (n = 0) =>
  Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')
export function Field({
  name,
  children,
  id,
}: {
  name: string
  children: ReactElement<{ id?: string }>
  id?: string
}) {
  const generatedId = useId()
  const fieldId = id || generatedId
  return (
    <div className="field">
      <label htmlFor={fieldId}>{name}</label>
      {React.cloneElement(children, { id: fieldId })}
    </div>
  )
}
export function Check({
  children,
  checked,
  onChange,
}: {
  children: ReactNode
  checked: boolean
  onChange: (b: boolean) => void
}) {
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {children}
    </label>
  )
}
export function consentLabels(): Record<keyof Consent, string> {
  return {
    scribe: 'ElevenLabs에 대화 원음을 보내 받아쓰기',
    voice: 'ElevenLabs에서 내 목소리 등록 및 영어 더빙',
    analysis: 'OpenAI에 음성 구간·대본·상황을 보내 말투 분석 및 번역',
    image: 'Ideogram에 사진을 보내 캐릭터 만들기',
  }
}
export function Scopes({
  value,
  change,
}: {
  value: Consent
  change: (c: Consent) => void
}) {
  return (
    <div className="checks">
      {Object.entries(consentLabels()).map(([k, label]) => (
        <Check
          key={k}
          checked={value[k as keyof Consent]}
          onChange={(v) => change({ ...value, [k]: v })}
        >
          {label}
        </Check>
      ))}
    </div>
  )
}
export function Upload({
  label,
  kind,
  onFile,
}: {
  label: string
  kind: 'audio' | 'image' | 'video'
  onFile: (f: { name: string; data: string }) => void | Promise<unknown>
}) {
  const [error, setError] = useState('')
  return (
    <label className="upload">
      {label}
      <input
        type="file"
        accept={
          kind === 'image'
            ? '.png,.jpg,.jpeg,.webp'
            : kind === 'video' ? '.mp4,.webm' : '.wav,.m4a,.mp3,.ogg,.webm,.flac,.mp4,.aac'
        }
        onChange={async (e) => {
          const el = e.currentTarget,
            f = el.files?.[0]
          if (!f) return
          if (f.size > 48 * 1024 * 1024 || !f.size) {
            setError('1바이트에서 48 MiB 사이 파일을 선택해 주세요.')
            el.value = ''
            return
          }
          setError('')
          try {
            const data = await new Promise<string>((ok, fail) => {
              const r = new FileReader()
              r.onerror = () => fail()
              r.onload = () => ok(String(r.result).split(',')[1])
              r.readAsDataURL(f)
            })
            await onFile({ name: f.name, data })
          } catch {
            setError('파일을 읽을 수 없습니다.')
          }
          el.value = ''
        }}
      />
      {error && <em role="alert">{error}</em>}
    </label>
  )
}
export const emptyScopes: Consent = {
  scribe: false,
  voice: false,
  analysis: false,
  image: false,
}
export function serviceButton(
  provider: string,
  status: Status,
  description: string,
  act: Act,
  command: Command,
  label: string,
) {
  return (
    <button
      type="button"
      disabled={!status.services[provider]}
      title={
        status.services[provider]
          ? description
          : '서비스 연결 설정이 필요합니다.'
      }
      onClick={() => {
        if (
          confirm(
            provider +
              '에 ' +
              description +
              '\n이번 1회 전송 및 과금 가능성에 동의합니까?',
          )
        )
          void act({ ...command, approved: true })
      }}
    >
      {label}
    </button>
  )
}
export const memberName = (members: Member[], id: string) =>
  members.find((m) => m.id === id)?.name || '화자 선택'
export function reviewStep(line: Line) {
  if (!line.member || !line.koOK) return '한국어 검수'
  if (!line.enOK) return '영어 검수'
  if (!line.audio?.seconds) return '영어 더빙'
  return line.audioOK ? '승인 완료' : '음성 승인'
}
export function AudioFile({ asset }: { asset?: Asset }) {
  return asset ? <audio controls preload="none" src={fileUrl(asset)} /> : null
}
