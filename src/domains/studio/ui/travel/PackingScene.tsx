import React from 'react'
import type { Line } from '../../types/model'

// A hand-drawn, code-only picture-book shot: a polar bear packs a suitcase in
// an igloo and asks a small penguin about the map. Every pose is a pure
// function of `frame`, so a preview and a rendered MP4 show the same picture.
// Timeline: 24 fps, 192 frames. Captions and audio are added by the caller.

type P2 = [number, number]
type Keys = number[][]
export type PackingFocus = 'wide' | 'scarf' | 'bear' | 'penguin' | 'guest'

const openings: Record<string, number> = { A: 0.03, B: 0.22, C: 0.59, D: 1, E: 0.65, F: 0.36, G: 0.18, H: 0.43 }
export const mouthOpening = (cue?: string) => openings[cue ?? 'X'] ?? 0

const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const ease = (t: number) => {
  const c = clamp01(t)
  return c * c * (3 - 2 * c)
}
// Eased keyframes: each row is [seconds, value, value2?].
function kf(t: number, keys: Keys, column = 1) {
  if (t <= keys[0][0]) return keys[0][column]
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const a = keys[i - 1]
      const b = keys[i]
      return lerp(a[column], b[column], ease((t - a[0]) / (b[0] - a[0])))
    }
  }
  return keys[keys.length - 1][column]
}
const kfPoint = (t: number, keys: Keys): P2 => [kf(t, keys, 1), kf(t, keys, 2)]
// 1 at `at`, easing to 0 at `at ± width`.
const pulse = (t: number, at: number, width: number) => {
  const d = Math.abs(t - at) / width
  return d < 1 ? ease(1 - d) : 0
}
const span = (t: number, from: number, to: number) => ease((t - from) / (to - from))
function rotate([x, y]: P2, [px, py]: P2, degrees: number): P2 {
  const r = (degrees * Math.PI) / 180
  const c = Math.cos(r)
  const s = Math.sin(r)
  return [px + (x - px) * c - (y - py) * s, py + (x - px) * s + (y - py) * c]
}
// A soft two-joint limb drawn as one curve. The elbow drops more as the hand
// comes closer to the shoulder, like a jointed paper arm.
function limb(a: P2, b: P2, length: number, flip = 1) {
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const d = Math.max(1, Math.hypot(dx, dy))
  let nx = -dy / d
  let ny = dx / d
  if (ny * flip < 0) {
    nx = -nx
    ny = -ny
  }
  const bend = Math.sqrt(Math.max(0, length * length - d * d)) * 0.38
  const cx = (a[0] + b[0]) / 2 + nx * bend
  const cy = (a[1] + b[1]) / 2 + ny * bend
  return `M${a[0]} ${a[1]} Q${cx} ${cy} ${b[0]} ${b[1]}`
}

// Solve the shoulder–elbow–paw triangle in the body's coordinate system.
// When a stylized reach exceeds both links, extend them together to keep the grip.
function bearArm(shoulder: P2, paw: P2, side: number) {
  const dx = paw[0] - shoulder[0], dy = paw[1] - shoulder[1]
  const distance = Math.max(0.001, Math.hypot(dx, dy))
  const scale = Math.max(1, distance / 155)
  const upper = 80 * scale, lower = 75 * scale
  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance)
  const offset = side * Math.sqrt(Math.max(0, upper * upper - along * along))
  const elbowX = shoulder[0] + (along * dx - offset * dy) / distance
  const elbowY = shoulder[1] + (along * dy + offset * dx) / distance
  return `M${shoulder[0]} ${shoulder[1]} L${elbowX} ${elbowY} L${paw[0]} ${paw[1]}`
}
const noise = (i: number, j: number) => {
  const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return v - Math.floor(v)
}

const GROUND = 585
const BEAR_X = 705
const PENGUIN_X = 1085
const LANTERN: P2 = [930, 152]

const ink = '#2b2433'
const fur = '#fbf6ea'
const furShade = '#c5cbe0'
const navy = '#27375f'
const navyDeep = '#1b2646'

function IglooWall({ glow }: { glow: number }) {
  const rows = [455, 375, 295, 215, 135, 55, -25]
  const rowY = (row: number, x: number) => {
    const y0 = rows[row]
    const u = (x + 200) / 1680
    return y0 + (y0 - 330) * u * (1 - u)
  }
  const seams: React.ReactNode[] = []
  const tints: React.ReactNode[] = []
  for (let row = 0; row < rows.length - 1; row++) {
    const xs: number[] = []
    for (let j = 0; j < 13; j++) xs.push(-200 + (j + (row % 2) * 0.5) * 150)
    xs.forEach((x, j) => {
      const upper = 640 + (x - 640) * 0.975
      seams.push(
        <line key={`s${row}-${j}`} x1={x} y1={rowY(row, x)} x2={upper} y2={rowY(row + 1, upper)} />,
      )
      const next = x + 150
      const nextUpper = 640 + (next - 640) * 0.975
      const shade = noise(row, j)
      if (shade > 0.45)
        tints.push(
          <polygon
            key={`t${row}-${j}`}
            points={`${x},${rowY(row, x)} ${next},${rowY(row, next)} ${nextUpper},${rowY(row + 1, nextUpper)} ${upper},${rowY(row + 1, upper)}`}
            fill={shade > 0.75 ? '#ffffff' : '#7d93c2'}
            opacity={shade > 0.75 ? 0.16 : 0.09}
          />,
        )
    })
  }
  return (
    <g>
      <rect x={-200} y={-80} width={1680} height={640} fill="url(#pk-wall)" />
      {tints}
      <g stroke="#8ea3c9" strokeWidth={3} strokeLinecap="round" opacity={0.55} fill="none">
        {rows.slice(1).map((y0) => (
          <path key={y0} d={`M-200 ${y0} Q640 ${y0 + (y0 - 330) * 0.5} 1480 ${y0}`} />
        ))}
        {seams}
      </g>
      <g stroke="#ffffff" strokeWidth={1.5} opacity={0.5} fill="none">
        {rows.slice(1).map((y0) => (
          <path key={y0} d={`M-200 ${y0 + 3} Q640 ${y0 + 3 + (y0 - 330) * 0.5} 1480 ${y0 + 3}`} />
        ))}
      </g>
      <circle cx={LANTERN[0]} cy={LANTERN[1] + 40} r={520} fill="url(#pk-wallglow)" opacity={0.92 * glow} />
    </g>
  )
}

