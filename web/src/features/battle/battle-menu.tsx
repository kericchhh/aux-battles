import { EllipsisVertical } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'

import type { Battle } from '@/api/battles'
import { ConfirmDialog } from '@/components/confirm-button'
import { HowToPlayDialog } from '@/components/game/how-to-play'
import { Button } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu'
import { forfeitCopy, useForfeit } from './use-forfeit'

type Dialog = 'help' | 'forfeit' | null

const canForfeit = (battle?: Battle) =>
  battle?.status === 'SELECTING' || battle?.status === 'ONGOING'

function ForfeitDialog({
  battle,
  open,
  onClose,
}: {
  battle: Battle
  open: boolean
  onClose: () => void
}) {
  const forfeit = useForfeit(battle)
  return (
    <ConfirmDialog
      {...forfeitCopy}
      open={open}
      onOpenChange={(next) => next || onClose()}
      onConfirm={() => forfeit.mutate()}
    />
  )
}

export function BattleMenu({ battle }: { battle?: Battle }) {
  const [open, setOpen] = useState<Dialog>(null)

  return (
    <>
      <Menu>
        <MenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label="Battle menu">
            <EllipsisVertical aria-hidden />
          </Button>
        </MenuTrigger>
        <MenuContent>
          <MenuItem asChild>
            <Link to="/">
              <span className="menu-label">Back to battles</span>
            </Link>
          </MenuItem>
          <MenuItem onSelect={() => setOpen('help')}>
            <span className="menu-label">How to play</span>
          </MenuItem>
          {canForfeit(battle) && (
            <MenuItem onSelect={() => setOpen('forfeit')}>
              <span className="menu-label">Forfeit</span>
            </MenuItem>
          )}
        </MenuContent>
      </Menu>
      <HowToPlayDialog
        open={open === 'help'}
        onOpenChange={(next) => setOpen(next ? 'help' : null)}
      />
      {battle && canForfeit(battle) && (
        <ForfeitDialog battle={battle} open={open === 'forfeit'} onClose={() => setOpen(null)} />
      )}
    </>
  )
}
