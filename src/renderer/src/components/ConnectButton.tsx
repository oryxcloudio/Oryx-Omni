import { Power } from 'lucide-react'
import { cn } from '@/lib/utils'
import { t } from '@/i18n'
import type { ButtonStyle } from '../../../shared/types'

export type ConnectState = 'off' | 'busy' | 'on'

export function ConnectButton({ look = 'dashboard', ...props }: { look?: ButtonStyle; state: ConnectState; label: string; disabled: boolean; onClick: () => void }) {
  return look === 'classic' ? <ClassicButton {...props} /> : <DashboardButton {...props} />
}

function DashboardButton({ state, label, disabled, onClick }: { state: ConnectState; label: string; disabled: boolean; onClick: () => void }) {
  const on = state === 'on'
  const busy = state === 'busy'
  return (
    <div className="relative flex size-56 shrink-0 items-center justify-center">
      {/* Ambient ruby or emerald halo with gentle breathing while idle/busy */}
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -inset-6 rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
          on
            ? 'bg-[radial-gradient(circle,oklch(0.72_0.18_152/26%)_0%,transparent_64%)] opacity-100'
            : busy
              ? 'animate-omni-breathe bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_38%,transparent)_0%,transparent_64%)]'
              : 'animate-omni-breathe bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_20%,transparent)_0%,transparent_62%)]'
        )}
      />
      <div
        aria-hidden
        className={cn(
          'absolute inset-2 rounded-full border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          on
            ? 'border-success/45 bg-success/[0.06] shadow-[inset_0_2px_10px_oklch(0_0_0/70%),0_0_32px_-6px_oklch(0.72_0.18_152/48%)]'
            : busy
              ? 'border-brand/50 bg-primary/[0.1] shadow-[inset_0_2px_10px_oklch(0_0_0/70%),0_0_28px_-6px_color-mix(in_oklch,var(--primary)_58%,transparent)]'
              : 'border-primary/28 bg-[linear-gradient(180deg,oklch(0.16_0.01_18)_0%,oklch(0.1_0.008_18)_100%)] shadow-[inset_0_2px_8px_oklch(0_0_0/75%),0_1px_0_oklch(1_0_0/5%)]'
        )}
      />
      {busy && (
        <svg viewBox="0 0 100 100" className="text-brand absolute inset-2 size-[calc(100%-1rem)] animate-spin [animation-duration:1.15s]" aria-hidden>
          <circle cx="50" cy="50" r="49" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeDasharray="68 241" />
        </svg>
      )}
      <button
        onClick={onClick}
        disabled={disabled}
        aria-label={on ? t('Disconnect') : busy ? label : t('Connect')}
        aria-pressed={on}
        className={cn(
          'group relative isolate flex size-42 cursor-pointer flex-col items-center justify-center gap-2.5 overflow-hidden rounded-full border outline-none',
          'transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:ring-4 focus-visible:ring-ring/40 hover:scale-[1.025] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50',
          on
            ? 'border-success/50 text-foreground bg-[radial-gradient(circle_at_50%_18%,oklch(0.24_0.04_152)_0%,oklch(0.14_0.015_155)_58%,oklch(0.11_0.01_155)_100%)] shadow-[inset_0_1px_0_oklch(1_0_0/14%),0_12px_30px_-10px_oklch(0_0_0/90%)]'
            : busy
              ? 'border-brand/50 text-brand bg-[radial-gradient(circle_at_50%_18%,oklch(0.23_0.06_20)_0%,oklch(0.13_0.015_18)_62%,oklch(0.1_0.008_18)_100%)] shadow-[inset_0_1px_0_oklch(1_0_0/12%),0_12px_28px_-10px_oklch(0_0_0/90%)]'
              : 'border-primary/32 text-muted-foreground hover:border-brand/65 hover:text-foreground bg-[radial-gradient(circle_at_50%_15%,oklch(0.22_0.025_20)_0%,oklch(0.14_0.01_18)_58%,oklch(0.1_0.006_18)_100%)] shadow-[inset_0_1px_0_oklch(1_0_0/10%),0_14px_28px_-10px_oklch(0_0_0/92%)]'
        )}
      >
        <span aria-hidden className="pointer-events-none absolute inset-x-5 top-1 -z-10 h-1/3 rounded-full bg-[radial-gradient(ellipse_at_top,oklch(1_0_0/0.14),transparent_72%)]" />
        <span
          aria-hidden
          className={cn(
            'h-1.5 w-8 rounded-full transition-all duration-400 ease-[cubic-bezier(0.22,1,0.36,1)]',
            on
              ? 'bg-success w-10 shadow-[0_0_10px_oklch(0.78_0.2_152/90%),0_0_22px_oklch(0.75_0.2_152/55%)]'
              : busy
                ? 'bg-brand animate-pulse shadow-[0_0_10px_var(--brand)]'
                : 'bg-primary/55 group-hover:bg-brand group-hover:w-9 shadow-[0_0_8px_color-mix(in_oklch,var(--primary)_50%,transparent)]'
          )}
        />
        <Power
          className={cn(
            'size-10 transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] drop-shadow-[0_2px_4px_oklch(0_0_0/65%)] group-hover:scale-105',
            on ? 'text-success' : busy ? 'text-brand' : 'text-foreground/85 group-hover:text-brand'
          )}
          strokeWidth={2.2}
        />
        <span className="text-xs font-semibold tracking-wide uppercase drop-shadow-[0_1px_0_oklch(0_0_0/60%)]">{label}</span>
      </button>
    </div>
  )
}

