import React from 'react'
import type { Line } from '../../types/model'
import type { PhotoTraits } from '../../types/characters'

// Every drawing is a pure function of this pose, so the preview and the
// rendered video show the same picture for the same frame.
export type Pose = {
  id: string
  cue: string
  blink: boolean
  gaze: number
  tilt: number
  arm: number
  expression: Line['expression']
  // True when the whole picture is mirrored, so that light keeps its side.
  flip: boolean
}
export type HumanArt = { traits: PhotoTraits; pose: Pose }
export type Point = [number, number]

// Path text with coordinates rounded to one decimal.
export const p = (parts: TemplateStringsArray, ...values: number[]) =>
  parts.reduce((out, part, i) => out + part + (i < values.length ? Math.round(values[i] * 10) / 10 : ''), '')

function rgb(hex: string) {
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(hex ?? '').trim())
  if (!match) return [150, 140, 130]
  const digits = match[1].length === 3 ? match[1].replace(/./g, '$&$&') : match[1]
  return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16))
}

// Negative amounts mix toward black, positive amounts toward white.
export function tone(hex: string, amount: number) {
  const target = amount < 0 ? 0 : 255
  const share = Math.min(1, Math.abs(amount))
  return '#' + rgb(hex).map((v) => Math.round(v + (target - v) * share).toString(16).padStart(2, '0')).join('')
}

