import React from 'react'
import { Arm, Brow, Eye, Ground, Mouth, armAngle, facePath, grey, hairPaths, p, tone, type HumanArt, type Point } from './shared'

const round = { strokeLinejoin: 'round', strokeLinecap: 'round' } as const

// ── Storybook: three heads tall, watercolour fills, soft pencil line, cardigan.
export function Storybook({ traits: t, pose }: HumanArt) {
  const line = '#6b4a3a', wash = pose.id + 'wash'
  const [rx, ry] = ({ round: [43, 41], oval: [38, 45], angular: [41, 42] } as const)[t.faceShape] ?? [43, 41]
  const cx = 110, cy = 84
  const hair = hairPaths(cx, cy, rx, ry, t.hairShape)
  const skirt = tone(t.shirt, -.42), knit = tone(t.shirt, .3)
  const head = `rotate(${pose.tilt} 110 128)`
  return <>
    <Ground rx={58} />
    <defs>
      <filter colorInterpolationFilters="sRGB" id={wash} x="-12%" y="-12%" width="124%" height="124%">
        <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="3" seed="7" result="wobble" />
        <feDisplacementMap in="SourceGraphic" in2="wobble" scale="2.4" xChannelSelector="R" yChannelSelector="G" result="drawn" />
        <feTurbulence type="fractalNoise" baseFrequency=".014 .022" numOctaves="2" seed="3" result="pool" />
        <feColorMatrix in="pool" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .8 0 0 0 -.3" result="light" />
        <feComposite in="light" in2="drawn" operator="in" result="bloom" />
        <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" seed="9" result="tooth" />
        <feColorMatrix in="tooth" type="matrix" values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .2  0 .8 0 0 -.42" result="specks" />
        <feComposite in="specks" in2="drawn" operator="in" result="grain" />
        <feMerge><feMergeNode in="drawn" /><feMergeNode in="bloom" /><feMergeNode in="grain" /></feMerge>
      </filter>
    </defs>
    <g filter={`url(#${wash})`} stroke={line} strokeWidth="2.2" {...round}>
      {hair.back && <g transform={head}><path d={hair.back} fill={t.hair} /></g>}
      <path d="M87 204h13v19h-13ZM120 204h13v19h-13Z" fill={t.skin} />
      <path d="M87 214h13v9h-13ZM120 214h13v9h-13Z" fill="#fffaf0" />
      <path d="M80 222q12 -7 22 0q2 8 -3 8h-18q-5 -2 -1 -8ZM118 222q10 -7 22 0q4 6 -1 8h-18q-5 0 -3 -8Z" fill="#8a5a44" />
      <Arm s={[82, 142]} e={[72, 166]} h={[69, 189]} angle={3} bend={-1} w={15} fill={t.shirt} line={line} lw={2.2}
        hand={<circle cx="69" cy="192" r="7.5" fill={t.skin} />} />
      <path d="M72 192Q110 203 148 192L152 210Q110 221 68 210Z" fill={skirt} />
      <path d="M103 116L102 136Q110 142 118 136L117 116Z" fill={t.skin} />
      <path d="M84 133Q110 124 136 133Q150 160 152 196Q110 207 68 196Q70 160 84 133Z" fill={t.shirt} />
      <path d="M99 130L110 148L121 130Q110 126 99 130Z" fill="#fbf1dc" />
      <path d="M99 130L110 148L121 130M110 148V202" fill="none" />
      <path d="M70 189Q110 199 150 189" fill="none" stroke={knit} strokeWidth="3" />
      <path d="M122 172h17v11q-8 4 -17 0Z" fill={knit} />
      {[158, 172, 186].map((y) => <circle key={y} cx="115.5" cy={y} r="2.4" fill="#fbf1dc" strokeWidth="1.4" />)}
      <Arm s={[139, 142]} e={[149, 166]} h={[153, 189]} angle={pose.arm} w={15} fill={t.shirt} line={line} lw={2.2}
        hand={<circle cx="153.5" cy="192" r="7.5" fill={t.skin} />} />
      <g transform={head} data-joint="neck">
        <circle cx={cx - rx} cy={cy + 6} r="7" fill={t.skin} />
        <circle cx={cx + rx} cy={cy + 6} r="7" fill={t.skin} />
        <path d={facePath(cx, cy, rx, ry, t.faceShape)} fill={t.skin} />
        <ellipse cx={cx - rx * .6} cy={cy + 17} rx="7.5" ry="4.8" fill="#ef8d86" stroke="none" opacity={pose.expression === '미소' ? .62 : .42} />
        <ellipse cx={cx + rx * .6} cy={cy + 17} rx="7.5" ry="4.8" fill="#ef8d86" stroke="none" opacity={pose.expression === '미소' ? .62 : .42} />
        <path d={hair.front} fill={t.hair} />
        <path d={p`M${cx - rx * .5} ${cy - ry * .9}q${rx * .4} ${-ry * .16} ${rx * .8} ${-ry * .04}`} fill="none" stroke={tone(t.hair, .35)} strokeWidth="2.6" opacity=".7" />
        <Brow x={cx - 17} y={cy - 5} w={6} pose={pose} color={tone(t.hair, -.2)} />
        <Brow x={cx + 17} y={cy - 5} w={6} pose={pose} color={tone(t.hair, -.2)} />
        <Eye x={cx - 17} y={cy + 6} rx={3.5} ry={4.8} pose={pose} color="#3d2a22" />
        <Eye x={cx + 17} y={cy + 6} rx={3.5} ry={4.8} pose={pose} color="#3d2a22" />
        <path d={p`M${cx - 2} ${cy + 14}q2 2.4 4.4 0`} fill="none" stroke={tone(t.skin, -.35)} strokeWidth="1.6" />
        <Mouth x={cx} y={cy + 25} pose={pose} line={line} lw={1.5} />
      </g>
    </g>
  </>
}

