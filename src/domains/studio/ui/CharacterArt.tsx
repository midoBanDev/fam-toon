import React from 'react'
import type { Line } from '../types/model'
import type { CharacterDesign, PhotoTraits } from '../types/characters'
import { mouthShapes, type Pose } from './characterArt/shared'
import { Clay, Ink, Paper, Storybook } from './characterArt/humans'
import { Pixel } from './characterArt/pixel'
import { Fox, Mushroom, Robot, Toast, Whale } from './characterArt/presets'

const styles = { storybook: Storybook, pixel: Pixel, clay: Clay, ink: Ink, paper: Paper }
const presets = { fox: Fox, toast: Toast, mushroom: Mushroom, robot: Robot, whale: Whale }

const colour = (value: unknown, fallback: string) =>
  typeof value === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value.trim()) ? value.trim() : fallback
const finite = (value: number) => (Number.isFinite(value) ? value : 0)

// Draws an approved character in the same 220 x 245 frame as the built-in
// puppet. The picture depends only on the props, so the editor preview and
// the rendered film use this one component and show the same frame.
export function CharacterArt({
  design, cue = 'X', blink = false, gaze = 0, tilt = 0, arm = 0,
  expression = '중립', name = '캐릭터', video = false, mirror = false,
}: {
  design: CharacterDesign
  cue?: string
  blink?: boolean
  gaze?: number
  tilt?: number
  arm?: number
  expression?: Line['expression']
  name?: string
  video?: boolean
  mirror?: boolean
}) {
  const id = 'ca' + React.useId().replace(/[^a-zA-Z0-9]/g, '')
  const pose: Pose = {
    id,
    cue: cue in mouthShapes ? cue : 'X',
    blink,
    gaze: finite(gaze) * (mirror ? -1 : 1),
    tilt: finite(tilt),
    arm: finite(arm),
    expression,
    flip: mirror,
  }
  let label: string, art: React.ReactNode
  if (design.kind === 'preset') {
    const Preset = presets[design.preset] ?? Fox
    label = 'preset-' + design.preset
    art = <Preset pose={pose} />
  } else {
    const Style = styles[design.style] ?? Storybook
    const given: Partial<PhotoTraits> = design.traits ?? {}
    const traits: PhotoTraits = {
      skin: colour(given.skin, '#edbd97'),
      hair: colour(given.hair, '#4b3b34'),
      shirt: colour(given.shirt, '#557c72'),
      hairShape: given.hairShape ?? 'short',
      faceShape: given.faceShape ?? 'round',
    }
    label = design.style
    art = <Style traits={traits} pose={pose} />
  }
  return (
    <svg viewBox="0 0 220 245" width="100%" height="100%" role="img" aria-label={name}
      data-character={label} data-video={video || undefined}>
      <g transform={mirror ? 'translate(220 0) scale(-1 1)' : undefined}>{art}</g>
    </svg>
  )
}
