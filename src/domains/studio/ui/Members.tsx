import React, { useEffect, useRef, useState } from 'react'
import { colors, type Member } from '../service/model'
import { Puppet } from './Scene'
import { CharacterStudio } from './CharacterStudio'
import {
  type Act,
  type Status,
  emptyScopes,
  Scopes,
  Check,
  Field,
  Upload,
  AudioFile,
  fileUrl,
  serviceButton,
} from './ui'

export function Members({
  st,
  act,
  initialMember = '',
}: {
  st: Status
  act: Act
  initialMember?: string
}) {
  const [selected, select] = useState(initialMember),
    [name, setName] = useState(''),
    [adult, setAdult] = useState(false),
    [local, setLocal] = useState(false),
    [scopes, setScopes] = useState(emptyScopes)
  const members = st.studio.members
  const [createdIndex, setCreatedIndex] = useState<number | null>(null)
  useEffect(() => {
    if (createdIndex === null || !members[createdIndex]) return
    select(members[createdIndex].id)
    setCreatedIndex(null)
  }, [createdIndex, members])
  const m = members.find((x) => x.id === selected)
  return (
    <>
      <header className="pagehead">
        <div>
          <h1>구성원</h1>
          <p>본인이 동의한 범위에서 사진과 목소리를 준비합니다.</p>
        </div>
      </header>
      <div className="split member-layout">
        <section className="panel">
          <h2>
            등록한 구성원 <small>{members.length}</small>
          </h2>
          <div className="memberlist">
            {members.map((m) => (
              <button
                key={m.id}
                className={m.id === selected ? 'chosen' : ''}
                aria-pressed={m.id === selected}
                onClick={() => select(m.id)}
              >
                <div className="avatar" style={{ background: m.color + '30' }}>
                  <Puppet actor={{ ...m, image: m.head && fileUrl(m.head) }} />
                </div>
                <span>
                  {m.name}
                  <small>
                    {m.active
                      ? m.characterApproved
                        ? '캐릭터 승인됨'
                        : '캐릭터 준비 중'
                      : '동의 철회됨'}
                  </small>
                </span>
              </button>
            ))}
          </div>
          <button onClick={() => select('')} className="outline">
            ＋ 구성원 등록
          </button>
        </section>
        {m ? (
          <MemberDetails key={m.id} {...{ m, st, act }} />
        ) : (
          <form
            className="panel"
            onSubmit={async (e) => {
              e.preventDefault()
              if (
                await act({
                  kind: 'member-new',
                  name,
                  adult,
                  local,
                  consent: scopes,
                })
              ) {
                // The server appends the member after checking the submitted revision.
                setCreatedIndex(members.length)
                setName('')
                setAdult(false)
                setLocal(false)
                setScopes(emptyScopes)
              }
            }}
          >
            <h2>새 구성원</h2>
            <Field name="이름 또는 별칭">
              <input
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </Field>
            <Check checked={adult} onChange={setAdult}>
              제작자와 등록하는 구성원이 모두 성인입니다.
            </Check>
            <Check checked={local} onChange={setLocal}>
              구성원 본인이 사진·음성·대본의 이 PC 보관과 영상 제작에
              동의했습니다.
            </Check>
            <h3>외부 서비스 이용 동의</h3>
            <Scopes value={scopes} change={setScopes} />
            <button
              className="primary"
              disabled={!adult || !local || !name.trim()}
            >
              구성원 등록
            </button>
          </form>
        )}
      </div>
    </>
  )
}
function MemberDetails({ m, st, act }: { m: Member; st: Status; act: Act }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const target = heading.current
    if (!target) return
    target.focus({ preventScroll: true })
    const top = target.getBoundingClientRect().top
    if (top < 0 || top > window.innerHeight - 80) target.scrollIntoView({ block: 'start' })
  }, [m.id])
  const [consent, sc] = useState(m.consent),
    [renew, sr] = useState(false),
    [color, paint] = useState(m.color),
    [faceY, align] = useState(m.faceY)
  const [style, styleTo] = useState<'builtin' | 'candidate' | 'current' | 'head'>(
      'current',
    ),
    [voice, sv] = useState('')
  const call = (kind: string, extra = {}) =>
    act({ kind, member: m.id, ...extra })
  const api = (
    provider: string,
    desc: string,
    kind: string,
    label: string,
    extra = {},
  ) =>
    serviceButton(
      provider,
      st,
      desc,
      act,
      { kind, member: m.id, ...extra },
      label,
    )
  const previewStyle =
    (style === 'candidate' && !m.candidate) || (style === 'head' && !(m.design && m.head))
      ? 'current' : style
  const visibleHead =
    previewStyle === 'candidate'
      ? m.candidate
      : previewStyle === 'current' || previewStyle === 'head'
        ? m.head
        : undefined
  return (
    <section className="panel">
      <h2 ref={heading} tabIndex={-1}>{m.name}</h2>
      <details open={!m.active}>
        <summary>동의 범위 · {m.active ? '이용 중' : '철회됨'}</summary>
        <Scopes value={consent} change={sc} />
        <Check checked={renew} onChange={sr}>
          구성원 본인이 변경한 동의 범위와 로컬 보관을 확인했습니다.
        </Check>
        <button
          disabled={!renew}
          onClick={async () => {
            if (await call('consent', { local: true, consent })) sr(false)
          }}
        >
          동의 변경 저장
        </button>
        {m.active && (
          <button
            className="danger"
            onClick={() => {
              if (confirm('이 구성원이 참여한 새 생성 작업을 중단합니까?'))
                void call('withdraw')
            }}
          >
            동의 철회
          </button>
        )}
      </details>
      <CharacterStudio member={m} act={act} />
      <details>
        <summary>기본 캐릭터 · 머리 그림 편집 · 유료 이미지 생성</summary>
        <fieldset disabled={!m.active}>
          <legend>기본 캐릭터와 머리 그림</legend>
          <div className="look">
            <div className="portrait">
              <Puppet
                actor={{
                  ...m,
                  design: previewStyle === 'current' ? m.design : undefined,
                  color,
                  faceY,
                  image: visibleHead && fileUrl(visibleHead),
                }}
                expression="미소"
                talking
                cue="C"
              />
            </div>
            <div>
              <Field name="사용할 머리 그림">
                <select
                  value={previewStyle}
                  onChange={(e) => styleTo(e.target.value as typeof style)}
                >
                  <option value="current">현재 캐릭터</option>
                  <option value="builtin">기본 2D 캐릭터</option>
                  {m.design && m.head && <option value="head">저장한 머리 그림</option>}
                  {m.candidate && (
                    <option value="candidate">새 머리 그림 후보</option>
                  )}
                </select>
              </Field>
              {!(m.design && previewStyle === 'current') && (
                <>
                  <Field name="눈과 입의 세로 위치">
                    <input
                      type="range"
                      min="-25"
                      max="25"
                      value={faceY}
                      onChange={(e) => align(+e.target.value)}
                    />
                  </Field>
                  <div className="swatches">
                    {colors.map((c, i) => (
                      <button
                        key={c}
                        aria-label={'옷 색상 ' + (i + 1)}
                        aria-pressed={color === c}
                        style={{ background: c }}
                        onClick={() => paint(c)}
                      />
                    ))}
                  </div>
                </>
              )}
              <button
                className="primary"
                disabled={!!m.design && previewStyle === 'current' && m.characterApproved}
                onClick={async () => {
                  if (await call('cast-look', { approved: true, style: previewStyle, faceY, color }))
                    styleTo('current')
                }}
              >
                이 캐릭터 승인
              </button>
            </div>
          </div>
          {m.photo ? (
            <div className="row">
              <img className="thumb" alt="참조 사진" src={fileUrl(m.photo)} />
              {api(
                'Ideogram',
                '등록한 참조 사진 한 장을 보내 캐릭터 후보 한 장을 만듭니다.',
                'character',
                '사진으로 후보 생성',
              )}
            </div>
          ) : (
            <p>Ideogram으로 유료 후보를 만들려면 ‘내 사진으로 만들기’에서 참조 사진을 등록하세요.</p>
          )}
          <Upload
            label="보정한 머리 그림 등록 (투명 PNG 권장)"
            kind="image"
            onFile={async (upload) => {
              if (await call('asset', { slot: 'candidate', upload }))
                styleTo('candidate')
            }}
          />
          {m.candidate && (
            <a href={fileUrl(m.candidate) + '?download=1'}>후보 그림 저장</a>
          )}
        </fieldset>
      </details>
      <fieldset disabled={!m.active}>
        <legend>구성원 목소리</legend>
        <Upload
          label="혼자 말한 깨끗한 음성 샘플"
          kind="audio"
          onFile={(upload) => call('asset', { slot: 'sample', upload })}
        />
        <AudioFile asset={m.sample} />
        {!m.voiceId ? (
          <>
            <div className="row">
              {m.sample &&
                api(
                  'ElevenLabs',
                  '이름과 혼자 말한 샘플을 보내 본인 목소리 한 개를 등록합니다. 녹음에 다른 사람이 섞이지 않았는지 확인해 주세요.',
                  'clone',
                  '샘플로 목소리 등록',
                  { clean: true },
                )}
            </div>
            <Field name="이미 등록한 본인 목소리 ID">
              <input value={voice} onChange={(e) => sv(e.target.value)} />
            </Field>
            <button
              disabled={!voice}
              onClick={() => {
                if (confirm('이 구성원 본인의 확인을 마친 목소리입니까?'))
                  void call('voice-link', { voiceId: voice, own: true })
              }}
            >
              기존 목소리 연결
            </button>
          </>
        ) : (
          <>
            <p>
              {m.voiceApproved ? '본인 음성 승인됨' : '시험 음성 확인 필요'} ·{' '}
              {m.voiceId}
            </p>
            {api(
              'ElevenLabs',
              '구성원 목소리 ID와 고정된 영어 시험 문장 한 줄을 보냅니다.' +
                (m.verifyVoice
                  ? ' 먼저 서비스에서 본인 확인을 마쳐야 합니다.'
                  : ''),
              'audition',
              '시험 문장 생성',
              { verified: true },
            )}
            <AudioFile asset={m.audition} />
            {m.audition && (
              <button onClick={() => call('voice-approve', { approved: true })}>
                듣고 본인 목소리 승인
              </button>
            )}
          </>
        )}
      </fieldset>
      <details>
        <summary>자료 삭제</summary>
        <p>
          로컬 삭제는 이 PC에 적용됩니다. 외부 서비스의 업로드·생성 기록은 해당
          서비스에서도 확인해 주세요.
        </p>
        <div className="row">
          {(['photo', 'sample', 'candidate', 'head'] as const).map(
            (slot, i) =>
              m[slot] && (
                <button
                  key={slot}
                  className="danger"
                  onClick={() => {
                    if (confirm('선택한 로컬 자료를 삭제합니까?'))
                      void call('remove-asset', { slot })
                  }}
                >
                  {
                    ['참조 사진', '음성 샘플', '후보 그림', '저장한 머리 그림'][
                      i
                    ]
                  }{' '}
                  삭제
                </button>
              ),
          )}
        </div>
        {m.voiceId && (
          <button
            className="danger"
            onClick={() => {
              if (
                confirm(
                  'ElevenLabs 계정에서 이 목소리 모델을 영구 삭제합니까? 다른 앱에서도 쓸 수 없게 됩니다.',
                )
              )
                void call('remote-delete', { confirm: true })
            }}
          >
            ElevenLabs 목소리 삭제
          </button>
        )}
        <button
          className="danger"
          onClick={() => {
            if (
              confirm(
                m.name +
                  '의 로컬 자료와 이 구성원이 참여한 대화 전체를 삭제합니까?' +
                  (m.voiceId ? ' 외부에 등록한 목소리는 계정에 남습니다.' : ''),
              )
            )
              void call('delete-member', { confirm: true, keepRemote: true })
          }}
        >
          구성원과 관련 대화 삭제
        </button>
      </details>
    </section>
  )
}