// The colour's lightness as a warm grey, for the black-and-white style.
export function grey(hex: string, lift = 0) {
  const [r, g, b] = rgb(hex)
  const light = Math.max(0, Math.min(1, (.2126 * r + .7152 * g + .0722 * b) / 255 + lift))
  return '#' + [36 + light * 214, 34 + light * 212, 32 + light * 204].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

// Rhubarb mouth shapes: A closed for P/B/M, B clenched teeth, C open, D wide,
// E rounded, F puckered, G teeth on the lower lip, H tongue raised, X at rest.
export const mouthShapes: Record<string, { w: number; h: number; teeth?: 'clench' | 'upper'; tongue?: 'low' | 'high' }> = {
  X: { w: 6.5, h: 0 },
  A: { w: 5.5, h: 0 },
  B: { w: 8, h: 3.2, teeth: 'clench' },
  C: { w: 7.5, h: 5.5 },
  D: { w: 8, h: 9, tongue: 'low' },
  E: { w: 4.6, h: 5.2 },
  F: { w: 3, h: 3.6 },
  G: { w: 7.2, h: 3.4, teeth: 'upper' },
  H: { w: 7, h: 6.5, tongue: 'high' },
}

export function Mouth({ x, y, k = 1, pose, line = '#3b3530', lw = 1.6, inside = '#6d2f35',
  tongue = '#e8908a', teeth = '#fffaf0', angular = false }: {
  x: number; y: number; k?: number; pose: Pose; line?: string; lw?: number
  inside?: string; tongue?: string; teeth?: string; angular?: boolean
}) {
  const shape = mouthShapes[pose.cue] ?? mouthShapes.X
  const w = shape.w * k, h = shape.h * k
  const smile = pose.expression === '미소'
  const up = smile ? -1.6 * k : 0
  const place = `translate(${x} ${y})`
  if (!shape.h) {
    const dip = (smile ? 5.5 : pose.cue === 'A' ? 0 : 1.8) * k
    return <g transform={place} data-mouth={pose.cue}>
      <path d={angular ? p`M${-w} ${up}L0 ${dip * .6}L${w} ${up}` : p`M${-w} ${up}Q0 ${dip} ${w} ${up}`}
        fill="none" stroke={line} strokeWidth={Math.max(lw, 1.2) * 1.5} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  }
  const round = pose.cue === 'E' || pose.cue === 'F'
  const outer = round
    ? angular ? p`M${-w} 0L0 ${-h * .8}L${w} 0L0 ${h * .8}Z`
      : p`M${-w} 0A${w} ${h * .8} 0 1 0 ${w} 0A${w} ${h * .8} 0 1 0 ${-w} 0Z`
    : angular ? p`M${-w} ${up}L${-w * .45} ${-h * .4}L${w * .45} ${-h * .4}L${w} ${up}L${w * .55} ${h * .85}L${-w * .55} ${h * .85}Z`
      : p`M${-w} ${up}Q0 ${-h * .7} ${w} ${up}Q0 ${h * 1.6} ${-w} ${up}Z`
  return <g transform={place} data-mouth={pose.cue}>
    <path d={outer} fill={inside} stroke={lw ? line : 'none'} strokeWidth={lw} strokeLinejoin="round" />
    {shape.tongue === 'low' && <ellipse cx="0" cy={h * .48} rx={w * .5} ry={h * .28} fill={tongue} stroke="none" />}
    {shape.tongue === 'high' && <ellipse cx="0" cy={h * .08} rx={w * .45} ry={h * .34} fill={tongue} stroke="none" />}
    {shape.teeth === 'clench' && <>
      <path d={p`M${-w * .8} ${up * .5}Q0 ${-h * .45} ${w * .8} ${up * .5}Q0 ${h * 1.1} ${-w * .8} ${up * .5}Z`} fill={teeth} stroke="none" />
      <path d={p`M${-w * .62} ${h * .16}H${w * .62}`} fill="none" stroke={inside} strokeWidth={.8 * k} />
    </>}
    {shape.teeth === 'upper' && <>
      <path d={p`M${-w * .72} ${-h * .1}Q0 ${-h * .5} ${w * .72} ${-h * .1}L${w * .6} ${h * .32}Q0 ${h * .5} ${-w * .6} ${h * .32}Z`} fill={teeth} stroke="none" />
      <path d={p`M${-w * .5} ${h * .62}Q0 ${h * .95} ${w * .5} ${h * .62}`} fill="none" stroke={tongue} strokeWidth={1.4 * k} strokeLinecap="round" />
    </>}
  </g>
}

export function Eye({ x, y, rx, ry, pose, color, shine = true }: {
  x: number; y: number; rx: number; ry: number; pose: Pose; color: string; shine?: boolean
}) {
  if (pose.blink) return <path d={p`M${x - rx - 1} ${y}q${rx + 1} ${ry * .6} ${2 * rx + 2} 0`} fill="none"
    stroke={color} strokeWidth={Math.max(1.6, rx * .55)} strokeLinecap="round" />
  const smile = pose.expression === '미소'
  const k = pose.expression === '놀람' ? 1.28 : 1, squash = smile ? .78 : 1
  const gx = x + pose.gaze * .8
  return <g data-eye={pose.expression}>
    <ellipse cx={gx} cy={y} rx={rx * k} ry={ry * k * squash} fill={color} stroke="none" />
    {shine && <circle cx={gx - rx * .3} cy={y - ry * .35 * squash} r={rx * .34} fill="#fff" stroke="none" />}
    {smile && <path d={p`M${x - rx - 2} ${y + ry + 1.5}q${rx + 2} -2.6 ${2 * rx + 4} 0`} fill="none"
      stroke={color} strokeWidth="1.1" strokeLinecap="round" opacity=".55" />}
  </g>
}

export function Brow({ x, y, w, pose, color, sw = 2 }: {
  x: number; y: number; w: number; pose: Pose; color: string; sw?: number
}) {
  const e = pose.expression
  const d = e === '놀람' ? p`M${x - w} ${y - 4}q${w} -5 ${2 * w} 0`
    : e === '미소' ? p`M${x - w} ${y}q${w} -4.5 ${2 * w} 0` : p`M${x - w} ${y}q${w} -2.6 ${2 * w} -.6`
  return <path d={d} fill="none" stroke={color} strokeWidth={sw} strokeLinecap="round" />
}

export const armAngle = (arm: number) => Math.max(-85, Math.min(25, arm))

// Shoulder and elbow joints. The forearm is a child of the upper arm, and the
// upper sleeve is painted last so that the elbow shows no seam.
export function Arm({ s, e, h, angle, w, fill, line, lw = 0, hand, bend = 1.3 }: {
  s: Point; e: Point; h: Point; angle: number; w: number; fill: string
  line?: string; lw?: number; hand?: React.ReactNode; bend?: number
}) {
  const a = armAngle(angle)
  const upper = `M${s[0]} ${s[1]}L${e[0]} ${e[1]}`, fore = `M${e[0]} ${e[1]}L${h[0]} ${h[1]}`
  const cap = { fill: 'none', strokeLinecap: 'round' } as const
  return <g transform={`rotate(${a} ${s[0]} ${s[1]})`} data-joint="shoulder">
    {lw > 0 && <path d={upper} {...cap} stroke={line} strokeWidth={w + 2 * lw} />}
    <g transform={`rotate(${a * bend} ${e[0]} ${e[1]})`} data-joint="elbow">
      {lw > 0 && <path d={fore} {...cap} stroke={line} strokeWidth={w + 2 * lw} />}
      {hand}
      <path d={fore} {...cap} stroke={fill} strokeWidth={w} />
    </g>
    <path d={upper} {...cap} stroke={fill} strokeWidth={w} />
  </g>
}

export function facePath(cx: number, cy: number, rx: number, ry: number, shape: PhotoTraits['faceShape']) {
  const [a, b] = shape === 'oval' ? [.5, .48] : shape === 'angular' ? [.84, .8] : [.62, .62]
  return p`M${cx - rx} ${cy}C${cx - rx} ${cy - ry * 1.33} ${cx + rx} ${cy - ry * 1.33} ${cx + rx} ${cy}C${cx + rx} ${cy + ry * a} ${cx + rx * b} ${cy + ry} ${cx} ${cy + ry}C${cx - rx * b} ${cy + ry} ${cx - rx} ${cy + ry * a} ${cx - rx} ${cy}Z`
}

// Smooth hair for the rounded styles. `back` is painted behind the body.
export function hairPaths(cx: number, cy: number, rx: number, ry: number, shape: PhotoTraits['hairShape']) {
  const L = cx - rx - 3, R = cx + rx + 3, top = cy - ry * 1.5
  const cap = p`M${L} ${cy + 2}C${L - 2} ${top} ${R + 2} ${top} ${R} ${cy + 2}`
  if (shape === 'cropped') return {
    front: p`M${L + 2} ${cy - ry * .2}C${L + 1} ${cy - ry * 1.36} ${R - 1} ${cy - ry * 1.36} ${R - 2} ${cy - ry * .2}Q${cx + rx * .7} ${cy - ry * .75} ${cx} ${cy - ry * .72}Q${cx - rx * .7} ${cy - ry * .75} ${L + 2} ${cy - ry * .2}Z`,
  }
  if (shape === 'bob') return {
    back: p`M${L - 4} ${cy - 6}C${L - 6} ${top - 4} ${R + 6} ${top - 4} ${R + 4} ${cy - 6}Q${R + 10} ${cy + ry * .55} ${R - 3} ${cy + ry * .95}L${L + 3} ${cy + ry * .95}Q${L - 10} ${cy + ry * .55} ${L - 4} ${cy - 6}Z`,
    front: cap + p`L${R - 2} ${cy - ry * .1}Q${cx + rx * .5} ${cy - ry * .42} ${cx} ${cy - ry * .36}Q${cx - rx * .5} ${cy - ry * .42} ${L + 2} ${cy - ry * .1}Z`,
  }
  if (shape === 'long') return {
    back: p`M${L - 3} ${cy - 4}C${L - 5} ${top - 4} ${R + 5} ${top - 4} ${R + 3} ${cy - 4}C${R + 11} ${cy + ry * .8} ${R + 9} ${cy + ry * 1.6} ${R - 5} ${cy + ry * 1.8}L${L + 5} ${cy + ry * 1.8}C${L - 9} ${cy + ry * 1.6} ${L - 11} ${cy + ry * .8} ${L - 3} ${cy - 4}Z`,
    front: cap + p`Q${R - 2} ${cy - ry * .15} ${cx + rx * .55} ${cy - ry * .5}Q${cx} ${cy - ry * .9} ${cx - rx * .35} ${cy - ry * .86}Q${cx - rx * .8} ${cy - ry * .55} ${L + 3} ${cy - ry * .05}L${L} ${cy + 2}Z`,
  }
  return {
    front: cap + p`Q${R - 3} ${cy - ry * .3} ${cx + rx * .6} ${cy - ry * .48}Q${cx + rx * .3} ${cy - ry * .36} ${cx + rx * .1} ${cy - ry * .66}Q${cx - rx * .3} ${cy - ry * .3} ${cx - rx * .68} ${cy - ry * .42}Q${L + 3} ${cy - ry * .3} ${L} ${cy + 2}Z`,
  }
}

export const Ground = ({ rx = 60 }: { rx?: number }) =>
  <ellipse cx="110" cy="233" rx={rx} ry="6.5" fill="#554b381f" stroke="none" />
