import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Player, type PlayerRef } from '@remotion/player'
import {
  FPS,
  makeScene,
  type Asset,
  type Caption,
  type Project,
  type SceneProps,
  type Shot,
} from '../service/model'
import { Scene, subtitle } from './Scene'
import { type Status, fileUrl, memberName, seconds } from './ui'

export function FinishedVideo({ video }: { video: Asset }) {
  return (
    <div className="finished-video">
      <h3>완성한 영상</h3>
      <video
        key={video.file}
        controls
        playsInline
        preload="metadata"
        aria-label="완성한 MP4"
        src={fileUrl(video)}
      />
      <a className="btn primary" href={fileUrl(video) + '?download=1'}>
        영어 자막 MP4 저장
      </a>
    </div>
  )
}

function PlaybackControls({
  player,
  scene,
  caption,
  held,
  onSeek,
}: {
  player: React.RefObject<PlayerRef | null>
  scene: SceneProps
  caption: Caption
  held: string | null
  onSeek: () => void
}) {
  const [frame, setFrame] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(1)
  const { duration } = scene
  useEffect(() => {
    const api = player.current
    if (!api) return
    const syncFrame = () => setFrame(api.getCurrentFrame())
    const syncPlaying = () => setPlaying(api.isPlaying())
    const syncVolume = () => setVolume(api.isMuted() ? 0 : api.getVolume())
    syncFrame()
    syncPlaying()
    syncVolume()
    api.addEventListener('frameupdate', syncFrame)
    api.addEventListener('play', syncPlaying)
    api.addEventListener('pause', syncPlaying)
    api.addEventListener('ended', syncPlaying)
    api.addEventListener('volumechange', syncVolume)
    api.addEventListener('mutechange', syncVolume)
    return () => {
      api.removeEventListener('frameupdate', syncFrame)
      api.removeEventListener('play', syncPlaying)
      api.removeEventListener('pause', syncPlaying)
      api.removeEventListener('ended', syncPlaying)
      api.removeEventListener('volumechange', syncVolume)
      api.removeEventListener('mutechange', syncVolume)
    }
  }, [player, duration])
  const speaking = scene.shots.find(
    (shot) => frame >= shot.from && frame < shot.from + shot.frames,
  )
  return (
    <div className="playback-controls">
      {caption !== 'off' && !held && (
        <div className="mobile-caption" aria-label="현재 대사">
          {speaking && (
            <>
              <strong>
                {
                  scene.actors.find((actor) => actor.id === speaking.member)
                    ?.name
                }
              </strong>
              <p lang={caption}>
                {subtitle(
                  speaking[caption],
                  (frame - speaking.from) / FPS,
                  speaking.frames / FPS,
                  speaking.cues,
                )}
              </p>
            </>
          )}
        </div>
      )}
      <div className="seek-row">
        <button onClick={(e) => player.current?.toggle(e)}>
          {playing ? '일시 정지' : '재생'}
        </button>
        <input
          type="range"
          aria-label="재생 위치"
          min={0}
          max={duration - 1}
          value={frame}
          aria-valuetext={seconds(frame / FPS)}
          onChange={(e) => {
            onSeek()
            player.current?.seekTo(+e.target.value)
          }}
        />
        <span>
          {seconds(frame / FPS)} / {seconds(duration / FPS)}
        </span>
      </div>
      <div className="sound-row">
        <label>
          음량{' '}
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => {
              player.current?.unmute()
              player.current?.setVolume(+e.target.value)
            }}
          />
        </label>
        <button
          onClick={() => {
            if (document.fullscreenElement) void document.exitFullscreen()
            else
              void player.current
                ?.getContainerNode()
                ?.closest('.preview-player')
                ?.requestFullscreen()
          }}
        >
          전체 화면
        </button>
      </div>
    </div>
  )
}

