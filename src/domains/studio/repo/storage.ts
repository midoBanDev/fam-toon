import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, readdirSync, rmSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import type { Asset, Studio } from '../types/model'

import { InputError, requireThat } from '../../../utils/input'
export { InputError, requireThat, str } from '../../../utils/input'

export function assetNames(
  obj: unknown,
  names = new Set<string>(),
): Set<string> {
  if (obj && typeof obj === 'object') {
    if ('file' in obj && typeof obj.file === 'string') names.add(obj.file)
    for (const child of Object.values(obj)) assetNames(child, names)
  }
  return names
}
export class Library {
  db: DatabaseSync
  files: string
  constructor(readonly root: string) {
    this.files = join(root, 'assets')
    mkdirSync(this.files, { recursive: true })
    this.db = new DatabaseSync(join(root, 'studio.sqlite'))
    this.db.exec(
      'PRAGMA secure_delete=ON; CREATE TABLE IF NOT EXISTS library(id INTEGER PRIMARY KEY CHECK(id=1), data TEXT NOT NULL);',
    )
    this.db
      .prepare('INSERT OR IGNORE INTO library VALUES(1,?)')
      .run(JSON.stringify({ rev: 0, members: [], projects: [], receipts: [] }))
  }
  load(): Studio {
    return JSON.parse(
      this.db.prepare('SELECT data FROM library WHERE id=1').get()!
        .data as string,
    )
  }
  save(state: Studio) {
    const before = state.rev
    const saved = this.db
      .prepare(
        "UPDATE library SET data=? WHERE id=1 AND json_extract(data,'$.rev')=?",
      )
      .run(JSON.stringify({ ...state, rev: before + 1 }), before)
    requireThat(
      saved.changes === 1,
      '다른 창에서 저장했습니다. 최신 상태를 다시 불러와 주세요.',
      409,
    )
    state.rev++
  }
  collect() {
    const keep = assetNames(this.load())
    for (const file of readdirSync(this.files)) {
      if (/^[a-f0-9-]{36}\.[a-z0-9]+$/.test(file) && !keep.has(file))
        rmSync(join(this.files, file), { force: true })
    }
  }
  allocate(ext: string): Asset {
    return { file: randomUUID() + '.' + ext }
  }
  path(asset: Asset) {
    requireThat(
      /^[a-f0-9-]{36}\.[a-z0-9]+$/.test(asset.file),
      '잘못된 자료 경로입니다.',
    )
    return join(this.files, asset.file)
  }
  exists(asset: Asset) {
    return existsSync(this.path(asset))
  }
}
