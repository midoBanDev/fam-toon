import React from 'react'
import { armAngle, tone, type HumanArt } from './shared'

// A 36 x 40 sprite painted cell by cell. Movement snaps to whole cells, as
// hand-made sprites do: the arm has three poses and the head shifts by a cell.
const W = 36, H = 40, U = 6

const heads = {
  round: { left: 9, right: 26, top: [4, 2, 1, 1], bottom: [4, 2, 1, 1] },
  oval: { left: 10, right: 25, top: [4, 2, 1], bottom: [5, 3, 2, 1] },
  angular: { left: 9, right: 26, top: [2, 1], bottom: [3, 2, 1] },
}

const mouths: Record<string, string[]> = {
  X: ['dd'], A: ['dddd'], B: ['wwww', 'dddd'], C: ['dddd', 'dddd'], D: ['dddd', 'dddd', 'dttd'],
  E: ['.dd.', 'dddd', '.dd.'], F: ['dd', 'dd'], G: ['wwww', '.dd.'], H: ['dddd', 'dttd'],
}

export function Pixel({ traits, pose }: HumanArt) {
  const cells: (string | undefined)[] = new Array(W * H)
  const put = (x: number, y: number, c: string) => { if (x >= 0 && x < W && y >= 0 && y < H) cells[y * W + x] = c }
  const box = (x0: number, y0: number, x1: number, y1: number, c: string) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, c)
  }
  const skin = traits.skin, skinDark = tone(skin, -.16)
  const hair = traits.hair, hairLight = tone(hair, .24)
  const hood = traits.shirt, hoodDark = tone(hood, -.22), hoodLight = tone(hood, .22)
  const pants = '#3b4a6b', pantsDark = '#2c3852', shoe = '#d9534f', sole = '#f4f1e8'
  const dark = '#22202a', outline = '#2a2833', white = '#ffffff'
  const smile = pose.expression === '미소', wide = pose.expression === '놀람'

  const dx = Math.max(-1, Math.min(1, Math.round(pose.tilt / 3.5)))
  const dy = pose.tilt > 2.2 ? 1 : 0
  const head = heads[traits.faceShape] ?? heads.round
  const left = head.left + dx, right = head.right + dx, top = 4 + dy, bottom = 19 + dy
  const inset = (y: number) => head.top[y - top] ?? head.bottom[bottom - y] ?? 0
  const inFace = (x: number, y: number) => y >= top && y <= bottom && x >= left + inset(y) && x <= right - inset(y)

  // Legs, shoes and hoodie.
  box(13, 32, 22, 32, pants)
  box(13, 33, 16, 35, pants); box(19, 33, 22, 35, pants)
  box(16, 33, 16, 35, pantsDark); box(22, 32, 22, 35, pantsDark)
  box(12, 36, 16, 36, shoe); box(19, 36, 23, 36, shoe)
  box(12, 37, 16, 37, sole); box(19, 37, 23, 37, sole)
  box(12, 20, 23, 31, hood)
  box(11, 20, 24, 21, hoodLight)
  box(22, 22, 23, 31, hoodDark)
  for (let y = 22; y <= 30; y++) if (y % 2) put(21, y, hoodDark)
  box(12, 31, 23, 31, hoodDark)
  box(15, 27, 20, 29, hoodDark); box(16, 27, 19, 27, hood)
  box(16, 22, 16, 24, white); box(19, 22, 19, 24, white)
  // The arm on the left of the picture stays at the side.
  box(10, 21, 11, 28, hoodDark); box(10, 29, 11, 30, skin)

  const a = armAngle(pose.arm)
  const armPose = a > -14 ? 'down' : a > -27 ? 'half' : 'up'
  if (armPose === 'down') { box(24, 21, 25, 28, hoodDark); box(24, 29, 25, 30, skin) }
  if (armPose === 'half') { box(24, 21, 25, 25, hoodDark); box(26, 24, 29, 25, hoodDark); box(30, 24, 31, 25, skin) }

  // Hair that falls behind and beside the face.
  const fall = traits.hairShape === 'long' ? 26 : traits.hairShape === 'bob' ? bottom - 1 : 0
  for (let y = top + 3; y <= fall; y++) for (const x of [left - 1, left, left + 1, right - 1, right, right + 1])
    if (!inFace(x, y)) put(x, y, x === right + 1 ? tone(hair, -.2) : hair)

  for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) if (inFace(x, y))
    put(x, y, x === right - inset(y) || y === bottom ? skinDark : skin)

  const mid = Math.floor((left + right) / 2)
  const cap = { short: 4, bob: 4, long: 4, cropped: 2 }[traits.hairShape] ?? 4
  for (let y = top; y <= top + cap; y++) for (let x = left; x <= right; x++) if (inFace(x, y)) put(x, y, hair)
  if (traits.hairShape !== 'cropped') box(left + 5, top - 1, right - 5, top - 1, hair)
  const lock = (x: number, y: number) => { if (inFace(x, y)) put(x, y, hair) }
  if (traits.hairShape === 'short') {
    for (let x = left; x <= right; x++) if ((x - left) % 3 !== 1 && x !== mid + 2) lock(x, top + 5)
    for (let y = top + 5; y <= top + 8; y++) { lock(left, y); lock(left + 1, y); lock(right, y); lock(right - 1, y) }
  } else if (traits.hairShape === 'bob') {
    for (let x = left; x <= right; x++) { lock(x, top + 5); lock(x, top + 6) }
    for (let y = top + 5; y <= bottom - 3; y++) { lock(left, y); lock(right, y) }
  } else if (traits.hairShape === 'long') {
    for (let x = left; x <= right; x++) {
      if (x <= mid + 3) lock(x, top + 5)
      if (x <= mid - 2) lock(x, top + 6)
      if (x <= left + 3) lock(x, top + 7)
    }
    for (let y = top + 5; y <= bottom; y++) { lock(left, y); lock(left + 1, y); lock(right, y) }
  } else {
    for (const x of [left, left + 1, left + 2, right - 2, right - 1, right]) lock(x, top + 3)
  }
  for (let x = mid - 4; x <= mid - 1; x++) if (cells[(top + 1) * W + x] === hair) put(x, top + 1, hairLight)

  if (armPose === 'up') { box(24, 21, 26, 22, hoodDark); box(27, 14, 28, 22, hoodDark); box(27, 12, 28, 13, skin) }

  // Face.
  const look = Math.abs(pose.gaze) > 1 ? Math.sign(pose.gaze) : 0
  const eyeY = top + 8
  for (const x0 of [left + 4, right - 5]) {
    const x = x0 + look
    const browY = wide ? eyeY - 3 : eyeY - 2
    if (traits.hairShape === 'cropped' || browY > top + cap + 1) box(x0, browY, x0 + 1, browY, tone(hair, -.25))
    if (pose.blink) box(x, eyeY + 2, x + 1, eyeY + 2, dark)
    else if (wide) { box(x, eyeY - 1, x + 1, eyeY + 2, dark); put(x, eyeY - 1, white) }
    else if (smile) { box(x, eyeY + 1, x + 1, eyeY + 2, dark); put(x, eyeY + 1, white) }
    else { box(x, eyeY, x + 1, eyeY + 2, dark); put(x, eyeY, white) }
  }
  const blush = smile ? '#f07f86' : '#f2a5a0'
  box(left + 2, top + 11, left + 3, top + 11, blush); box(right - 3, top + 11, right - 2, top + 11, blush)
  const rows = !mouths[pose.cue] ? mouths.X : smile && (pose.cue === 'X' || pose.cue === 'A') ? ['d..d', '.dd.'] : mouths[pose.cue]
  const mouthColor = { d: '#7a2e3a', w: white, t: '#ee7f86' } as Record<string, string>
  rows.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== '.') put(mid + 1 - row.length / 2 + c, top + 12 + r, mouthColor[ch])
  }))

  // One-cell outline around the finished silhouette.
  const filled = cells.slice()
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (filled[y * W + x]) continue
    if ((x > 0 && filled[y * W + x - 1]) || (x < W - 1 && filled[y * W + x + 1]) ||
      (y > 0 && filled[(y - 1) * W + x]) || (y < H - 1 && filled[(y + 1) * W + x])) cells[y * W + x] = outline
  }

  const rects: React.ReactNode[] = []
  for (let y = 0; y < H; y++) for (let x = 0; x < W;) {
    const c = cells[y * W + x]
    let end = x + 1
    while (end < W && cells[y * W + end] === c) end++
    if (c) rects.push(<rect key={y * W + x} x={2 + x * U} y={y * U - 2} width={(end - x) * U} height={U} fill={c} />)
    x = end
  }
  return <g shapeRendering="crispEdges" stroke="none" data-arm={armPose} data-mouth={pose.cue}>
    <rect x="50" y="232" width="120" height="6" fill="#554b3824" />
    <rect x="62" y="238" width="96" height="3" fill="#554b3824" />
    {rects}
  </g>
}