// ── Clay: two heads tall, no line. Each lump gets a lit rim and a shaded
// rim. Lighting filters turn black under a mirrored transform in
// Chrome, so the rims are built from offsets that follow the mirror instead.
export function Clay({ traits: t, pose }: HumanArt) {
  const lit = `url(#${pose.id}clay)`, side = pose.flip ? -1 : 1
  const [rx, ry] = ({ round: [54, 50], oval: [47, 54], angular: [51, 50] } as const)[t.faceShape] ?? [54, 50]
  const cx = 110, cy = 92
  const hair = hairPaths(cx, cy, rx, ry, t.hairShape)
  const cream = '#f3e8d3', denim = t.shirt, boot = '#6a4a3c'
  const head = `rotate(${pose.tilt} 110 146)`
  const curls = t.hairShape === 'cropped' ? [] : [-.7, -.36, 0, .36, .7]
  return <>
    <Ground rx={64} />
    <defs>
      <filter colorInterpolationFilters="sRGB" id={pose.id + 'clay'} x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="4.2" result="soft" />
        <feOffset in="soft" dx={-5 * side} dy="-6.5" result="towardLight" />
        <feComposite in="SourceAlpha" in2="towardLight" operator="out" result="farRim" />
        <feFlood floodColor="#3a1f14" floodOpacity=".55" />
        <feComposite in2="farRim" operator="in" result="shade" />
        <feOffset in="soft" dx={5 * side} dy="6.5" result="awayFromLight" />
        <feComposite in="SourceAlpha" in2="awayFromLight" operator="out" result="nearRim" />
        <feFlood floodColor="#fff8ec" floodOpacity=".6" />
        <feComposite in2="nearRim" operator="in" result="glow" />
        <feOffset in="soft" dx={1.5 * side} dy="3.5" result="under" />
        <feFlood floodColor="#3a2a20" floodOpacity=".3" />
        <feComposite in2="under" operator="in" result="shadow" />
        <feMerge>
          <feMergeNode in="shadow" /><feMergeNode in="SourceGraphic" />
          <feMergeNode in="shade" /><feMergeNode in="glow" />
        </feMerge>
      </filter>
    </defs>
    <g stroke="none">
      {hair.back && <g transform={head} filter={lit}><path d={hair.back} fill={t.hair} /></g>}
      <g filter={lit}>
        <path d="M94 204L93 222M127 204L128 222" fill="none" stroke={denim} strokeWidth="19" strokeLinecap="round" />
        <ellipse cx="89" cy="227" rx="16" ry="8" fill={boot} />
        <ellipse cx="132" cy="227" rx="16" ry="8" fill={boot} />
      </g>
      <g filter={lit}>
        <Arm s={[78, 160]} e={[66, 180]} h={[63, 199]} angle={3} bend={-1} w={15} fill={cream}
          hand={<circle cx="62.5" cy="202" r="9" fill={t.skin} />} />
      </g>
      <g filter={lit}>
        <path d="M80 150Q110 139 140 150Q153 180 147 206Q110 217 73 206Q67 180 80 150Z" fill={cream} />
        <path d="M82 162h56M80 172h60" fill="none" stroke={tone(denim, .45)} strokeWidth="2.6" />
        <path d="M71 182Q110 174 149 182L147 206Q110 217 73 206Z" fill={denim} />
        <path d="M93 150L96 166M127 150L124 166" fill="none" stroke={denim} strokeWidth="7" strokeLinecap="round" />
        <rect x="91" y="160" width="38" height="26" rx="6" fill={denim} />
        <rect x="100" y="168" width="20" height="11" rx="4" fill={tone(denim, -.18)} />
        <circle cx="96" cy="165" r="3.2" fill="#f2c14e" />
        <circle cx="124" cy="165" r="3.2" fill="#f2c14e" />
      </g>
      <g filter={lit}>
        <Arm s={[142, 160]} e={[154, 180]} h={[157, 199]} angle={pose.arm} w={15} fill={cream}
          hand={<circle cx="157.5" cy="202" r="9" fill={t.skin} />} />
      </g>
      <g transform={head} filter={lit} data-joint="neck">
        <circle cx={cx - rx + 1} cy={cy + 8} r="9" fill={t.skin} />
        <circle cx={cx + rx - 1} cy={cy + 8} r="9" fill={t.skin} />
        <path d={facePath(cx, cy, rx, ry, t.faceShape)} fill={t.skin} />
        <path d={hair.front} fill={t.hair} />
        {curls.map((k) => <circle key={k} cx={cx + rx * k} cy={cy - ry * (.52 - Math.abs(k) * .16)} r={rx * .2} fill={t.hair} />)}
        {t.hairShape === 'long' && <circle cx={cx} cy={cy - ry * 1.18} r={rx * .25} fill={t.hair} />}
      </g>
      <g fill="#fff" opacity=".42" data-gloss="">
        <ellipse cx={cx - rx * .42} cy={cy - ry * .66} rx={rx * .22} ry={ry * .1} transform={`rotate(${pose.tilt - 24} ${cx - rx * .42} ${cy - ry * .66})`} />
        <ellipse cx="97" cy="191" rx="7" ry="3" transform="rotate(-18 97 191)" />
        <ellipse cx="84" cy="223.5" rx="5" ry="2" />
        <ellipse cx="127" cy="223.5" rx="5" ry="2" />
      </g>
      <g transform={head}>
        <circle cx={cx - rx * .58} cy={cy + 22} r="9" fill="#f08a84" opacity={pose.expression === '미소' ? .6 : .4} />
        <circle cx={cx + rx * .58} cy={cy + 22} r="9" fill="#f08a84" opacity={pose.expression === '미소' ? .6 : .4} />
        <Brow x={cx - 21} y={cy - 2} w={7} pose={pose} color={tone(t.hair, -.15)} sw={4} />
        <Brow x={cx + 21} y={cy - 2} w={7} pose={pose} color={tone(t.hair, -.15)} sw={4} />
        <Eye x={cx - 21} y={cy + 11} rx={5.4} ry={6} pose={pose} color="#2b211d" />
        <Eye x={cx + 21} y={cy + 11} rx={5.4} ry={6} pose={pose} color="#2b211d" />
        <ellipse cx={cx} cy={cy + 19} rx="4.2" ry="3.4" fill={tone(t.skin, -.14)} />
        <ellipse cx={cx - 1.2} cy={cy + 18} rx="1.6" ry="1.1" fill="#fff" opacity=".45" />
        <Mouth x={cx} y={cy + 32} k={1.15} pose={pose} line="#5a2a2c" lw={0} inside="#5e2630" />
      </g>
    </g>
  </>
}

