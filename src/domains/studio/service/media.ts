import { appDirectory, rhubarbPath } from '../config/paths'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import {
  mkdtemp,
  readFile,
  writeFile,
  rm,
  copyFile,
  stat,
} from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, resolve, extname } from 'node:path'
import { tmpdir } from 'node:os'
import { InputError, Library, requireThat } from '../repo/storage'
import type { Asset, Cues } from '../types/model'
const exec = promisify(execFile)
export async function scratch<T>(work: (dir: string) => Promise<T>) {
  const dir = await mkdtemp(join(tmpdir(), 'famtoon-'))
  try {
    return await work(dir)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
}
async function run(file: string, args: string[], limit = 1024 * 1024 * 3) {
  try {
    return (
      await exec(file, args, {
        windowsHide: true,
        timeout: 180000,
        maxBuffer: limit,
        encoding: 'buffer',
      })
    ).stdout
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === 'ENOENT')
      throw new InputError(
        file + ' 실행 파일을 찾을 수 없습니다. 실행 안내를 확인해 주세요.',
      )
    throw new InputError(
      '미디어 처리에 실패했습니다. 파일 형식, 길이와 도구 설치 상태를 확인해 주세요.',
    )
  }
}
const formats =
  'wav,mp3,mov,ogg,flac,matroska,webm,aac,png_pipe,jpeg_pipe,webp_pipe'
const localInput = [
  '-protocol_whitelist',
  'file,pipe',
  '-format_whitelist',
  formats,
]
export const ff = async (args: string[]) =>
  run('ffmpeg', [
    '-nostdin',
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    ...args,
  ])
export type Upload = { name: string; data: string }
const extensions: Record<string, string> = {
  '.wav': 'wav',
  '.m4a': 'm4a',
  '.mp3': 'mp3',
  '.ogg': 'ogg',
  '.webm': 'webm',
  '.flac': 'flac',
  '.mp4': 'mp4',
  '.aac': 'aac',
  '.jpg': 'jpg',
  '.jpeg': 'jpg',
  '.png': 'png',
  '.webp': 'webp',
}

