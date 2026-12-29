// Windows & Linux integration: admin check, relaunch elevated, system proxy, running processes.
import { execFile, spawn } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, readlinkSync } from 'node:fs'
import { createServer } from 'node:net'
import { networkInterfaces } from 'node:os'
import { promisify } from 'node:util'
import type { RunningProcess } from '../shared/types'

const exec = promisify(execFile)
const isWin = process.platform === 'win32'

function powershell(script: string): Promise<{ stdout: string }> {
  return exec('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script], {
    windowsHide: true,
    maxBuffer: 16 * 1024 * 1024
  })
}

function psQuote(s: string): string {
  return "'" + s.replace(/'/g, "''") + "'"
}

export async function isAdmin(): Promise<boolean> {
  if (!isWin) return typeof process.getuid === 'function' ? process.getuid() === 0 : false
  try {
    await exec('net', ['session'], { windowsHide: true })
    return true
  } catch {
    return false
  }
}

export async function relaunchAsAdmin(exe: string, args: string[]): Promise<void> {
  if (!isWin) {
    const envVars: string[] = []
    for (const k of ['DISPLAY', 'XAUTHORITY', 'WAYLAND_DISPLAY', 'XDG_RUNTIME_DIR', 'DBUS_SESSION_BUS_ADDRESS']) {
      if (process.env[k]) envVars.push(`${k}=${process.env[k]}`)
    }
    const cleanArgs = args.includes('--no-sandbox') ? args : ['--no-sandbox', ...args]
    const child = spawn('pkexec', ['env', ...envVars, exe, ...cleanArgs], { detached: true, stdio: 'ignore' })
    child.unref()
    return
  }
  const argList = args.length ? ` -ArgumentList ${args.map(psQuote).join(',')}` : ''
  await powershell(`Start-Process -FilePath ${psQuote(exe)}${argList} -Verb RunAs`)
}

export async function stopLeftoverEngines(paths: string[]): Promise<number> {
  if (!isWin) {
    const wanted = new Set(paths.filter(Boolean))
    let count = 0
    try {
      for (const entry of readdirSync('/proc')) {
        if (!/^\d+$/.test(entry)) continue
        const pid = Number(entry)
        if (pid === process.pid) continue
        try {
          const exePath = readlinkSync(`/proc/${entry}/exe`).replace(/ \(deleted\)$/, '')
          if (wanted.has(exePath)) {
            process.kill(pid, 'SIGKILL')
            count++
          }
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
    return count
  }
  const list = paths.map(psQuote).join(',')
  const { stdout } = await powershell(
    `$p = @(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.Path -and (@(${list}) -contains $_.Path) }); ` +
      `$p | Stop-Process -Force -ErrorAction SilentlyContinue; $p.Count`
  )
  return Number(stdout.trim()) || 0
}

export async function stopOrphans(exe: string, folder: string): Promise<number> {
  if (!isWin) {
    let count = 0
    try {
      for (const entry of readdirSync('/proc')) {
        if (!/^\d+$/.test(entry)) continue
        const pid = Number(entry)
        if (pid === process.pid) continue
        try {
          const exePath = readlinkSync(`/proc/${entry}/exe`).replace(/ \(deleted\)$/, '')
          if (exePath !== exe) continue
          const cmd = readFileSync(`/proc/${entry}/cmdline`, 'utf8').replace(/\0/g, ' ')
          if (!cmd.includes(folder)) continue
          const stat = readFileSync(`/proc/${entry}/stat`, 'utf8')
          const ppid = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1])
          if (ppid === 1) {
            process.kill(pid, 'SIGKILL')
            count++
          }
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
    return count
  }
  const { stdout } = await powershell(
    `$p = @(Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -eq ${psQuote(exe)} -and "$($_.CommandLine)".Contains(${psQuote(folder)}) -and -not (Get-Process -Id $_.ParentProcessId -ErrorAction SilentlyContinue) }); ` +
      `$p | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }; $p.Count`
  )
  return Number(stdout.trim()) || 0
}

export function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = createServer()
    srv.unref()
    srv.on('error', reject)
    srv.listen(0, '127.0.0.1', () => {
      const port = (srv.address() as { port: number }).port
      srv.close(() => resolve(port))
    })
  })
}

const INTERNET_SETTINGS = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Internet Settings'
const REFRESH = `
Add-Type -Namespace OryxOmni -Name WinInet -MemberDefinition '[DllImport("wininet.dll")] public static extern bool InternetSetOption(System.IntPtr h, int o, System.IntPtr b, int l);'
[void][OryxOmni.WinInet]::InternetSetOption([System.IntPtr]::Zero, 39, [System.IntPtr]::Zero, 0)
[void][OryxOmni.WinInet]::InternetSetOption([System.IntPtr]::Zero, 37, [System.IntPtr]::Zero, 0)
`

const RUN_ONCE = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\RunOnce'
const PROXY_CLEANUP_VALUE = 'OryxOmniClearProxy'

export function proxyCleanupCommand(port: number, settingsPath = INTERNET_SETTINGS): string {
  return `powershell -w hidden -nop -c "$p='${settingsPath}';if((gp $p).ProxyServer -eq '127.0.0.1:${port}'){sp $p ProxyEnable 0}"`
}

async function gsettings(...args: string[]): Promise<void> {
  await exec('gsettings', args).catch(() => undefined)
}

export async function setSystemProxy(port: number): Promise<void> {
  if (!isWin) {
    const p = String(port)
    await Promise.all([
      gsettings('set', 'org.gnome.system.proxy', 'mode', 'manual'),
      gsettings('set', 'org.gnome.system.proxy.http', 'host', '127.0.0.1'),
      gsettings('set', 'org.gnome.system.proxy.http', 'port', p),
      gsettings('set', 'org.gnome.system.proxy.https', 'host', '127.0.0.1'),
      gsettings('set', 'org.gnome.system.proxy.https', 'port', p),
      gsettings('set', 'org.gnome.system.proxy.socks', 'host', '127.0.0.1'),
      gsettings('set', 'org.gnome.system.proxy.socks', 'port', p),
      gsettings('set', 'org.gnome.system.proxy', 'ignore-hosts', "['localhost', '127.0.0.0/8', '10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '::1']")
    ])
    return
  }
  const private172 = Array.from({ length: 16 }, (_, i) => `172.${16 + i}.*`).join(';')
  const bypass = `localhost;127.*;10.*;${private172};192.168.*;<local>`
  await powershell(`
Set-ItemProperty -Path '${RUN_ONCE}' -Name ${PROXY_CLEANUP_VALUE} -Value ${psQuote(proxyCleanupCommand(port))}
Set-ItemProperty -Path '${INTERNET_SETTINGS}' -Name ProxyEnable -Value 1
Set-ItemProperty -Path '${INTERNET_SETTINGS}' -Name ProxyServer -Value '127.0.0.1:${port}'
Set-ItemProperty -Path '${INTERNET_SETTINGS}' -Name ProxyOverride -Value '${bypass}'
${REFRESH}`)
}

export async function clearSystemProxy(port: number): Promise<void> {
  if (!isWin) {
    try {
      const { stdout: host } = await exec('gsettings', ['get', 'org.gnome.system.proxy.http', 'host'])
      const { stdout: curPort } = await exec('gsettings', ['get', 'org.gnome.system.proxy.http', 'port'])
      if (host.trim().replace(/'/g, '') === '127.0.0.1' && Number(curPort.trim()) === port) {
        await gsettings('set', 'org.gnome.system.proxy', 'mode', 'none')
      }
    } catch {
      // ignore
    }
    return
  }
  await powershell(`
Remove-ItemProperty -Path '${RUN_ONCE}' -Name ${PROXY_CLEANUP_VALUE} -ErrorAction SilentlyContinue
$s = Get-ItemProperty -Path '${INTERNET_SETTINGS}'
if ($s.ProxyServer -eq '127.0.0.1:${port}') {
  Set-ItemProperty -Path '${INTERNET_SETTINGS}' -Name ProxyEnable -Value 0
  ${REFRESH}
}`)
}

export function hasInternetIpv6(realAdapter?: string, interfaces: ReturnType<typeof networkInterfaces> = networkInterfaces()): boolean {
  return !!internetIpv6(realAdapter, interfaces)
}

export function internetIpv6(realAdapter?: string, interfaces: ReturnType<typeof networkInterfaces> = networkInterfaces()): string | undefined {
  return Object.entries(interfaces)
    .filter(([name]) => (realAdapter ? name === realAdapter : name !== 'OryxOmni'))
    .flatMap(([, addresses]) => addresses ?? [])
    .find((a) => a.family === 'IPv6' && !a.internal && /^[23]/.test(a.address) && !/^(2001:0:|2002:)/i.test(a.address))?.address
}

export interface NetworkInfo {
  interfaceAlias?: string
  dnsServers: string[]
  otherTunnels: string[]
  defaultRoutes: string[]
  bindPhysical: boolean
  otherInterface?: string
}

async function linuxNetworkInfo(): Promise<NetworkInfo> {
  try {
    const { stdout } = await exec('ip', ['route', 'show', 'default'])
    const routes: { dev: string; metric: number }[] = []
    for (const line of stdout.split(/\r?\n/)) {
      const dev = line.match(/\bdev\s+(\S+)/)?.[1]
      if (!dev || dev === 'Bridge') continue
      const metric = Number(line.match(/\bmetric\s+(\d+)/)?.[1] ?? '0')
      routes.push({ dev, metric })
    }
    routes.sort((a, b) => a.metric - b.metric)
    const isTunnel = (d: string) => /^(tun|tap|wg|utun|ppp|zt|tailscale|warp)/i.test(d)
    const phys = routes.find((r) => !isTunnel(r.dev)) ?? routes[0]
    const tun = routes.filter((r) => isTunnel(r.dev))
    const dnsServers: string[] = []
    if (existsSync('/etc/resolv.conf')) {
      for (const line of readFileSync('/etc/resolv.conf', 'utf8').split(/\r?\n/)) {
        const m = line.match(/^\s*nameserver\s+(\d+\.\d+\.\d+\.\d+)/)
        if (m && !m[1].startsWith('127.')) dnsServers.push(m[1])
      }
    }
    return {
      interfaceAlias: phys?.dev,
      dnsServers,
      otherTunnels: tun.map((r) => r.dev),
      defaultRoutes: routes.map((r) => `${r.dev} (metric ${r.metric})`),
      bindPhysical: tun.length > 0,
      otherInterface: tun[0]?.dev
    }
  } catch {
    return { dnsServers: [], otherTunnels: [], defaultRoutes: [], bindPhysical: false }
  }
}

export async function networkInfo(): Promise<NetworkInfo> {
  if (!isWin) return linuxNetworkInfo()
  try {
    const { stdout } = await powershell(`
$phys = @(Get-NetAdapter -Physical -ErrorAction SilentlyContinue | Where-Object Status -eq 'Up')
$metric = { $_.RouteMetric + (Get-NetIPInterface -InterfaceIndex $_.ifIndex -AddressFamily IPv4 -ErrorAction SilentlyContinue).InterfaceMetric }
$routes = @(Get-NetRoute -DestinationPrefix '0.0.0.0/0' -ErrorAction SilentlyContinue | Where-Object { $_.InterfaceAlias -ne 'OryxOmni' })
$best = $routes | Where-Object { $phys.ifIndex -contains $_.ifIndex } | Sort-Object $metric | Select-Object -First 1
if (-not $best) { $best = $routes | Sort-Object $metric | Select-Object -First 1 }
$dns = @()
if ($best) { $dns = @((Get-DnsClientServerAddress -InterfaceIndex $best.ifIndex -AddressFamily IPv4).ServerAddresses) }
$virtual = @(Get-NetAdapter -ErrorAction SilentlyContinue | Where-Object { $_.Name -ne 'OryxOmni' -and ($phys.ifIndex -notcontains $_.ifIndex) -and $_.InterfaceDescription -notmatch 'Hyper-V|Loopback|Bluetooth|VirtualBox|VMware' })
$others = @($virtual | Where-Object { $_.Status -eq 'Up' } | ForEach-Object { "$($_.Name) ($($_.InterfaceDescription))" })
$tunnelRoutes = @($routes | Where-Object { $virtual.ifIndex -contains $_.ifIndex } | Sort-Object $metric)
$virtualRoute = $tunnelRoutes.Count -gt 0
$upTunnel = $tunnelRoutes | Where-Object { $i = $_.ifIndex; ($virtual | Where-Object ifIndex -eq $i).Status -eq 'Up' } | Select-Object -First 1
$otherIf = if ($upTunnel) { $upTunnel.InterfaceAlias } elseif ($tunnelRoutes.Count) { $tunnelRoutes[0].InterfaceAlias } else { ($virtual | Where-Object Status -eq 'Up' | Select-Object -First 1).Name }
$defaults = @($routes | Sort-Object $metric | ForEach-Object { "$($_.InterfaceAlias) (metric $(& $metric))" })
[pscustomobject]@{ alias = $best.InterfaceAlias; dns = $dns; others = $others; defaults = $defaults; virtualRoute = $virtualRoute; otherIf = $otherIf } | ConvertTo-Json -Compress`)
    const j = JSON.parse(stdout.trim() || '{}') as { alias?: string; dns?: string[] | string; others?: string[] | string; defaults?: string[] | string; virtualRoute?: boolean; otherIf?: string }
    const arr = (v?: string[] | string) => (Array.isArray(v) ? v : v ? [v] : [])
    const otherTunnels = arr(j.others)
    return {
      interfaceAlias: j.alias || undefined,
      dnsServers: arr(j.dns).filter((ip) => /^\d+\.\d+\.\d+\.\d+$/.test(ip)),
      otherTunnels,
      defaultRoutes: arr(j.defaults),
      bindPhysical: otherTunnels.length > 0 || !!j.virtualRoute,
      otherInterface: j.otherIf || undefined
    }
  } catch {
    return { dnsServers: [], otherTunnels: [], defaultRoutes: [], bindPhysical: false }
  }
}

export async function setHostRoutes(ips: string[], interfaceAlias: string, add: boolean): Promise<void> {
  if (!ips.length) return
  if (!isWin) {
    for (const ip of ips) {
      await exec('ip', ['route', add ? 'replace' : 'del', `${ip}/32`, 'dev', interfaceAlias]).catch(() => undefined)
    }
    return
  }
  const list = ips.map((ip) => psQuote(`${ip}/32`)).join(',')
  const alias = psQuote(interfaceAlias)
  await powershell(
    add
      ? `foreach ($p in @(${list})) { New-NetRoute -DestinationPrefix $p -InterfaceAlias ${alias} -NextHop 0.0.0.0 -RouteMetric 0 -PolicyStore ActiveStore -ErrorAction SilentlyContinue | Out-Null }`
      : `foreach ($p in @(${list})) { Remove-NetRoute -DestinationPrefix $p -InterfaceAlias ${alias} -Confirm:$false -ErrorAction SilentlyContinue }`
  )
}

export async function flushDns(): Promise<void> {
  if (!isWin) {
    await exec('resolvectl', ['flush-caches']).catch(() => undefined)
    return
  }
  await exec('ipconfig', ['/flushdns'], { windowsHide: true }).catch(() => undefined)
}

export async function listProcesses(): Promise<RunningProcess[]> {
  if (!isWin) {
    const seen = new Map<string, RunningProcess>()
    try {
      for (const entry of readdirSync('/proc')) {
        if (!/^\d+$/.test(entry)) continue
        try {
          const p = readlinkSync(`/proc/${entry}/exe`).replace(/ \(deleted\)$/, '')
          if (!p || p.startsWith('/usr/libexec/') || seen.has(p)) continue
          const name = p.split('/').pop() || p
          seen.set(p, { name, path: p })
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }
    return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
  }
  const { stdout } = await powershell(
    'Get-Process | Where-Object { $_.Path } | Select-Object ProcessName, Path | Sort-Object Path -Unique | ConvertTo-Json -Compress'
  )
  if (!stdout.trim()) return []
  const raw = JSON.parse(stdout) as { ProcessName: string; Path: string } | { ProcessName: string; Path: string }[]
  const items = Array.isArray(raw) ? raw : [raw]
  return items
    .filter((p) => !/^[a-z]:\\windows\\/i.test(p.Path))
    .map((p) => ({ name: p.Path.split('\\').pop() || p.ProcessName, path: p.Path }))
    .sort((a, b) => a.name.localeCompare(b.name))
}
