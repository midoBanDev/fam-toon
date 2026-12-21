import type { CharacterDesign, PhotoStudy } from './characters'

export const FPS = 24
export const colors = [
  '#557c72',
  '#dd956d',
  '#819cc1',
  '#b68daa',
  '#d7b25c',
  '#829561',
] as const
export const backdrops = ['거실', '주방', '공원', '여행 짐싸기', '3D 인형 주방'] as const
export const framingOptions = ['자동', '말하는 사람', '듣는 사람'] as const
export const gestures = ['손짓', '끄덕임', '차분하게'] as const
export const expressions = ['중립', '미소', '놀람'] as const
export type Asset = { file: string; seconds?: number; channels?: number }
export type Cues = { start: number; end: number; value: string }[]
export type Consent = {
  scribe: boolean
  voice: boolean
  analysis: boolean
  image: boolean
}
export type Member = {
  id: string
  name: string
  color: string
  variant: number
  adult: true
  active: boolean
  consent: Consent
  consentAt: string
  design?: CharacterDesign
  photoStudy?: PhotoStudy
  photo?: Asset
  sample?: Asset
  candidate?: Asset
  head?: Asset
  voiceId?: string
  verifyVoice?: boolean
  characterApproved: boolean
  faceY: number
  voiceApproved: boolean
  audition?: Asset
}
export type Line = {
  id: string
  member: string
  label: string
  start: number
  end: number
  ko: string
  en: string
  tone: string
  observed: string
  expression: (typeof expressions)[number]
  gesture: (typeof gestures)[number]
  framing?: (typeof framingOptions)[number]
  koOK: boolean
  enOK: boolean
  reviewNote?: string
  audio?: Asset
  audioOrigin?: string
  audioOK: boolean
  cues: Cues
  lips?: string
}

export type Project = {
  id: string
  title: string
  context: string
  cast: string[]
  scene: (typeof backdrops)[number]
  locale: string
  level: string
  original?: Asset
  artwork?: { asset: Asset; mode: 'background' | 'full' }
  lines: Line[]
  video?: Asset & { timing?: 'fixed' | 'turns' }
  demo: boolean
}
export type Receipt = {
  id: string
  provider: string
  action: string
  when: string
  units: string
  status: string
  remote?: string
  owner: string
  resource?: { type: 'transcript' | 'history'; id: string }
}
export type Studio = {
  rev: number
  members: Member[]
  projects: Project[]
  receipts: Receipt[]
}
export type Caption = 'en' | 'ko' | 'off'
export type Actor = Pick<
  Member,
  'id' | 'name' | 'variant' | 'color' | 'faceY' | 'design'
> & { image?: string }
export type Shot = Pick<
  Line,
  'id' | 'member' | 'en' | 'ko' | 'expression' | 'gesture' | 'framing' | 'cues'
> & { src: string; from: number; frames: number }
export type SceneProps = {
  title: string
  scene: Project['scene']
  actors: Actor[]
  artwork?: { src: string; mode: 'background' | 'full'; frames?: number }
  shots: Shot[]
  duration: number
  caption: Caption
}
