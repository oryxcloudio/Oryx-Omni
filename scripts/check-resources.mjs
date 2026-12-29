// Run before every installer build: verifies required files exist in resources/ for the target OS.
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const isLinux = process.platform === 'linux' || process.env.TARGET_OS === 'linux'

const needed = isLinux
  ? [
      'core/sing-box',
      'xray/xray',
      'free/bridge-free',
      'proton/bridge-proton',
      'rules/geoip-ir.srs',
      'rules/geosite-ir.srs',
      'rules/geoip-ru.srs',
      'rules/geosite-category-ru.srs',
      'rules/geoip-cn.srs',
      'rules/geosite-cn.srs',
      'icon.png',
      'sni.txt'
    ]
  : [
      'core/sing-box.exe',
      'xray/xray.exe',
      'aether/aether.exe',
      'aether/pt/psiphon-tunnel-core.exe',
      'tor/tor.exe',
      'tor/lyrebird.exe',
      'tor/pt_config.json',
      'tor/geoip',
      'fox/bridge-fox.exe',
      'fox/LICENSE',
      'perapp/bridge-perapp.exe',
      'perapp/install-driver.ps1',
      'perapp/WindowsPacketFilter-3.6.2.1-x64.msi.bin',
      'perapp/WindowsPacketFilter-EULA.rtf',
      'hello/bridge-hello.exe',
      'free/bridge-free.exe',
      'lantern/bridge-lantern.exe',
      'proton/bridge-proton.exe',
      'ownways/masterdnsvpn.exe',
      'ownways/masterdnsvpn.toml',
      'ownways/mhrv-rs.exe',
      'ownways/Code.gs',
      'rules/geoip-ir.srs',
      'rules/geosite-ir.srs',
      'rules/geoip-ru.srs',
      'rules/geosite-category-ru.srs',
      'rules/geoip-cn.srs',
      'rules/geosite-cn.srs',
      'icon.png',
      'sni.txt'
    ]

const missing = needed.filter((f) => {
  const p = join(root, 'resources', f)
  return !existsSync(p) || statSync(p).size === 0
})

if (missing.length) {
  console.error(`Missing from resources/: ${missing.join(', ')}. Run: npm run fetch-core`)
  process.exit(1)
}

const stray = readdirSync(join(root, 'resources'), { recursive: true }).filter((f) => /(~|\.(bak|old|tmp|orig))$/i.test(String(f)))
if (stray.length) {
  console.error(`Left over in resources/, delete before building: ${stray.join(', ')}`)
  process.exit(1)
}

console.log(`resources/: all ${needed.length} required ${isLinux ? 'Linux' : 'Windows'} files are ready`)
