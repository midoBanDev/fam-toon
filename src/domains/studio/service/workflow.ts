import { randomUUID } from 'node:crypto'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import {
  backdrops,
  blankLine,
  colors,
  expressions,
  gestures,
  framingOptions,
  lineAudioImpact,
  type Member,
  type Project,
  type Studio,
  type Line,
  type Consent,
  type Receipt,
} from './model'
import { Library, requireThat, str, InputError } from '../repo/storage'
import {
  ff,
  importFromPath,
  importMedia,
  prepareLine,
  sampleFromLine,
  scratch,
  segment,
  windowsSpeech,
} from './media'
import { characterPresets, characterStyles, type CharacterDesign } from '../types/characters'
import { studyPhoto } from './photoStudy'
import * as service from './services'

export type Command = { kind: string; rev: number; [key: string]: any }
const emptyConsent = (): Consent => ({
  scribe: false,
  voice: false,
  analysis: false,
  image: false,
})
function member(state: Studio, name: string): Member {
  const n = state.members.length
  return {
    id: randomUUID(),
    name,
    adult: true,
    active: true,
    consent: emptyConsent(),
    consentAt: new Date().toISOString(),
    variant: n % 4,
    color: colors[n % colors.length],
    characterApproved: false,
    faceY: 0,
    voiceApproved: false,
  }
}
function project(title: string, cast: string[]): Project {
  return {
    id: randomUUID(),
    title,
    context: '',
    cast,
    scene: '거실',
    locale: '',
    level: '',
    lines: [],
    demo: false,
  }
}
function clearAudio(l: Line) {
  delete l.audio
  delete l.audioOrigin
  delete l.lips
  l.audioOK = false
  l.cues = []
}

