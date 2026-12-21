export const characterStyles = ['storybook', 'pixel', 'clay', 'ink', 'paper'] as const
export const characterPresets = ['fox', 'toast', 'mushroom', 'robot', 'whale'] as const
export type CharacterStyle = (typeof characterStyles)[number]
export type CharacterPreset = (typeof characterPresets)[number]
export const styleNames: Record<CharacterStyle, string> = {
  storybook: '동화책', pixel: '픽셀 모험가', clay: '클레이 인형', ink: '흑백 만화', paper: '종이 콜라주',
}
export const presetNames: Record<CharacterPreset, string> = {
  fox: '여우', toast: '식빵', mushroom: '버섯', robot: '로봇', whale: '고래',
}
export type PhotoTraits = {
  skin: string
  hair: string
  shirt: string
  hairShape: 'short' | 'bob' | 'long' | 'cropped'
  faceShape: 'round' | 'oval' | 'angular'
}
export type PhotoStudy = { traits: PhotoTraits; recommended: CharacterStyle }
export type CharacterDesign =
  | { kind: 'photo'; style: CharacterStyle; traits: PhotoTraits }
  | { kind: 'preset'; preset: CharacterPreset }
export const defaultTraits: PhotoTraits = {
  skin: '#c88c68', hair: '#433336', shirt: '#4f868e', hairShape: 'bob', faceShape: 'oval',
}