function Doorway() {
  return (
    <g>
      <path d="M52 462 L52 330 Q52 236 140 236 Q228 236 228 330 L228 462Z" fill="#e9f1f8" />
      <path d="M70 462 L70 334 Q70 256 140 256 Q210 256 210 334 L210 462Z" fill="url(#pk-night)" />
      <g fill="#fdf6d8">
        {[
          [96, 300, 1.8],
          [128, 282, 1.3],
          [165, 310, 2],
          [188, 290, 1.2],
          [112, 345, 1.2],
          [176, 352, 1.5],
        ].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} />
        ))}
      </g>
      <path d="M70 430 Q110 400 150 418 Q185 398 210 414 L210 462 L70 462Z" fill="#c9d8ee" />
      <path d="M70 448 Q140 428 210 446 L210 462 L70 462Z" fill="#e8f0fa" />
      <path
        d="M52 462 L52 330 Q52 236 140 236 Q228 236 228 330 L228 462"
        fill="none"
        stroke="#9fb3d4"
        strokeWidth={3}
        opacity={0.7}
      />
      <path d="M70 462 L70 334 Q70 256 140 256" fill="none" stroke="#5f77a8" strokeWidth={5} opacity={0.35} />
    </g>
  )
}

function Pennants() {
  const colors = ['#d8503f', '#f0c35a', '#3f8f8a', '#f3ead6', '#e58a4e']
  const flags: React.ReactNode[] = []
  for (let i = 0; i < 9; i++) {
    const u = 0.08 + i * 0.105
    const x = (1 - u) ** 2 * 250 + 2 * u * (1 - u) * 450 + u * u * 650
    const y = (1 - u) ** 2 * 118 + 2 * u * (1 - u) * 178 + u * u * 92
    const slope = (2 * (1 - u) * (178 - 118) + 2 * u * (92 - 178)) / (2 * (1 - u) * 200 + 2 * u * 200)
    flags.push(
      <path
        key={i}
        d="M-13 0 L13 0 L0 30Z"
        fill={colors[i % colors.length]}
        transform={`translate(${x} ${y}) rotate(${(Math.atan(slope) * 180) / Math.PI})`}
      />,
    )
  }
  return (
    <g>
      <path d="M250 118 Q450 178 650 92" fill="none" stroke="#6d5a4a" strokeWidth={2.5} />
      <g filter="url(#pk-paper)">{flags}</g>
    </g>
  )
}

function Postcard() {
  return (
    <g transform="translate(1168 226) rotate(6)" filter="url(#pk-paper)">
      <rect x={-50} y={-37} width={100} height={74} rx={3} fill="#fffaf0" />
      <rect x={-43} y={-30} width={86} height={60} fill="#8fd0e8" />
      <circle cx={22} cy={-12} r={10} fill="#ffd66b" />
      <rect x={-43} y={2} width={86} height={12} fill="#3aa3b8" />
      <path d="M-43 12 Q0 4 43 14 L43 30 L-43 30Z" fill="#f2dba8" />
      <path d="M-20 22 Q-17 0 -22 -14" stroke="#7a5a3a" strokeWidth={3} fill="none" strokeLinecap="round" />
      <g stroke="#3f8f5a" strokeWidth={4} strokeLinecap="round" fill="none">
        <path d="M-22 -14 Q-34 -20 -40 -10" />
        <path d="M-22 -14 Q-12 -24 -2 -14" />
        <path d="M-22 -14 Q-28 -26 -22 -30" />
        <path d="M-22 -14 Q-10 -12 -8 -4" />
      </g>
      <circle cx={0} cy={-36} r={5} fill="#d8503f" />
      <circle cx={-1.5} cy={-37.5} r={1.6} fill="#fff" opacity={0.7} />
    </g>
  )
}

function Lantern({ sway, glow }: { sway: number; glow: number }) {
  return (
    <g transform={`rotate(${sway} ${LANTERN[0]} -40)`}>
      <line x1={LANTERN[0]} y1={-60} x2={LANTERN[0]} y2={112} stroke="#5d4a3c" strokeWidth={3} />
      <circle cx={LANTERN[0]} cy={LANTERN[1]} r={92} fill="url(#pk-halo)" opacity={0.85 * glow} />
      <g transform={`translate(${LANTERN[0]} ${LANTERN[1]})`}>
        <path d="M-9 -44 Q0 -56 9 -44" fill="none" stroke="#6b4d2a" strokeWidth={4} strokeLinecap="round" />
        <path d="M-22 -30 L-14 -42 L14 -42 L22 -30Z" fill="#a9772f" />
        <rect x={-21} y={-30} width={42} height={52} rx={9} fill="url(#pk-flame)" />
        <path d="M0 12 Q-9 2 0 -14 Q9 2 0 12Z" fill="#fff6c9" opacity={0.95} />
        <g stroke="#7d5722" strokeWidth={3.5} strokeLinecap="round">
          <line x1={-21} y1={-28} x2={-21} y2={20} />
          <line x1={21} y1={-28} x2={21} y2={20} />
          <line x1={0} y1={-30} x2={0} y2={22} opacity={0.35} />
        </g>
        <path d="M-25 22 L25 22 L19 34 L-19 34Z" fill="#8a5f25" />
        <rect x={-25} y={19} width={50} height={6} rx={3} fill="#c08f3d" />
      </g>
    </g>
  )
}

function Rug() {
  return (
    <g>
      <ellipse cx={660} cy={604} rx={575} ry={62} fill="#8f3b35" />
      <ellipse cx={660} cy={602} rx={575} ry={62} fill="#b24a3f" />
      <ellipse cx={660} cy={602} rx={540} ry={52} fill="none" stroke="#f1dfb7" strokeWidth={5} strokeDasharray="16 12" opacity={0.9} />
      <ellipse cx={660} cy={602} rx={505} ry={44} fill="#c2584a" />
      <ellipse cx={660} cy={602} rx={470} ry={36} fill="none" stroke="#3f8f8a" strokeWidth={6} strokeDasharray="4 18" strokeLinecap="round" opacity={0.85} />
    </g>
  )
}

function Fold({
  x,
  y,
  w,
  h,
  color,
  shade,
  stripe,
}: {
  x: number
  y: number
  w: number
  h: number
  color: string
  shade: string
  stripe?: string
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-w / 2} y={-h / 2} width={w} height={h} rx={Math.min(8, h / 2)} fill={shade} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h * 0.72} rx={Math.min(8, h / 2.4)} fill={color} />
      {stripe &&
        [-0.3, -0.1, 0.1, 0.3].map((u) => (
          <rect key={u} x={u * w - 3} y={-h / 2 + 1} width={6} height={h * 0.68} fill={stripe} opacity={0.8} />
        ))}
      <path d={`M${-w / 2 + 6} ${h * 0.2} H${w / 2 - 6}`} stroke="#00000022" strokeWidth={2} />
    </g>
  )
}

