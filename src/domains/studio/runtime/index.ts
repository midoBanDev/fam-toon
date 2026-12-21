import { TutorWorker } from '../../../providers/tutor/local'
import { handleTutor } from '../service/tutor'
import { appDirectory } from '../config/paths'
import Fastify from 'fastify'
import staticFiles from '@fastify/static'
import { resolve, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { Library, InputError, requireThat, assetNames } from '../repo/storage'
import { perform, type Command } from '../service/workflow'
import { serviceStatus, limit } from '../service/services'
import { canRender } from '../service/model'
import { lipsTool } from '../service/media'

export async function openStudio(root: string, port: number) {
  const app = Fastify({
    logger: false,
    bodyLimit: 67 * 1024 * 1024,
    requestTimeout: 180000,
  })
  const lib = new Library(root)
  // Only one server owns this library, including during long paid operations.
  lib.db.exec(
    'PRAGMA locking_mode=EXCLUSIVE; BEGIN EXCLUSIVE; COMMIT; CREATE TABLE IF NOT EXISTS job(id INTEGER PRIMARY KEY CHECK(id=1), value TEXT NOT NULL)',
  )
  lib.collect()
  type Job = {
    state: 'idle' | 'running' | 'done' | 'failed'
    progress: number
    project?: string
    error?: string
  }
  let job: Job = JSON.parse(
    (lib.db.prepare('SELECT value FROM job WHERE id=1').get()
      ?.value as string) || '{"state":"idle","progress":0}',
  )
  const persistJob = () =>
    lib.db
      .prepare('INSERT OR REPLACE INTO job VALUES(1,?)')
      .run(JSON.stringify(job))
  if (job.state === 'running') {
    job = {
      ...job,
      state: 'failed',
      error:
        '앱이 종료되어 출력을 중단했습니다. 승인된 대사로 다시 출력할 수 있습니다.',
    }
    persistJob()
  }
  let busy = false
  let pending: Promise<void> | undefined
  const token = randomUUID()
  let base = ''
  const state = () => ({
    studio: lib.load(),
    services: serviceStatus(),
    limit: limit(),
    lips: lipsTool() ? 'Rhubarb 1.14' : '음량 기반 입 움직임',
    job,
    busy,
  })
  app.addHook('onRequest', async (req, reply) => {
    const host = req.headers.host || ''
    requireThat(
      /^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host),
      '이 PC의 주소로 접속해 주세요.',
      403,
    )
    const rendering = req.url.startsWith('/render/' + token + '/media/')
    if (!rendering) {
      const origin = req.headers.origin
      requireThat(
        !origin || origin === 'http://' + host,
        '다른 사이트의 접근을 차단했습니다.',
        403,
      )
      requireThat(
        req.headers['sec-fetch-site'] !== 'cross-site',
        '다른 사이트의 접근을 차단했습니다.',
        403,
      )
    }
    if (req.method === 'POST')
      requireThat(
        req.headers['x-famtoon'] === 'studio' &&
          req.headers['content-type']?.startsWith('application/json'),
        '작업실에서 요청해 주세요.',
        403,
      )
    reply
      .header('X-Content-Type-Options', 'nosniff')
      .header('Referrer-Policy', 'no-referrer')
      .header('X-Frame-Options', 'DENY')
    reply.header('Cache-Control', 'no-store')
  })
  app.setErrorHandler((error, req, reply) => {
    const e = error as Error & { statusCode?: number }
    const status =
      error instanceof InputError ? error.status : e.statusCode || 500
    if (status === 500)
      console.error(
        'FamToon 작업 오류:',
        e.name,
        (e as NodeJS.ErrnoException).code || '작업 실패',
      )
    reply
      .code(status)
      .send({
        error:
          error instanceof InputError
            ? error.message
            : status === 413
              ? '파일이 너무 큽니다. 최대 48 MiB입니다.'
              : '작업을 마치지 못했습니다. 입력과 로컬 저장 공간을 확인해 주세요.',
      })
  })
  await app.register(staticFiles, {
    root: resolve(appDirectory, 'dist'),
    index: 'index.html',
    wildcard: false,
  })
  const media = (prefix: string, renderOnly: boolean) =>
    app.get<{ Params: { file: string } }>(
      prefix + '/:file',
      async (req, reply) => {
        const file = req.params.file
        requireThat(
          /^[a-f0-9-]{36}\.[a-z0-9]+$/.test(file) &&
            assetNames(lib.load()).has(file),
          '자료를 찾을 수 없습니다.',
          404,
        )
        if (renderOnly) reply.header('Access-Control-Allow-Origin', '*')
        if (req.query && (req.query as { download?: string }).download === '1')
          reply.header(
            'Content-Disposition',
            'attachment; filename="FamToon.' + file.split('.').pop() + '"',
          )
        return reply.sendFile(file, lib.files)
      },
    )
  media('/media', false)
  media('/render/' + token + '/media', true)
  const tutor = new TutorWorker()
  app.addHook('onClose',async()=>tutor.close())
  app.post('/api/tutor',async (req,reply)=>{
    const input=req.body as Record<string,unknown>
    requireThat(input && typeof input.op==='string','잘못된 수업 요청입니다.')
    const paid=input.engine==='cloud'||input.op==='connect'||input.op==='disconnect'
    if(paid) {
      requireThat(!busy,'다른 작업을 먼저 마쳐 주세요.',409)
      busy=true
    }
    const controller=new AbortController()
    const disconnect=()=>{if(!reply.raw.writableFinished)controller.abort()}
    reply.raw.once('close',disconnect)
    try {return await handleTutor(lib,tutor,input,controller.signal)}
    finally {
      reply.raw.off('close',disconnect)
      if(paid)busy=false
    }
  })
  app.get('/api/state', async () => state())
  app.get('/api/job', async () => ({ job, busy }))
  app.post<{ Body: Command }>('/api/action', async (req, reply) => {
    requireThat(
      !busy,
      '다른 작업을 처리하고 있습니다. 끝난 뒤 다시 시도해 주세요.',
      409,
    )
    const c = req.body
    const s = lib.load()
    requireThat(
      c && typeof c.kind === 'string' && c.rev === s.rev,
      '다른 창에서 내용이 바뀌었습니다. 최신 상태를 확인해 주세요.',
      409,
    )
    if (c.kind === 'render') {
      const p = s.projects.find((p) => p.id === c.project)
      requireThat(
        p && canRender(p, s),
        '모든 대사의 화자·대본·음성과 캐릭터를 먼저 승인해 주세요.',
      )
      job = { state: 'running', progress: 0, project: p.id }
      persistJob()
      busy = true
      pending = (async () => {
        try {
          const { render } = await import('../service/render')
          p.video = await render(
            lib,
            s,
            p,
            base + '/render/' + token,
            (n) => (job.progress = n),
          )
          lib.save(s)
          job = { state: 'done', progress: 100, project: p.id }
        } catch (e) {
          job = {
            state: 'failed',
            progress: job.progress,
            project: p.id,
            error:
              'MP4를 저장하지 못했습니다. 브라우저·렌더 도구와 디스크 공간을 확인한 뒤 다시 출력해 주세요.',
          }
          console.error(
            'MP4:',
            (e as Error).message.replaceAll(token, '[local]').slice(0, 800),
          )
        } finally {
          busy = false
          persistJob()
          lib.collect()
        }
      })()
      return reply.code(202).send(state())
    }
    busy = true
    try {
      await perform(lib, s, c)
    } finally {
      busy = false
      lib.collect()
    }
    return state()
  })
  app.addHook('onClose', async () => {
    await pending
    lib.db.close()
  })
  try {
    base = await app.listen({ host: '127.0.0.1', port })
  } catch (e) {
    lib.db.close()
    throw e
  }
  return { app, base, lib }
}