function ClassicButton({ state, label, disabled, onClick }: { state: ConnectState; label: string; disabled: boolean; onClick: () => void }) {
  const on = state === 'on'
  const busy = state === 'busy'
  return (
    <div className="relative flex size-60 shrink-0 items-center justify-center">
      <div
        aria-hidden
        className={cn(
          'pointer-events-none absolute -inset-10 rounded-full bg-[radial-gradient(circle,color-mix(in_oklch,var(--primary)_36%,transparent)_0%,transparent_62%)] transition-opacity duration-700 ease-out',
          on ? 'opacity-100' : 'opacity-0'
        )}
      />
      <div
        aria-hidden
        className={cn(
          'absolute inset-2 rounded-full border transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
          on ? 'border-brand/45 bg-primary/12' : 'bg-card/60 border-primary/20',
          'shadow-[inset_0_2px_6px_oklch(0_0_0/55%),0_1px_0_oklch(1_0_0/5%)]'
        )}
      />
      {busy && (
        <svg viewBox="0 0 100 100" className="text-brand absolute inset-2 size-[calc(100%-1rem)] animate-spin [animation-duration:1.2s]" aria-hidden>
          <circle cx="50" cy="50" r="49.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeDasharray="56 253" />
        </svg>
      )}
      <button
        onClick={onClick}
        disabled={disabled}
        aria-label={on ? t('Disconnect') : busy ? label : t('Connect')}
        className={cn(
          'group relative isolate flex size-44 cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-full outline-none transition-all duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:ring-4 focus-visible:ring-ring/40 hover:scale-[1.025] active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-50',
          on
            ? 'text-primary-foreground shadow-[inset_0_1px_0_oklch(1_0_0/35%),inset_0_-10px_24px_oklch(0.24_0.16_20/55%),0_20px_46px_-12px_color-mix(in_oklch,var(--primary)_82%,transparent)]'
            : 'text-muted-foreground hover:text-brand shadow-[inset_0_1px_0_oklch(1_0_0/9%),inset_0_-10px_20px_oklch(0_0_0/45%),0_16px_32px_-16px_oklch(0_0_0/85%)]',
          busy && 'text-brand'
        )}
      >
        <span aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <span
            className={cn(
              'absolute inset-0 transition-opacity duration-500',
              'bg-[linear-gradient(180deg,oklch(0.23_0.015_18)_0%,oklch(0.14_0.01_18)_100%)]',
              on ? 'opacity-0' : 'opacity-100'
            )}
          />
          <span
            className={cn('absolute inset-0 bg-[linear-gradient(180deg,oklch(0.62_0.23_20)_0%,var(--primary)_45%,var(--primary-deep)_100%)] transition-opacity duration-500', on ? 'opacity-100' : 'opacity-0')}
          />
          <span
            className={cn(
              'absolute -inset-[35%] rotate-[25deg] blur-2xl transition-opacity duration-700',
              'bg-[conic-gradient(from_0deg,transparent_0deg,oklch(0.76_0.19_15/0.55)_70deg,transparent_150deg,transparent_210deg,oklch(0.45_0.24_355/0.55)_280deg,transparent_360deg)]',
              on ? 'opacity-100' : 'opacity-0'
            )}
          />
          <span className={cn('absolute inset-x-6 top-1.5 h-1/2 rounded-full bg-[radial-gradient(ellipse_at_top,oklch(1_0_0/0.28),transparent_70%)]', on ? 'opacity-100' : 'opacity-40')} />
        </span>
        <Power className="size-10 transition-transform duration-300 group-hover:scale-105 drop-shadow-[0_1px_1px_oklch(0_0_0/30%)]" strokeWidth={2.25} />
        <span className={cn('text-xs font-semibold tracking-wide uppercase', !on && !busy && 'group-hover:text-foreground')}>{label}</span>
      </button>
    </div>
  )
}
