import { useCallback, useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { ArrowDown, ArrowUp, Download, Heart, PanelLeftClose, PanelLeftOpen, Send } from 'lucide-react'
import { AppWindow, GearSix, Gauge, Gift, GlobeHemisphereWest, Scroll, SquaresFour, type Icon as PhosphorIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import type { AppState, CoreStatus, LogLine, TrafficStats, UpdateStatus } from '../../shared/types'
import { errorMessage, speed } from './format'
import { cn } from '@/lib/utils'
import { isRtl, setLanguage, t } from './i18n'
import { OryxLogo, Flag, StatusDot, WarpMark, warpLocation, type Tone } from '@/components/common'
import { hopName } from '@/components/Ways'
import { Toaster } from '@/components/ui/misc'
import { openGithub, openTelegram, TelegramInvite } from '@/components/TelegramInvite'
import { DonateDialog } from '@/components/DonateCard'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { Home } from './pages/Home'
import { Servers } from './pages/Servers'
import { Free } from './pages/Free'
import { Apps } from './pages/Apps'
import { Logs } from './pages/Logs'
import { Tools } from './pages/Tools'
import { SettingsPage } from './pages/Settings'

export const api = window.bridge

export type Page = 'home' | 'free' | 'servers' | 'apps' | 'tools' | 'logs' | 'settings'

export interface PageProps {
  state: AppState
  status: CoreStatus
  stats?: TrafficStats
  logs: LogLine[]
  update: UpdateStatus
  run: <T>(fn: () => Promise<T>, success?: (r: T) => string | undefined) => Promise<void>
  go: (page: Page, tab?: string) => void
  tab?: string
}

function GithubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden>
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  )
}

const NAV: { id: Page; label: string; icon: PhosphorIcon }[] = [
  { id: 'home', label: 'Dashboard', icon: SquaresFour },
  { id: 'free', label: 'Free', icon: Gift },
  { id: 'servers', label: 'Servers', icon: GlobeHemisphereWest },
  { id: 'apps', label: 'Apps', icon: AppWindow },
  { id: 'tools', label: 'Tools', icon: Gauge },
  { id: 'logs', label: 'Logs', icon: Scroll },
  { id: 'settings', label: 'Settings', icon: GearSix }
]

export function connectionSummary(status: CoreStatus): { tone: Tone; label: string } {
  if (status.state === 'running') {
    if (status.health?.server?.ok === false) return { tone: 'warning', label: t('Server not responding') }
    return { tone: 'success', label: t('Protected') }
  }
  if (status.state === 'starting') return { tone: 'primary', label: t('Connecting…') }
  if (status.state === 'stopping') return { tone: 'primary', label: t('Disconnecting…') }
  return { tone: 'muted', label: t('Not connected') }
}

const COLLAPSED_KEY = 'oryxomni.sidebarCollapsed'
const NARROW = '(max-width: 960px)'

function useCollapsed(): [boolean, () => void] {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches)
  const [narrowOpen, setNarrowOpen] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia(NARROW)
    const onChange = () => {
      setNarrow(mq.matches)
      setNarrowOpen(false)
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === '1'
    } catch {
      return false
    }
  })
  const toggle = useCallback(() => {
    if (window.matchMedia(NARROW).matches) return setNarrowOpen((o) => !o)
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSED_KEY, c ? '0' : '1')
      } catch {
        // ignore
      }
      return !c
    })
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'b') {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle])
  return [narrow ? !narrowOpen : collapsed, toggle]
}

function SideTip({ show, label, children }: { show: boolean; label: ReactNode; children: ReactElement }) {
  if (!show) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={isRtl() ? 'left' : 'right'}>{label}</TooltipContent>
    </Tooltip>
  )
}

function errorToast(openLogs: () => void) {
  return { duration: 8000, closeButton: true, action: { label: t('Logs'), onClick: openLogs } }
}

