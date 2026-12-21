import { fileURLToPath } from 'node:url'
import { join, resolve } from 'node:path'

// Configured relative paths are relative to the repository even when launched elsewhere.
export const appDirectory = fileURLToPath(new URL('../../../../', import.meta.url))

export function serverSettings() {
  const root = process.env.FAMTOON_DATA
    ? resolve(appDirectory, process.env.FAMTOON_DATA)
    : join(process.env.LOCALAPPDATA || appDirectory, 'FamToon', 'library')
  return { root, port: Number(process.env.FAMTOON_PORT || 4280) }
}

export const browserPath = () => process.env.FAMTOON_BROWSER
export const rhubarbPath = () => resolve(
  appDirectory,
  process.env.FAMTOON_RHUBARB || '.famtoon-tools/Rhubarb-Lip-Sync-1.14.0-Windows/rhubarb.exe',
)