export function Learn({
  p,
  st,
  editor = false,
}: {
  p: Project
  st: Status
  editor?: boolean
}) {
  const ref = useRef<PlayerRef>(null)
  const heldRef = useRef<{ shot: Shot; selected: boolean } | null>(null)
  const [caption, setCaption] = useState<Caption>('en'),
    [rate, setRate] = useState(1),
    [loop, setLoop] = useState(false),
    [pause, setPause] = useState(false),
    [current, setCurrent] = useState<string | null>(null),
    [held, setHeld] = useState<string | null>(null)
  const scene = useMemo(
    () => makeScene(p, st.studio.members),
    [p, st.studio.members],
  )
  const revoked = p.cast.some(
    (id) => !st.studio.members.find((m) => m.id === id)?.active,
  )
  useEffect(() => {
    const player = ref.current
    if (!player || revoked) return
    let previous = player.getCurrentFrame()
    const selected = scene.shots.find((s) => s.id === current)
    const hold = (shot: Shot) => {
      heldRef.current = { shot, selected: !!selected }
      player.pause()
      player.seekTo(shot.from + shot.frames - 1)
      setCurrent(null)
      setHeld(shot.id)
    }
    const replay = () => {
      player.seekTo(selected!.from)
      player.play()
    }
    const onFrame = (e: { detail: { frame: number } }) => {
      const frame = e.detail.frame
      if (!heldRef.current && player.isPlaying() && frame > previous) {
        if (selected && frame >= selected.from + selected.frames) {
          if (loop) replay()
          else hold(selected)
        } else if (!selected && pause) {
          const ended = scene.shots.find(
            (s) => previous < s.from + s.frames && s.from + s.frames <= frame,
          )
          if (ended) hold(ended)
        }
      }
      previous = frame
    }
    const onPlay = () => {
      const stopped = heldRef.current
      if (!stopped) return
      clearHold()
      const next =
        scene.shots[scene.shots.findIndex((s) => s.id === stopped.shot.id) + 1]
      const repeatSelection = loop && stopped.selected
      previous = repeatSelection ? stopped.shot.from : (next?.from ?? 0)
      if (repeatSelection) setCurrent(stopped.shot.id)
      player.seekTo(previous)
    }
    const onEnd = () => {
      if (heldRef.current) return
      if (selected && loop) replay()
      else if (selected || pause) hold(selected || scene.shots.at(-1)!)
    }
    player.addEventListener('frameupdate', onFrame)
    player.addEventListener('play', onPlay)
    player.addEventListener('ended', onEnd)
    return () => {
      player.removeEventListener('frameupdate', onFrame)
      player.removeEventListener('play', onPlay)
      player.removeEventListener('ended', onEnd)
    }
  }, [current, loop, pause, scene, revoked])
  function clearHold() {
    heldRef.current = null
    setHeld(null)
  }
  const heldShot = scene.shots.find((s) => s.id === held)
  if (revoked || !scene.shots.length)
    return (
      <section className="panel">
        <h2>학습할 대사를 준비해 주세요</h2>
        <p>
          {revoked
            ? '동의를 철회한 구성원이 있어 이 대화를 재생할 수 없습니다.'
            : '대화 작업실에서 화자와 대본을 확인하고 영어 음성을 승인하면 미리보기에 포함됩니다.'}
        </p>
      </section>
    )
  return (
    <section className="panel study">
      <div className="sectionhead">
        <h2>학습 재생</h2>
        <div className="study-summary">
          <span>
            승인한 대사 {scene.shots.length} / {p.lines.length}
          </span>
          {editor && (
            <a href="#video-output">
              {p.video ? '완성한 MP4 보기' : '영상 출력으로 이동'}
            </a>
          )}
        </div>
      </div>
      {scene.shots.length < p.lines.length && (
        <p className="notice">
          대본 검수나 영어 음성 승인이 남은 대사{' '}
          {p.lines.length - scene.shots.length}개는 미리보기에서 빠집니다.
        </p>
      )}
      <div className="preview-player">
        <Player
          ref={ref}
          className="scene-preview"
          component={Scene}
          inputProps={{ ...scene, caption }}
          compositionWidth={960}
          compositionHeight={540}
          durationInFrames={scene.duration}
          fps={FPS}
          playbackRate={rate}
          preservePitch
          clickToPlay
          doubleClickToFullscreen={false}
          moveToBeginningWhenEnded={false}
          style={{ width: '100%' }}
        />
        <PlaybackControls
          player={ref}
          {...{ scene, caption, held }}
          onSeek={() => {
            setCurrent(null)
            clearHold()
          }}
        />
        {heldShot && (
          <div className="repeat-prompt" role="status">
            <strong>따라 말해 보세요</strong>
            {caption !== 'off' && (
              <>
                <small>{memberName(st.studio.members, heldShot.member)}</small>
                <p lang={caption}>{heldShot[caption]}</p>
              </>
            )}
          </div>
        )}
      </div>
      <div className="study-options">
        <label>
          자막{' '}
          <select
            value={caption}
            onChange={(e) => setCaption(e.target.value as Caption)}
          >
            <option value="en">영어</option>
            <option value="ko">한국어</option>
            <option value="off">끄기</option>
          </select>
        </label>
        <label>
          속도{' '}
          <select value={rate} onChange={(e) => setRate(+e.target.value)}>
            {[0.65, 0.8, 1, 1.25].map((r) => (
              <option key={r} value={r}>
                {r}배
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={loop}
            onChange={(e) => setLoop(e.target.checked)}
          />
          선택 문장 반복
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={pause}
            onChange={(e) => setPause(e.target.checked)}
          />
          대사 끝에서 멈춤
        </label>
      </div>
      <div className="sectionhead">
        <h3>문장별 연습</h3>
        <button
          onClick={(e) => {
            setCurrent(null)
            clearHold()
            ref.current?.seekTo(0)
            ref.current?.play(e)
          }}
        >
          처음부터 전체 재생
        </button>
      </div>
      {scene.shots.map((s, i) => (
        <button
          key={s.id}
          className={
            'studyline ' + (current === s.id || held === s.id ? 'chosen' : '')
          }
          onClick={(e) => {
            setCurrent(s.id)
            clearHold()
            ref.current?.seekTo(s.from)
            ref.current?.play(e)
          }}
        >
          <b aria-hidden="true">▷</b>
          <span>
            <small>
              {memberName(st.studio.members, s.member)} ·{' '}
              {seconds(s.from / FPS)}
            </small>
            {caption === 'off' ? '문장 ' + (i + 1) : s[caption]}
          </span>
        </button>
      ))}
      {!editor && p.video && <FinishedVideo video={p.video} />}
    </section>
  )
}