export function App() {
  const [page, setPage] = useState<Page>('home')
  const [tab, setTab] = useState<string>()
  const [donateOpen, setDonateOpen] = useState(false)
  const pageRef = useRef(page)
  pageRef.current = page
  const [collapsed, toggleCollapsed] = useCollapsed()
  const [state, setState] = useState<AppState>()
  const [status, setStatus] = useState<CoreStatus>({ state: 'stopped' })
  const [stats, setStats] = useState<TrafficStats>()
  const [logs, setLogs] = useState<LogLine[]>([])
  const [update, setUpdate] = useState<UpdateStatus>({ state: 'idle', current: '' })

  useEffect(() => {
    void api.getState().then(setState)
    void api.getStatus().then(setStatus)
    void api.getLogs().then(setLogs)
    void api.getUpdate().then(setUpdate)
    const offs = [
      api.onState(setState),
      api.onStatus((s) => {
        setStatus(s)
        if (s.state === 'stopped') setStats(undefined)
        if (s.error && pageRef.current !== 'home') toast.error(t(s.error), errorToast(() => setPage('logs')))
      }),
      api.onStats(setStats),
      api.onLogs((lines) => setLogs((prev) => [...prev, ...lines].slice(-1000))),
      api.onResync(() => {
        void api.getStatus().then((s) => {
          setStatus(s)
          if (s.state === 'stopped') setStats(undefined)
        })
        void api.getLogs().then(setLogs)
      }),
      api.onUpdate(setUpdate)
    ]
    return () => offs.forEach((off) => off())
  }, [])

  const run = useCallback<PageProps['run']>(async (fn, success) => {
    try {
      const r = await fn()
      const msg = success?.(r)
      if (msg) toast.success(msg)
    } catch (e) {
      toast.error(errorMessage(e), errorToast(() => setPage('logs')))
    }
  }, [])

  if (!state) return <div className="text-muted-foreground p-10">{t('Loading…')}</div>

  setLanguage(state.settings.language ?? 'en')
  const props: PageProps = {
    state,
    status,
    stats,
    logs,
    update,
    run,
    go: (p: Page, t?: string) => {
      setPage(p)
      setTab(t)
    },
    tab
  }
  const summary = connectionSummary(status)
  const server = state.servers.find((s) => s.id === (status.serverId ?? state.selectedServerId))
  const serverLabel = server
    ? server.way
      ? (server.way.hops.length ? server.way.hops : (status.hops ?? [])).map((h) => hopName(h, state.servers)).join(' + ') ||
        (server.protocol === 'autofree' ? t('Auto connection') : t('Emergency mode'))
      : server.name
    : t('No server selected')

  return (
    <TooltipProvider delayDuration={260}>
      <div className="flex h-full">
        <aside
          className={cn(
            'bg-sidebar/95 border-sidebar-border relative flex shrink-0 flex-col overflow-hidden border-e py-4 backdrop-blur-xl transition-[width,padding] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
            collapsed ? 'w-[70px] px-2' : 'w-60 px-3'
          )}
        >
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/70 to-transparent" />

          {collapsed ? (
            <div className="mb-5 flex justify-center">
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={toggleCollapsed}
                    aria-label={t('Expand sidebar')}
                    className="group/logo hover:bg-sidebar-accent relative flex size-10 cursor-pointer items-center justify-center rounded-xl transition-all duration-250"
                  >
                    <OryxLogo className="size-8 drop-shadow-[0_0_12px_color-mix(in_oklch,var(--primary)_55%,transparent)] transition-opacity duration-200 group-hover/logo:opacity-0 group-focus-visible/logo:opacity-0" />
                    <PanelLeftOpen className="text-foreground absolute size-4 opacity-0 transition-opacity duration-200 group-hover/logo:opacity-100 group-focus-visible/logo:opacity-100" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side={isRtl() ? 'left' : 'right'}>{t('Expand (Ctrl+B)')}</TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-primary/20 bg-gradient-to-br from-primary/14 via-card/60 to-transparent p-2.5 transition-colors duration-300 hover:border-primary/35">
              <OryxLogo className="size-9 drop-shadow-[0_0_16px_color-mix(in_oklch,var(--primary)_60%,transparent)]" />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-[15px] font-bold tracking-tight text-foreground">{t('Oryx Omni')}</span>
                </div>
                {update.current && (
                  <div className="text-brand/85 tabular mt-0.5 text-[11px] font-medium" dir="ltr">
                    v{update.current}
                  </div>
                )}
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={toggleCollapsed}
                    aria-label={t('Collapse sidebar')}
                    className="text-muted-foreground hover:text-foreground hover:bg-sidebar-accent flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors duration-200"
                  >
                    <PanelLeftClose className="size-4" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side={isRtl() ? 'left' : 'right'}>{t('Collapse (Ctrl+B)')}</TooltipContent>
              </Tooltip>
            </div>
          )}

          <nav className="flex flex-col gap-1">
            {NAV.map(({ id, label, icon: Icon }) => {
              const active = page === id
              return (
                <SideTip key={id} show={collapsed} label={t(label)}>
                  <button
                    onClick={() => props.go(id)}
                    aria-label={t(label)}
                    className={cn(
                      'relative flex h-10 cursor-pointer items-center gap-3 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]',
                      collapsed ? 'justify-center px-0' : 'px-3',
                      active
                        ? 'border border-primary/30 bg-gradient-to-r from-primary/22 via-primary/10 to-transparent text-foreground shadow-[inset_0_1px_0_oklch(1_0_0/8%)]'
                        : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/70 hover:text-foreground border border-transparent hover:translate-x-0.5 rtl:hover:-translate-x-0.5'
                    )}
                  >
                    {active && !collapsed && (
                      <span aria-hidden className="bg-brand absolute inset-y-2 start-0.5 w-[3px] rounded-full shadow-[0_0_10px_var(--brand)]" />
                    )}
                    <Icon className={cn('size-[19px] shrink-0 transition-transform duration-250', active && 'text-brand scale-105')} weight={active ? 'fill' : 'regular'} />
                    {!collapsed && t(label)}
                  </button>
                </SideTip>
              )
            })}
          </nav>

          <div className="mt-auto flex flex-col gap-2">
            <UpdateCard update={update} run={run} collapsed={collapsed} />
            {collapsed ? (
              <SideTip
                show
                label={
                  <span>
                    {summary.label}
                    {server ? ` · ${server.name}` : ''}
                    {status.state === 'running' && stats ? ` · ↓ ${speed(stats.downSpeed)}` : ''}
                  </span>
                }
              >
                <button
                  onClick={() => setPage('home')}
                  aria-label={summary.label}
                  className="bg-card/80 hover:border-brand/45 flex h-11 cursor-pointer items-center justify-center rounded-xl border transition-all duration-250"
                >
                  <StatusDot tone={summary.tone} pulse={summary.tone === 'primary'} />
                </button>
              </SideTip>
            ) : (
              <button
                onClick={() => setPage('home')}
                className="bg-card/80 hover:border-brand/45 flex cursor-pointer flex-col gap-1 rounded-xl border p-3 text-start transition-all duration-250"
              >
                <div className="flex items-center gap-2 text-sm font-medium">
                  <StatusDot tone={summary.tone} pulse={summary.tone === 'primary'} />
                  {summary.label}
                </div>
                <div className="text-muted-foreground flex min-w-0 items-center gap-1.5 text-xs">
                  {status.state === 'running' &&
                    (status.warp ? (
                      <WarpMark code={status.exit?.countryCode ?? warpLocation(state.settings.warpPsiphon)} />
                    ) : (
                      status.exit && <Flag code={status.exit.countryCode} className="h-3 w-4" />
                    ))}
                  <span className="truncate">{serverLabel}</span>
                </div>
                {status.state === 'running' && (
                  <div className="tabular mt-1.5 grid grid-cols-2 gap-2 border-t pt-2 text-xs">
                    <span className="flex items-center gap-1" title={t('Download speed')}>
                      <ArrowDown className="text-brand size-3.5" />
                      {stats ? speed(stats.downSpeed) : '-'}
                    </span>
                    <span className="flex items-center gap-1" title={t('Upload speed')}>
                      <ArrowUp className="text-muted-foreground size-3.5" />
                      {stats ? speed(stats.upSpeed) : '-'}
                    </span>
                  </div>
                )}
              </button>
            )}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <header className="border-border/70 bg-background/65 flex h-13 shrink-0 items-center justify-between gap-3 border-b px-6 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setPage('home')}
              className="hover:bg-accent/60 hover:border-brand/35 flex min-w-0 cursor-pointer items-center gap-2.5 rounded-full border border-border/80 bg-card/70 px-3 py-1 text-xs transition-all duration-250"
            >
              <StatusDot tone={summary.tone} pulse={summary.tone === 'primary'} />
              <span className="font-medium text-foreground">{summary.label}</span>
              <span className="text-muted-foreground hidden truncate sm:inline">· {serverLabel}</span>
              {status.state === 'running' && stats && (
                <span className="text-brand tabular hidden items-center gap-2 border-s border-border/70 ps-2 md:inline-flex" dir="ltr">
                  <span>↓ {speed(stats.downSpeed)}</span>
                  <span className="text-muted-foreground">↑ {speed(stats.upSpeed)}</span>
                </span>
              )}
            </button>

            <div className="flex shrink-0 items-center gap-1.5">
              <Button variant="ghost" size="sm" onClick={openTelegram} className="text-muted-foreground hover:text-brand h-8 gap-1.5 px-2.5">
                <Send className="size-3.5" />
                <span className="hidden sm:inline">@Oryxpln</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={openGithub} className="text-muted-foreground hover:text-foreground h-8 gap-1.5 px-2.5" title="GitHub">
                <GithubMark className="size-3.5" />
                <span className="hidden md:inline">GitHub</span>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDonateOpen(true)}
                className="border-primary/35 bg-primary/10 text-brand hover:bg-primary/20 hover:text-foreground h-8 gap-1.5 px-3"
              >
                <Heart className="size-3.5 fill-current" />
                <span>{t('Support')}</span>
              </Button>
            </div>
          </header>

          <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto">
            <div key={page} className="animate-page-in mx-auto max-w-5xl px-8 pt-6 pb-8">
              {page === 'home' && <Home {...props} />}
              {page === 'free' && <Free {...props} />}
              {page === 'servers' && <Servers {...props} />}
              {page === 'apps' && <Apps {...props} />}
              {page === 'logs' && <Logs {...props} />}
              {page === 'tools' && <Tools {...props} />}
              {page === 'settings' && <SettingsPage {...props} />}
            </div>
          </main>
        </div>
      </div>
      <Toaster />
      <TelegramInvite />
      <DonateDialog open={donateOpen} onOpenChange={setDonateOpen} />
    </TooltipProvider>
  )
}

