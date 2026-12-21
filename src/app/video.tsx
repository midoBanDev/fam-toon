import React from 'react'
import { Composition, registerRoot } from 'remotion'
import { Scene } from '../domains/studio/ui/Scene'
import { FPS, type SceneProps } from '../domains/studio/service/model'
const empty: SceneProps = {
  title: '',
  scene: '거실',
  actors: [],
  shots: [],
  caption: 'en',
  duration: 1,
}
const Video = () => (
  <Composition
    id="Dialogue"
    component={Scene}
    fps={FPS}
    width={960}
    height={540}
    durationInFrames={1}
    defaultProps={empty}
    calculateMetadata={({ props }) => ({ durationInFrames: props.duration })}
  />
)
registerRoot(Video)