function editLine(p: Project, line: Line, edit: Partial<Pick<Line,
  'member' | 'en' | 'ko' | 'start' | 'end' | 'tone' | 'expression' | 'gesture' | 'framing' | 'koOK' | 'enOK'
>>) {
  const next = { ...line, ...edit }
  const impact = lineAudioImpact(line, next)
  const sourceChanged = line.member !== next.member || line.ko !== next.ko ||
    line.start !== next.start || line.end !== next.end
  if (sourceChanged || line.en !== next.en || line.expression !== next.expression ||
      line.gesture !== next.gesture || (line.framing ?? '자동') !== (next.framing ?? '자동') ||
      line.koOK !== next.koOK || line.enOK !== next.enOK ||
      impact !== 'keep') delete p.video
  if (sourceChanged) line.observed = ''
  if (impact === 'regenerate') clearAudio(line)
  if (impact === 'review') line.audioOK = false
  Object.assign(line, edit)
}
function choose<T extends string>(v: unknown, options: readonly T[]): T {
  requireThat(options.includes(v as T), '목록에서 선택해 주세요.')
  return v as T
}
function setConsent(m: Member, input: unknown) {
  requireThat(
    !!input && typeof input === 'object',
    '서비스 동의 범위를 확인해 주세요.',
  )
  for (const key of Object.keys(m.consent) as (keyof Consent)[])
    m.consent[key] = Reflect.get(input, key) === true
  m.consentAt = new Date().toISOString()
}
function getRange(p: Project, start: unknown, end: unknown) {
  const max = p.original?.seconds ?? Math.max(1, ...p.lines.map((l) => l.end))
  requireThat(
    typeof start === 'number' &&
      typeof end === 'number' &&
      Number.isFinite(start) &&
      Number.isFinite(end) &&
      start >= 0 &&
      start < end &&
      end <= max + 0.015,
    '원음의 시작·끝 시간을 확인해 주세요.',
  )
  return { start, end }
}
async function demo(lib: Library, s: Studio) {
  const a = member(s, '민')
  s.members.push(a)
  const b = member(s, '준')
  s.members.push(b)
  a.variant = 0
  a.color = colors[0]
  b.variant = 1
  b.color = colors[1]
  a.characterApproved = b.characterApproved = true
  const p = project('열쇠를 찾는 아침', [a.id, b.id])
  p.context = '외출 전에 거실에서 열쇠를 찾는 두 사람'
  p.demo = true
  p.locale = '미국 영어'
  p.level = '초급'
  const pairs = [
    ['내 열쇠 봤어?', 'Have you seen my keys?'],
    ['탁자 위에 있어.', 'They’re on the table.'],
  ]
  await scratch(async (dir) => {
    const originalClips = []
    let start = 0
    for (const [i, [ko, en]] of pairs.entries()) {
      const original = await windowsSpeech(lib, ko, 'ko')
      const enAudio = await windowsSpeech(lib, en)
      const source = await importFromPath(lib, lib.path(original), 'audio')
      originalClips.push(lib.path(source))
      const l = blankLine(start, start + source.seconds!)
      start = l.end
      Object.assign(
        l,
        {
          ko,
          en,
          member: p.cast[i],
          koOK: true,
          enOK: true,
          audioOK: true,
          audioOrigin: 'Windows 예시 음성',
          tone: i ? '다정하게' : '궁금하게',
          expression: i ? '미소' : '놀람',
          gesture: i ? '손짓' : '끄덕임',
        },
        await prepareLine(lib, enAudio, en, 'generated'),
      )
      p.lines.push(l)
    }
    const path = join(dir, 'original.wav')
    await ff([
      '-i',
      originalClips[0],
      '-i',
      originalClips[1],
      '-filter_complex',
      '[0:a][1:a]concat=n=2:v=0:a=1[a]',
      '-map',
      '[a]',
      path,
    ])
    p.original = await importFromPath(lib, path, 'audio')
  })
  s.projects.push(p)
}
export async function perform(lib: Library, s: Studio, c: Command) {
  const p = s.projects.find((p) => p.id === c.project)
  const m = s.members.find((m) => m.id === c.member)
  const l = p?.lines.find((l) => l.id === c.line)
  const cast = p?.cast.map((id) => s.members.find((x) => x.id === id)!) || []
  const editable = () =>
    requireThat(
      p && cast.every((x) => x?.active),
      '구성원 동의가 유효한 대화를 선택해 주세요.',
      403,
    )
  const invalidateMember = (id: string) => {
    for (const x of s.projects) if (x.cast.includes(id)) delete x.video
  }
  let receipt: Receipt | undefined
  const authorize = (
    members: Member[],
    scope: keyof Consent,
    provider: 'ElevenLabs' | 'OpenAI' | 'Ideogram',
    units: string,
    owner: string,
  ) => {
    receipt = service.gate(
      lib,
      s,
      members,
      scope,
      provider,
      c.approved,
      c.kind,
      units,
      owner,
    )
    return receipt
  }
  try {
    switch (c.kind) {
      case 'demo':
        await demo(lib, s)
        break
      case 'member-new': {
        requireThat(
          c.adult === true && c.local === true,
          '본인의 성인 여부와 로컬 자료 이용 동의를 확인해 주세요.',
        )
        const n = member(s, str(c.name, 40, true))
        setConsent(n, c.consent)
        s.members.push(n)
        break
      }
      case 'consent': {
        requireThat(m && c.local === true, '구성원의 동의를 확인해 주세요.')
        m.active = true
        setConsent(m, c.consent)
        break
      }
      case 'withdraw': {
        requireThat(m, '구성원을 찾을 수 없습니다.')
        m.active = false
        m.consent = emptyConsent()
        m.consentAt = new Date().toISOString()
        invalidateMember(m.id)
        break
      }
      case 'delete-member': {
        requireThat(
          m && c.confirm === true,
          '관련 대화도 함께 삭제할지 확인해 주세요.',
        )
        requireThat(
          !m.voiceId || c.keepRemote === true,
          '외부 목소리를 먼저 삭제하거나 외부 보관을 확인해 주세요.',
        )
        s.projects = s.projects.filter((p) => !p.cast.includes(m.id))
        s.members = s.members.filter((x) => x !== m)
        break
      }
      case 'delete-project':
        requireThat(p && c.confirm === true, '삭제할 대화를 확인해 주세요.')
        s.projects = s.projects.filter((x) => x !== p)
        break
      case 'delete-original':
        requireThat(p && c.confirm === true, '원음 삭제를 확인해 주세요.')
        delete p.original
        break
      case 'delete-generated':
        requireThat(
          p && c.confirm === true,
          '더빙과 영상 삭제를 확인해 주세요.',
        )
        p.lines.forEach(clearAudio)
        delete p.video
        break
      case 'remove-asset': {
        requireThat(m, '구성원을 선택해 주세요.')
        const key = choose(c.slot, [
          'photo',
          'sample',
          'candidate',
          'head',
        ] as const)
        delete m[key]
        if (key === 'photo') delete m.photoStudy
        if (key === 'head' && !m.design) {
          m.characterApproved = false
          invalidateMember(m.id)
        }
        break
      }
      case 'remote-delete': {
        requireThat(
          m?.voiceId && c.confirm === true,
          '서비스에서 삭제할 목소리를 확인해 주세요.',
        )
        await service.deleteVoice(m)
        delete m.voiceId
        delete m.audition
        m.voiceApproved = false
        m.verifyVoice = false
        break
      }
      case 'remote-record-delete': {
        const record = s.receipts.find((x) => x.id === c.receipt)
        requireThat(
          record && c.confirm === true,
          '서비스 기록 삭제를 확인해 주세요.',
        )
        await service.deleteRemoteRecord(record)
        break
      }
      case 'asset': {
        requireThat(m?.active, '구성원의 유효한 동의가 필요합니다.')
        const key = choose(c.slot, ['photo', 'sample', 'candidate'] as const)
        m[key] = await importMedia(
          lib,
          c.upload,
          key === 'sample' ? 'audio' : 'image',
        )
        if (key === 'photo') delete m.photoStudy
        break
      }
      case 'photo-study': {
        requireThat(m?.active && m.photo, '동의한 구성원의 참조 사진을 등록해 주세요.')
        requireThat(c.photoFile === m.photo.file, '사진이 바뀌었습니다. 현재 사진으로 다시 만들어 주세요.', 409)
        m.photoStudy = await studyPhoto(lib.path(m.photo), c.focus)
        break
      }
      case 'character-use': {
        requireThat(m?.active, '구성원의 유효한 로컬 동의가 필요합니다.', 403)
        let design: CharacterDesign
        if (c.source === 'preset') {
          design = {kind: 'preset', preset: choose(c.preset, characterPresets)}
        } else {
          requireThat(c.source === 'photo' && m.photo && m.photoStudy, '현재 사진의 캐릭터 후보를 먼저 만들어 주세요.')
          requireThat(c.photoFile === m.photo.file, '사진이 바뀌었습니다. 현재 후보를 확인해 주세요.', 409)
          const t = c.traits === undefined ? m.photoStudy.traits : c.traits
          requireThat(t && [t.skin, t.hair, t.shirt].every(color =>
            typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)), '올바른 얼굴·머리·옷 색을 선택해 주세요.')
          design = {kind: 'photo', style: choose(c.style, characterStyles), traits: {
            skin: t.skin.toLowerCase(), hair: t.hair.toLowerCase(), shirt: t.shirt.toLowerCase(),
            hairShape: choose(t.hairShape, ['short', 'bob', 'long', 'cropped'] as const),
            faceShape: choose(t.faceShape, ['round', 'oval', 'angular'] as const),
          }}
        }
        if (!m.characterApproved || JSON.stringify(m.design) !== JSON.stringify(design)) invalidateMember(m.id)
        m.design = design
        m.characterApproved = true
        break
      }
      case 'cast-look': {
        requireThat(
          m?.active && c.approved === true,
          '사용할 캐릭터를 검수해 주세요.',
        )
        requireThat(
          Number.isFinite(c.faceY) && Math.abs(c.faceY) <= 25,
          '얼굴 위치의 범위를 확인해 주세요.',
        )
        const style = choose(c.style, [
          'builtin',
          'candidate',
          'head',
          'current',
        ] as const)
        if (style === 'candidate') {
          requireThat(m.candidate, '먼저 머리 그림을 준비해 주세요.')
          m.head = m.candidate
        }
        if (style === 'head') requireThat(m.head, '저장된 머리 그림을 확인해 주세요.')
        if (style !== 'current') delete m.design
        if (style === 'builtin') delete m.head
        m.faceY = c.faceY
        m.color = choose(c.color, colors)
        m.characterApproved = true
        invalidateMember(m.id)
        break
      }
      case 'character': {
        requireThat(m?.photo, '구성원의 사진을 먼저 등록해 주세요.')
        m.candidate = await service.character(
          lib,
          m,
          authorize([m], 'image', 'Ideogram', '사진 1장 · 이미지 1회', m.id),
        )
        break
      }
      case 'clone': {
        requireThat(
          m?.sample && !m.voiceId && c.clean === true,
          '다른 사람이 섞이지 않은 본인의 샘플과 새 목소리 등록 여부를 확인해 주세요.',
        )
        Object.assign(
          m,
          await service.clone(
            lib,
            m,
            authorize(
              [m],
              'voice',
              'ElevenLabs',
              m.sample.seconds!.toFixed(1) + '초 · 목소리 1개',
              m.id,
            ),
          ),
        )
        break
      }
      case 'voice-link': {
        requireThat(
          m?.active && !m.voiceId && c.own === true,
          '본인 확인을 마친 구성원 목소리를 연결해 주세요.',
        )
        requireThat(
          typeof c.voiceId === 'string' && /^[\w-]{1,120}$/.test(c.voiceId),
          '목소리 식별자를 확인해 주세요.',
        )
        m.voiceId = c.voiceId
        m.voiceApproved = false
        break
      }
      case 'audition': {
        requireThat(
          m?.voiceId && (!m.verifyVoice || c.verified === true),
          '서비스에서 본인 확인을 마친 뒤 시험 음성을 생성해 주세요.',
        )
        const text = 'Good morning. Are you ready to go?'
        m.audition = await service.speak(
          lib,
          m,
          text,
          authorize(
            [m],
            'voice',
            'ElevenLabs',
            text.length + '자 · 시험 문장',
            m.id,
          ),
        )
        m.verifyVoice = false
        m.voiceApproved = false
        break
      }
      case 'voice-approve':
        requireThat(
          m?.active && m.audition && !m.verifyVoice && c.approved === true,
          '시험 음성을 듣고 본인 목소리를 확인해 주세요.',
        )
        m.voiceApproved = true
        break
      case 'project-new': {
        requireThat(
          c.adult === true &&
            Array.isArray(c.cast) &&
            c.cast.length > 0 &&
            new Set(c.cast).size === c.cast.length &&
            c.cast.every((id: unknown) =>
              s.members.some((m) => m.id === id && m.active),
            ),
          '성인만 참여하고 모두 동의한 녹음을 선택해 주세요.',
        )
        const n = project(str(c.title, 80, true), c.cast)
        n.context = str(c.context, 800)
        n.original = await importMedia(lib, c.upload, 'audio')
        s.projects.push(n)
        break
      }
      case 'artwork-set': {
        editable()
        const mode = choose(c.mode, ['background', 'full'] as const)
        const media = choose(c.media, ['video', 'image'] as const)
        const asset = await importMedia(lib, c.upload, media)
        p!.artwork = { asset, mode }
        delete p!.video
        break
      }
      case 'artwork-remove': {
        requireThat(p?.artwork && c.confirm === true, '가져온 장면을 삭제할지 확인해 주세요.')
        delete p.artwork
        delete p.video
        break
      }
      case 'settings': {
        editable()
        const context = str(c.context, 800), scene = choose(c.scene, backdrops)
        const locale = str(c.locale, 60), level = str(c.level, 60)
        if (p!.context !== context || p!.scene !== scene || p!.locale !== locale || p!.level !== level) {
          Object.assign(p!, {context, scene, locale, level})
          delete p!.video
        }
        break
      }
      case 'scribe': {
        editable()
        requireThat(
          p!.original && (!p!.lines.length || c.replace === true),
          '원음과 기존 대사 교체 범위를 확인해 주세요.',
        )
        p!.lines = await service.transcribe(
          lib,
          p!,
          authorize(
            cast,
            'scribe',
            'ElevenLabs',
            p!.original.seconds!.toFixed(1) + '초',
            p!.id,
          ),
        )
        delete p!.video
        break
      }
      case 'line-new': {
        editable()
        const { start, end } = getRange(p!, c.start, c.end)
        p!.lines.push(blankLine(start, end))
        delete p!.video
        break
      }
      case 'line-save': {
        editable()
        requireThat(l, '대사를 선택해 주세요.')
        const range = getRange(p!, c.start, c.end)
        requireThat(
          c.member === '' || p!.cast.includes(c.member),
          '참여자 목록에서 화자를 선택해 주세요.',
        )
        const ko = str(c.ko, 1200),
          en = str(c.en, 1200),
          tone = str(c.tone, 400)
        const expression = choose(c.expression, expressions),
          gesture = choose(c.gesture, gestures)
        const koOK = c.koOK === true,
          enOK = c.enOK === true
        requireThat(
          !koOK || (ko && c.member),
          '화자와 한국어 대사를 확인해 주세요.',
        )
        requireThat(
          !enOK || (koOK && en),
          '한국어와 영어 대사를 모두 확인해 주세요.',
        )
        editLine(p!, l, {
          ...range,
          member: c.member,
          ko,
          en,
          koOK,
          enOK,
          tone,
          expression,
          gesture,
          framing: c.framing === undefined ? l.framing : choose(c.framing, framingOptions),
        })
        break
      }
      case 'line-remove':
        editable()
        requireThat(l && c.confirm === true, '삭제할 대사를 확인해 주세요.')
        p!.lines = p!.lines.filter((x) => x !== l)
        delete p!.video
        break
      case 'line-split': {
        editable()
        requireThat(
          l && typeof c.at === 'number' && c.at > l.start && c.at < l.end,
          '나눌 시간을 원음 구간 안에서 정해 주세요.',
        )
        const other = blankLine(c.at, l.end)
        other.member = l.member
        other.label = l.label
        l.end = c.at
        l.koOK = l.enOK = false
        l.observed = ''
        clearAudio(l)
        p!.lines.splice(p!.lines.indexOf(l) + 1, 0, other)
        delete p!.video
        break
      }
      case 'line-merge': {
        editable()
        requireThat(l, '대사를 선택해 주세요.')
        const i = p!.lines.indexOf(l),
          next = p!.lines[i + 1]
        requireThat(
          next &&
            l.member === next.member &&
            (l.member || l.label === next.label),
          '같은 화자의 다음 대사와 합칠 수 있습니다.',
        )
        l.start = Math.min(l.start, next.start)
        l.end = Math.max(l.end, next.end)
        l.ko = str((l.ko + ' ' + next.ko).trim(), 1200)
        l.en = str((l.en + ' ' + next.en).trim(), 1200)
        l.koOK = l.enOK = false
        l.observed = ''
        clearAudio(l)
        p!.lines.splice(i + 1, 1)
        delete p!.video
        break
      }
      case 'move': {
        editable()
        requireThat(
          l && (c.by === 1 || c.by === -1),
          '이동할 대사를 선택해 주세요.',
        )
        const from = p!.lines.indexOf(l),
          to = from + c.by
        requireThat(
          to >= 0 && to < p!.lines.length,
          '이동할 수 없는 위치입니다.',
        )
        p!.lines.splice(from, 1)
        p!.lines.splice(to, 0, l)
        delete p!.video
        break
      }
      case 'sample-clip': {
        editable()
        requireThat(
          m &&
            l &&
            p!.original &&
            l.member === m.id &&
            l.koOK &&
            c.clean === true,
          '원음을 듣고 화자 한 명의 깨끗한 구간을 확인해 주세요.',
        )
        requireThat(
          !p!.lines.some((x) => x !== l && x.start < l.end && l.start < x.end),
          '겹친 발화는 샘플로 쓸 수 없습니다.',
        )
        m.sample = await sampleFromLine(lib, p!.original, l.start, l.end)
        break
      }
      case 'tone':
      case 'meters': {
        editable()
        requireThat(l && p!.original, '분석할 원음 구간이 필요합니다.')
        if (c.kind === 'tone')
          l.observed = await service.analyzeTone(
            lib,
            p!,
            l,
            authorize(
              cast,
              'analysis',
              'OpenAI',
              (l.end - l.start).toFixed(1) + '초 · 대본 1줄',
              p!.id,
            ),
          )
        else
          l.observed = await scratch(async (dir) => {
            const path = join(dir, 'clip.wav')
            await segment(lib, p!.original!, l.start, l.end, path)
            const raw = await readFile(path)
            const offset = raw.indexOf('data')
            requireThat(offset >= 0, '음량을 읽을 수 없습니다.')
            let sum = 0,
              peak = 0,
              n = 0
            for (let i = offset + 8; i + 1 < raw.length; i += 2) {
              const v = raw.readInt16LE(i) / 32768
              sum += v * v
              peak = Math.max(peak, Math.abs(v))
              n++
            }
            const db = (v: number) =>
              Math.max(-96, 20 * Math.log10(v || 0.00001)).toFixed(1)
            return (
              '로컬 측정 · 평균 ' +
              db(Math.sqrt(sum / n)) +
              ' dBFS, 최대 ' +
              db(peak) +
              ' dBFS, 초당 대본 ' +
              (l.ko.replace(/\s/g, '').length / (l.end - l.start)).toFixed(1) +
              '자. 말투는 원음을 듣고 확인해 주세요.'
            )
          })
        break
      }
      case 'translate': {
        editable()
        requireThat(
          p!.locale &&
            p!.level &&
            p!.lines.length &&
            p!.lines.every((l) => l.koOK && l.member),
          '영어권·난이도와 모든 한국어 대사를 먼저 확정해 주세요.',
        )
        requireThat(
          !p!.lines.some((l) => l.en) || c.replace === true,
          '기존 영어 대본의 교체를 확인해 주세요.',
        )
        const rows = await service.translate(
          p!,
          cast,
          authorize(
            cast,
            'analysis',
            'OpenAI',
            p!.lines.length + '개 대사 · 상황·화자·말투',
            p!.id,
          ),
        )
        rows.forEach(({ delivery, ...row }, i) => {
          const l = p!.lines[i]
          const enOK = l.en === row.en && l.enOK
          const tone = !l.tone && !enOK && (!l.audio || l.en !== row.en) ? delivery : l.tone
          editLine(p!, l, { ...row, enOK, tone })
        })
        break
      }
      case 'local-speech':
      case 'import-english':
      case 'dub': {
        editable()
        requireThat(
          l?.koOK && l.enOK,
          '화자와 한국어·영어 대사를 먼저 확정해 주세요.',
        )
        const speaker = cast.find((x) => x.id === l.member)!
        let input
        if (c.kind === 'dub') {
          requireThat(
            speaker.voiceId && speaker.voiceApproved,
            '시험 음성을 듣고 구성원 목소리를 승인해 주세요.',
          )
          input = await service.speak(
            lib,
            speaker,
            l.en,
            authorize(
              [speaker],
              'voice',
              'ElevenLabs',
              l.en.length + '자 · 대사 1줄과 말투',
              p!.id,
            ),
            l.expression,
            l.tone,
          )
        } else if (c.kind === 'import-english')
          input = await importMedia(lib, c.upload, 'audio')
        else input = await windowsSpeech(lib, l.en)
        const source = c.kind === 'import-english' ? 'recording' : 'generated'
        Object.assign(l, await prepareLine(lib, input, l.en, source))
        l.audioOrigin =
          c.kind === 'dub'
            ? 'ElevenLabs 구성원 목소리'
            : c.kind === 'local-speech'
              ? 'Windows 연습 음성'
              : '직접 등록한 영어 음성'
        l.audioOK = false
        delete p!.video
        break
      }
      case 'audio-approve':
        editable()
        requireThat(
          l?.audio && l.enOK && c.approved === true,
          '영어 음성을 듣고 승인해 주세요.',
        )
        l.audioOK = true
        delete p!.video
        break
      default:
        throw new InputError('지원하지 않는 작업입니다.')
    }
    if (receipt) receipt.status = '완료'
    lib.save(s)
  } catch (e) {
    if (receipt) {
      const fresh = lib.load(),
        r = fresh.receipts.find((x) => x.id === receipt!.id)
      if (r) {
        r.status = '결과 확인 필요 · 자동 재시도 없음'
        r.remote = receipt.remote
        r.resource = receipt.resource
        lib.save(fresh)
      }
    }
    throw e
  }
}
