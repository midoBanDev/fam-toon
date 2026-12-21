import { readFile } from 'node:fs/promises'
import { ff } from './media'
import { requireThat } from '../repo/storage'
import type { PhotoStudy, PhotoTraits } from '../types/characters'
import pico from '../../../providers/vision/pico/pico.cjs'

type RGB = [number, number, number]
type Focus = { x: number; y: number; size: number }
type Face = { x: number; y: number; width: number }
let classifier: ReturnType<typeof pico.unpack_cascade> | undefined

async function locate(bytes: Buffer, width: number, height: number, focus?: Focus): Promise<Face> {
  if (focus !== undefined) {
    requireThat(focus && [focus.x, focus.y, focus.size].every(Number.isFinite) &&
      focus.x >= 0 && focus.x <= 1 && focus.y >= 0 && focus.y <= 1 &&
      focus.size >= 0.12 && focus.size <= 0.95, '사진 안에서 얼굴 위치와 크기를 지정해 주세요.')
    return {x: focus.x * (width - 1), y: focus.y * (height - 1), width: focus.size * Math.min(width, height)}
  }
  if (!classifier) classifier = pico.unpack_cascade(new Int8Array(
    await readFile(new URL('../../../providers/vision/pico/facefinder', import.meta.url))))
  const gray = new Uint8Array(width * height)
  for (let i = 0; i < gray.length; i++) {
    gray[i] = (2 * bytes[3 * i] + 7 * bytes[3 * i + 1] + bytes[3 * i + 2]) / 10
  }
  const all = pico.run_cascade({pixels: gray, nrows: height, ncols: width, ldim: width}, classifier,
    {minsize: 26, maxsize: Math.min(width, height), scalefactor: 1.1, shiftfactor: 0.09})
  const faces = pico.cluster_detections(all, 0.2).filter(d => d[3] >= 12)
  requireThat(faces.length === 1, faces.length ? '여러 얼굴이 보입니다. 만들 사람의 얼굴 위치를 지정해 주세요.' :
    '얼굴을 찾기 어렵습니다. 사진에서 얼굴 위치를 직접 지정해 주세요.')
  const [y, x, size] = faces[0]
  return {x, y, width: size}
}

const distance = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const luminance = ([r, g, b]: RGB) => (r * 0.299 + g * 0.587 + b * 0.114)
const hex = (rgb: RGB) => '#' + rgb.map(c => c.toString(16).padStart(2, '0')).join('')

export async function studyPhoto(path: string, focus?: Focus): Promise<PhotoStudy> {
  // Only normalized library PNGs reach here. Preserve aspect ratio and let the PPM header carry dimensions.
  const ppm = await ff(['-i', path, '-frames:v', '1', '-vf', 'scale=384:384:force_original_aspect_ratio=decrease',
    '-pix_fmt', 'rgb24', '-vcodec', 'ppm', '-f', 'image2pipe', 'pipe:1'])
  const header = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(ppm.subarray(0, 64).toString('ascii'))
  requireThat(header, '사진을 읽을 수 없습니다.')
  const w = Number(header[1]), h = Number(header[2]), pixels = ppm.subarray(header[0].length)
  requireThat(w >= 16 && h >= 16 && pixels.length === w * h * 3, '얼굴이 보이는 더 큰 사진을 선택해 주세요.')
  const face = await locate(pixels, w, h, focus)
  // Coordinates below are relative to the detected face. Use the dominant color bin in each patch
  // to reduce the influence of shadows, eyelashes and a few background pixels.
  function patch(cx: number, cy: number, radius: number): RGB {
    const centerX = face.x + face.width * cx, centerY = face.y + face.width * cy
    const bins = new Map<number, [number, number, number, number]>()
    const clamp = (v: number, limit: number) => Math.max(0, Math.min(limit - 1, Math.round(v)))
    const step = Math.max(1, Math.floor(face.width * radius / 6))
    for (let y = clamp(centerY - radius * face.width, h); y <= clamp(centerY + radius * face.width, h); y += step) {
      for (let x = clamp(centerX - radius * face.width, w); x <= clamp(centerX + radius * face.width, w); x += step) {
        const i = 3 * (y * w + x), r = pixels[i], g = pixels[i + 1], b = pixels[i + 2]
        const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
        const bin = bins.get(key) ?? [0, 0, 0, 0]
        bin[0]++; bin[1] += r; bin[2] += g; bin[3] += b
        bins.set(key, bin)
      }
    }
    const [count, r, g, b] = [...bins.values()].sort((a, b) => b[0] - a[0])[0]
    return [Math.round(r / count), Math.round(g / count), Math.round(b / count)]
  }
  const cheekA = patch(-0.17, 0.1, 0.06), cheekB = patch(0.17, 0.1, 0.06)
  const skin: RGB = cheekA.map((c, i) => Math.round((c + cheekB[i]) / 2)) as RGB
  const hair = [patch(-0.23,-0.32,0.09), patch(0,-0.44,0.1), patch(0.24,-0.32,0.09)]
    .sort((a,b) => luminance(a) - luminance(b))[1]
  // Sample both shoulders below the neckline; the middle often contains a collar, zipper or scarf.
  const shoulders = [-0.62, -0.42, 0.42, 0.62].flatMap(x =>
    [1.15, 1.38, 1.6].map(y => patch(x, y, 0.09)))
  const chromaOf = (c: RGB) => Math.max(...c) - Math.min(...c)
  const colored = shoulders.filter(c => chromaOf(c) > 48 && distance(c, skin) > 52)
  const swatches = colored.length >= 4 ? colored : shoulders
  const shirt = swatches.reduce((best, c) =>
    swatches.filter(other => distance(other, c) < 60).length >
    swatches.filter(other => distance(other, best) < 60).length ? c : best)

  const matchesHair = (color: RGB) => distance(color, hair) < 62 && distance(color, hair) + 14 < distance(color, skin)
  const sideHairAt = (y: number) => [-0.43, 0.43].some(x => matchesHair(patch(x, y, 0.06)))
  const hairShape: PhotoTraits['hairShape'] = distance(skin, hair) < 38 ? 'cropped' :
    sideHairAt(0.55) ? 'long' : sideHairAt(0.24) ? 'bob' : 'short'
  const cheekWidth = (y: number) => [0.2,0.29,0.37,0.44].filter(x =>
    [-x,x].some(side => distance(patch(side, y, 0.035), skin) < 66)).length
  const jaw = cheekWidth(0.32), cheek = cheekWidth(0.09)
  const faceShape: PhotoTraits['faceShape'] = jaw >= cheek && cheek >= 3 ? 'angular' :
    jaw + 1 >= cheek ? 'round' : 'oval'
  const contrast = Math.abs(luminance(hair) - luminance(skin))
  const chroma = Math.max(...shirt) - Math.min(...shirt)
  const recommended = chroma > 120 ? 'paper' : contrast > 120 ? 'ink' :
    chroma < 28 ? 'pixel' : contrast < 53 ? 'clay' : 'storybook'
  return {traits: {skin: hex(skin), hair: hex(hair), shirt: hex(shirt), hairShape, faceShape}, recommended}
}