// ── Ink: five heads tall, brush line on paper white. Skin, hair and coat keep
// only their lightness as grey washes; the scarf alone keeps the clothing colour.
export function Ink({ traits: t, pose }: HumanArt) {
  const ink = '#1f1c1a', paper = '#fbf6ea'
  const skin = grey(t.skin, .22), locks = grey(t.hair, -.12), coat = grey(t.shirt, .06), accent = t.shirt
  const [rx, ry] = ({ round: [23, 24], oval: [20, 27], angular: [22, 25] } as const)[t.faceShape] ?? [23, 24]
  const cx = 110, cy = 46
  const hair = hairPaths(cx, cy, rx, ry, t.hairShape)
  const head = `rotate(${pose.tilt} 110 76)`
  const smile = pose.expression === '미소', wide = pose.expression === '놀람'
  // A paper-white shape, a colour wash that slips off register, then the line.
  const part = (d: string, fill: string, w = 2.8) => <>
    <path d={d} fill={paper} stroke="none" />
    <path d={d} fill={fill} stroke="none" opacity=".8" transform="translate(2.2 1.8)" />
    <path d={d} fill="none" strokeWidth={w} />
  </>
  const eye = (x: number) => {
    const gx = x + pose.gaze * .7, y = cy + 4
    if (pose.blink) return <path key={x} d={p`M${x - 4} ${y + 1}h8`} fill="none" strokeWidth="2.2" />
    if (wide) return <circle key={x} cx={gx} cy={y} r="3.6" fill={paper} strokeWidth="1.8" />
    if (smile) return <path key={x} d={p`M${gx - 4} ${y + 2}q4 -6 8 0`} fill="none" strokeWidth="2.4" />
    return <path key={x} d={p`M${gx} ${y - 3.4}q1.4 3.4 0 6.8`} fill="none" strokeWidth="3" />
  }
  return <>
    <Ground rx={44} />
    <defs>
      <filter colorInterpolationFilters="sRGB" id={pose.id + 'ink'} x="-18%" y="-10%" width="136%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="11" result="hand" />
        <feDisplacementMap in="SourceGraphic" in2="hand" scale="3.2" xChannelSelector="R" yChannelSelector="G" result="drawn" />
        <feTurbulence type="fractalNoise" baseFrequency=".7 .08" numOctaves="2" seed="5" result="bristle" />
        <feColorMatrix in="bristle" type="matrix" values="0 0 0 0 .984  0 0 0 0 .965  0 0 0 0 .918  -3 0 0 0 .95" result="dry" />
        <feComposite in="dry" in2="drawn" operator="in" result="streaks" />
        <feMerge><feMergeNode in="drawn" /><feMergeNode in="streaks" /></feMerge>
      </filter>
    </defs>
    <g filter={`url(#${pose.id}ink)`} stroke={ink} strokeWidth="2.8" {...round}>
      {hair.back && <g transform={head}><path d={hair.back} fill={locks} strokeWidth="2" /></g>}
      {part('M98 184L95 226L105 226L108 184ZM112 184L115 226L125 226L122 184Z', '#55545c', 2.4)}
      <path d="M90 229q7 -8 16 -2v4h-16ZM114 229q8 -8 17 -1l1 3h-18Z" fill={ink} strokeWidth="1.6" />
      <Arm s={[92, 88]} e={[84, 118]} h={[83, 146]} angle={2} bend={-1} w={9} fill={grey(t.shirt, .16)} line={ink} lw={1.5}
        hand={<circle cx="83" cy="149" r="4.8" fill={skin} strokeWidth="1.6" />} />
      {part('M92 80Q110 73 128 80L134 122L141 192Q110 199 79 192L86 122Z', coat)}
      <path d="M110 98L108 195M88 150q8 5 14 1M118 152q8 4 14 -1M96 124h4M120 124h4" fill="none" strokeWidth="1.8" />
      <path d="M105 60L104 80Q110 85 116 80L115 60Z" fill={skin} strokeWidth="2" />
      <g data-accent="scarf">
        <path d="M93 76Q110 89 127 76L129 87Q110 100 91 87Z" fill={accent} strokeWidth="1.8" />
        <path d="M99 90L95 124L106 126L108 92Z" fill={accent} strokeWidth="1.8" />
        <path d="M96 127v6M100 128v6M104 128v6M97 102l10 2M96 112l10 2" fill="none" strokeWidth="1.3" />
      </g>
      <Arm s={[128, 88]} e={[136, 118]} h={[138, 146]} angle={pose.arm} w={9} fill={grey(t.shirt, .16)} line={ink} lw={1.5}
        hand={<circle cx="138.4" cy="149" r="4.8" fill={skin} strokeWidth="1.6" />} />
      <g transform={head} data-joint="neck">
        {part(facePath(cx, cy, rx, ry, t.faceShape), skin, 2.6)}
        <path d={hair.front} fill={locks} strokeWidth="2.2" />
        <path d={p`M${cx + rx - 2} ${cy - ry + 2}q9 -7 12 3M${cx - rx + 4} ${cy - ry}q-8 -4 -11 4M${cx + 2} ${cy - ry - 5}q4 -8 10 -6`} fill="none" strokeWidth="1.5" />
        {(smile ? [-1, 1] : []).map((side) => <path key={side} fill="none" strokeWidth="1.1"
          d={p`M${cx + side * rx * .62 - 4} ${cy + 13}l2.4 -4M${cx + side * rx * .62 - 1} ${cy + 13}l2.4 -4M${cx + side * rx * .62 + 2} ${cy + 13}l2.4 -4`} />)}
        <Brow x={cx - 9.5} y={cy - 3.5} w={4.2} pose={pose} color={ink} sw={1.7} />
        <Brow x={cx + 9.5} y={cy - 3.5} w={4.2} pose={pose} color={ink} sw={1.7} />
        {[cx - 9.5, cx + 9.5].map(eye)}
        <path d={p`M${cx + .5} ${cy + 5}l-1.8 5.4l3 .8`} fill="none" strokeWidth="1.4" />
        <Mouth x={cx} y={cy + 16} k={.62} pose={pose} line={ink} lw={1.5} inside="#2a2422" tongue="#8d8782" teeth={paper} />
      </g>
    </g>
  </>
}

