const keys = {
  ElevenLabs: 'ELEVENLABS_API_KEY',
  OpenAI: 'OPENAI_API_KEY',
  Ideogram: 'IDEOGRAM_API_KEY',
}
export type Provider = keyof typeof keys
export const limit = () =>
  Math.max(0, Math.floor(Number(process.env.FAMTOON_MONTHLY_CALL_LIMIT) || 0))
export function serviceStatus() {
  return Object.fromEntries(
    Object.entries(keys).map(([name, key]) => [
      name,
      !!process.env[key] &&
        process.env.FAMTOON_EXTERNAL === 'approved' &&
        limit() > 0,
    ]),
  )
}
export const serviceKey = (provider: Provider) => process.env[keys[provider]]
