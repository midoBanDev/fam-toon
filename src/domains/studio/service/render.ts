import { appDirectory, browserPath } from '../config/paths'
import { existsSync } from 'node:fs'
import { createServer, type AddressInfo } from 'node:net'
import { resolve, join } from 'node:path'
import { bundle } from '@remotion/bundler'
import { renderMedia, selectComposition } from '@remotion/renderer'
import { scratch } from './media'
import { makeScene, videoTiming, type Project, type Studio } from './model'
import { Library } from '../repo/storage'
// Remotion serves the bundle on a local port and, left alone, only searches 3000-3100.
// Windows can reserve that whole range, so ask the system for a port that is free now.
const freePort = () =>
  new Promise<number>((done, fail) => {
    const probe = createServer().once('error', fail)
    probe.listen(0, () => {
      const { port } = probe.address() as AddressInfo
      probe.close(() => done(port))
    })
  })
export async function render(
  lib: Library,
  state: Studio,
  p: Project,
  base: string,
  progress: (n: number) => void,
) {
  return scratch(async (dir) => {
    const url = await bundle({
      entryPoint: resolve(appDirectory, 'src/app/video.tsx'),
      outDir: join(dir, 'bundle'),
      publicDir: null,
    })
    const browserExecutable = [
      browserPath(),
      'C:/Program Files/Google/Chrome/Application/chrome.exe',
      'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    ].find((path) => !!path && existsSync(path))
    const inputProps = makeScene(p, state.members, base)
    const options = {
      serveUrl: url,
      inputProps,
      browserExecutable,
      logLevel: 'error' as const,
    }
    const composition = await selectComposition({
      ...options,
      id: 'Dialogue',
      port: await freePort(),
    })
    const asset = lib.allocate('mp4')
    await renderMedia({
      ...options,
      port: await freePort(),
      composition,
      codec: 'h264',
      audioCodec: 'aac',
      outputLocation: lib.path(asset),
      concurrency: 2,
      onProgress: (p) => progress(Math.round(p.progress * 100)),
    })
    return {
      ...asset,
      seconds: composition.durationInFrames / composition.fps,
      timing: videoTiming(p),
    }
  })
}
