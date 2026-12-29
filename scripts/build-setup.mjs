// Builds "Oryx-Omni-<version>-windows-Setup.exe", the installer people download: Oryx Omni's own window
// (native/setup) with the electron-builder installer appended inside it. It is the only file a
// release needs: Oryx Omni's updater runs it silently (/S), and then it installs without its window.
// Run after electron-builder (npm run dist does). Needs Go 1.26 or newer.
import { execFileSync } from 'node:child_process'
import { closeSync, createReadStream, createWriteStream, existsSync, mkdirSync, openSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync, writeSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const version = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
const dist = join(root, 'dist')
const inner = join(dist, `Oryx-Omni-Update-${version}.exe`)
const out = join(dist, `Oryx-Omni-${version}-windows-Setup.exe`)
if (!existsSync(inner)) throw new Error(`${inner} is missing; run electron-builder first`)

/** The size of an installed Oryx Omni, so the window can show how far copying has got. */
function folderSize(dir) {
  let n = 0
  for (const e of readdirSync(dir, { withFileTypes: true })) n += e.isDirectory() ? folderSize(join(dir, e.name)) : statSync(join(dir, e.name)).size
  return n
}

async function ensureRcedit(cacheDir) {
  const winCodeSign = join(cacheDir, 'winCodeSign')
  if (existsSync(winCodeSign)) {
    const found = readdirSync(winCodeSign, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => join(winCodeSign, e.name, 'rcedit-x64.exe'))
      .find((p) => existsSync(p))
    if (found) return found
  }
  const cached = join(cacheDir, 'rcedit-x64.exe')
  if (existsSync(cached)) return cached
  mkdirSync(cacheDir, { recursive: true })
  for (const url of [
    'https://github.com/electron/rcedit/releases/download/v2.0.0/rcedit-x64.exe',
    'https://github.com/electron/rcedit/releases/download/v1.1.1/rcedit-x64.exe'
  ]) {
    console.log(`Downloading rcedit from ${url}`)
    const res = await fetch(url, { redirect: 'follow' })
    if (res.ok) {
      writeFileSync(cached, Buffer.from(await res.arrayBuffer()))
      return cached
    }
  }
  throw new Error('Could not find or download rcedit-x64.exe')
}

const go = process.env.GO || 'go'
const program = join(dist, 'setup-program.exe')
console.log('Building Oryx-Omni Windows Setup')
execFileSync(go, ['build', '-trimpath', '-ldflags', '-s -w -H windowsgui -buildid=', '-o', program, '.'], {
  cwd: join(root, 'native', 'setup'),
  env: { ...process.env, GOOS: 'windows', GOARCH: 'amd64', CGO_ENABLED: '0' },
  stdio: 'inherit'
})

// Set icon, manifest and version info on the setup wrapper executable.
const cache = process.env.ELECTRON_BUILDER_CACHE || join(process.env.LOCALAPPDATA || join(homedir(), 'AppData', 'Local'), 'electron-builder', 'Cache')
const rcedit = await ensureRcedit(cache)
const icon = existsSync(join(root, 'resources', 'icon.ico')) ? join(root, 'resources', 'icon.ico') : join(dist, '.icon-ico', 'icon.ico')
execFileSync(rcedit, [
  program,
  '--set-icon', icon,
  '--application-manifest', join(root, 'native', 'setup', 'setup.manifest'),
  '--set-file-version', version,
  '--set-product-version', version,
  '--set-version-string', 'FileDescription', 'Oryx Omni Setup',
  '--set-version-string', 'ProductName', 'Oryx Omni',
  '--set-version-string', 'CompanyName', 'oryxcloudio',
  '--set-version-string', 'LegalCopyright', 'Copyright (C) 2026 oryxcloudio. GPL-3.0-or-later',
  '--set-version-string', 'OriginalFilename', `Oryx-Omni-${version}-windows-Setup.exe`
])

// [program][installer][meta][meta length][installer length]["BRSETUP1"], as native/setup/payload.go reads it.
const meta = Buffer.from(JSON.stringify({ version, unpacked: folderSize(join(dist, 'win-unpacked')) }))
const innerSize = statSync(inner).size
await pipeline(createReadStream(program), createWriteStream(out))
await pipeline(createReadStream(inner), createWriteStream(out, { flags: 'a' }))
const tail = Buffer.alloc(24)
tail.writeBigUInt64LE(BigInt(meta.length), 0)
tail.writeBigUInt64LE(BigInt(innerSize), 8)
tail.write('BRSETUP1', 16, 'ascii')
const fd = openSync(out, 'a')
writeSync(fd, meta)
writeSync(fd, tail)
closeSync(fd)
rmSync(program)
console.log(`${out} (${(statSync(out).size / 1e6).toFixed(1)} MB)`)