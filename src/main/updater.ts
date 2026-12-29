// Checks GitHub Releases for a newer Oryx Omni and installs it when the user asks.
import { spawn } from 'node:child_process'
import { chmodSync } from 'node:fs'
import { app, shell } from 'electron'
import type { UpdateStatus } from '../shared/types'
import { isNewer } from '../shared/version'
import type { Fetcher } from './download'

const REPO = 'oryxcloudio/Oryx-Omni'

interface GithubRelease {
  tag_name: string
  name?: string
  body?: string
  html_url: string
  draft?: boolean
  prerelease?: boolean
  assets: { name: string; browser_download_url: string; size: number; digest?: string | null }[]
}

export interface Release {
  version: string
  title: string
  notes: string
  pageUrl: string
  installerUrl?: string
  size?: number
  sha256?: string
}

export async function latestRelease(get: Fetcher): Promise<Release> {
  const res = await get(`https://api.github.com/repos/${REPO}/releases/latest`, {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': `Oryx-Omni/${app.getVersion()}` }
  })
  if (!res.ok) throw new Error(`GitHub answered HTTP ${res.status}`)
  const r = (await res.json()) as GithubRelease
  const version = r.tag_name.replace(/^v/, '')
  const asset =
    process.platform === 'linux'
      ? r.assets.find((a) => /\.AppImage$/i.test(a.name)) ?? r.assets.find((a) => /\.deb$/i.test(a.name))
      : r.assets.find((a) => /^Oryx[ .-]?Omni.*Setup.*\.exe$/i.test(a.name)) ?? r.assets.find((a) => /\.exe$/i.test(a.name))
  return {
    version,
    title: r.name || `Oryx Omni ${version}`,
    notes: r.body || '',
    pageUrl: r.html_url,
    installerUrl: asset?.browser_download_url,
    size: asset?.size,
    sha256: asset?.digest?.match(/^sha256:([0-9a-f]{64})$/i)?.[1]
  }
}

export async function checkForUpdate(get: Fetcher, current = app.getVersion()): Promise<UpdateStatus> {
  const update = await latestRelease(get)
  return {
    state: isNewer(update.version, current) ? 'available' : 'latest',
    current,
    checkedAt: Date.now(),
    ...(isNewer(update.version, current) ? { update } : {})
  }
}

export function runInstaller(file: string): void {
  if (process.platform === 'linux') {
    if (/\.AppImage$/i.test(file)) {
      try { chmodSync(file, 0o755) } catch {}
    }
    shell.showItemInFolder(file)
    return
  }
  spawn(file, ['/S', '--force-run'], { detached: true, stdio: 'ignore' }).unref()
}