// A raw MP3 without a Xing/Info or VBRI frame count has no authoritative
// duration to compare against. In particular, a VBR bitrate estimate can be
// far from the duration of a perfectly intact recording.
function declaredMp3Frames(bytes: Buffer): number | undefined {
  let frame = 0
  while (
    frame + 10 <= bytes.length &&
    bytes.toString('latin1', frame, frame + 3) === 'ID3'
  ) {
    const size = bytes.subarray(frame + 6, frame + 10)
    if (size.some((byte) => byte >= 128)) return
    const body = size.reduce((n, byte) => n * 128 + byte, 0)
    const footer = bytes[frame + 3] === 4 && (bytes[frame + 5] & 0x10) !== 0
    frame += 10 + body + (footer ? 10 : 0)
  }
  while (bytes[frame] === 0) frame++
  // Check the MPEG sync bits and Layer III before interpreting its side information.
  if (bytes[frame] !== 0xff || (bytes[frame + 1] & 0xe6) !== 0xe2) return
  const version = (bytes[frame + 1] >> 3) & 3
  if (version === 1) return
  const mono = bytes[frame + 3] >> 6 === 3
  const sideInfo = version === 3 ? (mono ? 17 : 32) : mono ? 9 : 17
  const xing = frame + 4 + sideInfo
  if (xing + 12 <= bytes.length) {
    const tag = bytes.toString('latin1', xing, xing + 4)
    if (
      (tag === 'Xing' || tag === 'Info') &&
      (bytes.readUInt32BE(xing + 4) & 1) !== 0
    ) {
      return bytes.readUInt32BE(xing + 8) || undefined
    }
  }
  const vbri = frame + 36
  if (
    vbri + 18 <= bytes.length &&
    bytes.toString('latin1', vbri, vbri + 4) === 'VBRI' &&
    bytes.readUInt16BE(vbri + 4) === 1
  ) {
    return bytes.readUInt32BE(vbri + 14) || undefined
  }
}
export async function importMedia(
  lib: Library,
  input: Upload,
  kind: 'audio' | 'image' | 'video',
) {
  requireThat(
    input && typeof input.name === 'string' && typeof input.data === 'string',
    '파일을 선택해 주세요.',
  )
  const ext = extensions[extname(input.name).toLowerCase()]
  requireThat(
    ext && (kind === 'image') === ['jpg', 'png', 'webp'].includes(ext) &&
      (kind !== 'video' || ext === 'mp4' || ext === 'webm'),
    '지원하는 파일 형식을 선택해 주세요.',
  )
  requireThat(
    input.data.length <= 64 * 1024 * 1024 &&
      /^[A-Za-z0-9+/]+=*$/.test(input.data),
    '최대 48 MiB의 파일을 올릴 수 있습니다.',
  )
  const data = Buffer.from(input.data, 'base64')
  requireThat(data.length > 0, '빈 파일입니다.')
  const declaredFrames = kind === 'audio' ? declaredMp3Frames(data) : undefined
  const original = lib.allocate(ext)
  await writeFile(lib.path(original), data)
  // Some FFmpeg builds open .jpg as an image sequence. A user uploads one photo.
  const inputOptions = kind === 'image' && ext === 'jpg'
    ? [...localInput, '-f', 'jpeg_pipe']
    : localInput
  const probe = JSON.parse(
    (
      await run('ffprobe', [
        '-v',
        'error',
        ...inputOptions,
        // Count decoded MPEG frames before the decoder removes encoder delay
        // and end padding, the same units used by both MP3 index formats.
        ...(declaredFrames
          ? [
              '-select_streams',
              'a:0',
              '-flags2',
              '+skip_manual',
              '-count_frames',
            ]
          : []),
        '-show_entries',
        'format=duration,format_name:stream=codec_type,codec_name,channels,width,height,nb_read_frames:stream_disposition=attached_pic',
        '-of',
        'json',
        lib.path(original),
      ])
    ).toString(),
  )
  if (kind === 'video') {
    const stream = probe.streams?.find((s: {codec_type: string}) => s.codec_type === 'video')
    requireThat(stream && !stream.disposition?.attached_pic && stream.width * stream.height <= 4096 * 2160 &&
      Number(probe.format?.duration) > 0 && Number(probe.format.duration) <= 30,
      '실제 영상 트랙이 있는 30초 이내의 4K 이하 MP4 또는 WebM을 선택해 주세요.')
    const clip = lib.allocate('mp4')
    // Fix the frame rate for scrubbing and looping. Imported sound must never compete with the approved dialogue.
    await ff(['-xerror', ...localInput, '-i', lib.path(original), '-map', '0:v:0', '-an',
      '-sn', '-dn', '-map_metadata', '-1', '-map_chapters', '-1', '-vf',
      'fps=24,scale=960:540:force_original_aspect_ratio=decrease:force_divisible_by=2,pad=960:540:(ow-iw)/2:(oh-ih)/2,setsar=1',
      '-frames:v', '721', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18',
      '-preset', 'veryfast', '-movflags', '+faststart', lib.path(clip)])
    const frames = Number((await run('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=nb_frames', '-of', 'csv=p=0', lib.path(clip)])).toString().trim())
    requireThat(Number.isInteger(frames) && frames > 0 && frames <= 720, '24fps에서 1프레임 이상, 30초 이내인 영상이 필요합니다.')
    clip.seconds = frames / 24
    return clip
  }
  if (kind === 'image') {
    const stream = probe.streams?.[0]
    requireThat(
      stream &&
        ['png', 'mjpeg', 'webp'].includes(stream.codec_name) &&
        stream.width > 0 && stream.height > 0 &&
        stream.width * stream.height <= 24000000,
      '24메가픽셀 이하의 사진 파일이 필요합니다.',
    )
    const image = lib.allocate('png')
    await ff([
      '-xerror',
      ...inputOptions,
      '-i',
      lib.path(original),
      '-map_metadata',
      '-1',
      '-frames:v',
      '1',
      '-vf',
      'scale=1024:1024:force_original_aspect_ratio=decrease',
      lib.path(image),
    ])
    return image
  }
  const stream = probe.streams?.find(
    (s: { codec_type: string }) => s.codec_type === 'audio',
  )
  const rawMp3 =
    probe.format?.format_name === 'mp3' && stream?.codec_name === 'mp3'
  const reportedSeconds = Number(probe.format?.duration)
  original.channels = stream?.channels
  requireThat(
    stream && (rawMp3 || (reportedSeconds > 0 && reportedSeconds <= 1800)),
    '재생할 수 있는 30분 이내의 음원이 필요합니다.',
  )
  if (rawMp3 && declaredFrames) {
    const readFrames = Number(stream.nb_read_frames)
    // Some encoders include the index frame itself in their total.
    requireThat(
      Number.isFinite(readFrames) && Math.abs(declaredFrames - readFrames) <= 1,
      'MP3에 기록된 길이와 읽을 수 있는 음성 길이가 다릅니다. 원본 파일을 다시 선택해 주세요.',
    )
  }
  // Decode to the end before accepting a recording. Retain the supplied audio bytes.
  const progress = await ff([
    '-xerror',
    ...localInput,
    '-i',
    lib.path(original),
    '-map',
    '0:a:0',
    ...(rawMp3
      ? [
          '-af',
          'asetpts=N/SR/TB',
          '-progress',
          'pipe:1',
          '-nostats',
          '-t',
          '1801',
        ]
      : []),
    '-f',
    'null',
    '-',
  ])
  if (rawMp3) {
    const end = Array.from(
      progress.toString().matchAll(/^out_time_us=(\d+)\r?$/gm),
    ).at(-1)
    original.seconds = Number(end?.[1]) / 1_000_000
    requireThat(
      original.seconds > 0 && original.seconds <= 1800,
      '재생할 수 있는 30분 이내의 음원이 필요합니다.',
    )
  } else {
    original.seconds = reportedSeconds
  }
  return original
}
export async function segment(
  lib: Library,
  source: Asset,
  start: number,
  end: number,
  path: string,
) {
  requireThat(
    Number.isFinite(start) &&
      Number.isFinite(end) &&
      start >= 0 &&
      end > start &&
      end <= source.seconds! + 0.015,
    '원음 안에서 시작·끝 시간을 정해 주세요.',
  )
  await ff([
    ...localInput,
    '-ss',
    String(start),
    '-i',
    lib.path(source),
    '-t',
    String(end - start),
    '-map',
    '0:a:0',
    '-map_metadata',
    '-1',
    '-map_chapters',
    '-1',
    '-ac',
    '1',
    '-ar',
    '16000',
    '-c:a',
    'pcm_s16le',
    path,
  ])
}
export async function audioForService(lib: Library, asset: Asset) {
  return scratch(async (dir) => {
    const path = join(dir, 'recording.flac')
    await ff([
      ...localInput,
      '-i',
      lib.path(asset),
      '-map',
      '0:a:0',
      '-map_metadata',
      '-1',
      '-map_chapters',
      '-1',
      '-vn',
      '-sn',
      '-dn',
      '-ac',
      '1',
      '-ar',
      '24000',
      '-c:a',
      'flac',
      path,
    ])
    return new Blob([new Uint8Array(await readFile(path))], {
      type: 'audio/flac',
    })
  })
}
export function lipsTool() {
  const path = rhubarbPath()
  return existsSync(path) ? path : undefined
}
const lineSampleRate = 24000
const maxLineSeconds = 180