function SuitcaseBack({ tagSwing }: { tagSwing: number }) {
  return (
    <g filter="url(#pk-paper)">
      <path d="M284 464 L298 302 Q299 288 314 288 L556 286 Q571 286 572 300 L584 464Z" fill="#7a4d2b" />
      <path d="M290 464 L303 304 Q304 294 316 294 L554 292 Q566 292 567 302 L578 464Z" fill="url(#pk-leather)" />
      <path d="M303 458 L314 314 Q315 305 324 305 L546 303 Q555 303 556 312 L566 458Z" fill="#ecdcb6" />
      <g stroke="#c9a56a" strokeWidth={2} opacity={0.55}>
        {[350, 398, 446, 494].map((x) => (
          <line key={x} x1={x} y1={305} x2={x - (434 - x) * 0.04} y2={458} />
        ))}
        {[340, 378, 416].map((y) => (
          <line key={y} x1={312} y1={y} x2={558} y2={y} />
        ))}
      </g>
      <path d="M309 396 Q434 418 561 394 L566 458 L303 458Z" fill="#dcc79a" />
      <path d="M309 396 Q434 418 561 394" fill="none" stroke="#a9834d" strokeWidth={3} strokeDasharray="7 6" />
      <g stroke="#6f4425" strokeWidth={12} strokeLinecap="round">
        <line x1={356} y1={310} x2={350} y2={452} />
        <line x1={514} y1={308} x2={520} y2={452} />
      </g>
      <g fill="#d9b25a">
        <rect x={343} y={352} width={20} height={14} rx={3} />
        <rect x={507} y={352} width={20} height={14} rx={3} />
      </g>
      {/* The inside of the case: a dark lining with a clear slot for the scarf. */}
      <path d="M284 462 L584 462 L590 498 L276 498Z" fill="url(#pk-inside)" />
      <Fold x={356} y={482} w={132} h={34} color="#3f8f8a" shade="#2b6b67" stripe="#eaf4ea" />
      <Fold x={548} y={484} w={70} h={32} color="#e8b64a" shade="#b98827" />
      <ellipse cx={470} cy={494} rx={46} ry={8} fill="#000" opacity={0.28} />
      <g transform={`translate(566 498) rotate(${tagSwing})`}>
        <line x1={0} y1={0} x2={10} y2={30} stroke="#5d4a3c" strokeWidth={2} />
      </g>
    </g>
  )
}

function SuitcaseFront({ tagSwing }: { tagSwing: number }) {
  return (
    <g filter="url(#pk-paper)">
      <path d="M276 496 L590 496 L590 584 Q590 599 575 599 L291 599 Q276 599 276 584Z" fill="url(#pk-leatherfront)" />
      <path d="M276 496 L590 496 L590 506 L276 506Z" fill="#d7a468" opacity={0.75} />
      <path d="M286 512 H580 V589 H286Z" fill="none" stroke="#f0d2a0" strokeWidth={2} strokeDasharray="6 6" opacity={0.6} />
      <g fill="#6a4023">
        <path d="M276 566 L276 584 Q276 599 291 599 L310 599 Q296 580 276 566Z" />
        <path d="M590 566 L590 584 Q590 599 575 599 L556 599 Q570 580 590 566Z" />
      </g>
      <g fill="#6f4425">
        <rect x={322} y={496} width={24} height={103} opacity={0.55} />
        <rect x={520} y={496} width={24} height={103} opacity={0.55} />
      </g>
      <g fill="#dcb659" stroke="#8f6d27" strokeWidth={1.5}>
        <rect x={324} y={500} width={20} height={24} rx={4} />
        <rect x={522} y={500} width={20} height={24} rx={4} />
      </g>
      <path d="M398 548 Q433 520 468 548" fill="none" stroke="#573319" strokeWidth={10} strokeLinecap="round" />
      <path d="M398 548 Q433 524 468 548" fill="none" stroke="#8a5a34" strokeWidth={3} strokeLinecap="round" />
      <g fill="#dcb659">
        <circle cx={398} cy={549} r={6} />
        <circle cx={468} cy={549} r={6} />
      </g>
      <g transform="translate(378 572) rotate(-8)">
        <rect x={-22} y={-13} width={44} height={26} rx={3} fill="#f6efe0" />
        <rect x={-22} y={-4} width={44} height={8} fill="#d8503f" />
        <circle cx={0} cy={0} r={6} fill="#27375f" />
      </g>
      <g transform="translate(492 568)">
        <circle r={19} fill="#3f8f8a" />
        <circle r={19} fill="none" stroke="#f6efe0" strokeWidth={2.5} strokeDasharray="3 4" />
        <circle cx={4} cy={-3} r={7} fill="#ffd66b" />
        <path d="M-12 8 Q0 2 12 8" stroke="#f6efe0" strokeWidth={3} fill="none" strokeLinecap="round" />
      </g>
      <g transform={`translate(566 498) rotate(${tagSwing})`}>
        <line x1={0} y1={0} x2={10} y2={30} stroke="#5d4a3c" strokeWidth={2} />
        <g transform="translate(10 30) rotate(12)">
          <path d="M-11 0 L0 -9 L11 0 L11 26 L-11 26Z" fill="#f1dfb7" stroke="#a9834d" strokeWidth={1.5} />
          <circle cx={0} cy={1} r={2.5} fill="#7a5a3a" />
          <path d="M-6 12 H6 M-6 18 H3" stroke="#a9834d" strokeWidth={2} strokeLinecap="round" />
        </g>
      </g>
    </g>
  )
}

function Stool() {
  return (
    <g filter="url(#pk-paper)">
      <g stroke="#7d5632" strokeWidth={10} strokeLinecap="round">
        <line x1={856} y1={530} x2={846} y2={588} />
        <line x1={924} y1={530} x2={934} y2={588} />
        <line x1={890} y1={532} x2={890} y2={592} />
      </g>
      <path d="M838 522 Q838 540 890 540 Q942 540 942 522Z" fill="#8f6238" />
      <ellipse cx={890} cy={522} rx={52} ry={12} fill="#cfa06c" />
      <ellipse cx={884} cy={520} rx={34} ry={6} fill="#e2b987" opacity={0.6} />
      <Fold x={890} y={508} w={94} h={20} color="#5b7fc0" shade="#3d5c97" />
      <Fold x={888} y={493} w={86} h={16} color="#f0c35a" shade="#c2952f" stripe="#fff3cf" />
    </g>
  )
}

