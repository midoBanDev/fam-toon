export class InputError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message)
  }
}
export function requireThat(
  condition: unknown,
  message: string,
  status = 400,
): asserts condition {
  if (!condition) throw new InputError(message, status)
}
export function str(value: unknown, limit: number, required = false) {
  requireThat(
    typeof value === 'string' && value.length <= limit,
    '입력한 글의 형식이나 길이를 확인해 주세요.',
  )
  const result = value.trim()
  requireThat(!required || result, '필수 항목을 입력해 주세요.')
  return result
}
