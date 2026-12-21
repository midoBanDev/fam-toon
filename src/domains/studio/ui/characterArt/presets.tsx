import React from 'react'
import { Arm, Brow, Eye, Ground, Mouth, armAngle, mouthShapes, p, type Pose } from './shared'

const line = '#3b3530'
const bold = { stroke: line, strokeWidth: 2.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
type Art = { pose: Pose }
const blush = (pose: Pose) => (pose.expression === '미소' ? .7 : .45)

// ── Fox: seated, with tall ears, cheek tufts, a brush tail and a scarf.
export function Fox({ pose }: Art) {
  const fur = '#e8833a', cream = '#fff3df', sock = '#5a3a2c', scarf = '#4f8a6d'
  const paw = (x: number, y: number) => <circle cx={x} cy={y} r="7.5" fill={sock} />
  return <>
    <Ground rx={66} />
    <g {...bold}>
      <path d="M80 204Q26 200 30 150Q34 124 56 130Q52 162 88 178Z" fill={fur} />
      <path d="M30 150Q34 124 56 130Q52 142 53 153Q42 146 30 150Z" fill={cream} />
      <ellipse cx="90" cy="221" rx="15" ry="8.5" fill={sock} />
      <ellipse cx="130" cy="221" rx="15" ry="8.5" fill={sock} />
      <Arm s={[86, 152]} e={[77, 172]} h={[76, 190]} angle={3} bend={-1} w={13} fill={fur} line={line} lw={2.6} hand={paw(76, 192)} />
      <path d="M84 140Q110 130 136 140Q157 180 150 214Q110 227 70 214Q63 180 84 140Z" fill={fur} />
      <path d="M96 148Q110 141 124 148Q133 178 122 202Q110 208 98 202Q87 178 96 148Z" fill={cream} stroke="none" />
      <path d="M104 164q6 5 12 0M105 176q5 4 10 0" fill="none" stroke="#ecd9bb" strokeWidth="2" />
      <Arm s={[134, 152]} e={[145, 172]} h={[148, 190]} angle={pose.arm} w={13} fill={fur} line={line} lw={2.6} hand={paw(148.4, 192)} />
      <g transform={`rotate(${pose.tilt} 110 138)`} data-joint="neck">
        <path d="M70 72L60 20L100 48Z" fill={fur} />
        <path d="M150 72L160 20L120 48Z" fill={fur} />
        <path d="M72 58L67 32L88 47ZM148 58L153 32L132 47Z" fill={sock} stroke="none" />
        <path d="M110 34Q150 34 160 70L178 92Q160 100 152 112Q134 132 110 132Q86 132 68 112Q60 100 42 92L60 70Q70 34 110 34Z" fill={fur} />
        <path d="M45 92Q61 99 68 112Q86 132 110 132Q134 132 152 112Q159 99 175 92Q150 85 132 97Q110 76 88 97Q70 85 45 92Z" fill={cream} stroke="none" />
        <path d="M110 34Q150 34 160 70L178 92Q160 100 152 112Q134 132 110 132Q86 132 68 112Q60 100 42 92L60 70Q70 34 110 34Z" fill="none" />
        <ellipse cx="78" cy="101" rx="7" ry="4.2" fill="#f29a8c" stroke="none" opacity={blush(pose)} />
        <ellipse cx="142" cy="101" rx="7" ry="4.2" fill="#f29a8c" stroke="none" opacity={blush(pose)} />
        <Brow x={88} y={70} w={6} pose={pose} color={sock} sw={2.4} />
        <Brow x={132} y={70} w={6} pose={pose} color={sock} sw={2.4} />
        <Eye x={88} y={83} rx={4.2} ry={5.8} pose={pose} color={line} />
        <Eye x={132} y={83} rx={4.2} ry={5.8} pose={pose} color={line} />
        <path d="M103 98Q110 94 117 98Q115 106 110 107Q105 106 103 98Z" fill={line} strokeWidth="1.4" />
        <path d="M110 107v4" fill="none" strokeWidth="1.8" />
        <Mouth x={110} y={117} k={.95} pose={pose} line={line} />
      </g>
      <path d="M85 135Q110 149 135 135L138 147Q110 162 82 147Z" fill={scarf} />
      <path d="M92 150L84 178L98 180L102 154Z" fill={scarf} />
      <path d="M88 166l11 2M96 141l3 10M110 145v10M124 141l-3 10" fill="none" stroke="#f3e6c4" strokeWidth="1.8" />
    </g>
  </>
}

// ── Toast: one thick slice with a crust, a butter pat and stick limbs.
export function Toast({ pose }: Art) {
  const crust = '#b9763f', crumb = '#f8e2b4', pore = '#e9c98f', shoe = '#d9534f'
  const mitten = (x: number, y: number) => <circle cx={x} cy={y} r="6" fill="#fff6e0" strokeWidth="2.2" />
  return <>
    <Ground rx={62} />
    <g {...bold}>
      <path d="M94 196L92 224M126 196L128 224" fill="none" strokeWidth="4.5" />
      <path d="M80 226q10 -8 20 0v5h-20ZM120 226q10 -8 20 0v5h-20Z" fill={shoe} />
      <g transform={`rotate(${pose.tilt * .6} 110 198)`} data-joint="neck">
        <Arm s={[58, 142]} e={[44, 160]} h={[46, 180]} angle={2} bend={-1} w={5} fill={line} hand={mitten(46, 183)} />
        <Arm s={[162, 142]} e={[176, 160]} h={[174, 180]} angle={pose.arm} w={5} fill={line} hand={mitten(173.8, 183)} />
        <path d="M56 86Q42 60 64 48Q76 38 92 44Q110 34 128 44Q144 38 156 48Q178 60 164 86L164 186Q164 198 152 198L68 198Q56 198 56 186Z" fill={crust} />
        <path d="M66 88Q55 67 70 58Q80 51 93 56Q110 47 127 56Q140 51 150 58Q165 67 154 88L154 180Q154 188 146 188L74 188Q66 188 66 180Z" fill={crumb} stroke="none" />
        <path d="M66 88Q55 67 70 58Q80 51 93 56Q110 47 127 56Q140 51 150 58" fill="none" stroke="#fff5d8" strokeWidth="3" />
        {[[78, 104, 3], [142, 98, 2.4], [136, 172, 3], [82, 168, 2.2], [112, 72, 2], [146, 140, 1.8], [72, 136, 1.8], [100, 178, 1.6]].map(([x, y, r]) =>
          <ellipse key={x} cx={x} cy={y} rx={r * 1.3} ry={r} fill={pore} stroke="none" />)}
        <path d="M118 62L146 58L149 76L121 80Z" fill="#ffd75e" strokeWidth="2.2" />
        <path d="M121 80Q118 92 126 92Q131 90 129 79" fill="#ffe58a" strokeWidth="2" />
        <path d="M124 65l14 -2" fill="none" stroke="#fff3b8" strokeWidth="2.2" />
        <ellipse cx="80" cy="134" rx="8" ry="5" fill="#f08d7c" stroke="none" opacity={blush(pose)} />
        <ellipse cx="140" cy="134" rx="8" ry="5" fill="#f08d7c" stroke="none" opacity={blush(pose)} />
        <Brow x={90} y={107} w={6} pose={pose} color={line} sw={2.2} />
        <Brow x={130} y={107} w={6} pose={pose} color={line} sw={2.2} />
        <Eye x={90} y={120} rx={4.4} ry={5.6} pose={pose} color={line} />
        <Eye x={130} y={120} rx={4.4} ry={5.6} pose={pose} color={line} />
        <Mouth x={110} y={143} k={1.1} pose={pose} line={line} />
      </g>
    </g>
  </>
}

// ── Mushroom: a wide spotted cap that leans, over a short stem with the face.
export function Mushroom({ pose }: Art) {
  const cap = '#d9503f', stem = '#f7ecd8', gill = '#e6cfaa'
  const hand = (x: number, y: number) => <circle cx={x} cy={y} r="6" fill={stem} />
  return <>
    <Ground rx={62} />
    <g {...bold}>
      <ellipse cx="94" cy="222" rx="13" ry="7.5" fill="#a9825e" />
      <ellipse cx="126" cy="222" rx="13" ry="7.5" fill="#a9825e" />
      <Arm s={[82, 164]} e={[71, 178]} h={[70, 192]} angle={3} bend={-1} w={10} fill={stem} line={line} lw={2.6} hand={hand(70, 194)} />
      <path d="M84 122Q78 170 74 198Q72 216 110 218Q148 216 146 198Q142 170 136 122Z" fill={stem} />
      <path d="M132 136Q138 176 140 204" fill="none" stroke="#e6d6b8" strokeWidth="5" />
      <Arm s={[138, 164]} e={[149, 178]} h={[151, 192]} angle={pose.arm} w={10} fill={stem} line={line} lw={2.6} hand={hand(151.2, 194)} />
      <g transform={`rotate(${pose.tilt * .5} 110 206)`}>
        <ellipse cx="88" cy="174" rx="7.5" ry="4.6" fill="#f29a8c" stroke="none" opacity={blush(pose)} />
        <ellipse cx="132" cy="174" rx="7.5" ry="4.6" fill="#f29a8c" stroke="none" opacity={blush(pose)} />
        <Brow x={96} y={150} w={5.5} pose={pose} color={line} sw={2.2} />
        <Brow x={124} y={150} w={5.5} pose={pose} color={line} sw={2.2} />
        <Eye x={96} y={162} rx={4} ry={5.4} pose={pose} color={line} />
        <Eye x={124} y={162} rx={4} ry={5.4} pose={pose} color={line} />
        <Mouth x={110} y={180} k={.95} pose={pose} line={line} />
      </g>
      <g transform={`rotate(${pose.tilt} 110 122)`} data-joint="neck">
        <path d="M80 128Q95 142 110 132Q125 142 140 128L142 138Q125 152 110 142Q95 152 78 138Z" fill="#fffaf0" />
        <ellipse cx="110" cy="112" rx="64" ry="15" fill={gill} />
        <path d="M62 112l12 9M82 113l8 11M110 114v12M138 113l-8 11M158 112l-12 9" fill="none" stroke="#cdb287" strokeWidth="1.8" />
        <path d="M28 108Q26 38 110 28Q194 38 192 108Q192 121 170 118Q110 107 50 118Q28 121 28 108Z" fill={cap} />
        <path d="M44 86Q52 50 96 40" fill="none" stroke="#f08a76" strokeWidth="5" opacity=".8" />
        {[[72, 72, 14, 11], [128, 56, 12, 9], [162, 90, 10, 8], [106, 92, 8, 6], [46, 100, 6, 5], [150, 62, 5, 4]].map(([x, y, rx, ry]) =>
          <ellipse key={x} cx={x} cy={y} rx={rx} ry={ry} fill="#fffaf0" strokeWidth="2" />)}
      </g>
    </g>
  </>
}

// ── Robot: boxes and bolts. The mouth is a row of light bars on a screen.
const bars: Record<string, number[]> = {
  X: [2, 2, 2, 2, 2], A: [0, 2, 2, 2, 0], B: [4, 4, 4, 4, 4], C: [5, 8, 9, 8, 5], D: [7, 12, 14, 12, 7],
  E: [3, 8, 8, 8, 3], F: [0, 6, 8, 6, 0], G: [3, 5, 3, 5, 3], H: [6, 9, 5, 9, 6],
}
export function Robot({ pose }: Art) {
  const shell = '#6fb7b0', shellDark = '#4f948e', steel = '#b9c4c6', screen = '#17303a', led = '#7dffd9', amber = '#f2a541'
  const smile = pose.expression === '미소', wide = pose.expression === '놀람'
  const talking = (mouthShapes[pose.cue]?.h ?? 0) > 0
  const claw = (x: number, y: number) => <path d={p`M${x - 7} ${y + 8}Q${x - 9} ${y - 3} ${x} ${y - 3}Q${x + 9} ${y - 3} ${x + 7} ${y + 8}`}
    fill="none" stroke={line} strokeWidth="5" />
  const eye = (x: number) => {
    const gx = x + pose.gaze
    if (pose.blink) return <rect key={x} x={x - 6} y="75" width="12" height="2.6" rx="1.3" fill={led} />
    if (smile) return <path key={x} d={p`M${gx - 6} 79Q${gx} 66 ${gx + 6} 79`} fill="none" stroke={led} strokeWidth="3.4" strokeLinecap="round" />
    if (wide) return <circle key={x} cx={gx} cy="75" r="6.6" fill="none" stroke={led} strokeWidth="3.2" />
    return <rect key={x} x={gx - 5} y="68" width="10" height="14" rx="4" fill={led} />
  }
  const levels = bars[pose.cue] ?? bars.X
  return <>
    <Ground rx={60} />
    <g {...bold}>
      <path d="M92 198h10v20h-10ZM118 198h10v20h-10Z" fill={steel} />
      <path d="M92 205h10M92 211h10M118 205h10M118 211h10" fill="none" strokeWidth="1.4" />
      <rect x="82" y="216" width="26" height="14" rx="6" fill={shellDark} />
      <rect x="112" y="216" width="26" height="14" rx="6" fill={shellDark} />
      <Arm s={[74, 148]} e={[61, 168]} h={[62, 188]} angle={3} bend={-1} w={10} fill={steel} line={line} lw={2.6} hand={claw(62, 192)} />
      <path d="M102 118h16v18h-16Z" fill={steel} />
      <path d="M102 124h16M102 130h16" fill="none" strokeWidth="1.4" />
      <rect x="74" y="134" width="72" height="66" rx="12" fill={shell} />
      <path d="M134 140Q140 142 140 150V188Q140 194 134 196" fill="none" stroke={shellDark} strokeWidth="5" />
      <rect x="88" y="148" width="40" height="30" rx="6" fill={screen} />
      <path d="M92 164h7l3 -8l5 14l4 -9h13" fill="none" stroke={led} strokeWidth="2" />
      <circle cx="92" cy="188" r="3.4" fill={amber} strokeWidth="1.6" />
      <circle cx="103" cy="188" r="3.4" fill="#e86a5c" strokeWidth="1.6" />
      <path d="M113 188h14" fill="none" stroke={shellDark} strokeWidth="4" />
      <circle cx="74" cy="148" r="5" fill={amber} strokeWidth="2" />
      <Arm s={[146, 148]} e={[159, 168]} h={[161, 188]} angle={pose.arm} w={10} fill={steel} line={line} lw={2.6} hand={claw(161, 192)} />
      <circle cx="146" cy="148" r="5" fill={amber} strokeWidth="2" />
      <g transform={`rotate(${pose.tilt} 110 126)`} data-joint="neck">
        <path d="M110 40V22" fill="none" />
        {talking && <circle cx="110" cy="17" r="12" fill={amber} stroke="none" opacity=".3" />}
        <circle cx="110" cy="17" r="6.5" fill={talking ? '#ffd27a' : amber} />
        <rect x="48" y="68" width="12" height="26" rx="4" fill={amber} />
        <rect x="160" y="68" width="12" height="26" rx="4" fill={amber} />
        <rect x="56" y="38" width="108" height="86" rx="20" fill={shell} />
        <path d="M150 46Q158 50 158 62V100Q158 112 150 116" fill="none" stroke={shellDark} strokeWidth="5" />
        <rect x="68" y="52" width="84" height="60" rx="12" fill={screen} />
        <path d="M76 58L100 58L84 106L76 106Z" fill="#ffffff" stroke="none" opacity=".07" />
        <g stroke="none" data-mouth={pose.cue}>
          {[88, 132].map(eye)}
          {smile && !talking
            ? <path d="M96 95Q110 106 124 95" fill="none" stroke={led} strokeWidth="3.2" strokeLinecap="round" />
            : levels.map((v, i) => v > 0 && <rect key={i} x={92 + i * 8} y={97 - v / 2} width="5" height={v} rx="1.6" fill={led} />)}
        </g>
        <circle cx="64" cy="46" r="1.8" fill={line} stroke="none" />
        <circle cx="156" cy="46" r="1.8" fill={line} stroke="none" />
        <circle cx="64" cy="116" r="1.8" fill={line} stroke="none" />
        <circle cx="156" cy="116" r="1.8" fill={line} stroke="none" />
      </g>
    </g>
  </>
}

// ── Whale: one round body standing on its flukes, flippers for arms, a spout.
export function Whale({ pose }: Art) {
  const blue = '#5b93c7', deep = '#3f73a6', belly = '#e3f0f7', water = '#9fd8f0'
  const open = mouthShapes[pose.cue]?.h ?? 0
  const spout = 1 + open / 14
  const a = armAngle(pose.arm)
  return <>
    <Ground rx={64} />
    <g {...bold}>
      <path d="M108 204Q92 236 56 228Q66 208 94 198ZM112 204Q128 236 164 228Q154 208 126 198Z" fill={deep} />
      <g transform={`rotate(${pose.tilt * .6} 110 206)`} data-joint="neck">
        <path d="M56 124Q28 138 32 168Q52 162 66 142Z" fill={deep} />
        <g transform={`translate(110 42) scale(1 ${spout})`} stroke={water} fill="none" strokeWidth="5">
          <path d="M0 0Q-5 -18 -20 -19M0 0Q5 -18 20 -19" />
          <circle cx="-25" cy="-13" r="2.6" fill={water} stroke="none" />
          <circle cx="25" cy="-13" r="2.6" fill={water} stroke="none" />
          <circle cx="0" cy="-22" r="2.2" fill={water} stroke="none" />
        </g>
        <path d="M110 40Q170 40 174 112Q178 172 142 200Q110 215 78 200Q42 172 46 112Q50 40 110 40Z" fill={blue} />
        <path d="M64 134Q110 121 156 134Q162 178 138 198Q110 209 82 198Q58 178 64 134Z" fill={belly} stroke="none" />
        <path d="M88 138Q84 170 94 198M110 134V204M132 138Q136 170 126 198" fill="none" stroke="#bcd6e6" strokeWidth="2" />
        <path d="M110 40Q170 40 174 112Q178 172 142 200Q110 215 78 200Q42 172 46 112Q50 40 110 40Z" fill="none" />
        <ellipse cx="110" cy="45" rx="6" ry="2.4" fill={deep} strokeWidth="1.6" />
        <path d="M62 84Q70 58 94 50" fill="none" stroke="#8fbbe2" strokeWidth="5" opacity=".8" />
        {[[142, 62, 3.2], [154, 78, 2.2], [136, 76, 1.8]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="#8fbbe2" stroke="none" />)}
        <ellipse cx="72" cy="112" rx="8" ry="5" fill="#f29aa0" stroke="none" opacity={blush(pose)} />
        <ellipse cx="148" cy="112" rx="8" ry="5" fill="#f29aa0" stroke="none" opacity={blush(pose)} />
        <Brow x={78} y={86} w={6} pose={pose} color={line} sw={2.2} />
        <Brow x={142} y={86} w={6} pose={pose} color={line} sw={2.2} />
        <Eye x={78} y={99} rx={4.4} ry={5.4} pose={pose} color={line} />
        <Eye x={142} y={99} rx={4.4} ry={5.4} pose={pose} color={line} />
        <Mouth x={110} y={116} k={1.35} pose={pose} line={line} />
        <g transform={`rotate(${a * .9} 162 128)`} data-joint="shoulder">
          <path d="M164 124Q192 138 188 168Q168 162 154 142Z" fill={deep} />
        </g>
      </g>
    </g>
  </>
}