function Scarf({ at, angle }: { at: P2; angle: number }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) rotate(${angle})`} filter="url(#pk-paper)">
      <g stroke="#b53c30" strokeWidth={3} strokeLinecap="round">
        {[-7, -2, 3, 8].map((y) => (
          <line key={y} x1={38} y1={y} x2={51} y2={y + 2} />
        ))}
      </g>
      <rect x={-41} y={2} width={82} height={13} rx={6} fill="#a6342b" />
      <rect x={-43} y={-13} width={86} height={24} rx={10} fill="url(#pk-scarf)" />
      {[-26, -6, 14].map((x) => (
        <rect key={x} x={x} y={-13} width={8} height={24} fill="#fbeed0" opacity={0.92} />
      ))}
      <path d="M-36 -8 Q0 -13 36 -8" stroke="#fff" strokeWidth={2} opacity={0.35} fill="none" strokeLinecap="round" />
      <path d="M-38 9 H38" stroke="#7d241e" strokeWidth={1.5} opacity={0.5} />
    </g>
  )
}

function Backpack() {
  return (
    <g filter="url(#pk-paper)">
      <path d="M1150 588 Q1140 520 1178 512 Q1218 518 1212 588Z" fill="#2f7f7b" />
      <path d="M1156 586 Q1150 528 1178 520 Q1206 526 1204 586Z" fill="#3f9a93" />
      <path d="M1160 558 Q1180 548 1200 558 L1200 586 L1160 586Z" fill="#2f7f7b" />
      <path d="M1160 558 Q1180 548 1200 558" stroke="#f1dfb7" strokeWidth={2.5} fill="none" strokeDasharray="4 4" />
      <path d="M1166 514 Q1178 494 1190 514" stroke="#255f5c" strokeWidth={6} fill="none" strokeLinecap="round" />
      <circle cx={1180} cy={568} r={4} fill="#f0c35a" />
    </g>
  )
}

function Penguin({ t, mouth, reaction, expression, gesture }: {
  t: number; mouth: number; reaction: number; expression: Line['expression']; gesture: number
}) {
  const cx = PENGUIN_X
  const reading = 1 - span(t, 3.7, 4.1)
  const hop = pulse(t, 7.02, 0.26) * 20
  const squash = pulse(t, 6.82, 0.14) * 0.05 - pulse(t, 7.02, 0.2) * 0.04
  const leanAngle = kf(t, [[0, 0], [6.8, 0], [7.2, -7], [8, -6]])
  const head = kf(t, [[0, -12], [3.7, -12], [4.15, 10], [5.4, 10], [5.8, 18], [6.5, 18], [6.82, 0], [7.2, 12], [8, 10]]) +
    Math.sin(t * 3.1) * 1.6 * reading + reaction * 6 + mouth * 2
  const blink = Math.max(pulse(t, 1.3, 0.09), pulse(t, 4.6, 0.09), pulse(t, 6.72, 0.09), t > 8 ? pulse(t % 3.2, 1.8, 0.1) : 0)
  const cheer = span(t, 6.9, 7.2)
  const mapAt = kfPoint(t, [[0, 1040, 522], [0.7, 1040, 520], [1.2, 1043, 523], [3.7, 1040, 522], [4.2, 1040, 528],
    [6.75, 1040, 528], [7.2, 982, 448], [7.5, 987, 456], [8, 985, 453]])
  const mapAngle = kf(t, [[0, -8], [0.7, -5], [1.2, -9], [6.75, -8], [7.2, -15], [8, -12]]) + gesture * 8
  const mapScale = kf(t, [[0, 1], [6.75, 1], [7.2, 1.22], [8, 1.2]])
  const grip = (side: number): P2 =>
    rotate([mapAt[0] + side * 41 * mapScale, mapAt[1] + 8 * mapScale], mapAt, mapAngle)
  const eyeLook = lerp(1, -1, reading)
  const eyeHeight = expression === '놀람' ? 1.35 : expression === '미소' ? 0.72 : 1
  return (
    <g transform={`translate(0 ${-hop}) rotate(${leanAngle} ${cx} ${GROUND})`}>
      <g transform={`translate(${cx} ${GROUND}) scale(${1 + squash} ${1 - squash}) translate(${-cx} ${-GROUND})`} filter="url(#pk-paper)">
        <ellipse cx={cx - 24} cy={GROUND - 4} rx={24} ry={9} fill="#ef9a3c" />
        <ellipse cx={cx + 22} cy={GROUND - 4} rx={24} ry={9} fill="#e58a2e" />
        <path
          d={`M${cx - 62} 505 Q${cx - 64} 432 ${cx} 428 Q${cx + 64} 432 ${cx + 62} 505 Q${cx + 60} 582 ${cx} 584 Q${cx - 60} 582 ${cx - 62} 505Z`}
          fill="url(#pk-penguin)"
        />
        <path
          d={`M${cx - 50} 512 Q${cx - 50} 452 ${cx - 10} 450 Q${cx + 30} 454 ${cx + 30} 512 Q${cx + 28} 574 ${cx - 10} 576 Q${cx - 48} 574 ${cx - 50} 512Z`}
          fill="url(#pk-belly)"
        />
        <g transform={`rotate(${head} ${cx} 462)`}>
          <circle cx={cx} cy={430} r={46} fill="url(#pk-penguin)" />
          <path
            d={`M${cx - 40} 432 Q${cx - 42} 404 ${cx - 22} 404 Q${cx - 10} 404 ${cx - 6} 416 Q${cx} 404 ${cx + 12} 406 Q${cx + 28} 410 ${cx + 24} 436 Q${cx + 14} 462 ${cx - 12} 462 Q${cx - 36} 458 ${cx - 40} 432Z`}
            fill="#fdf8ee"
          />
          <ellipse cx={cx - 30} cy={446} rx={8} ry={5} fill="#f2a6a0" opacity={0.6} />
          <ellipse cx={cx + 14} cy={448} rx={8} ry={5} fill="#f2a6a0" opacity={0.6} />
          <g fill={ink}>
            <ellipse cx={cx - 26 - eyeLook} cy={426 - eyeLook * 2} rx={5} ry={6.5 * eyeHeight * (1 - blink) + 0.6} />
            <ellipse cx={cx + 6 - eyeLook} cy={427 - eyeLook * 2} rx={5.5} ry={7 * eyeHeight * (1 - blink) + 0.6} />
          </g>
          {blink < 0.5 && (
            <g fill="#fff">
              <circle cx={cx - 27.5 - eyeLook} cy={423 - eyeLook * 2} r={1.8} />
              <circle cx={cx + 4.5 - eyeLook} cy={424 - eyeLook * 2} r={2} />
            </g>
          )}
          <path d={`M${cx - 8} 433 Q${cx - 34} 432 ${cx - 54} 443 Q${cx - 34} 446 ${cx - 9} 446Z`} fill="#f2a23d" />
          <path d={`M${cx - 10} 444 l-40 -1 q16 ${17 * mouth} 40 ${7 * mouth}Z`} fill="#582f38" />
          <path
            d={`M${cx - 9} 444 Q${cx - 32} 445 ${cx - 50} ${444 + cheer * 5} Q${cx - 30} ${452 + cheer * 6} ${cx - 10} 450Z`}
            transform={`rotate(${-mouth * 19} ${cx - 10} 444)`}
            fill="#dd8528"
          />
          {/* A knitted cap keeps the small silhouette readable against the wall. */}
          <path
            d={`M${cx - 46} 416 Q${cx - 46} 372 ${cx + 2} 372 Q${cx + 48} 374 ${cx + 46} 418 Q${cx} 400 ${cx - 46} 416Z`}
            fill="#f0c35a"
          />
          <path
            d={`M${cx - 48} 420 Q${cx} 400 ${cx + 48} 422 L${cx + 47} 408 Q${cx} 388 ${cx - 47} 406Z`}
            fill="#d8503f"
          />
          <g stroke="#b53c30" strokeWidth={2} opacity={0.7}>
            {[-34, -20, -6, 8, 22, 36].map((x) => (
              <line key={x} x1={cx + x} y1={404 - (1 - (x / 46) ** 2) * 9} x2={cx + x} y2={418 - (1 - (x / 46) ** 2) * 12} />
            ))}
          </g>
          <circle cx={cx + 6} cy={368} r={12} fill="#fbeed0" />
          <circle cx={cx + 3} cy={365} r={5} fill="#fff" opacity={0.7} />
        </g>
      </g>
      <g filter="url(#pk-paper)">
        <g transform={`translate(${mapAt[0]} ${mapAt[1]}) rotate(${mapAngle}) scale(${mapScale})`}>
          <path d="M-48 -30 L-16 -34 L16 -29 L48 -33 L48 29 L16 33 L-16 28 L-48 32Z" fill="#f6ecd2" />
          <path d="M-16 -34 L16 -29 L16 33 L-16 28Z" fill="#eadcb8" />
          <path d="M-48 -30 L-16 -34 L16 -29 L48 -33" fill="none" stroke="#fff" strokeWidth={2} opacity={0.7} />
          <path d="M-40 -8 Q-28 -22 -14 -12 Q-4 -4 6 -16 Q20 -26 40 -14 L40 -26 L-40 -24Z" fill="#9fd3e3" opacity={0.9} />
          <path d="M-36 20 Q-22 6 -8 12 Q4 18 14 6 Q24 -4 36 2" fill="none" stroke="#d8503f" strokeWidth={3} strokeDasharray="5 5" strokeLinecap="round" />
          <path d="M30 -4 l10 10 m0 -10 l-10 10" stroke="#d8503f" strokeWidth={3.5} strokeLinecap="round" />
          <circle cx={-36} cy={20} r={4} fill="#27375f" />
          <path d="M-6 -2 l5 -10 l5 10 l-5 -3Z" fill="#3f8f5a" />
          <path d="M-48 -30 L-16 -34 L16 -29 L48 -33 L48 29 L16 33 L-16 28 L-48 32Z" fill="none" stroke="#b79c68" strokeWidth={1.5} />
        </g>
        <g fill="none" strokeLinecap="round">
          <path d={limb([cx - 50, 480], grip(-1), 62, -1)} stroke={navyDeep} strokeWidth={22} />
          <path d={limb([cx - 50, 480], grip(-1), 62, -1)} stroke="#2b3a66" strokeWidth={16} />
          <path d={limb([cx + 44, 484], grip(1), 98, 1)} stroke={navyDeep} strokeWidth={22} />
          <path d={limb([cx + 44, 484], grip(1), 98, 1)} stroke="#34457a" strokeWidth={16} />
        </g>
      </g>
      {cheer > 0 && (
        <g fill="#fff3c2" opacity={pulse(t, 7.45, 0.45)}>
          {[
            [-70, -52, 1],
            [58, -60, 0.7],
            [-12, -78, 0.8],
          ].map(([dx, dy, s]) => (
            <path
              key={dx}
              d="M0 -12 Q2 -2 12 0 Q2 2 0 12 Q-2 2 -12 0 Q-2 -2 0 -12Z"
              transform={`translate(${mapAt[0] + dx} ${mapAt[1] + dy}) scale(${s * (0.6 + 0.5 * pulse(t, 7.45, 0.45))})`}
            />
          ))}
        </g>
      )}
    </g>
  )
}

function bearPose(t: number) {
  const lean = kf(t, [[0, -2], [1.2, -2], [1.9, 5], [2.3, 2], [2.95, -11], [3.35, -12], [3.8, -2], [4.2, 2], [6.9, 2], [7.4, 0], [8, 0]])
  const shift = kf(t, [[0, 0], [2.3, 0], [2.95, -62], [3.4, -62], [3.95, 0], [8, 0]])
  const hop = pulse(t, 7.42, 0.24) * 15
  const talking = span(t, 4.2, 4.4) * (1 - span(t, 6.7, 6.9))
  const lift = hop + Math.sin(t * 9) * 1.2 * talking
  const turn = kf(t, [[0, -0.55], [1.0, -0.55], [1.45, 0.5], [2.2, 0.45], [2.9, -0.65], [3.45, -0.65], [4.1, 0.85], [6.9, 0.85], [7.3, 0.72], [8, 0.72]])
  const pitch = kf(t, [[0, 8], [1.45, 9], [2.2, 6], [2.5, 2], [3.0, 8], [3.45, 8], [4.1, 3], [8, 3]])
  const tilt = kf(t, [[0, -3], [1.45, 4], [2.9, -5], [3.45, -5], [4.1, 5], [5.2, 8], [6.0, 4], [6.9, 5], [7.4, -3], [8, 0]])
  const right = kfPoint(t, [[0, 826, 498], [1.5, 826, 498], [1.95, 884, 474], [2.12, 884, 474], [2.5, 800, 418], [2.95, 512, 410],
    [3.25, 508, 472], [3.4, 508, 470], [3.8, 826, 498], [4.3, 826, 498], [4.7, 860, 448], [5.5, 868, 434], [6.3, 852, 462],
    [6.9, 826, 498], [7.15, 826, 498], [7.45, 750, 394], [7.7, 754, 404], [8, 752, 400], [8.7, 826, 498]])
  const left = kfPoint(t, [[0, 606, 500], [2.2, 606, 500], [2.55, 730, 424], [2.95, 432, 410], [3.25, 432, 472], [3.4, 432, 470],
    [3.8, 606, 500], [7.15, 606, 500], [7.45, 664, 394], [7.7, 660, 404], [8, 662, 400], [8.7, 606, 500]])
  return { lean, shift, lift, turn, pitch, tilt, right, left }
}

function scarfPose(t: number, pose: ReturnType<typeof bearPose>): { at: P2; angle: number } {
  const stack: P2 = [888, 478]
  const rest: P2 = [470, 477]
  if (t < 2.03) return { at: stack, angle: 0 }
  if (t >= 3.4) return { at: rest, angle: -2 }
  const joined = span(t, 2.4, 2.6)
  const middle: P2 = [(pose.left[0] + pose.right[0]) / 2, (pose.left[1] + pose.right[1]) / 2 + 2]
  const held: P2 = [lerp(pose.right[0] + 4, middle[0], joined), lerp(pose.right[1] + 4, middle[1], joined)]
  const settle = span(t, 3.25, 3.4)
  const swing = Math.sin((t - 2.03) * 9) * 5 * (1 - joined)
  return {
    at: [lerp(held[0], rest[0], settle), lerp(held[1], rest[1], settle)],
    angle: lerp(lerp(16 * span(t, 2.03, 2.3) + swing, 0, joined), -2, settle),
  }
}

function BearBody({ t, mouth, pose, expression }: {
  t: number; mouth: number; pose: ReturnType<typeof bearPose>; expression: Line['expression']
}) {
  const x = BEAR_X
  const hy = 292
  const { turn, pitch, tilt } = pose
  const dx = turn * 30
  const breath = Math.sin(t * 2.1) * 0.012
  const happy = Math.max(expression === '미소' ? 0.48 : 0, span(t, 7.25, 7.45) * (1 - span(t, 8, 8.7)))
  const brow = pulse(t, 4.45, 0.5) * 0.8 + pulse(t, 5.6, 0.5) * 0.5 + happy + (expression === '놀람' ? 0.9 : 0)
  const blink = Math.max(pulse(t, 0.85, 0.09), pulse(t, 2.65, 0.09), pulse(t, 3.95, 0.1), pulse(t, 6.0, 0.09), t > 8 ? pulse(t % 3.5, 1.2, 0.1) : 0)
  const open = clamp01(mouth)
  const muzzleX = x + dx * 1.15
  const muzzleY = hy + 30 + pitch
  const eyeY = hy - 10 + pitch * 0.7
  const eye = (side: number) => {
    const ex = x + side * 36 + dx
    const narrow = 1 - Math.max(0, side * turn) * 0.3
    return (
      <g key={side} transform={`translate(${ex} ${eyeY})`}>
        <path
          d={`M${-12 * narrow} ${-24 - brow * 7} q${12 * narrow} ${-5 - brow * 2} ${24 * narrow} 0`}
          fill="none"
          stroke="#8f8798"
          strokeWidth={4}
          strokeLinecap="round"
          transform={`rotate(${side * (-6 + brow * 4)})`}
        />
        {happy > 0.5 ? (
          <path d={`M${-10 * narrow} 3 Q0 -10 ${10 * narrow} 3`} fill="none" stroke={ink} strokeWidth={4.5} strokeLinecap="round" />
        ) : (
          <>
            <ellipse rx={8.5 * narrow} ry={10.5 * (1 - blink) + 0.8} fill={ink} />
            {blink < 0.5 && <circle cx={-2.5 * narrow + turn * 2} cy={-4} r={3} fill="#fff" />}
          </>
        )}
      </g>
    )
  }
  return (
    <g filter="url(#pk-paper)">
      <ellipse cx={x - 50} cy={GROUND - 7} rx={42} ry={15} fill="url(#pk-fur)" />
      <ellipse cx={x + 50} cy={GROUND - 7} rx={42} ry={15} fill="url(#pk-fur)" />
      <g transform={`translate(${x} ${GROUND}) scale(${1 + breath} ${1 - breath}) translate(${-x} ${-GROUND})`}>
        <ellipse cx={x} cy={455} rx={122} ry={128} fill="url(#pk-fur)" />
        <path
          d={`M${x - 119} 470 Q${x - 120} 552 ${x - 78} 574 L${x - 8} 576 L${x} 542 L${x + 8} 576 L${x + 78} 574 Q${x + 120} 552 ${x + 119} 470 Q${x} 498 ${x - 119} 470Z`}
          fill="url(#pk-denim)"
        />
        <path d={`M${x - 58} 418 L${x + 58} 418 L${x + 66} 486 L${x - 66} 486Z`} fill="url(#pk-denim)" />
        <path d={`M${x - 52} 424 L${x + 52} 424 L${x + 59} 480 L${x - 59} 480Z`} fill="none" stroke="#f0c35a" strokeWidth={2} strokeDasharray="6 5" opacity={0.85} />
        <path d={`M${x - 26} 440 H${x + 26} V${464} Q${x} 476 ${x - 26} 464Z`} fill="#31457a" stroke="#f0c35a" strokeWidth={2} strokeDasharray="5 4" />
        <g stroke="url(#pk-denim)" strokeWidth={22} strokeLinecap="round" fill="none">
          <path d={`M${x - 52} 424 Q${x - 74} 396 ${x - 84} 366`} />
          <path d={`M${x + 52} 424 Q${x + 74} 396 ${x + 84} 366`} />
        </g>
        <g fill="#f0c35a" stroke="#b98827" strokeWidth={1.5}>
          <circle cx={x - 50} cy={428} r={8} />
          <circle cx={x + 50} cy={428} r={8} />
        </g>
        <path d={`M${x - 119} 470 Q${x} 498 ${x + 119} 470`} fill="none" stroke="#1b2646" strokeWidth={3} opacity={0.45} />
        <g fill="#31457a">
          <rect x={x - 96} y={556} width={72} height={16} rx={7} />
          <rect x={x + 24} y={556} width={72} height={16} rx={7} />
        </g>
      </g>
      <g transform={`rotate(${tilt} ${x} 372)`}>
        <ellipse cx={x - 86 - turn * 9} cy={hy - 46} rx={28 * (1 + turn * 0.1)} ry={28} fill="url(#pk-fur)" />
        <ellipse cx={x + 86 - turn * 9} cy={hy - 46} rx={28 * (1 - turn * 0.1)} ry={28} fill="url(#pk-fur)" />
        <ellipse cx={x - 86 - turn * 6} cy={hy - 44} rx={14} ry={15} fill="#d9b9b6" />
        <ellipse cx={x + 86 - turn * 6} cy={hy - 44} rx={14} ry={15} fill="#d9b9b6" />
        <ellipse cx={x + turn * 4} cy={hy} rx={100} ry={90} fill="url(#pk-furhead)" />
        <ellipse cx={x + dx - 54} cy={hy + 22 + pitch} rx={15} ry={9} fill="#f2a6a0" opacity={0.5} />
        <ellipse cx={x + dx + 54} cy={hy + 22 + pitch} rx={15} ry={9} fill="#f2a6a0" opacity={0.5} />
        {eye(-1)}
        {eye(1)}
        <ellipse cx={muzzleX} cy={muzzleY + open * 4} rx={48} ry={36 + open * 5} fill="#fffdf6" />
        <ellipse cx={muzzleX} cy={muzzleY + 12 + open * 8} rx={40} ry={22} fill="#e9e4ee" opacity={0.45} />
        <path
          d="M-17 -8 Q0 -14 17 -8 Q18 4 0 12 Q-18 4 -17 -8Z"
          fill={ink}
          transform={`translate(${muzzleX + turn * 6} ${muzzleY - 16})`}
        />
        <ellipse cx={muzzleX + turn * 6 - 5} cy={muzzleY - 21} rx={6} ry={3} fill="#fff" opacity={0.45} />
        <g transform={`translate(${muzzleX + turn * 4} ${muzzleY + 8})`}>
          <path d="M0 -12 V0" stroke={ink} strokeWidth={3} strokeLinecap="round" opacity={1 - open * 0.6} />
          <path
            d={`M${-15 - happy * 5} ${-happy * 3} Q-7 ${8 + happy * 5} 0 1 Q7 ${8 + happy * 5} ${15 + happy * 5} ${-happy * 3}`}
            fill="none"
            stroke={ink}
            strokeWidth={3.5}
            strokeLinecap="round"
            opacity={1 - clamp01(open * 6)}
          />
          <g opacity={clamp01(open * 6)}>
            <ellipse cy={3 + open * 9} rx={12 + open * 3} ry={2 + open * 13} fill="#5a2330" />
            <ellipse cy={3 + open * 9 + (2 + open * 13) * 0.45} rx={(12 + open * 3) * 0.62} ry={(2 + open * 13) * 0.42} fill="#e8788a" />
            <path d={`M${-11 - open * 2} ${2 + open * 2} Q0 ${-3 + open} ${11 + open * 2} ${2 + open * 2}`} fill="none" stroke={ink} strokeWidth={3} strokeLinecap="round" />
          </g>
        </g>
        <g transform={`translate(${x + turn * 7} ${hy - 68}) rotate(${-5 + turn * 3})`}>
          <ellipse cx={0} cy={9} rx={120} ry={18} fill="#3a2f4a" opacity={0.22} />
          <ellipse cx={0} cy={0} rx={134} ry={25} fill="url(#pk-straw)" />
          <ellipse cx={0} cy={-2} rx={126} ry={20} fill="none" stroke="#c9963f" strokeWidth={2} opacity={0.6} />
          <ellipse cx={0} cy={-1} rx={106} ry={15} fill="none" stroke="#c9963f" strokeWidth={2} opacity={0.45} />
          <path d="M-76 -2 Q-80 -68 0 -72 Q80 -68 76 -2 Q0 16 -76 -2Z" fill="url(#pk-straw)" />
          <g stroke="#c9963f" strokeWidth={2} opacity={0.5} fill="none">
            <path d="M-70 -34 Q0 -22 70 -34" />
            <path d="M-62 -50 Q0 -40 62 -50" />
            <path d="M-44 -64 Q0 -57 44 -64" />
          </g>
          <path d="M-77 -8 Q0 12 77 -8 L76 -27 Q0 -8 -76 -27Z" fill="#c8442f" />
          <path d="M-76 -24 Q0 -5 76 -24" fill="none" stroke="#e8705a" strokeWidth={2} opacity={0.8} />
          <path d="M52 -17 l22 14 l-4 -22Z" fill="#a6342b" />
        </g>
      </g>
    </g>
  )
}

function BearThumbs({ pose, toward }: { pose: ReturnType<typeof bearPose>; toward: P2 }) {
  const pivot: P2 = [BEAR_X, GROUND]
  const local = ([px, py]: P2) => rotate([px - pose.shift, py + pose.lift], pivot, -pose.lean)
  const centre = local(toward)
  return (
    <g>
      {[local(pose.left), local(pose.right)].map((hand, i) => {
        const dx = centre[0] - hand[0]
        const dy = centre[1] - hand[1]
        const d = Math.max(1, Math.hypot(dx, dy))
        const reach = Math.min(16, d)
        return (
          <g key={i}>
            <ellipse cx={hand[0] + (dx / d) * reach} cy={hand[1] + (dy / d) * reach - 3} rx={13} ry={10.5} fill={furShade} />
            <ellipse cx={hand[0] + (dx / d) * reach - 0.5} cy={hand[1] + (dy / d) * reach - 4} rx={11} ry={8.5} fill={fur} />
          </g>
        )
      })}
    </g>
  )
}

function BearArms({ pose }: { pose: ReturnType<typeof bearPose> }) {
  const pivot: P2 = [BEAR_X, GROUND]
  // Hand targets are scene positions. Undo the body's lean and step so the
  // paws land exactly on the scarf, the suitcase and each other.
  const local = ([px, py]: P2) => rotate([px - pose.shift, py + pose.lift], pivot, -pose.lean)
  const arms: [P2, P2, number][] = [
    [[BEAR_X - 92, 398], local(pose.left), 1],
    [[BEAR_X + 92, 398], local(pose.right), -1],
  ]
  return (
    <g filter="url(#pk-arm-shadow)" fill="none" strokeLinecap="round" strokeLinejoin="round">
      {arms.map(([shoulder, hand, side], i) => (
        <g key={i}>
          <path d={bearArm(shoulder, hand, side)} stroke={furShade} strokeWidth={54} />
          <path d={bearArm(shoulder, hand, side)} stroke={fur} strokeWidth={47} />
          <circle cx={hand[0]} cy={hand[1]} r={29} fill={furShade} />
          <circle cx={hand[0] - 1} cy={hand[1] - 2} r={26.5} fill={fur} />
          <g stroke="#b9bfd6" strokeWidth={2.5}>
            <path d={`M${hand[0] - 9} ${hand[1] + 14} v8`} />
            <path d={`M${hand[0]} ${hand[1] + 16} v8`} />
            <path d={`M${hand[0] + 9} ${hand[1] + 14} v8`} />
          </g>
        </g>
      ))}
    </g>
  )
}

export default function PackingScene({
  frame,
  fps,
  mouth,
  penguinMouth = 0,
  bearReaction = 0,
  penguinReaction = 0,
  bearExpression = '중립',
  penguinExpression = '중립',
  bearGesture = 0,
  penguinGesture = 0,
  focus = 'wide',
}: {
  frame: number
  fps: number
  mouth: number
  penguinMouth?: number
  bearReaction?: number
  penguinReaction?: number
  bearExpression?: Line['expression']
  penguinExpression?: Line['expression']
  bearGesture?: number
  penguinGesture?: number
  focus?: PackingFocus
}) {
  const t = frame / fps
  const pose = bearPose(t)
  pose.tilt += bearReaction * 5 + mouth * 1.5
  if (t > 3.8) pose.right[1] -= bearGesture * 26
  const scarf = scarfPose(t, pose)
  const glow = 1 + 0.04 * Math.sin(t * 9.1) + 0.03 * Math.sin(t * 23.7)
  const cameras: Record<PackingFocus, [number, number, number]> = {
    wide: [kf(t, [[0, 612], [1.5, 622], [3.4, 604], [4.4, 698], [6.8, 718], [8, 714]]),
      kf(t, [[0, 352], [8, 345]]), kf(t, [[0, 1.03], [3.4, 1.06], [4.4, 1.1], [8, 1.13]])],
    scarf: [lerp(690, scarf.at[0], 0.64), 418, 1.9],
    bear: [BEAR_X + pose.shift, 316, 1.8],
    penguin: [PENGUIN_X - 42, 460, 2.75],
    guest: [238, 315, 2],
  }
  const [camX, camY, zoom] = cameras[focus]
  const bear = `translate(${pose.shift} ${-pose.lift}) rotate(${pose.lean} ${BEAR_X} ${GROUND})`
  // While carried, the scarf sits in the paws: arms behind it, thumbs over it.
  const held = t >= 2.03 && t < 3.3
  const tagSwing = Math.sin(t * 2.4) * 4 + pulse(t, 3.35, 0.4) * 10
  return (
    <svg
      data-packing-focus={focus}
      viewBox="0 0 1280 720"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      style={{ display: 'block', background: '#b9c9e2' }}
    >
      <defs>
        <linearGradient id="pk-wall" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#93a8d0" />
          <stop offset="0.55" stopColor="#c3d3ea" />
          <stop offset="1" stopColor="#dde8f4" />
        </linearGradient>
        <radialGradient id="pk-wallglow">
          <stop offset="0" stopColor="#fff0c4" stopOpacity="0.95" />
          <stop offset="0.35" stopColor="#ffd9a0" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ffc98a" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pk-halo">
          <stop offset="0" stopColor="#fff7d6" stopOpacity="0.95" />
          <stop offset="0.4" stopColor="#ffd98a" stopOpacity="0.45" />
          <stop offset="1" stopColor="#ffc46b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="pk-flame" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3b8" />
          <stop offset="1" stopColor="#ffb648" />
        </linearGradient>
        <linearGradient id="pk-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1e2b5c" />
          <stop offset="1" stopColor="#4a67a8" />
        </linearGradient>
        <linearGradient id="pk-floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9e3f1" />
          <stop offset="1" stopColor="#a9b9d8" />
        </linearGradient>
        <linearGradient id="pk-leather" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b98450" />
          <stop offset="1" stopColor="#8f5d34" />
        </linearGradient>
        <linearGradient id="pk-leatherfront" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c08a52" />
          <stop offset="0.6" stopColor="#a06c3c" />
          <stop offset="1" stopColor="#7a4d2b" />
        </linearGradient>
        <linearGradient id="pk-inside" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3b2819" />
          <stop offset="1" stopColor="#6a4a30" />
        </linearGradient>
        <linearGradient id="pk-scarf" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e86452" />
          <stop offset="1" stopColor="#c8402f" />
        </linearGradient>
        <radialGradient id="pk-fur" cx="0.68" cy="0.22" r="0.95">
          <stop offset="0" stopColor="#fffdf4" />
          <stop offset="0.55" stopColor="#f3eee6" />
          <stop offset="1" stopColor="#bcc3de" />
        </radialGradient>
        <radialGradient id="pk-furhead" cx="0.7" cy="0.25" r="0.9">
          <stop offset="0" stopColor="#fffdf4" />
          <stop offset="0.6" stopColor="#f6f1e8" />
          <stop offset="1" stopColor="#c6cce2" />
        </radialGradient>
        <linearGradient id="pk-denim" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#3a4f88" />
          <stop offset="1" stopColor={navyDeep} />
        </linearGradient>
        <linearGradient id="pk-straw" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbe3a0" />
          <stop offset="0.6" stopColor="#edc673" />
          <stop offset="1" stopColor="#cf9f4a" />
        </linearGradient>
        <radialGradient id="pk-penguin" cx="0.25" cy="0.2" r="1">
          <stop offset="0" stopColor="#4a5c93" />
          <stop offset="0.5" stopColor={navy} />
          <stop offset="1" stopColor="#141c36" />
        </radialGradient>
        <radialGradient id="pk-belly" cx="0.35" cy="0.25" r="0.95">
          <stop offset="0" stopColor="#fffdf4" />
          <stop offset="0.7" stopColor="#f3ecdd" />
          <stop offset="1" stopColor="#cfd3e4" />
        </radialGradient>
        <radialGradient id="pk-warm" cx="0.72" cy="0.3" r="0.75">
          <stop offset="0" stopColor="#ffcf8a" stopOpacity="0.3" />
          <stop offset="0.6" stopColor="#ffc27a" stopOpacity="0.08" />
          <stop offset="1" stopColor="#ffb86b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="pk-vignette" cx="0.58" cy="0.45" r="0.8">
          <stop offset="0.45" stopColor="#141c40" stopOpacity="0" />
          <stop offset="1" stopColor="#141c40" stopOpacity="0.5" />
        </radialGradient>
        <filter id="pk-paper" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="-2" dy="4" stdDeviation="3.5" floodColor="#1b2340" floodOpacity="0.3" />
        </filter>
        {/* The forearms can become nearly horizontal. Keep the shadow bounds in scene coordinates
            so the thick, rounded elbows stay inside the filter at every pose. */}
        <filter id="pk-arm-shadow" filterUnits="userSpaceOnUse" x="300" y="175" width="730" height="460">
          <feDropShadow dx="-2" dy="4" stdDeviation="3.5" floodColor="#1b2340" floodOpacity="0.3" />
        </filter>
        <filter id="pk-soft" x="-30%" y="-80%" width="160%" height="260%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id="pk-grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="11" />
          <feColorMatrix type="matrix" values="0 0 0 0 0.30  0 0 0 0 0.24  0 0 0 0 0.22  0.9 0 0 0 -0.34" />
        </filter>
      </defs>
      <g transform={`translate(640 360) scale(${zoom}) translate(${-camX} ${-camY})`}>
        <IglooWall glow={glow} />
        <Doorway />
        <Pennants />
        <Postcard />
        <path d="M-200 452 Q640 470 1480 452 L1480 800 L-200 800Z" fill="url(#pk-floor)" />
        <path d="M-200 452 Q640 470 1480 452" fill="none" stroke="#f7fbff" strokeWidth={4} opacity={0.8} />
        <ellipse cx={170} cy={520} rx={170} ry={46} fill="#8fb0e6" opacity={0.28} filter="url(#pk-soft)" />
        <Rug />
        <ellipse cx={900} cy={600} rx={330} ry={52} fill="#ffd596" opacity={0.2 * glow} filter="url(#pk-soft)" />
        <g fill="#1b2340" filter="url(#pk-soft)">
          <ellipse cx={420} cy={600} rx={175} ry={16} opacity={0.4} />
          <ellipse cx={878} cy={592} rx={64} ry={10} opacity={0.35} />
          <ellipse cx={BEAR_X - 26 + pose.shift} cy={590} rx={140 - pose.lift * 2} ry={17} opacity={0.42} />
          <ellipse cx={PENGUIN_X + 16} cy={589} rx={74} ry={11} opacity={0.4} />
          <ellipse cx={1186} cy={590} rx={42} ry={8} opacity={0.35} />
        </g>
        <Lantern sway={Math.sin(t * 1.3) * 1.6} glow={glow} />
        <Backpack />
        <SuitcaseBack tagSwing={tagSwing} />
        <Stool />
        <Penguin t={t} mouth={penguinMouth} reaction={penguinReaction} expression={penguinExpression} gesture={penguinGesture} />
        <g transform={bear}>
          <BearBody t={t} mouth={mouth} pose={pose} expression={bearExpression} />
        </g>
        {!held && <Scarf at={scarf.at} angle={scarf.angle} />}
        <g transform={bear}>
          <BearArms pose={pose} />
        </g>
        {held && (
          <>
            <Scarf at={scarf.at} angle={scarf.angle} />
            <g transform={bear}>
              <BearThumbs pose={pose} toward={scarf.at} />
            </g>
          </>
        )}
        <SuitcaseFront tagSwing={tagSwing} />
        <rect x={-200} y={-80} width={1680} height={880} fill="url(#pk-warm)" opacity={glow} />
        <rect x={-200} y={-80} width={1680} height={880} fill="url(#pk-vignette)" />
      </g>
      <rect width={1280} height={720} filter="url(#pk-grain)" opacity={0.4} />
    </svg>
  )
}