function UpdateCard({ update, run, collapsed }: { update: UpdateStatus; run: PageProps['run']; collapsed: boolean }) {
  const u = update.update
  if (!u || !['available', 'downloading', 'installing'].includes(update.state)) return null
  const pct = Math.round((update.progress ?? 0) * 100)
  if (collapsed) {
    const busy = update.state !== 'available'
    return (
      <SideTip
        show
        label={
          busy
            ? t('Updating to Oryx Omni {version}… {pct}%', { version: u.version, pct })
            : t('Oryx Omni {version} is available: install and restart', { version: u.version })
        }
      >
        <button
          disabled={busy}
          onClick={() => run(() => api.installUpdate())}
          aria-label={t('Install update')}
          className="border-brand/35 bg-primary/12 text-brand relative flex h-10 cursor-pointer items-center justify-center rounded-xl border transition-all duration-250 disabled:cursor-default"
        >
          <Download className={cn('size-4', busy && 'animate-pulse')} />
          <span className="bg-primary absolute top-1.5 end-1.5 size-2 rounded-full" />
        </button>
      </SideTip>
    )
  }
  return (
    <div className="border-brand/35 bg-primary/10 rounded-xl border p-3 text-xs">
      <div className="flex items-center gap-2 text-sm font-medium">
        <Download className="text-brand size-4" />
        {t('Update available')}
      </div>
      <div className="text-muted-foreground mt-0.5 flex items-center justify-between gap-2">
        <span>
          {t('Oryx Omni')} {u.version}
        </span>
        <button className="hover:text-brand cursor-pointer underline-offset-2 hover:underline" onClick={() => run(() => api.openUpdatePage())}>
          {t("What's new")}
        </button>
      </div>
      {update.state === 'available' ? (
        <Button size="sm" className="mt-2.5 w-full" onClick={() => run(() => api.installUpdate())}>
          {t('Install and restart')}
        </Button>
      ) : (
        <>
          <Progress value={pct} className="mt-2.5" />
          <div className="text-muted-foreground tabular mt-1.5">
            {update.state === 'installing' ? t('Installing, Oryx Omni will reopen…') : `Downloading… ${pct}%`}
          </div>
        </>
      )}
    </div>
  )
}
