import React from 'react'
import { AbsoluteFill, Audio, Sequence } from 'remotion'
import type { Actor, Shot } from '../../types/model'
import PackingScene, { mouthOpening, type PackingFocus } from './PackingScene'

const rustle = new URL('./scarf-rustle.wav', import.meta.url).href

export function TravelDialogue({ frame, fps, duration, actors, speaker, listener, focusActor, shot,
  cue, reaction, emphasis }: {
  frame: number
  fps: number
  duration: number
  actors: Actor[]
  speaker?: Actor
  listener?: Actor
  focusActor?: Actor
  shot?: Shot
  cue: string
  reaction: number
  emphasis: number
}) {
  // Fit the single packing action into short dialogues. Longer conversations
  // retain the original eight-second action and carry on in the packed room.
  const actionFrames = Math.max(1, Math.min(duration, 8 * fps))
  const time = frame * 8 / actionFrames
  const [bear, penguin] = actors
  const talking = shot && frame < shot.from + shot.frames
  const mouth = talking ? mouthOpening(cue) : 0
  const nod = shot?.gesture === '끄덕임' ? emphasis : 0
  const wave = shot?.gesture === '손짓' ? emphasis : 0
  const framed = focusActor ?? speaker
  let focus: PackingFocus = 'wide'
  if (framed && framed !== bear && framed !== penguin) focus = 'guest'
  else if (focusActor) focus = focusActor === bear ? 'bear' : 'penguin'
  else if (time >= 1.85 && time < 3.55) focus = 'scarf'
  else if (time >= 3.75) focus = speaker === penguin && penguin ? 'penguin' : 'bear'

  return (
    <AbsoluteFill>
      <PackingScene frame={time * fps} fps={fps} focus={focus}
        mouth={speaker === bear ? mouth : 0} penguinMouth={speaker === penguin ? mouth : 0}
        bearExpression={speaker === bear ? shot?.expression : undefined}
        penguinExpression={speaker === penguin ? shot?.expression : undefined}
        bearGesture={speaker === bear ? wave : 0}
        penguinGesture={speaker === penguin ? wave : 0}
        bearReaction={listener === bear ? reaction : speaker === bear ? nod : 0}
        penguinReaction={listener === penguin ? reaction : speaker === penguin ? nod : 0} />
      {[2.03, 3.25].map((contact, index) => {
        const from = Math.round(contact * actionFrames / 8)
        return <Sequence key={contact} from={from} durationInFrames={Math.ceil(0.34 * fps)} layout="none">
          <Audio src={rustle} volume={index === 0 ? 0.42 : 0.12} />
        </Sequence>
      })}
    </AbsoluteFill>
  )
}
