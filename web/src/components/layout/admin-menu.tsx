import { Menu as MenuIcon } from 'lucide-react'
import { NavLink } from 'react-router'

import { Button } from '@/components/ui/button'
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/menu'

export function AdminMenu({ links }: { links: { to: string; label: string }[] }) {
  return (
    <Menu>
      <MenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Menu" className="appbar-menu">
          <MenuIcon aria-hidden />
        </Button>
      </MenuTrigger>
      <MenuContent>
        {links.map((link) => (
          <MenuItem key={link.to} asChild>
            <NavLink to={link.to} end>
              <span className="menu-label">{link.label}</span>
            </NavLink>
          </MenuItem>
        ))}
      </MenuContent>
    </Menu>
  )
}