async function shortenGeneratedEdges(path: string, dir: string, seconds: number) {
  // This WAV is already mono, signed 16-bit PCM. Exact digital zeros
  // distinguish removable padding from even the quietest nonzero consonant.
  const pcm = await run('ffmpeg', [
    '-nostdin', '-v', 'error', '-i', path, '-c:a', 'copy', '-f', 's16le', 'pipe:1',
  ], lineSampleRate * 2 * (maxLineSeconds + 1))
  const count = pcm.length / 2
  let first = 0, end = count
  while (first < count && pcm.readInt16LE(2 * first) === 0) first++
  if (first === count) return seconds
  while (end > first && pcm.readInt16LE(2 * (end - 1)) === 0) end--
  const excess = lineSampleRate * 0.25
  const from = first < excess ? 0 : first - lineSampleRate * 0.06
  const to = count - end < excess ? count : end + lineSampleRate * 0.08
  if (from === 0 && to === count) return seconds

  const trimmed = join(dir, 'paced.wav')
  await ff(['-i', path, '-af', `atrim=start_sample=${from}:end_sample=${to}`,
    '-c:a', 'pcm_s16le', trimmed])
  await copyFile(trimmed, path)
  return (to - from) / lineSampleRate
}

export async function prepareLine(lib: Library, input: Asset, text: string, source: 'generated' | 'recording' = 'recording') {
  return scratch(async (dir) => {
    const wav = lib.allocate('wav')
    await ff([
      ...localInput,
      '-i',
      lib.path(input),
      '-vn',
      '-ac',
      '1',
      '-ar',
      String(lineSampleRate),
      '-c:a',
      'pcm_s16le',
      lib.path(wav),
    ])
    wav.seconds = Number(
      (
        await run('ffprobe', [
          '-v',
          'error',
          '-show_entries',
          'format=duration',
          '-of',
          'default=nw=1:nk=1',
          lib.path(wav),
        ])
      ).toString(),
    )
    requireThat(
      wav.seconds > 0 && wav.seconds <= maxLineSeconds,
      '대사 하나에는 3분 이내의 영어 음성을 사용해 주세요.',
    )
    if (source === 'generated') wav.seconds = await shortenGeneratedEdges(lib.path(wav), dir, wav.seconds)
    const tool = lipsTool()
    let cues: Cues = []
    if (tool) {
      await writeFile(join(dir, 'words.txt'), text)
      const result = join(dir, 'cues.json')
      await run(tool, [
        '--threads',
        '2',
        '-f',
        'json',
        '-o',
        result,
        '-d',
        join(dir, 'words.txt'),
        lib.path(wav),
      ])
      cues = JSON.parse(await readFile(result, 'utf8')).mouthCues
      requireThat(
        Array.isArray(cues) && cues.length,
        '입 모양을 계산하지 못했습니다.',
      )
    } else {
      const pcm = await run('ffmpeg', [
        '-nostdin',
        '-loglevel',
        'error',
        '-i',
        lib.path(wav),
        '-f',
        's16le',
        '-ar',
        '8000',
        '-ac',
        '1',
        'pipe:1',
      ])
      // Use the level of this recording so softly recorded speech still
      // moves the mouth. Only the puppet changes, never the actual samples.
      const levels: number[] = []
      for (let i = 0; i < pcm.length; i += 800) {
        let sq = 0,
          n = 0
        for (let j = i; j + 1 < Math.min(i + 800, pcm.length); j += 2) {
          sq += pcm.readInt16LE(j) ** 2
          n++
        }
        levels.push(Math.sqrt(sq / Math.max(n, 1)))
      }
      const audible = levels.filter((level) => level > 20).sort((a, b) => a - b)
      const reference = audible[Math.floor(audible.length * 0.9)] ?? 0
      const floor = Math.max(20, Math.min(160, reference * 0.035))
      levels.forEach((level, index) => {
        const value = level < floor ? 'X' : level < reference * 0.55 ? 'C' : 'D'
        const end = Math.min((index + 1) * 800, pcm.length) / 16000
        const previous = cues.at(-1)
        if (previous?.value === value) previous.end = end
        else cues.push({ start: index * 0.05, end, value })
      })
    }
    return {
      audio: wav,
      cues,
      lips: tool ? 'Rhubarb 1.14' : '음량 기반 입 움직임',
    }
  })
}
export async function windowsSpeech(lib: Library, text: string, lang = 'en') {
  return scratch(async (dir) => {
    await writeFile(join(dir, 'text.txt'), text)
    const asset = lib.allocate('wav')
    await run('powershell.exe', [
      '-NoProfile',
      '-NonInteractive',
      '-ExecutionPolicy',
      'Bypass',
      '-File',
      resolve(appDirectory, 'src/providers/speech/speak.ps1'),
      join(dir, 'text.txt'),
      lib.path(asset),
      lang,
    ])
    return asset
  })
}
export async function importFromPath(
  lib: Library,
  path: string,
  kind: 'audio' | 'image',
) {
  requireThat(
    (await stat(path)).size <= 48 * 1024 * 1024,
    '파일 크기가 48 MiB를 넘습니다.',
  )
  return importMedia(
    lib,
    { name: path, data: (await readFile(path)).toString('base64') },
    kind,
  )
}
export async function sampleFromLine(
  lib: Library,
  source: Asset,
  start: number,
  end: number,
) {
  const out = lib.allocate('wav')
  await segment(lib, source, start, end, lib.path(out))
  return { ...out, seconds: end - start, channels: 1 }
}
