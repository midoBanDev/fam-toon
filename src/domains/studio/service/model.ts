import { FPS, type Asset, type Line, type Member, type Project, type SceneProps, type Shot, type Studio } from '../types/model'
export * from '../types/model'

// These are the only review notes that become ElevenLabs delivery tags.
export const deliveryTags = {
  '중립': '',
  '궁금하게': 'curious',
  '다정하게': 'warmly',
  '놀라서': 'surprised',
  '생각하듯': 'thoughtful',
  '속삭이듯': 'whispers',
} as const

export function deliveryTag(tone: string, expression: Line['expression']) {
  const note = tone.trim().toLowerCase()
  if (!note) return expression === '미소' ? 'warmly' : expression === '놀람' ? 'surprised' : ''
  return Object.entries(deliveryTags).find(([label, tag]) => note === label || note === tag)?.[1] ?? ''
}

type AudioEdit = Pick<Line, 'member' | 'en' | 'ko' | 'start' | 'end' | 'tone' | 'expression' | 'koOK' | 'enOK'>
export function lineAudioImpact(saved: Line, edited: AudioEdit): 'keep' | 'review' | 'regenerate' {
  if (!saved.audio) return 'keep'
  if (saved.member !== edited.member || saved.en !== edited.en.trim()) return 'regenerate'

  const directionChanged = saved.tone !== edited.tone.trim() || saved.expression !== edited.expression
  if (directionChanged) {
    switch (saved.audioOrigin) {
      case 'ElevenLabs 구성원 목소리':
        if (deliveryTag(saved.tone, saved.expression) !== deliveryTag(edited.tone, edited.expression))
          return 'regenerate'
        break
      case '직접 등록한 영어 음성':
      case 'Windows 연습 음성':
      case 'Windows 예시 음성':
        break
      default:
        // Older files with no known provenance can still be listened to.
        return 'review'
    }
  }
  if (!edited.koOK || !edited.enOK || saved.ko !== edited.ko.trim() ||
      saved.start !== edited.start || saved.end !== edited.end) return 'review'
  return 'keep'
}

// Compare source intervals in the editor's order. Moving a line earlier in
// playback must not turn two disjoint source intervals into an interruption.
export function turnRelation(previous: Line | undefined, line: Line) {
  if (!previous) return 'opening'
  if (line.member === previous.member) return 'continuation'
  if (line.start < previous.end && previous.start < line.end) return 'overlap'
  if (/[?？]\s*$/.test(previous.ko)) return 'reply-to-question'
  return 'speaker-change'
}

function gapFrames(line: Line, next?: Line) {
  let pause = 0.28
  if (next) {
    const relation = turnRelation(line, next)
    const typical = { opening: 0.23, continuation: 0.12, overlap: 0.06,
      'reply-to-question': 0.18, 'speaker-change': 0.23 }[relation]
    const recordedGap = next.start - line.end
    pause = Number.isFinite(recordedGap) ? Math.min(0.75, Math.max(typical, recordedGap)) : typical
  }
  // The audio plays in full. Credit rest already present at its edges so
  // a TTS recording with a long tail does not get a second artificial pause.
  const last = line.cues?.at(-1)
  const first = next?.cues?.[0]
  const tail = last?.value === 'X'
    ? last.end - (line.cues.findLast((c) => c.value !== 'X')?.end ?? 0) : 0
  const lead = next && first?.value === 'X'
    ? next.cues.find((c) => c.value !== 'X')?.start ?? next.cues.at(-1)!.end : 0
  return Math.max(1, Math.round((pause - tail - lead) * FPS))
}

// A saved MP4 predating turn pacing used six extra frames per line. Keep
// its seek points until a project edit invalidates that export.
export function videoTiming(project: Project) {
  return project.video ? project.video.timing ?? 'fixed' : 'turns'
}

export function makeScene(
  project: Project,
  members: Member[],
  base = '',
): SceneProps {
  const assetUrl = (asset: Asset) => base + '/media/' + asset.file
  const actors = project.cast
    .map((id) => members.find((m) => m.id === id)!)
    .filter(Boolean)
    .map((m) => ({
      id: m.id,
      name: m.name,
      variant: m.variant,
      color: m.color,
      faceY: m.faceY,
      design: m.design,
      image: m.head ? assetUrl(m.head) : undefined,
    }))
  let duration = 0
  const timing = videoTiming(project)
  const shots: Shot[] = project.lines
    .filter((l) => l.audio?.seconds && l.audioOK && l.enOK && l.koOK)
    .map((l, index, ready) => {
      const from = duration
      const frames = Math.max(1, Math.ceil(l.audio!.seconds! * FPS))
      duration += frames + (timing === 'fixed' ? 6 : gapFrames(l, ready[index + 1]))
      return {
        id: l.id,
        member: l.member,
        en: l.en,
        ko: l.ko,
        gesture: l.gesture,
        framing: l.framing,
        expression: l.expression,
        cues: l.cues || [],
        src: assetUrl(l.audio!),
        from,
        frames,
      }
    })
  return {
    title: project.title,
    scene: project.scene,
    actors,
    artwork: project.artwork && {
      src: assetUrl(project.artwork.asset), mode: project.artwork.mode,
      frames: project.artwork.asset.seconds && Math.round(project.artwork.asset.seconds * FPS),
    },
    shots,
    duration: Math.max(1, duration),
    caption: 'en',
  }
}
export function canRender(project: Project, state: Studio) {
  return (
    project.lines.length > 0 &&
    project.cast.every((id) =>
      state.members.some((m) => m.id === id && m.active && m.characterApproved),
    ) &&
    project.lines.every(
      (l) => l.member && l.koOK && l.enOK && l.audioOK && l.audio?.seconds,
    )
  )
}
export function blankLine(start = 0, end = 1): Line {
  return {
    id: crypto.randomUUID(),
    member: '',
    label: '',
    start,
    end,
    ko: '',
    en: '',
    tone: '',
    observed: '',
    expression: '중립',
    gesture: '손짓',
    koOK: false,
    enOK: false,
    audioOK: false,
    cues: [],
  }
}
