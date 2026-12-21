import React from 'react'
import { Img } from 'remotion'

const puppets = {
  bear: new URL('./art/bear-puppet.webp', import.meta.url).href,
  penguin: new URL('./art/penguin-puppet.webp', import.meta.url).href,
}

// Each square is a transparent camera render on the same canvas.
// The arm pivots below project the Blender shoulder and elbow into that canvas.
export function StudioPuppet({ animal, name, video, mirror, cue, blink, expression, arm, nod, gaze }: {
  animal: keyof typeof puppets; name: string; video: boolean; mirror: boolean
  cue: string; blink: boolean; expression: string; arm: number; nod: number; gaze: number
}) {
  const Picture = video ? Img : 'img'
  const frame: React.CSSProperties = { position: 'absolute', inset: 0 }
  function layer(index: number) {
    return <div style={{ ...frame, overflow: 'hidden' }}>
      <Picture alt="" draggable={false} src={puppets[animal]} style={{
        position: 'absolute', width: '400%', height: '400%', maxWidth: 'none',
        left: -(index % 4) * 100 + '%', top: -Math.floor(index / 4) * 100 + '%',
      }} />
    </div>
  }
  const eye = blink ? 5 : expression === '놀람' ? 6 : 4
  const mouth = 7 + Math.max(0, 'XABCDEFGH'.indexOf(cue))
  return <svg viewBox="0 0 384 384" width="100%" height="100%" role="img" aria-label={name}>
    <ellipse cx="192" cy="360" rx="69" ry="6" fill="#403729" opacity=".14" />
    <foreignObject x="0" y="0" width="384" height="384">
      <div style={{ ...frame, transform: mirror ? 'scaleX(-1)' : undefined }}>
        {layer(0)}
        <div style={{ ...frame, transformOrigin: '64.1% 54.4%', transform: 'rotate(' + arm + 'deg)' }}>
          {layer(2)}
          <div style={{ ...frame, transformOrigin: '70.9% 62.6%', transform: 'rotate(' + arm * .57 + 'deg)' }}>{layer(3)}</div>
        </div>
        <div style={{ ...frame, transformOrigin: '50% 47.9%', transform: 'rotate(' + nod + 'deg)' }}>
          {layer(1)}
          <div style={{ ...frame, transformOrigin: '50% 29.5%',
            transform: 'translateX(' + (mirror ? -gaze : gaze) * .7 + 'px) scaleY(' + (expression === '미소' ? .78 : 1) + ')' }}>{layer(eye)}</div>
          {layer(mouth)}
        </div>
      </div>
    </foreignObject>
  </svg>
}
