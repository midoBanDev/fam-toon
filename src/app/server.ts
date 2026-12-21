import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { appDirectory, serverSettings } from '../domains/studio/config/paths'
import { openStudio } from '../domains/studio/runtime/index'

if (!existsSync(resolve(appDirectory, 'dist/index.html')))
  throw new Error('먼저 npm run build를 실행해 주세요.')
const { root, port } = serverSettings()
const { app, base } = await openStudio(root, port)
console.log('FamToon 작업실 ' + base)
console.log('로컬 보관 폴더 ' + root)
if (process.argv.includes('--open'))
  execFile(
    'rundll32.exe',
    ['url.dll,FileProtocolHandler', base],
    { windowsHide: true },
    () => {},
  )
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => void app.close())