// ── Paper: straight scissor cuts, layered sheets with shadows, pinned joints.
function strip(a: Point, b: Point, w: number) {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const nx = (-(b[1] - a[1]) / length) * w / 2, ny = ((b[0] - a[0]) / length) * w / 2
  return p`M${a[0] + nx} ${a[1] + ny}L${b[0] + nx} ${b[1] + ny}L${b[0] - nx} ${b[1] - ny}L${a[0] - nx} ${a[1] - ny}Z`
}
const polygon = (points: Point[]) => points.map(([x, y], i) => (i ? 'L' : 'M') + p`${x} ${y}`).join('') + 'Z'

export function Paper({ traits: t, pose }: HumanArt) {
  const cut = `url(#${pose.id}cut)`
  const cx = 110, cy = 84
  const sheet = '#f4efe2', brass = '#c9a24a'
  const smile = pose.expression === '미소', wide = pose.expression === '놀람'
  const ring = (n: number, rx: number, ry: number, turn: number) => polygon(Array.from({ length: n }, (_, i): Point => {
    const angle = (turn + (360 / n) * i) * Math.PI / 180
    return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]
  }))
  const [face, rx, ry] = t.faceShape === 'oval' ? [ring(8, 41, 50, -67.5), 37, 48] as const
    : t.faceShape === 'angular'
      ? [polygon([[cx - 40, cy - 42], [cx + 40, cy - 42], [cx + 45, cy + 8], [cx + 24, cy + 44], [cx - 24, cy + 44], [cx - 45, cy + 8]]), 42, 42] as const
      : [ring(10, 47, 45, -72), 44, 43] as const
  const L = cx - rx - 2, R = cx + rx + 2, T = cy - ry - 5
  const hair = {
    short: { back: '', front: p`M${L} ${cy - 4}L${L + 5} ${T + 12}L${cx - 12} ${T - 3}L${cx + 16} ${T - 1}L${R - 4} ${T + 13}L${R} ${cy - 4}L${R - 9} ${cy - ry * .46}L${cx + 10} ${cy - ry * .28}L${cx - 2} ${cy - ry * .58}L${cx - 18} ${cy - ry * .3}L${L + 9} ${cy - ry * .5}Z` },
    cropped: { back: '', front: p`M${L + 3} ${cy - ry * .34}L${L + 9} ${T + 9}L${cx} ${T + 2}L${R - 9} ${T + 9}L${R - 3} ${cy - ry * .34}L${R - 11} ${cy - ry * .62}L${cx} ${cy - ry * .74}L${L + 11} ${cy - ry * .62}Z` },
    bob: {
      back: p`M${L - 6} ${T + 16}L${cx} ${T - 5}L${R + 6} ${T + 16}L${R + 9} ${cy + ry * .82}L${L - 9} ${cy + ry * .82}Z`,
      front: p`M${L} ${T + 17}L${cx} ${T - 1}L${R} ${T + 17}L${R} ${cy - ry * .28}L${L} ${cy - ry * .28}Z`,
    },
    long: {
      back: p`M${L - 6} ${T + 16}L${cx} ${T - 5}L${R + 6} ${T + 16}L${R + 13} ${cy + ry + 32}L${R - 6} ${cy + ry + 38}L${L + 6} ${cy + ry + 38}L${L - 13} ${cy + ry + 32}Z`,
      front: p`M${L} ${T + 17}L${cx} ${T - 1}L${R} ${T + 17}L${R} ${cy - ry * .18}L${cx + 6} ${cy - ry * .64}L${L} ${cy - ry * .22}Z`,
    },
  }[t.hairShape] ?? { back: '', front: '' }
  const head = `rotate(${pose.tilt} 110 130)`
  const stripes = [146, 162, 178, 194].map((y) => {
    const half = 26 + (y - 132) * (14 / 72), half2 = 26 + (y + 6 - 132) * (14 / 72)
    return p`M${110 - half} ${y}L${110 + half} ${y}L${110 + half2} ${y + 6}L${110 - half2} ${y + 6}Z`
  })
  const a = armAngle(pose.arm)
  const pin = (x: number, y: number) => <g><circle cx={x} cy={y} r="2.6" fill={brass} /><circle cx={x - .6} cy={y - .6} r=".9" fill="#fff3c4" /></g>
  const eye = (x: number) => {
    const gx = x + pose.gaze * .8, y = cy + 6
    if (pose.blink) return <path key={x} d={strip([x - 6, y + 1], [x + 6, y + 1], 2.6)} fill="#2d2a2e" />
    if (smile) return <path key={x} d={p`M${gx - 6} ${y + 2}L${gx - 3.5} ${y - 3.4}L${gx + 3.5} ${y - 3.4}L${gx + 6} ${y + 2}Z`} fill="#2d2a2e" />
    return <g key={x} filter={cut}>
      <circle cx={x} cy={y} r={wide ? 8.4 : 6.6} fill="#fffdf6" />
      <circle cx={gx} cy={y} r={wide ? 3.6 : 4.2} fill="#2d2a2e" />
    </g>
  }
  const brow = (x: number, side: number) => {
    const y = cy - (wide ? 11 : 6), lift = smile ? 0 : wide ? 1 : -1.6
    return <path key={x} d={strip([x - 7, y + lift * side], [x + 7, y - lift * side], 3)} fill={tone(t.hair, -.2)} />
  }
  return <>
    <Ground rx={58} />
    <defs>
      <filter colorInterpolationFilters="sRGB" id={pose.id + 'cut'} x="-30%" y="-30%" width="160%" height="170%">
        <feDropShadow dx=".8" dy="1.9" stdDeviation=".9" floodColor="#3b2f25" floodOpacity=".36" />
      </filter>
      <filter colorInterpolationFilters="sRGB" id={pose.id + 'pulp'} x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence type="fractalNoise" baseFrequency=".85 .5" numOctaves="2" seed="2" result="fibre" />
        <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 .2  0 0 0 0 .15  0 0 0 0 .1  0 .9 0 0 -.5" result="dark" />
        <feComposite in="dark" in2="SourceGraphic" operator="in" result="grain" />
        <feColorMatrix in="fibre" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -.9 0 0 0 .3" result="pale" />
        <feComposite in="pale" in2="SourceGraphic" operator="in" result="fleck" />
        <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="grain" /><feMergeNode in="fleck" /></feMerge>
      </filter>
    </defs>
    <g filter={`url(#${pose.id}pulp)`} stroke="none">
      {hair.back && <g transform={head} filter={cut}><path d={hair.back} fill={tone(t.hair, -.12)} /></g>}
      <g filter={cut}><path d="M90 216h11v12h-11ZM119 216h11v12h-11Z" fill={t.skin} /></g>
      <g filter={cut}><path d="M82 232h22l-3 -8h-14ZM116 232h22l-5 -8h-14Z" fill="#3d3a44" /></g>
      <g filter={cut}>
        <path d={strip([80, 141], [68, 166], 12)} fill={sheet} />
        <path d={strip([68, 166], [65, 188], 12)} fill={sheet} />
        <path d="M58 186L72 186L73 198L65 203L57 198Z" fill={t.skin} />
      </g>
      <g filter={cut}><path d="M76 202L144 202L141 219L79 219Z" fill="#3d3a44" /></g>
      <g filter={cut}><path d="M101 120h18v16h-18Z" fill={tone(t.skin, -.08)} /></g>
      <g filter={cut}>
        <path d="M84 132L136 132L150 204L70 204Z" fill={t.shirt} />
        {stripes.map((d) => <path key={d} d={d} fill={tone(t.shirt, .38)} />)}
      </g>
      <g filter={cut}><path d="M95 131L110 131L103 147ZM110 131L125 131L117 147Z" fill={sheet} /></g>
      <g filter={cut}><path d="M110 140L100 134L100 146ZM110 140L120 134L120 146Z" fill="#e9b949" /></g>
      {pin(80, 141)}
      <g transform={`rotate(${a} 140 141)`} data-joint="shoulder">
        <g transform={`rotate(${a * 1.3} 153 166)`} data-joint="elbow">
          <g filter={cut}>
            <path d={strip([153, 166], [157, 188], 12)} fill={sheet} />
            <path d="M150 186L164 186L165 198L157 203L149 198Z" fill={t.skin} />
          </g>
        </g>
        <g filter={cut}><path d={strip([140, 141], [153, 166], 12)} fill={sheet} /></g>
        {pin(153, 166)}
        {pin(140, 141)}
      </g>
      <g transform={head} data-joint="neck">
        <g filter={cut}><path d={face} fill={t.skin} /></g>
        <circle cx={cx - rx * .62} cy={cy + 20} r="6.5" fill="#f0946a" opacity={smile ? .9 : .7} />
        <circle cx={cx + rx * .62} cy={cy + 20} r="6.5" fill="#f0946a" opacity={smile ? .9 : .7} />
        {hair.front && <g filter={cut}><path d={hair.front} fill={t.hair} /></g>}
        {brow(cx - 18, 1)}{brow(cx + 18, -1)}
        {[cx - 18, cx + 18].map(eye)}
        <path d={p`M${cx} ${cy + 9}L${cx + 5} ${cy + 19}L${cx - 4} ${cy + 19}Z`} fill={tone(t.skin, -.16)} />
        <Mouth x={cx} y={cy + 29} k={1.1} pose={pose} line="#7a3438" lw={0} inside="#7a3438" tongue="#ee8f86" teeth="#fffdf6" angular />
      </g>
    </g>
  </>
}
