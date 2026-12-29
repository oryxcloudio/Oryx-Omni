// Shows the official Oryx Telegram channel invite every time Oryx Omni opens.
import { useEffect, useState } from 'react'
import { ExternalLink, Send } from 'lucide-react'
import { OryxLogo } from '@/components/common'
import { t } from '@/i18n'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'

export const TELEGRAM_CHANNEL = 'https://t.me/Oryxpln'
export const GITHUB_REPO = 'https://github.com/oryxcloudio/Oryx-Omni'

const DELAY_MS = 900

export function openTelegram(): void {
  window.open(TELEGRAM_CHANNEL, '_blank')
}

export function openGithub(): void {
  window.open(GITHUB_REPO, '_blank')
}

export function TelegramInvite() {
  const [open, setOpen] = useState(false)

  // Always opens once on every launch of Oryx Omni
  useEffect(() => {
    const timer = setTimeout(() => setOpen(true), DELAY_MS)
    return () => clearTimeout(timer)
  }, [])

  const close = () => setOpen(false)

  return (
    <Dialog open={open} onOpenChange={(o) => !o && close()}>
      <DialogContent className="overflow-hidden border-primary/30 sm:max-w-md">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-48 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--primary)_45%,transparent)_0%,transparent_72%)] opacity-65"
        />
        <DialogHeader className="relative items-center text-center sm:text-center">
          <OryxLogo className="my-2 size-20 drop-shadow-[0_0_28px_color-mix(in_oklch,var(--primary)_68%,transparent)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-105" />
          <DialogTitle className="text-lg">{t('Follow Oryx Omni on Telegram')}</DialogTitle>
          <DialogDescription>
            {t('News, new versions, and new ways through the filtering reach the channel first.')}
          </DialogDescription>
        </DialogHeader>

        <div className="relative flex flex-col items-center gap-2">
          <button
            type="button"
            onClick={() => {
              openTelegram()
              close()
            }}
            dir="ltr"
            className="bg-primary/12 border-brand/30 text-brand hover:bg-primary/22 inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-1.5 font-mono text-xs font-medium transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03]"
          >
            <span>t.me/Oryxpln</span>
            <ExternalLink className="size-3.5" />
          </button>
        </div>

        <DialogFooter className="relative mt-2 flex-col gap-2 sm:flex-row sm:justify-center">
          <Button variant="ghost" onClick={close}>
            {t('Not now')}
          </Button>
          <Button
            className="px-5"
            onClick={() => {
              openTelegram()
              close()
            }}
          >
            <Send className="size-4" />
            {t('Join the channel')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
