import React, { useEffect, useRef, useState } from 'react'
import {
  backdrops,
  canRender,
  expressions,
  gestures,
  framingOptions,
  lineAudioImpact,
  type Project,
  type Line,
} from '../service/model'
import {
  type Status,
  type Act,
  type Command,
  Field,
  Check,
  Upload,
  AudioFile,
  fileUrl,
  memberName,
  reviewStep,
  seconds,
  serviceButton,
} from './ui'
import { FinishedVideo, Learn } from './Learn'
import { reviewFields, useLineDraft } from './lineDraft'
export function NewProject({ st, act }: { st: Status; act: Act }) {
  const [title, setTitle] = useState(''),
    [context, setContext] = useState(''),
    [cast, castTo] = useState<string[]>([]),
    [adult, adultTo] = useState(false),
    [file, setFile] = useState<{ name: string; data: string }>()
  return (
    <form
      className="panel"
      onSubmit={(e) => {
        e.preventDefault()
        void act({
          kind: 'project-new',
          title,
          context,
          cast,
          adult,
          upload: file,
        })
      }}
    >
      <h2>새 대화 등록</h2>
      <Field name="대화 제목">
        <input
          maxLength={80}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          placeholder="예: 외출 준비"
        />
      </Field>
      <Field name="장소와 상황">
        <textarea
          maxLength={800}
          value={context}
          onChange={(e) => setContext(e.target.value)}
          placeholder="누가 어디에서 어떤 이야기를 나눴나요?"
        />
      </Field>
      <h3>녹음에 참여한 구성원</h3>
      {st.studio.members
        .filter((m) => m.active)
        .map((m) => (
          <Check
            key={m.id}
            checked={cast.includes(m.id)}
            onChange={(v) =>
              castTo(v ? [...cast, m.id] : cast.filter((id) => id !== m.id))
            }
          >
            {m.name}
          </Check>
        ))}
      {!st.studio.members.some((m) => m.active) && (
        <p>먼저 구성원 화면에서 참여자와 동의를 등록해 주세요.</p>
      )}
      <Check checked={adult} onChange={adultTo}>
        선택한 성인만 녹음에 등장하며 대화에 아동 개인정보가 없습니다.
      </Check>
      {adult && (
        <Upload
          kind="audio"
          label={file?.name || '한국어 대화 녹음 선택 · 최대 48 MiB / 30분'}
          onFile={setFile}
        />
      )}
      <button
        className="primary"
        disabled={!file || !adult || !title.trim() || !cast.length}
      >
        이 PC에 대화 저장
      </button>
    </form>
  )
}
function ProjectSettings({ p, act }: { p: Project; act: Act }) {
  const [artMode, setArtMode] = useState<'full' | 'background'>(p.artwork?.mode || 'background')
  const [scene, setScene] = useState(p.scene),
    [context, setContext] = useState(p.context),
    [locale, setLocale] = useState(p.locale),
    [level, setLevel] = useState(p.level)
  return (
    <details>
      <summary>장면과 영어 학습 설정</summary>
      <Field name="장소와 상황">
        <textarea
          value={context}
          onChange={(e) => setContext(e.target.value)}
        />
      </Field>
      <div className="row">
        <Field name="장면 배경">
          <select
            value={scene}
            onChange={(e) => setScene(e.target.value as typeof scene)}
          >
            {backdrops.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
        </Field>
        <Field name="배울 영어권">
          <input
            value={locale}
            placeholder="예: 미국 영어"
            maxLength={60}
            onChange={(e) => setLocale(e.target.value)}
          />
        </Field>
        <Field name="학습 난이도">
          <input
            value={level}
            placeholder="예: 초급"
            maxLength={60}
            onChange={(e) => setLevel(e.target.value)}
          />
        </Field>
      </div>
      {scene === '여행 짐싸기' && <p>첫 번째 구성원은 곰, 두 번째는 펭귄으로 등장합니다. 다른 화자는 등록한 캐릭터로 등장합니다. 이 장면을 선택하면 등록한 배경 대신 여행 그림을 사용합니다.</p>}
      {scene === '3D 인형 주방' && <p>첫 두 구성원은 Blender로 만든 곰과 펭귄이 맡습니다. 승인한 영어 음성에 맞춰 입과 팔을 움직이고, 세 번째부터는 각자의 등록 캐릭터가 등장합니다.</p>}
      <button
        onClick={() =>
          act({
            kind: 'settings',
            project: p.id,
            context,
            scene,
            locale,
            level,
          })
        }
      >
        설정 저장
      </button>
      <fieldset>
        <legend>내가 만든 장면 가져오기</legend>
        <p>그림이나 짧은 영상을 이 대화에 사용합니다. 영상은 소리 없이 반복되고 승인된 영어 대사와 자막이 함께 재생됩니다. 여행 짐싸기를 선택하면 여행 연출이 우선합니다.</p>
        <Field name="가져올 장면 용도">
          <select value={artMode} onChange={e => setArtMode(e.target.value as typeof artMode)}>
            <option value="background">배경 · 구성원 캐릭터 함께 표시</option>
            <option value="full">완성 장면 · 가져온 인물 그대로 표시</option>
          </select>
        </Field>
        {(['image', 'video'] as const).map(media => <Upload key={media} kind={media}
          label={media === 'image' ? '장면 그림 등록' : '장면 영상 등록 · 최대 30초'}
          onFile={upload => act({kind: 'artwork-set', project: p.id, mode: artMode, media, upload})} />)}
        {p.artwork && <p>등록한 {p.artwork.asset.seconds ? '영상' : '그림'} · {p.artwork.mode === 'full' ? '완성 장면' : '캐릭터 배경'}
          {p.scene === '여행 짐싸기' ? ' (다른 장면 배경을 선택하면 표시됩니다)' : ' 사용 중'}{' '}
          <button onClick={() => {if (confirm('이 대화에서 가져온 장면을 삭제하고 기본 배경으로 돌아갈까요?'))
            void act({kind: 'artwork-remove', project: p.id, confirm: true})}}>가져온 장면 삭제</button></p>}
      </fieldset>
    </details>
  )
}
export function Editor({
  p,
  st,
  act,
  openMember,
  unsavedLine,
  canLeaveLine,
}: {
  p: Project
  st: Status
  act: Act
  openMember: (id: string) => void
  unsavedLine: React.RefObject<boolean>
  canLeaveLine: () => boolean
}) {
  const [tab, toTab] = useState('대본과 더빙'),
    [selected, toLine] = useState(
      () => p.lines.find((l) => reviewStep(l) !== '승인 완료')?.id || '',
    ),
    [destination, focusOn] = useState<{ id: string }>(),
    [selectAdded, setSelectAdded] = useState(false),
    [start, setStart] = useState(0),
    [end, setEnd] = useState(Math.min(3, p.original?.seconds || 1))
  const audio = useRef<HTMLAudioElement>(null),
    stopAt = useRef<number | undefined>(undefined)
  const line = p.lines.find((l) => l.id === selected) || p.lines[0]
  const lineIndex = p.lines.indexOf(line)
  const next = [
    ...p.lines.slice(lineIndex + 1),
    ...p.lines.slice(0, lineIndex + 1),
  ].find((l) => reviewStep(l) !== '승인 완료')
  const remaining = p.lines.filter((l) => reviewStep(l) !== '승인 완료')
  const cast = st.studio.members.filter((m) => p.cast.includes(m.id))
  const blockedMember =
    cast.find((m) => !m.active) || cast.find((m) => !m.characterApproved)
  const ready = canRender(p, st.studio)
  useEffect(() => {
    if (destination) document.getElementById(destination.id)?.focus()
  }, [destination])
  useEffect(() => {
    if (selectAdded && p.lines.length) {
      toLine(p.lines.at(-1)!.id)
      focusOn({ id: 'line-review' })
      setSelectAdded(false)
    }
  }, [selectAdded, p.lines])
  function openLine(
    target: Line,
    step: ReturnType<typeof reviewStep> = reviewStep(target),
  ) {
    if (line?.id !== target.id && !canLeaveLine()) return
    if (line?.id !== target.id) audio.current?.pause()
    toLine(target.id)
    toTab('대본과 더빙')
    const sections = {
      '한국어 검수': 'line-review',
      '영어 검수': 'line-translation',
      '영어 더빙': 'line-audio',
      '음성 승인': 'line-audio',
      '승인 완료': 'line-review',
    }
    focusOn({ id: sections[step] })
  }
  function openTab(name: string) {
    if (tab !== name && !canLeaveLine()) return
    toTab(name)
    window.scrollTo({ top: 0 })
  }
  const continueWith = (target?: Line) =>
    target ? (
      <button className="primary" onClick={() => openLine(target)}>
        {p.lines.indexOf(target) + 1}번 대사 {reviewStep(target)}하기
      </button>
    ) : blockedMember ? (
      <button onClick={() => openMember(blockedMember.id)}>
        {blockedMember.name}{' '}
        {blockedMember.active ? '캐릭터 승인하기' : '동의 확인하기'}
      </button>
    ) : (
      <button className="primary" onClick={() => openTab('영상과 학습')}>
        영상 미리보기와 저장
      </button>
    )
  const call = (kind: string, extra = {}) =>
    act({ kind, project: p.id, ...extra })
  const play = (l: Line) => {
    if (audio.current) {
      audio.current.currentTime = l.start
      stopAt.current = l.end
      void audio.current.play().catch(() => {})
    }
  }
  return (
    <>
      <header className="pagehead">
        <div>
          <small>대화 작업실</small>
          <h1>{p.title}</h1>
          <p>
            {p.cast.map((id) => memberName(st.studio.members, id)).join(' · ')}
            　{p.demo ? 'Windows 합성 음성을 사용한 예시' : p.context}
          </p>
        </div>
      </header>
      <div className="tabs">
        {['대본과 더빙', '영상과 학습'].map((t) => (
          <button
            className={t === tab ? 'active' : ''}
            key={t}
            aria-pressed={t === tab}
            onClick={() => openTab(t)}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === '영상과 학습' ? (
        <>
          <Learn p={p} st={st} editor />
          <section className="panel">
            <h2 id="video-output" tabIndex={-1}>
              영상 출력
            </h2>
            {p.video && !blockedMember && <FinishedVideo video={p.video} />}
            <p>
              {ready
                ? '전체 대사를 영어 자막이 있는 MP4로 만듭니다.'
                : !p.lines.length
                  ? '원음에서 첫 대사를 추가해 주세요.'
                  : remaining.length
                    ? `전체 영상을 만들려면 대사 ${remaining.length}개의 검수와 음성 승인을 마쳐 주세요.`
                    : '모든 구성원의 동의와 캐릭터 승인을 확인해 주세요.'}
            </p>
            <button
              className={p.video ? '' : 'primary'}
              disabled={!ready}
              onClick={() => call('render')}
            >
              {p.video ? 'MP4 다시 만들기' : 'MP4 만들기'}
            </button>
            {!ready && (
              <div className="row">
                {blockedMember || remaining.length ? (
                  continueWith(blockedMember ? undefined : remaining[0])
                ) : (
                  <button onClick={() => openTab('대본과 더빙')}>
                    대사 추가하러 가기
                  </button>
                )}
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          {line && (
            <section className="progress-panel" aria-label="대화 제작 진행">
              <div>
                <strong>
                  음성까지 승인한 대사 {p.lines.length - remaining.length} /{' '}
                  {p.lines.length}
                </strong>
                <progress
                  aria-label="승인한 대사"
                  value={p.lines.length - remaining.length}
                  max={p.lines.length}
                />
              </div>
              {continueWith(
                blockedMember && !blockedMember.active
                  ? undefined
                  : remaining[0],
              )}
            </section>
          )}
          <div className="panel">
            <div className="sectionhead">
              <h2>한국어 원음</h2>
              <span>
                {p.original
                  ? seconds(p.original.seconds) +
                    ' · ' +
                    p.original.channels +
                    '채널'
                  : '원음 삭제됨'}
              </span>
            </div>
            {p.original && (
              <audio
                ref={audio}
                controls
                preload="metadata"
                src={fileUrl(p.original)}
                onTimeUpdate={() => {
                  if (
                    audio.current &&
                    stopAt.current !== undefined &&
                    audio.current.currentTime >= stopAt.current
                  ) {
                    audio.current.pause()
                    stopAt.current = undefined
                  }
                }}
              />
            )}
            <ProjectSettings key={p.id} p={p} act={act} />
            <div className="row">
              {serviceButton(
                'ElevenLabs',
                st,
                '전체 한국어 녹음을 보내 화자와 시간별 대본을 받습니다. 기존 대사와 더빙은 교체됩니다.',
                act,
                { kind: 'scribe', project: p.id, replace: true },
                '자동 받아쓰기',
              )}
              {serviceButton(
                'OpenAI',
                st,
                '확정한 한국어 전체 대본·구성원 이름·상황·말투를 보내 영어 번역과 연출을 만듭니다. 기존 영문과 바뀐 대사의 더빙을 교체합니다.',
                act,
                { kind: 'translate', project: p.id, replace: true },
                '영어 번역 제안',
              )}
            </div>
          </div>
          <div className="split">
            <section className="panel">
              <h2>
                대사 <small>{p.lines.length}</small>
              </h2>
              {line && (
                <label className="line-picker">
                  검수할 대사
                  <select
                    value={line.id}
                    onChange={(e) => {
                      const target = p.lines.find(
                        (l) => l.id === e.target.value,
                      )
                      if (target) openLine(target)
                    }}
                  >
                    {p.lines.map((l, i) => (
                      <option value={l.id} key={l.id}>
                        {i + 1} · {memberName(st.studio.members, l.member)} ·{' '}
                        {reviewStep(l)} · {l.ko || '새 대사'}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <div className="linelist">
                {p.lines.map((l, i) => (
                  <button
                    key={l.id}
                    className={l === line ? 'chosen' : ''}
                    aria-pressed={l === line}
                    onClick={() => openLine(l, '한국어 검수')}
                  >
                    <span className="number">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span>
                      <small>
                        {memberName(st.studio.members, l.member)} ·{' '}
                        {seconds(l.start)}
                      </small>
                      <span className="line-excerpt">
                        {l.ko || '대사를 입력해 주세요'}
                      </span>
                      <small className="stage">{reviewStep(l)}</small>
                    </span>
                  </button>
                ))}
              </div>
              {p.original && (
                <details open={!p.lines.length}>
                  <summary>원음 구간으로 대사 추가</summary>
                  <div className="row">
                    <Field name="시작(초)">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={start}
                        onChange={(e) => setStart(+e.target.value)}
                      />
                    </Field>
                    <Field name="끝(초)">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={end}
                        onChange={(e) => setEnd(+e.target.value)}
                      />
                    </Field>
                  </div>
                  <button
                    onClick={async () => {
                      if (!canLeaveLine()) return
                      if (await call('line-new', { start, end })) {
                        setSelectAdded(true)
                        setStart(end)
                        setEnd(Math.min(end + 3, p.original!.seconds!))
                      }
                    }}
                  >
                    대사 추가
                  </button>
                </details>
              )}
            </section>
            {line ? (
              <LineEditor
                key={line.id}
                {...{ line, p, st, act, play, unsavedLine, openMember }}
                nextAction={continueWith(next)}
              />
            ) : (
              <section className="panel">
                <h2>어떤 말을 했나요?</h2>
                <p>
                  원음을 듣고 구간을 추가하거나 자동 받아쓰기를 실행해 주세요.
                </p>
              </section>
            )}
          </div>
        </>
      )}
      <details className="panel">
        <summary>대화 자료 삭제</summary>
        <div className="row">
          {(
            [
              ['delete-original', '한국어 원음'],
              ['delete-generated', '영어 음성과 출력 영상'],
              ['delete-project', '대화 전체'],
            ] as const
          ).map(([kind, label]) => (
            <button
              className="danger"
              key={kind}
              onClick={() => {
                if (confirm(label + '를 이 PC에서 삭제합니까?'))
                  void call(kind, { confirm: true })
              }}
            >
              {label} 삭제
            </button>
          ))}
        </div>
      </details>
    </>
  )
}
function LineEditor({
  line: l,
  p,
  st,
  act,
  play,
  unsavedLine,
  nextAction,
  openMember,
}: {
  line: Line
  p: Project
  st: Status
  act: Act
  play: (l: Line) => void
  unsavedLine: React.RefObject<boolean>
  nextAction: React.ReactNode
  openMember: (id: string) => void
}) {
  const {
    values: draft,
    dirty,
    conflicts,
    changedElsewhere,
    update,
    resolve,
    reset,
  } = useLineDraft(l)
  const [split, setSplit] = useState((l.start + l.end) / 2)
  const call = (kind: string, extra = {}) =>
    act({ kind, project: p.id, line: l.id, ...extra })
  function display(field: keyof typeof reviewFields, line: Line) {
    if (field === 'framing') return line.framing ?? '자동'
    if (field === 'member') return memberName(st.studio.members, line.member)
    const value = line[field]
    if (typeof value === 'boolean') return value ? '확인함' : '확인 전'
    return value === '' ? '(비어 있음)' : String(value)
  }
  useEffect(() => {
    unsavedLine.current = dirty
    return () => {
      unsavedLine.current = false
    }
  }, [dirty, unsavedLine])
  const compose = (c: Command) => act({ ...c, project: p.id, line: l.id })
  const audioImpact = dirty && l.audio ? lineAudioImpact(l, draft) : undefined
  const speaker = st.studio.members.find((m) => m.id === l.member)
  const voiceReady =
    speaker?.active &&
    speaker.consent.voice &&
    speaker.voiceApproved &&
    speaker.voiceId
  return (
    <section className="panel">
      <div className="sectionhead">
        <h2 id="line-review" tabIndex={-1}>
          {p.lines.indexOf(l) + 1}번 대사 검수
        </h2>
        <button
          disabled={
            !p.original ||
            draft.start < 0 ||
            draft.end <= draft.start ||
            draft.end > p.original.seconds!
          }
          onClick={() => play(draft)}
        >
          ▷ 원음 구간 듣기
        </button>
      </div>
      {l.label && <p>받아쓰기 화자 · {l.label}</p>}
      {l.reviewNote && !l.koOK && <p className="notice">{l.reviewNote}</p>}
      <div className="row">
        <Field name="화자">
          <select
            value={draft.member}
            onChange={(e) =>
              update({ member: e.target.value, koOK: false, enOK: false })
            }
          >
            <option value="">화자 선택</option>
            {p.cast.map((id) => (
              <option key={id} value={id}>
                {memberName(st.studio.members, id)}
              </option>
            ))}
          </select>
        </Field>
        <Field name="시작(초)">
          <input
            type="number"
            step="any"
            value={draft.start}
            onChange={(e) =>
              update({ start: +e.target.value, koOK: false, enOK: false })
            }
          />
        </Field>
        <Field name="끝(초)">
          <input
            type="number"
            step="any"
            value={draft.end}
            onChange={(e) =>
              update({ end: +e.target.value, koOK: false, enOK: false })
            }
          />
        </Field>
      </div>
      {p.lines.some(
        (x) => x.id !== l.id && x.start < l.end && l.start < x.end,
      ) && (
        <p className="notice">
          다른 대사와 원음 시간이 겹칩니다. 원음을 듣고 영상에서 재생할 순서를
          확인해 주세요.
        </p>
      )}
      <div className="translations">
        <div>
          <Field name="한국어">
            <textarea
              value={draft.ko}
              maxLength={1200}
              onChange={(e) =>
                update({ ko: e.target.value, koOK: false, enOK: false })
              }
            />
          </Field>
          <Check
            checked={draft.koOK}
            onChange={(v) => update({ koOK: v, enOK: v && draft.enOK })}
          >
            원음·화자·대사를 확인했습니다.
          </Check>
        </div>
        <div>
          <Field name="영어" id="line-translation">
            <textarea
              value={draft.en}
              maxLength={1200}
              onChange={(e) => update({ en: e.target.value, enOK: false })}
            />
          </Field>
          <Check checked={draft.enOK} onChange={(v) => update({ enOK: v })}>
            이름·수량·부정·의도가 원문과 맞습니다.
          </Check>
        </div>
      </div>
      <Field name="말투와 강세">
        <input
          list="delivery-tones"
          aria-describedby="delivery-note"
          value={draft.tone}
          onChange={(e) => update({ tone: e.target.value })}
          maxLength={400}
        />
      </Field>
      <datalist id="delivery-tones">
        {['중립', '궁금하게', '다정하게', '놀라서', '생각하듯', '속삭이듯'].map(
          (tone) => (
            <option key={tone} value={tone} />
          ),
        )}
      </datalist>
      <p id="delivery-note">
        더빙에 반영할 말투를 목록에서 고르세요. 직접 쓴 메모는 대본에
        저장됩니다.
      </p>
      {l.observed && <p className="notice">{l.observed}</p>}
      <div className="row">
        <Field name="표정">
          <select
            value={draft.expression}
            onChange={(e) =>
              update({ expression: e.target.value as Line['expression'] })
            }
          >
            {expressions.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field name="동작">
          <select
            value={draft.gesture}
            onChange={(e) =>
              update({ gesture: e.target.value as Line['gesture'] })
            }
          >
            {gestures.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field name="화면 구도">
          <select value={draft.framing ?? '자동'}
            onChange={(e) => update({ framing: e.target.value as Line['framing'] })}>
            {framingOptions.map((x) => <option key={x}>{x}</option>)}
          </select>
        </Field>
      </div>
      {dirty && changedElsewhere.length > 0 && (
        <section className="draft-changes" aria-label="다른 창의 수정">
          <h3>다른 창에서 바꾼 항목</h3>
          <p>
            {changedElsewhere.map((field) => reviewFields[field]).join(' · ')}
          </p>
          {conflicts.length > 0 && (
            <p>
              두 창이 같은 항목을 다르게 수정했습니다. 저장할 값을 골라 주세요.
            </p>
          )}
          {conflicts.map((field) => (
            <div
              className="draft-choice"
              role="group"
              aria-label={reviewFields[field] + ' 충돌'}
              key={field}
            >
              <strong>{reviewFields[field]}</strong>
              <div>
                <span>최신 값</span> {display(field, l)}
              </div>
              <div>
                <span>내 초안</span> {display(field, draft)}
              </div>
              <div className="row">
                <button onClick={() => resolve(field, false)}>
                  최신 값 사용
                </button>
                <button onClick={() => resolve(field, true)}>
                  내 초안 적용
                </button>
              </div>
            </div>
          ))}
        </section>
      )}
      {audioImpact && (
        <p className="notice" aria-label="저장 후 영어 음성">
          {audioImpact === 'regenerate'
            ? '저장하면 이 대사의 기존 영어 음성과 입 모양 기록이 삭제됩니다. 영어 음성을 다시 만들거나 등록해 주세요.'
            : audioImpact === 'review'
              ? '저장해도 영어 음성과 입 모양 기록은 유지됩니다. 이 대사를 다시 듣고 승인해 주세요.'
              : '저장해도 이 대사의 기존 영어 음성과 입 모양 기록은 유지됩니다.'}
        </p>
      )}
      <button
        className="primary"
        disabled={!dirty || conflicts.length > 0}
        onClick={async () => {
          if (await compose({ ...draft, kind: 'line-save' })) reset()
        }}
      >
        검수 내용 저장
      </button>
      {dirty && (
        <p className="save-hint">
          수정한 내용을 저장하면 이 대사의 영어 음성을 준비할 수 있습니다.
        </p>
      )}
      <fieldset disabled={dirty || !l.koOK || !l.enOK}>
        <legend id="line-audio" tabIndex={-1}>
          영어 음성
        </legend>
        {(!l.koOK || !l.enOK) && (
          <p>
            먼저 화자와 한국어·영어 대사를 확인하고 검수 내용을 저장해 주세요.
          </p>
        )}
        {l.audio && (
          <>
            <p>
              {l.audioOrigin} · {l.lips} · {l.audioOK ? '승인됨' : '승인 필요'}
            </p>
            <AudioFile asset={l.audio} />
            <button
              disabled={l.audioOK}
              onClick={() => call('audio-approve', { approved: true })}
            >
              듣고 이 음성 승인
            </button>
          </>
        )}
        <div className="row">
          <button disabled={!l.enOK} onClick={() => call('local-speech')}>
            Windows 연습 음성 {l.audio ? '다시 만들기' : '만들기'}
          </button>
          {voiceReady &&
            serviceButton(
              'ElevenLabs',
              st,
              '선택한 영어 대사 ' +
                l.en.length +
                '자와 검수한 말투·표정에서 고른 영어 발성 태그를 보내 구성원 목소리로 한 줄을 생성합니다.',
              compose,
              { kind: 'dub' },
              '구성원 목소리로 더빙',
            )}
          {speaker && !voiceReady && (
            <button onClick={() => openMember(speaker.id)}>
              {speaker.name}의 더빙 동의·목소리 준비
            </button>
          )}
        </div>
        <Upload
          label="이 대사의 영어 녹음 등록"
          kind="audio"
          onFile={(upload) => call('import-english', { upload })}
        />
      </fieldset>
      {reviewStep(l) === '승인 완료' && !dirty && (
        <div className="line-done">
          <strong>이 대사의 음성을 승인했습니다.</strong>
          {nextAction}
        </div>
      )}
      <fieldset disabled={dirty}>
        <legend>원음 분석과 구간 편집</legend>
        <div className="row">
          <button disabled={!p.original} onClick={() => call('meters')}>
            로컬 음량·속도 측정
          </button>
          {serviceButton(
            'OpenAI',
            st,
            '선택한 원음 구간과 한국어 대사를 보내 관찰 가능한 말투를 분석합니다.',
            compose,
            { kind: 'tone' },
            '말투 분석 제안',
          )}
          <button
            disabled={!p.original || !l.koOK}
            onClick={() => {
              if (
                confirm(
                  '이 구간에 화자 한 명만 또렷하게 녹음되어 있습니까? 기존 샘플을 교체합니다.',
                )
              )
                void call('sample-clip', { member: l.member, clean: true })
            }}
          >
            구성원 음성 샘플로 저장
          </button>
        </div>
        <div className="row">
          <Field name="나눌 시각(초)">
            <input
              value={split}
              type="number"
              step=".01"
              onChange={(e) => setSplit(+e.target.value)}
            />
          </Field>
          <button onClick={() => call('line-split', { at: split })}>
            두 구간으로 나누기
          </button>
          <button onClick={() => call('line-merge')}>다음 대사와 합치기</button>
        </div>
        <div className="row">
          <button onClick={() => call('move', { by: -1 })}>순서 ↑</button>
          <button onClick={() => call('move', { by: 1 })}>순서 ↓</button>
          <button
            className="danger"
            onClick={() => {
              if (confirm('이 대사와 연결된 영어 음성을 삭제합니까?'))
                void call('line-remove', { confirm: true })
            }}
          >
            대사 삭제
          </button>
        </div>
      </fieldset>
    </section>
  )
}
