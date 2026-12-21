import React, {
  lazy, Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { localRequest } from '../../../providers/connectors/local'
import { Members } from './Members'
import { Puppet, Room } from './Scene'
import PackingScene from './travel/PackingScene'
import { type Project, type Actor } from '../service/model'
import {
  type Status, type Command,
  memberName,
  fileUrl,
  reviewStep,
} from './ui'
import { ThemeSwitch } from './ThemeSwitch'
import './style.css'
const Editor = lazy(() =>
  import('./Editor').then((module) => ({ default: module.Editor })),
)
const NewProject = lazy(() =>
  import('./Editor').then((module) => ({ default: module.NewProject })),
)
const Learn = lazy(() =>
  import('./Learn').then((module) => ({ default: module.Learn })),
)
type View = '보관함' | '구성원' | '새 대화' | '작업실' | '학습' | '서비스'
const exampleActors: Actor[] = [
  { id: 'a', name: '민', color: '#568879', variant: 0, faceY: 0 },
  { id: 'b', name: '준', color: '#d99a75', variant: 1, faceY: 0 },
]
function Artwork({
  actors = exampleActors,
  scene = '거실',
  artwork,
}: {
  actors?: Actor[]
  scene?: string
  artwork?: Project['artwork']
}) {
  if (scene === '여행 짐싸기') return (
    <div className="art" aria-hidden="true"><PackingScene frame={0} fps={24} mouth={0} /></div>
  )
  return (
    <div className="art" aria-hidden="true">
      {artwork ? (artwork.asset.seconds
        ? <video muted playsInline preload="metadata" src={fileUrl(artwork.asset)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
        : <img alt="" src={fileUrl(artwork.asset)} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />)
        : <Room scene={scene} />}
      {artwork?.mode !== 'full' && <div className="cast">
        {actors.slice(0, 3).map((a, i) => (
          <div key={a.id}>
            <Puppet
              actor={a}
              studioAnimal={scene === '3D 인형 주방' ? (['bear', 'penguin'] as const)[i] : undefined}
              time={i ? 0.9 : 0.3}
              talking={i === 0}
              expression="미소"
              cue="C"
              mirror={i === 1}
            />
          </div>
        ))}
      </div>}
    </div>
  )
}
const labels: Record<string, string> = {
  scribe: '한국어 받아쓰기',
  translate: '영어 번역',
  tone: '말투 분석',
  dub: '영어 더빙',
  clone: '목소리 등록',
  character: '캐릭터 생성',
  audition: '시험 음성',
}
export function App() {
  const [st, setSt] = useState<Status>(),
    [view, setView] = useState<View>('보관함'),
    [id, setId] = useState(''),
    [memberId, setMemberId] = useState(''),
    [message, msg] = useState(''),
    [pending, wait] = useState(false)
  const lock = useRef(false)
  const unsavedLine = useRef(false)
  const load = useCallback(async () => {
    const r = await localRequest('/api/state')
    if (!r.ok) throw Error('작업실을 불러오지 못했습니다.')
    const data: Status = await r.json()
    setSt(data)
    return data
  }, [])
  useEffect(() => {
    void load().catch((e) => msg(e.message))
  }, [load])
  useEffect(() => {
    if (!st?.busy) return
    let active = true
    const timer = setInterval(async () => {
      try {
        const r = await localRequest('/api/job'),
          j = await r.json()
        if (active && !j.busy) await load()
        else if (active) setSt((s) => (s ? { ...s, ...j } : s))
      } catch {
        if (active) msg('작업 상태를 불러오지 못했습니다.')
      }
    }, 900)
    return () => {
      active = false
      clearInterval(timer)
    }
  }, [st?.busy, load])
  function canLeaveLine() {
    return (
      !unsavedLine.current ||
      confirm('저장하지 않은 대사 수정 내용을 버리고 이동할까요?')
    )
  }
  function nav(v: View, p?: Project, member = '') {
    if ((v !== view || p?.id !== id) && !canLeaveLine()) return
    setId(p?.id || '')
    setMemberId(member)
    setView(v)
    msg('')
    window.scrollTo({ top: 0 })
  }
  async function act(c: Command) {
    if (!st || lock.current) return false
    lock.current = true
    wait(true)
    msg('')
    try {
      const r = await localRequest('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-FamToon': 'studio' },
        body: JSON.stringify({ ...c, rev: st.studio.rev }),
      })
      const data = await r.json()
      if (!r.ok) {
        await load()
        throw Error(data.error || '저장에 실패했습니다.')
      }
      setSt(data)
      if (c.kind === 'project-new' || c.kind === 'demo')
        nav('작업실', data.studio.projects.at(-1))
      if (c.kind === 'delete-project') nav('보관함')
      return true
    } catch (e) {
      msg((e as Error).message)
      return false
    } finally {
      lock.current = false
      wait(false)
    }
  }
  const projects = st?.studio.projects || [],
    p = projects.find((p) => p.id === id)
  function shelf(st: Status, learning = false) {
    return (
      <>
        <header className="pagehead">
          <div>
            <h1>{learning ? '학습 보관함' : '대화 보관함'}</h1>
            <p>
              {learning
                ? '승인한 영어 대사를 듣고, 멈추고, 따라 말해 보세요.'
                : '우리의 일상 대화로 만드는 영어 회화 영상'}
            </p>
          </div>
          {!learning && (
            <button className="primary" onClick={() => nav('새 대화')}>
              ＋ 새 대화
            </button>
          )}
        </header>
        {!learning && (
          <section className="hero">
            <div>
              <span className="hero-tag">예시 대화</span>
              <h2>
                열쇠를 찾는
                <br />
                아침
              </h2>
              <p>“Have you seen my keys?”</p>
              <button
                onClick={() => {
                  const demo = projects.find((p) => p.demo)
                  if (demo) nav('작업실', demo)
                  else void act({ kind: 'demo' })
                }}
              >
                예시 작업실 열기 <b>↗</b>
              </button>
            </div>
            <Artwork />
          </section>
        )}
        <div className="sectionhead">
          <h2>
            {learning ? '대화 선택' : '저장한 대화'}{' '}
            <small>{projects.length}</small>
          </h2>
        </div>
        {projects.length ? (
          <div className="cards">
            {[...projects].reverse().map((p) => (
              <button
                className="card"
                key={p.id}
                onClick={() => nav(learning ? '학습' : '작업실', p)}
              >
                <Artwork
                  scene={p.scene}
                  artwork={p.artwork}
                  actors={p.cast
                    .map((id) => st.studio.members.find((m) => m.id === id)!)
                    .filter(Boolean)
                    .map((m) => ({ ...m, image: m.head && fileUrl(m.head) }))}
                />
                <div>
                  <small>
                    {p.scene} ·{' '}
                    {p.video
                      ? 'MP4 저장 가능'
                      : `승인한 대사 ${p.lines.filter((l) => reviewStep(l) === '승인 완료').length}/${p.lines.length}`}
                  </small>
                  <h3>{p.title}</h3>
                  <p>
                    {p.cast
                      .map((id) => memberName(st.studio.members, id))
                      .join(' · ')}
                  </p>
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="empty">
            <h3>아직 저장한 대화가 없습니다</h3>
            <p>
              {learning
                ? '대화 작업실에서 영어 대사를 승인하면 여기에서 학습할 수 있습니다.'
                : '구성원을 등록한 뒤 한국어 녹음을 추가해 보세요.'}
            </p>
            <button onClick={() => nav(learning ? '보관함' : '구성원')}>
              {learning ? '보관함 열기' : '구성원 등록하기'} →
            </button>
          </div>
        )}
      </>
    )
  }
  return (
    <div className="shell">
      <aside>
        <button
          className="brand"
          aria-label="FamToon 보관함"
          onClick={() => nav('보관함')}
        >
          <span className="mark">◒</span>FamToon
        </button>
        <ThemeSwitch />
        <nav>
          {(
            [
              ['보관함', '▤'],
              ['구성원', '♧'],
              ['학습', '▷'],
              ['서비스', '⚙'],
            ] as const
          ).map(([v, icon]) => (
            <button
              key={v}
              className={
                v === view ||
                (v === '보관함' && ['작업실', '새 대화'].includes(view))
                  ? 'on'
                  : ''
              }
              onClick={() => nav(v)}
            >
              <span>{icon}</span>
              {v === '학습' ? '학습 재생' : v === '서비스' ? '서비스 연결' : v}
            </button>
          ))}
        </nav>
        <button onClick={()=>{if(canLeaveLine())location.assign('/')}}>영어 수업으로</button>
        <div className="local"><i /> 이 PC의 작업실</div>
      </aside>
      <main>
        {message && (
          <div role="alert" className="alert">
            {message}
            <button onClick={() => msg('')}>닫기</button>
          </div>
        )}
        {(pending || st?.busy) && (
          <div role="status" className="status">
            {st?.job.state === 'running'
              ? 'MP4 출력 중 · ' + st.job.progress + '%'
              : '자료를 처리하고 있습니다…'}
          </div>
        )}
        {st?.job.state === 'failed' && st.job.project === id && (
          <div className="alert">{st.job.error}</div>
        )}
        {!st ? (
          <p>작업실을 여는 중입니다.</p>
        ) : (
          <Suspense fallback={<p>화면을 여는 중입니다.</p>}>
            <fieldset className="workspace" disabled={pending || st.busy}>
              {view === '보관함' ? (
                shelf(st)
              ) : view === '구성원' ? (
                <>
                  {p && (
                    <button className="back" onClick={() => nav('작업실', p)}>
                      ← {p.title} 작업실
                    </button>
                  )}
                  <Members st={st} act={act} initialMember={memberId} />
                </>
              ) : view === '새 대화' ? (
                <>
                  <header className="pagehead">
                    <h1>대화 등록</h1>
                  </header>
                  <NewProject {...{ st, act }} />
                </>
              ) : view === '작업실' ? (
                p ? (
                  <Editor
                    key={p.id}
                    {...{ p, st, act, unsavedLine, canLeaveLine }}
                    openMember={(member) => nav('구성원', p, member)}
                  />
                ) : (
                  shelf(st)
                )
              ) : view === '학습' ? (
                p ? (
                  <>
                    <header className="pagehead">
                      <h1>{p.title}</h1>
                      <div className="row">
                        <button onClick={() => nav('작업실', p)}>
                          대화 작업실
                        </button>
                        <button onClick={() => setId('')}>다른 대화</button>
                      </div>
                    </header>
                    <Learn key={p.id} {...{ p, st }} />
                  </>
                ) : (
                  shelf(st, true)
                )
              ) : (
                <>
                  <header className="pagehead">
                    <div>
                      <h1>서비스 연결</h1>
                      <p>키와 호출 한도는 이 PC의 서버에서 설정합니다.</p>
                    </div>
                  </header>
                  <section className="panel">
                    <h2>외부 전송</h2>
                    {Object.entries(st.services).map(([name, ready]) => (
                      <div className="service" key={name}>
                        <b>{name}</b>
                        <span>
                          {ready ? '호출 설정됨 · 작업마다 승인 필요' : '꺼짐'}
                        </span>
                      </div>
                    ))}
                    <p>
                      구성원 동의와 이번 작업 승인이 모두 필요합니다. 월 호출
                      한도 {st.limit}회 · 입 움직임 도구 {st.lips}
                    </p>
                    <p>
                      설정 방법은 프로젝트의 docs/development_setup.md에서
                      확인할 수 있습니다.
                    </p>
                  </section>
                  <section className="panel">
                    <h2>외부 요청 기록</h2>
                    {st.studio.receipts.length ? (
                      [...st.studio.receipts].reverse().map((r) => (
                        <div key={r.id} className="receipt">
                          <strong>
                            {r.provider} · {labels[r.action] || r.action}
                          </strong>
                          <span>
                            {r.units} · {r.status}
                          </span>
                          <small>
                            {new Date(r.when).toLocaleString('ko-KR')}{' '}
                            {r.remote ? ' · 서비스 ID ' + r.remote : ''}
                          </small>
                          {r.resource && (
                            <button
                              className="danger"
                              onClick={() => {
                                if (
                                  confirm(
                                    'ElevenLabs 계정에서 이 전사 또는 음성 생성 기록을 삭제합니까?',
                                  )
                                )
                                  void act({
                                    kind: 'remote-record-delete',
                                    receipt: r.id,
                                    confirm: true,
                                  })
                              }}
                            >
                              서비스 기록 삭제
                            </button>
                          )}
                        </div>
                      ))
                    ) : (
                      <p>외부 서비스에 요청한 작업이 없습니다.</p>
                    )}
                  </section>
                </>
              )}
            </fieldset>
          </Suspense>
        )}
      </main>
    </div>
  )
}
