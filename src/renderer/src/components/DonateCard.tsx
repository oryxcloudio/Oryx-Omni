import { useState } from 'react'
import { Check, Copy, Heart } from 'lucide-react'
import { toast } from 'sonner'
import { t } from '@/i18n'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { OryxLogo } from '@/components/common'

export interface DonateWallet {
  id: string
  coin: string
  network: string
  address: string
}

export const DONATE_WALLETS: DonateWallet[] = [
  { id: 'usdt-trc20', coin: 'USDT', network: 'TRC20', address: 'TRHTMgUp35azwYKB3HUfYSpUUWUZMeutgf' },
  { id: 'usdt-erc20', coin: 'USDT', network: 'ERC20', address: '0x9d2337E81D6fdf72570f4dD640A6A5b12F381276' },
  { id: 'trx', coin: 'TRX', network: 'Tron', address: 'TRHTMgUp35azwYKB3HUfYSpUUWUZMeutgf' },
  { id: 'btc', coin: 'BTC', network: 'Bitcoin', address: '1FkQd9SQfiyj4gmxMk8yGjvwVwxmxCAoyF' }
]

export function DonateWalletsList() {
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const copy = async (w: DonateWallet) => {
    try {
      await navigator.clipboard.writeText(w.address)
      setCopiedId(w.id)
      toast.success(t('{coin} ({network}) address copied', { coin: w.coin, network: w.network }))
      setTimeout(() => setCopiedId((curr) => (curr === w.id ? null : curr)), 1800)
    } catch {
      toast.error(t('Could not copy address'))
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      {DONATE_WALLETS.map((w) => {
        const copied = copiedId === w.id
        return (
          <div
            key={w.id}
            className="bg-background/70 hover:border-brand/45 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/80 px-3.5 py-2.5 transition-all duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-foreground text-xs font-semibold">{w.coin}</span>
                <span className="bg-primary/15 text-brand border-brand/25 rounded-full border px-2 py-0.5 text-[10px] font-medium">
                  {w.network}
                </span>
              </div>
              <div dir="ltr" className="text-muted-foreground mt-1 truncate font-mono text-[11.5px] select-text">
                {w.address}
              </div>
            </div>
            <Button variant={copied ? 'default' : 'outline'} size="sm" onClick={() => void copy(w)} className="shrink-0">
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? t('Copied') : t('Copy')}
            </Button>
          </div>
        )
      })}
    </div>
  )
}

export function DonateDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border-primary/25 sm:max-w-lg">
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklch,var(--primary)_40%,transparent)_0%,transparent_72%)] opacity-55" />
        <DialogHeader className="relative items-center text-center sm:text-center">
          <div className="relative my-1 flex items-center justify-center">
            <OryxLogo className="size-16 drop-shadow-[0_0_24px_color-mix(in_oklch,var(--primary)_60%,transparent)]" />
            <span className="bg-primary text-primary-foreground absolute -end-1.5 -bottom-1.5 flex size-6 items-center justify-center rounded-full shadow-lg">
              <Heart className="size-3.5 fill-current" />
            </span>
          </div>
          <DialogTitle>{t('Support Oryx Omni')}</DialogTitle>
          <DialogDescription>
            {t('Oryx Omni is free and open source. Your financial support helps keep updates, servers and development going.')}
          </DialogDescription>
        </DialogHeader>
        <div className="relative mt-1">
          <DonateWalletsList />
        </div>
      </DialogContent>
    </Dialog>
  )
}
