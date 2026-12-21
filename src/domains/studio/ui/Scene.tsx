import React from 'react'
import {
  AbsoluteFill,
  Audio,
  Img,
  Loop,
  OffthreadVideo,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion'
import type { Actor, Cues, SceneProps, Shot } from '../types/model'
import { TravelDialogue } from './travel/TravelDialogue'
import { CharacterArt } from './CharacterArt'
import { StudioPuppet } from './StudioPuppet'
const kitchenImage = new URL('./art/studio-kitchen.webp', import.meta.url).href
const ink = '#383831'
const skin = ['#edbd97', '#bf8a68', '#f4c7a6', '#cf9874']
const hair = ['#4b3b34', '#393632', '#805643', '#665048']

// One eased movement that begins and ends at rest.
function beat(seconds: number, onset: number, length: number) {
  const progress = (seconds - onset) / length
  return progress > 0 && progress < 1 ? Math.sin(Math.PI * progress) ** 2 : 0
}

function gesturePhrases(shot: Shot | undefined, fps: number) {
  if (!shot) return []
  if (!shot.cues.length) return [{ start: 0, end: shot.frames / fps }]
  const phrases: { start: number; end: number }[] = []
  for (const cue of shot.cues) {
    if (cue.value === 'X') continue
    const previous = phrases.at(-1)
    if (previous && cue.start - previous.end < 0.22) previous.end = cue.end
    else phrases.push({ start: cue.start, end: cue.end })
  }
  return phrases
}

export function Puppet({
  actor,
  time = 0,
  talking = false,
  cue = 'X',
  expression = '중립',
  gesture = '손짓',
  mirror = false,
  video = false,
  emphasis = 0.65,
  reaction = 0,
  gaze = 0,
  studioAnimal,
}: {
  actor: Actor
  time?: number
  talking?: boolean
  cue?: string
  expression?: string
  gesture?: string
  mirror?: boolean
  video?: boolean
  emphasis?: number
  reaction?: number
  gaze?: number
  studioAnimal?: 'bear' | 'penguin'
}) {
  const HeadImage = video ? Img : 'img'
  const v = actor.variant % 4,
    face = skin[v],
    breath = Math.sin(time * 1.7 + v),
    nod = 0.65 * breath + reaction * 4.8 +
      (talking && gesture === '끄덕임' ? 5.5 * emphasis : 0)
  const arm = -5 + breath + (talking && gesture === '손짓' ? -35 * emphasis : 0)
  const blink = (time + v * 0.37) % 3.1 > 2.98
  const smile = expression === '미소'
  const browY = (expression === '놀람' ? 77 : smile ? 81 : 83) - 2 * reaction
  const shape = talking ? cue : 'X'
  if (studioAnimal) return <StudioPuppet animal={studioAnimal} name={actor.name} video={video}
    mirror={mirror} cue={shape} blink={blink} expression={expression} arm={arm} nod={nod} gaze={gaze} />
  if (actor.design) return <CharacterArt design={actor.design} name={actor.name} video={video}
    cue={shape} blink={blink} gaze={gaze} tilt={nod} arm={arm} mirror={mirror}
    expression={expression === '놀람' || expression === '미소' ? expression : '중립'} />
  const mouth: Record<string, [number, number]> = {
    A: [8, 1],
    B: [9, 3],
    C: [8, 5],
    D: [7, 9],
    E: [5.5, 4.5],
    F: [3.5, 3.8],
    G: [11, 3],
    H: [8, 6],
    X: [7, 1],
  }
  const [mw, mh] = mouth[shape] || mouth.X
  return (
    <svg
      viewBox="0 0 220 245"
      width="100%"
      height="100%"
      aria-label={actor.name}
      role="img"
    >
      <g
        transform={mirror ? 'translate(220 0) scale(-1 1)' : undefined}
        stroke={ink}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        <ellipse
          cx="110"
          cy="233"
          rx="76"
          ry="7"
          fill="#554b381b"
          stroke="none"
        />
        <path
          d="M66 230 Q68 177 78 155 Q90 146 110 146 Q136 147 151 159 L166 230Z"
          fill={actor.color}
          strokeWidth="2.6"
        />
        <path
          d="M72 160 Q52 179 48 206 Q48 214 58 215 Q67 215 70 205 L85 181"
          fill={actor.color}
          strokeWidth="2.6"
        />
        <path
          d="M92 149 Q109 175 130 150 M87 184 L82 224"
          fill="none"
          stroke="#ffffff80"
          strokeWidth="3"
        />
        <g transform={'rotate(' + arm + ' 145 164)'}>
          <path
            d="M140 157 Q158 148 166 167 L179 187 L188 172 Q196 163 199 171 Q200 181 192 197 Q184 214 172 207 L149 185"
            fill={face}
            strokeWidth="2.6"
          />
          <path
            d="M141 157 Q154 147 164 162 L173 177 L155 190 L143 177"
            fill={actor.color}
            strokeWidth="2.6"
          />
        </g>
        <g transform={'rotate(' + nod + ' 111 143)'}>
          <path
            d="M99 130 L98 150 Q111 166 124 148 L122 130"
            fill={face}
            strokeWidth="2.4"
          />
          {actor.image ? (
            <foreignObject x="43" y="3" width="137" height="145">
              <HeadImage
                src={actor.image}
                alt={actor.name}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
              />
            </foreignObject>
          ) : (
            <>
              {v % 2 === 0 && (
                <path
                  d="M54 86 Q40 16 105 14 Q167 5 169 85 L176 142 Q160 161 144 141 L78 145 L51 145Z"
                  fill={hair[v]}
                  strokeWidth="3"
                />
              )}
              <ellipse cx="59" cy="97" rx="10" ry="13" fill={face} />
              <ellipse cx="158" cy="96" rx="10" ry="13" fill={face} />
              <path
                d="M60 79 Q58 28 109 28 Q162 27 160 87 Q160 132 119 145 Q83 150 64 118Z"
                fill={face}
                strokeWidth="2.5"
              />
              {v % 2 === 0 ? (
                <path
                  d="M56 88 Q40 33 83 19 Q144 -1 163 55 L164 86 Q148 72 140 52 Q133 68 121 70 L124 53 Q100 76 81 70 L83 57 Q65 75 56 88Z"
                  fill={hair[v]}
                  strokeWidth="2.8"
                />
              ) : (
                <path
                  d="M57 90 Q43 64 51 47 Q43 31 71 29 Q65 12 95 17 Q117 1 132 19 Q166 8 164 42 Q181 46 161 85 L148 64 Q120 68 102 49 Q88 70 66 70Z"
                  fill={hair[v]}
                  strokeWidth="2.8"
                />
              )}
            </>
          )}
          <g transform={'translate(0 ' + actor.faceY + ')'}>
            {[88, 133].map((x) => (
              <g key={x}>
                <path
                  d={
                    'M' +
                    (x - 7) +
                    ' ' +
                    browY +
                    (smile ? ' q7 -5 14 0' : ' q7 -4 14 -1')
                  }
                  fill="none"
                  strokeWidth="2.8"
                />
                <ellipse
                  cx={x + 2 + gaze * (mirror ? -1 : 1)}
                  cy="96"
                  rx={expression === '놀람' ? 4.7 : 3.7}
                  ry={blink ? 1 : expression === '놀람' ? 7 : smile ? 3.8 : 5.3}
                  fill={ink}
                  stroke="none"
                />
              </g>
            ))}
            <path
              d="M113 98 l-3 10 4 1"
              fill="none"
              stroke="#995f47"
              strokeWidth="1.6"
            />
            {mh === 1 ? (
              <path
                d={
                  smile
                    ? 'M101 120 q10 9 22 -2'
                    : shape === 'A' ? 'M102 120 q9 1 18 0' : 'M103 120 q8 3 16 -1'
                }
                fill="none"
                strokeWidth="2.7"
              />
            ) : (
              <g transform="translate(111 122)">
                <path
                  d={`M${-mw} ${smile ? -2 : 0} Q0 ${-2 * mh} ${mw} ${smile ? -2 : 0} Q0 ${2 * mh} ${-mw} ${smile ? -2 : 0}Z`}
                  fill="#733f41"
                  strokeWidth="1.5"
                />
                {(shape === 'B' || shape === 'G') && (
                  <path d={`M${1 - mw} -1 Q0 -4 ${mw - 1} -1 Q0 1 ${1 - mw} -1Z`} fill="#fff6e9" stroke="none" />
                )}
                {shape === 'H' && <path d="M-4 1 q2 -6 5 -4 q2 2 2 5Z" fill="#e99788" stroke="none" />}
              </g>
            )}
          </g>
        </g>
      </g>
    </svg>
  )
}
export function Room({ scene = '거실', video = false }: { scene?: string; video?: boolean }) {
  if (scene === '주방' || scene === '3D 인형 주방') {
    const Picture = video ? Img : 'img'
    return <Picture src={kitchenImage} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
  }
  return (
    <svg
      viewBox="0 0 960 540"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect
        width="960"
        height="540"
        fill={scene === '공원' ? '#dfebdc' : '#efe1c7'}
      />
      {scene === '공원' ? (
        <>
          <circle cx="735" cy="105" r="55" fill="#f5d57f" />
          <path
            d="M0 240 Q140 138 306 223 T680 214 T980 203 V540 H0Z"
            fill="#b3c7a1"
          />
          <path d="M0 323 Q302 210 560 314 T960 297 V540 H0Z" fill="#8eac8c" />
          {[80, 860].map((x) => (
            <g key={x}>
              <rect x={x - 8} y="148" width="18" height="166" fill="#8b775b" />
              <ellipse cx={x} cy="142" rx="68" ry="85" fill="#688b71" />
            </g>
          ))}
        </>
      ) : (
        <>
          <rect y="345" width="960" height="195" fill="#cdaf8f" />
          <rect y="336" width="960" height="12" fill="#dac4aa" />
          <rect
            x="524"
            y="32"
            width="246"
            height="199"
            rx="100"
            fill="#d5c2a6"
          />
          <rect
            x="533"
            y="40"
            width="228"
            height="184"
            rx="90"
            fill="#a9c7c2"
          />
          <circle cx="691" cy="93" r="29" fill="#f6de94" />
          <path
            d="M548 168 Q597 113 650 163 T750 155 V195 Q720 226 657 224 L603 220 Q558 214 548 185Z"
            fill="#83a695"
          />
          <path
            d="M647 39 V226 M534 139 H758"
            stroke="#f5ead7"
            strokeWidth="8"
          />
          <path
            d="M50 195 H283 M80 194 V208 M253 194 V208"
            stroke="#9d795f"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <g transform="translate(84 130)">
            <rect width="18" height="62" fill="#849e92" />
            <rect x="19" y="16" width="13" height="46" fill="#cc9072" />
            <path d="M38 15 l12 -4 17 49 -12 4Z" fill="#d4ad65" />
          </g>
          <path
            d="M186 173 Q188 196 212 193 Q228 188 231 172Z"
            fill="#ae836f"
          />
          <path
            d="M206 174 Q188 128 172 135 Q168 153 206 164 Q199 135 215 115 Q227 137 211 161 Q235 133 247 144 Q244 165 210 173"
            fill="#6a8a73"
          />
          <rect x="31" y="271" width="242" height="87" rx="27" fill="#bd8473" />
          <rect x="49" y="282" width="76" height="57" rx="13" fill="#d7b286" />
          <rect x="129" y="283" width="85" height="53" rx="14" fill="#a2ad96" />
        </>
      )}
    </svg>
  )
}
export function Scene({ scene, actors, shots, caption, artwork, duration }: SceneProps) {
  const frame = useCurrentFrame(),
    { fps } = useVideoConfig()
  const index = shots.findLastIndex((s) => s.from <= frame)
  const shot = shots[index]
  const talk = !!shot && frame < shot.from + shot.frames
  const seconds = shot ? (frame - shot.from) / fps : 0
  const cue =
    shot?.cues.find((c) => seconds >= c.start && seconds < c.end)?.value || 'X'
  const speaker = actors.find((a) => a.id === shot?.member) || actors[0]
  const partner = [shots[index + 1]?.member, shots[index - 1]?.member]
    .find((id) => id && id !== speaker?.id)
  const listener = actors.find((a) => a.id === partner) ||
    actors.find((a) => a.id !== speaker?.id)
  // Keep the cast order so that a reverse turn does not swap screen positions.
  const ensemble = actors.length <= 3 ? actors : actors.filter((a) => a === speaker || a === listener)
  const focusActor = shot?.framing === '말하는 사람' ? speaker :
    shot?.framing === '듣는 사람' ? listener ?? speaker : undefined
  const travel = scene === '여행 짐싸기'
  const subject = focusActor ?? speaker
  const guest = travel && subject && actors.indexOf(subject) >= 2 ? subject : undefined
  const portrait = focusActor ?? guest
  const visible = portrait ? [portrait] : ensemble
  const speakerPosition = ensemble.findIndex((a) => a === speaker)
  const listenerPosition = ensemble.findIndex((a) => a === listener)
  const phrases = React.useMemo(() => gesturePhrases(shot, fps), [shot, fps])
  const phrase = phrases.find((p) => seconds >= p.start && seconds < p.end)
  const emphasis = phrase ? beat(seconds, phrase.start, Math.min(1, phrase.end - phrase.start)) : 0
  const ending = phrases.at(-1)
  const reactionLength = ending ? Math.min(0.52, ending.end - ending.start) : 0
  const reaction = ending ? beat(seconds, ending.end - reactionLength, reactionLength) : 0
  return (
    <AbsoluteFill
      style={{
        background: '#efe1c7',
        fontFamily: 'Malgun Gothic, Segoe UI, sans-serif',
        lineHeight: 'normal',
        fontSynthesis: 'none',
        color: ink,
      }}
    >
      <AbsoluteFill>
        {travel ? (
          <TravelDialogue {...{ frame, fps, duration, actors, speaker, listener, focusActor, shot, cue, reaction, emphasis }} />
        ) : artwork?.frames ? (
          <Loop durationInFrames={artwork.frames}>
            <OffthreadVideo muted src={artwork.src} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
          </Loop>
        ) : artwork ? (
          <Img src={artwork.src} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        ) : <Room scene={scene} video />}
      </AbsoluteFill>
      <div
        style={{
          position: 'absolute',
          inset: portrait ? '15px 55px -50px' : '56px 55px 78px',
          transform: scene === '3D 인형 주방' && !artwork && !portrait ? 'translateY(36px)' : undefined,
          display: 'flex',
          alignItems: 'end',
          justifyContent: 'space-evenly',
        }}
      >
        {(travel ? !!guest : artwork?.mode !== 'full') && visible.map((actor) => (
          <div
            key={actor.id}
            style={{
              width: portrait ? '65%' : visible.length === 3 ? '31%' : '42%',
              height: '100%',
            }}
          >
            <Puppet
              video
              actor={actor}
              studioAnimal={scene === '3D 인형 주방' ? (['bear', 'penguin'] as const)[actors.indexOf(actor)] : undefined}
              time={frame / fps}
              talking={talk && actor.id === shot?.member}
              cue={cue}
              expression={actor.id === shot?.member ? shot.expression : '중립'}
              gesture={actor.id === shot?.member ? shot.gesture : '차분하게'}
              emphasis={emphasis}
              reaction={actor === listener ? reaction : 0}
              gaze={ensemble.length === 1 ? 0 :
                2.5 * Math.sign((actor === speaker ? listenerPosition : speakerPosition) - ensemble.indexOf(actor))}
              mirror={ensemble.indexOf(actor) > (ensemble.length - 1) / 2}
            />
          </div>
        ))}
      </div>
      {shots.map((s: Shot) => (
        <Sequence
          key={s.id}
          from={s.from}
          durationInFrames={s.frames}
          layout="none"
        >
          <Audio src={s.src} />
        </Sequence>
      ))}
      {talk && caption !== 'off' && shot && (
        <div
          style={{
            position: 'absolute',
            bottom: 14,
            left: 30,
            right: 30,
            display: 'grid',
            justifyItems: 'center',
          }}
        >
          <div
            style={{
              maxWidth: '100%',
              boxSizing: 'border-box',
              background: '#fff9eef5',
              borderRadius: 15,
              padding: '8px 22px 13px',
              textAlign: 'center',
              boxShadow: '0 3px 0 #40383022',
            }}
          >
            <div
              style={{
                fontSize: 14,
                color: '#48685c',
                fontWeight: 700,
                marginBottom: 3,
              }}
            >
              {actors.find((a) => a.id === shot.member)?.name}
            </div>
            <div
              style={{
                fontWeight: 650,
                fontSize: 27,
                lineHeight: 1.25,
                overflowWrap: 'anywhere',
              }}
            >
              {subtitle(shot[caption], seconds, shot.frames / fps, shot.cues)}
            </div>
          </div>
        </div>
      )}
    </AbsoluteFill>
  )
}
// Page long captions at word boundaries so the entire approved line remains visible over its duration.
export function subtitle(text: string, time: number, duration: number, cues: Cues = []) {
  const pages: string[] = []
  for (const token of text.match(/\S{1,54}/gu) || []) {
    const last = pages.length - 1
    if (last < 0 || pages[last].length + token.length >= 55) pages.push(token)
    else pages[last] += ' ' + token
  }
  if (pages.length <= 1) return pages[0] || ''
  // Approximate page timing from speech activity. A long breath in the
  // finished audio should not advance through the learner's subtitles.
  let voiced = 0
  let elapsed = 0
  for (const cue of cues) {
    if (cue.value === 'X') continue
    voiced += cue.end - cue.start
    elapsed += Math.max(0, Math.min(time, cue.end) - cue.start)
  }
  const progress = voiced > 0 ? elapsed / voiced : time / Math.max(duration, 0.001)
  let position = progress * pages.reduce((length, page) => length + page.length, 0)
  for (const page of pages) {
    if (position < page.length) return page
    position -= page.length
  }
  return pages[pages.length - 1]
}
