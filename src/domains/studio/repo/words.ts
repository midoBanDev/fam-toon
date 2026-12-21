import type { DatabaseSync } from 'node:sqlite'
import {str, requireThat} from '../../../utils/input'
import type {Phrase} from '../types/tutor'

export function listWords(db:DatabaseSync) {
  db.exec('CREATE TABLE IF NOT EXISTS phrases(term TEXT PRIMARY KEY COLLATE NOCASE, meaning TEXT NOT NULL, sentence TEXT NOT NULL)')
  return db.prepare('SELECT term,meaning,sentence FROM phrases ORDER BY rowid DESC').all() as Phrase[]
}
export function saveWord(db:DatabaseSync, word:Phrase) {
  const term=str(word?.term,120,true).replace(/\s+/g,' ')
  requireThat(/[a-z]/i.test(term),'영어 표현을 골라 주세요.')
  const meaning=str(word.meaning,200,true)
  const sentence=str(word.sentence,1200,true)
  listWords(db)
  db.prepare('INSERT OR REPLACE INTO phrases(term,meaning,sentence) VALUES (?,?,?)').run(term,meaning,sentence)
  return listWords(db)
}
