import { InputError, requireThat } from '../../utils/input'

export async function request(
  provider: 'ElevenLabs' | 'OpenAI' | 'Ideogram',
  key: string,
  path: string,
  body: FormData | object | undefined,
  receipt: { remote?: string },
  method = 'POST',
  signal?: AbortSignal,
) {
  const base = {
    ElevenLabs: 'https://api.elevenlabs.io/v1',
    OpenAI: 'https://api.openai.com/v1',
    Ideogram: 'https://api.ideogram.ai/v2',
  }[provider]
  const headers: Record<string, string> =
    provider === 'OpenAI'
      ? { Authorization: 'Bearer ' + key }
      : provider === 'Ideogram'
        ? { 'Api-Key': key }
        : { 'xi-api-key': key }
  if (body && !(body instanceof FormData))
    headers['Content-Type'] = 'application/json'
  let response: Response
  try {
    response = await fetch(base + path, {
      method,
      headers,
      body:
        body instanceof FormData
          ? body
          : body
            ? JSON.stringify(body)
            : undefined,
      redirect: 'error',
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(150000)]) : AbortSignal.timeout(150000),
    })
  } catch {
    throw new InputError(
      provider +
        ' 응답을 받지 못했습니다. 다시 승인하기 전에 서비스의 사용 기록을 확인해 주세요.',
      502,
    )
  }
  receipt.remote =
    response.headers.get('request-id') ||
    response.headers.get('x-request-id') ||
    undefined
  requireThat(
    response.ok || (method === 'DELETE' && response.status === 404),
    provider +
      ' 요청 실패 (HTTP ' +
      response.status +
      '). 계정 권한과 사용 기록을 확인해 주세요.',
    502,
  )
  return response
}
export async function downloadImage(address: string) {
  const url = new URL(address)
  requireThat(
    url.protocol === 'https:' &&
      (url.hostname === 'ideogram.ai' ||
        url.hostname.endsWith('.ideogram.ai')) &&
      !url.username &&
      !url.password,
    'Ideogram 이미지 결과 주소를 확인할 수 없습니다.',
  )
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(60000),
  })
  requireThat(response.ok, '이미지 결과를 저장하지 못했습니다.')
  return response
}
