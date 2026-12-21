import { useState } from 'react'
import type { Line } from '../types/model'

export const reviewFields = {
  member: '화자',
  start: '시작(초)',
  end: '끝(초)',
  ko: '한국어',
  en: '영어',
  tone: '말투와 강세',
  expression: '표정',
  gesture: '동작',
  framing: '화면 구도',
  koOK: '한국어 검수 확인',
  enOK: '영어 검수 확인',
} as const
type Field = keyof typeof reviewFields
const fields = Object.keys(reviewFields) as Field[]
const source: Field[] = ['member', 'start', 'end', 'ko']
const translation: Field[] = [...source, 'en']
type Draft = {
  base: Line
  values: Line
  conflicts: Field[]
  changedElsewhere: Field[]
}
const same = (a: Line, b: Line, keys: Field[]) =>
  keys.every((key) => a[key] === b[key])
const clean = (line: Line): Draft => ({
  base: line,
  values: line,
  conflicts: [],
  changedElsewhere: [],
})

// Approval applies to the text, speaker and source interval that were reviewed.
function checkApprovals(values: Line, ours: Line, theirs: Line) {
  values.koOK &&= [ours, theirs].some(
    (line) => line.koOK && same(line, values, source),
  )
  values.enOK &&=
    values.koOK &&
    [ours, theirs].some((line) => line.enOK && same(line, values, translation))
}

function rebase(previous: Draft, latest: Line): Draft {
  const values = { ...latest }
  const conflicts: Field[] = []
  const changedElsewhere = new Set(previous.changedElsewhere)
  for (const field of fields) {
    const remoteChanged = latest[field] !== previous.base[field]
    if (remoteChanged) changedElsewhere.add(field)
    if (
      previous.values[field] === previous.base[field] ||
      previous.values[field] === latest[field]
    )
      continue
    Object.assign(values, { [field]: previous.values[field] })
    if (remoteChanged || previous.conflicts.includes(field))
      conflicts.push(field)
  }
  checkApprovals(values, previous.values, latest)
  return {
    base: latest,
    values,
    conflicts,
    changedElsewhere: [...changedElsewhere],
  }
}

export function useLineDraft(line: Line) {
  const [state, setState] = useState<Draft | null>(null)
  let current = state ?? clean(line)
  if (current.base !== line) {
    current = rebase(current, line)
    setState(same(current.values, line, fields) ? null : current)
  }
  const dirty = !same(current.values, line, fields)
  function update(patch: Partial<Line>) {
    const values = { ...current.values, ...patch }
    setState(
      same(values, line, fields)
        ? null
        : {
            ...current,
            values,
            conflicts: current.conflicts.filter(
              (field) => values[field] !== line[field],
            ),
          },
    )
  }
  function resolve(field: Field, keepMine: boolean) {
    const values = { ...current.values }
    if (!keepMine) {
      Object.assign(values, { [field]: line[field] })
      if (source.includes(field) && same(values, line, source))
        values.koOK = line.koOK
      if (translation.includes(field) && same(values, line, translation))
        values.enOK = line.enOK
      checkApprovals(values, current.values, line)
    }
    setState(
      same(values, line, fields)
        ? null
        : {
            ...current,
            values,
            conflicts: current.conflicts.filter((key) => key !== field),
          },
    )
  }
  return { ...current, dirty, update, resolve, reset: () => setState(null) }
}
