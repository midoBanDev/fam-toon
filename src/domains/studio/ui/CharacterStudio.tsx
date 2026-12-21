import React, { useId, useState } from 'react'
import { CharacterArt } from './CharacterArt'
import {
  characterPresets, characterStyles, defaultTraits, presetNames, styleNames,
  type CharacterDesign, type CharacterPreset, type CharacterStyle, type PhotoTraits,
} from '../types/characters'
import type { Member } from '../types/model'
import { Puppet } from './Scene'
import { Field, Upload, fileUrl, type Act } from './ui'
import './character-studio.css'

function designName(design: CharacterDesign) {
  return design.kind === 'photo' ? styleNames[design.style] : presetNames[design.preset]
}

function Gallery<Key extends string>({ title, choices, selected, onSelect }: {
  title: string
  choices: { key: Key; design: CharacterDesign; recommended?: boolean }[]
  selected?: Key
  onSelect: (key: Key) => void
}) {
  const group = useId()
  return (
    <fieldset className="cs-gallery">
      <legend>{title}</legend>
      <div className="cs-card-grid">
        {choices.map(({ key, design, recommended }) => (
          <label key={key} className={'cs-card' + (selected === key ? ' cs-picked' : '')}>
            <span className="cs-card-art" aria-hidden="true"><CharacterArt design={design} /></span>
            {recommended && <span className="cs-recommended">추천</span>}
            <span className="cs-card-label">
              <input type="radio" name={group} checked={selected === key} onChange={() => onSelect(key)} />
              {designName(design)}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

function Preview({ design, example = false, needsStudy = false, onApprove }: {
  design: CharacterDesign; example?: boolean; needsStudy?: boolean; onApprove: () => void
}) {
  return (
    <div className="cs-preview">
      <div className="cs-preview-art" aria-hidden="true"><CharacterArt design={design} /></div>
      <div>
        <span className="cs-caption">{example ? '그림체 예시' : '선택한 후보'}</span>
        <strong>{designName(design)}</strong>
        {example
          ? <p>사진으로 후보를 만든 뒤 승인할 수 있습니다.</p>
          : <button type="button" className="primary" disabled={needsStudy} onClick={onApprove}>이 후보를 캐릭터로 승인</button>}
      </div>
    </div>
  )
}

type FaceFocus = { x: number; y: number; size: number }
const initialFocus: FaceFocus = { x: 0.5, y: 0.42, size: 0.4 }
const clamp = (value: number) => Math.max(0, Math.min(1, value))

function TraitEditor({ traits, onChange, onReset }: {
  traits: PhotoTraits; onChange: (next: PhotoTraits) => void; onReset: () => void
}) {
  return (
    <details className="cs-traits">
      <summary>사진 특징 다듬기</summary>
      <p>사진에서 읽은 특징을 고치면 아래 다섯 후보에 함께 반영됩니다.</p>
      <div className="cs-trait-shapes">
        <Field name="머리 모양">
          <select value={traits.hairShape} onChange={(e) => onChange({
            ...traits, hairShape: e.target.value as PhotoTraits['hairShape'],
          })}>
            <option value="cropped">아주 짧은 머리</option>
            <option value="short">짧은 머리</option>
            <option value="bob">단발머리</option>
            <option value="long">긴 머리</option>
          </select>
        </Field>
        <Field name="얼굴형">
          <select value={traits.faceShape} onChange={(e) => onChange({
            ...traits, faceShape: e.target.value as PhotoTraits['faceShape'],
          })}>
            <option value="round">둥근 얼굴</option>
            <option value="oval">타원형 얼굴</option>
            <option value="angular">각진 얼굴</option>
          </select>
        </Field>
      </div>
      <div className="cs-trait-colors">
        {([['hair', '머리 색상'], ['shirt', '옷 색상'], ['skin', '얼굴 색상']] as const)
          .map(([key, name]) => (
            <Field key={key} name={name}>
              <input type="color" value={traits[key]} onChange={(e) =>
                onChange({ ...traits, [key]: e.target.value })} />
            </Field>
          ))}
      </div>
      <button type="button" onClick={onReset}>사진에서 읽은 특징으로 되돌리기</button>
    </details>
  )
}

function PhotoChoices({ member, act }: { member: Member; act: Act }) {
  const { photo, photoStudy } = member
  const [manual, setManual] = useState(false)
  const [focus, setFocus] = useState(initialFocus)
  const [focusEdited, setFocusEdited] = useState(false)
  const [dimensions, setDimensions] = useState({ width: 1, height: 1 })
  const [selected, setSelected] = useState<CharacterStyle>()
  const [notice, setNotice] = useState('')
  const [adjustment, setAdjustment] = useState<{ basis: string; traits: PhotoTraits }>()
  const basis = JSON.stringify(photoStudy) || ''
  const traits = adjustment && adjustment.basis === basis
    ? adjustment.traits : photoStudy?.traits || defaultTraits
  const selectedDesign = selected ? { kind: 'photo' as const, style: selected, traits } : undefined
  const focusWidth = Math.min(dimensions.width, dimensions.height) * focus.size
  function updateFocus(value: FaceFocus) {
    setFocus(value)
    setFocusEdited(true)
    setNotice('')
  }

  return (
    <>
      <p className="cs-intro">얼굴이 잘 보이는 사진 한 장을 고르세요. 이 PC에서 사진의 색과 형태를 반영한 후보를 만듭니다.</p>
      <Upload label="참조 사진 등록" kind="image" onFile={(upload) =>
        act({ kind: 'asset', member: member.id, slot: 'photo', upload })
      } />
      {photo && <div className="cs-source">
        <div className="cs-source-row">
          <img className="cs-photo-thumb" src={fileUrl(photo)} alt="등록한 참조 사진" />
          <label className="cs-manual-toggle">
            <input type="checkbox" checked={manual} onChange={(e) => {
              setManual(e.target.checked)
              setFocusEdited(true)
              setNotice('')
            }} /> 얼굴 위치 직접 지정
          </label>
        </div>
        {manual && <div className="cs-focus">
          <p>사진에서 사용할 얼굴의 가운데를 누르세요. 아래 조절 막대로 위치와 얼굴 너비를 맞출 수도 있습니다.</p>
          <div className="cs-focus-frame" onClick={(e) => {
            const bounds = e.currentTarget.getBoundingClientRect()
            updateFocus({ ...focus, x: clamp((e.clientX - bounds.left) / bounds.width),
              y: clamp((e.clientY - bounds.top) / bounds.height) })
          }}>
            <img alt="얼굴 위치를 지정할 참조 사진" src={fileUrl(photo)} onLoad={(e) =>
              setDimensions({ width: e.currentTarget.naturalWidth, height: e.currentTarget.naturalHeight })
            } />
            <span aria-hidden="true" className="cs-focus-ring" style={{
              left: focus.x * 100 + '%', top: focus.y * 100 + '%',
              width: focusWidth / dimensions.width * 100 + '%',
              height: focusWidth / dimensions.height * 100 + '%',
            }} />
          </div>
          <div className="cs-sliders">
            {([['x', '가로 위치'], ['y', '세로 위치'], ['size', '얼굴 너비']] as const).map(([key, label]) =>
              <Field key={key} name={label}>
                <input type="range" min={key === 'size' ? 12 : 0} max={key === 'size' ? 95 : 100}
                  value={Math.round(focus[key] * 100)} aria-valuetext={Math.round(focus[key] * 100) + '%'}
                  onChange={(e) => updateFocus({ ...focus, [key]: Number(e.target.value) / 100 })} />
              </Field>
            )}
          </div>
        </div>}
        <button type="button" className="cs-study" onClick={async () => {
          setNotice('')
          if (await act({ kind: 'photo-study', member: member.id, photoFile: photo.file,
            ...(manual ? { focus } : {}) })) {
            setFocusEdited(false)
            setAdjustment(undefined)
            setNotice('사진을 반영한 후보 5종을 만들었습니다.')
          } else {
            setNotice('후보를 만들지 못했습니다. 얼굴 위치를 직접 지정하거나 다른 사진으로 다시 시도해 주세요.')
          }
        }}>{photoStudy ? '사진으로 후보 다시 만들기' : '사진으로 후보 5종 만들기'}</button>
        {photoStudy && focusEdited && <p>얼굴 위치 설정이 바뀌었습니다. 후보를 다시 만들면 변경한 위치가 반영됩니다.</p>}
      </div>}
      {photoStudy && <TraitEditor traits={traits}
        onChange={(next) => {
          setAdjustment({ basis, traits: next })
          setNotice('')
        }}
        onReset={() => {
          setAdjustment(undefined)
          setNotice('')
        }}
      />}
      <Gallery title={photoStudy ? '사진으로 만든 후보 5종' : '그림체 예시 5종'}
        choices={characterStyles.map((style) => ({
          key: style, design: { kind: 'photo', style, traits }, recommended: photoStudy?.recommended === style,
        }))}
        selected={selected} onSelect={(style) => {
          setSelected(style)
          setNotice('')
        }} />
      <p className="cs-hint">{photoStudy
        ? '앱이 사진의 색과 명암을 바탕으로 그림체 하나를 추천했습니다. 다른 후보도 눌러서 비교해 보세요.'
        : '예시 인물로 그린 그림입니다. 사진을 등록하고 후보를 만들면 선택한 그림체에 내 사진이 반영됩니다.'}</p>
      {selectedDesign && <Preview design={selectedDesign} example={!photoStudy} needsStudy={focusEdited} onApprove={async () => {
        if (!photo || !photoStudy) return
        setNotice('')
        if (await act({ kind: 'character-use', member: member.id, source: 'photo',
          style: selectedDesign.style, photoFile: photo.file, traits })) {
          setSelected(undefined)
          setNotice(styleNames[selectedDesign.style] + ' 캐릭터를 승인했습니다.')
        }
      }} />}
      <p className="cs-notice" role="status">{notice}</p>
    </>
  )
}

function PresetChoices({ member, act }: { member: Member; act: Act }) {
  const [selected, setSelected] = useState<CharacterPreset>()
  const [notice, setNotice] = useState('')
  return (
    <>
      <p className="cs-intro">사진 없이 구성원을 대신할 캐릭터 하나를 고르세요.</p>
      <Gallery title="오리지널 캐릭터 5종" choices={characterPresets.map((preset) => ({
        key: preset, design: { kind: 'preset', preset },
      }))} selected={selected} onSelect={(preset) => {
        setSelected(preset)
        setNotice('')
      }} />
      {selected && <Preview design={{ kind: 'preset', preset: selected }} onApprove={async () => {
        setNotice('')
        if (await act({ kind: 'character-use', member: member.id, source: 'preset', preset: selected })) {
          setSelected(undefined)
          setNotice(presetNames[selected] + ' 캐릭터를 승인했습니다.')
        }
      }} />}
      <p className="cs-notice" role="status">{notice}</p>
    </>
  )
}

export function CharacterStudio({ member, act }: { member: Member; act: Act }) {
  const [mode, setMode] = useState<'photo' | 'preset'>(member.design?.kind || 'photo')
  return (
    <fieldset className="character-studio" disabled={!member.active}>
      <legend>캐릭터 스튜디오</legend>
      <div className="cs-current">
        <div className="cs-current-art" aria-hidden="true">
          <Puppet actor={{ ...member, image: member.head && fileUrl(member.head) }} />
        </div>
        <div>
          <span className="cs-caption">{member.characterApproved ? '현재 승인한 캐릭터' : '아직 승인한 캐릭터가 없습니다'}</span>
          <strong>{member.design ? designName(member.design) : member.head ? '등록한 머리 그림' : '기본 2D 캐릭터'}</strong>
        </div>
      </div>
      <div className="cs-modes" role="group" aria-label="캐릭터 만드는 방법">
        <button type="button" aria-pressed={mode === 'photo'} onClick={() => setMode('photo')}>내 사진으로 만들기</button>
        <button type="button" aria-pressed={mode === 'preset'} onClick={() => setMode('preset')}>사진 없이 고르기</button>
      </div>
      {mode === 'photo' ? <PhotoChoices key={member.photo?.file || 'no-photo'} member={member} act={act} />
        : <PresetChoices member={member} act={act} />}
      <div className="cs-footer">
        <p>앱이 그리는 거실·주방·공원 장면에 승인한 캐릭터가 등장합니다. 여행 짐싸기와 3D 인형 주방에서는 곰과 펭귄이 구성원의 역할을 맡습니다.</p>
        <a href="/samples/character-studio.html" target="_blank" rel="noreferrer">캐릭터 샘플 보기 (새 창)</a>
      </div>
    </fieldset>
  )
}
