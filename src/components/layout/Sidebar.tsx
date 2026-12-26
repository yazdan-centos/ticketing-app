import { NavLink } from 'react-router-dom';
import styled from 'styled-components';
import { getVisibleNavGroups } from '@/app/navigation';
import MapnaLogo from '@/assets/logo/MapnaLogo.jsx';
import { useAuth, usePermission } from '@/auth';
import { IconButton } from '@/components/ui/Button';
import { LogoutIcon } from '@/components/ui/icons';
import { fa } from '@/i18n/fa';


const Aside = styled.aside<{ $desktop: boolean; $collapsed: boolean; $open: boolean }>`
  position: fixed;
  inset-block: 0;
  inset-inline-start: 0;
  z-index: ${({ theme }) => theme.zIndex.sidebar};
  display: flex;
  flex-direction: column;
  width: ${({ theme, $desktop, $collapsed }) => ($desktop && $collapsed ? theme.layout.sidebarCollapsedWidth : theme.layout.sidebarWidth)};
  background: ${({ theme }) => theme.colors.sidebarBg};
  color: ${({ theme }) => theme.colors.sidebarText};
  transition: width ${({ theme }) => theme.transition.base}, transform ${({ theme }) => theme.transition.base}, visibility 0s linear;
  overflow-x: hidden;
  /* Off-canvas on small screens: the RTL layout anchors the sidebar to the right edge, so it slides out to the right. */
  ${({ $desktop, $open, theme }) => !$desktop && !$open && `
    transform: translateX(100%);
    visibility: hidden;
    transition: transform ${theme.transition.base}, visibility 0s linear 200ms;
  `}
`;

const Brand = styled.div<{ $compact: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  height: ${({ theme }) => theme.layout.headerHeight};
  padding-inline: ${({ theme, $compact }) => ($compact ? 0 : theme.spacing[5])};
  justify-content: ${({ $compact }) => ($compact ? 'center' : 'flex-start')};
  border-block-end: 1px solid rgba(255, 255, 255, 0.08);
  color: #fff;
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  font-size: ${({ theme }) => theme.typography.size.lg};
  white-space: nowrap;
`;

export const LogoMark = styled.span`
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 60px;
  height: 50px;
  border-radius: ${({ theme }) => theme.radius.md};
  background: transparent;
  color: #fff;
`;

const Nav = styled.nav`
  flex: 1;
  overflow-y: auto;
  padding: ${({ theme }) => theme.spacing[4]} ${({ theme }) => theme.spacing[3]};
`;

const GroupTitle = styled.p`
  margin: ${({ theme }) => `${theme.spacing[5]} ${theme.spacing[3]} ${theme.spacing[2]}`};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => theme.palette.secondary[400]};
`;

const Divider = styled.hr`
  margin: ${({ theme }) => `${theme.spacing[4]} ${theme.spacing[2]}`};
  border: 0;
  border-block-start: 1px solid rgba(255, 255, 255, 0.08);
`;

const Link = styled(NavLink)<{ $compact: boolean }>`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  justify-content: ${({ $compact }) => ($compact ? 'center' : 'flex-start')};
  min-height: 42px;
  margin-block-end: 2px;
  padding-inline: ${({ theme, $compact }) => ($compact ? 0 : theme.spacing[3])};
  border-radius: ${({ theme }) => theme.radius.md};
  color: inherit;
  white-space: nowrap;
  transition: background ${({ theme }) => theme.transition.fast};
  &:hover { background: rgba(255, 255, 255, 0.08); color: #fff; }
  &.active { background: ${({ theme }) => theme.colors.sidebarActiveBg}; color: #fff; font-weight: ${({ theme }) => theme.typography.weight.medium}; }
  svg { flex: none; }
`;

const UserBox = styled.div<{ $compact: boolean }>`
  display: flex;
  align-items: center;
  justify-content: ${({ $compact }) => ($compact ? 'center' : 'space-between')};
  gap: ${({ theme }) => theme.spacing[2]};
  padding: ${({ theme }) => theme.spacing[3]};
  border-block-start: 1px solid rgba(255, 255, 255, 0.08);
  button { color: ${({ theme }) => theme.colors.sidebarText}; }
  button:hover:not(:disabled) { background: rgba(255, 255, 255, 0.1); }
`;

const UserText = styled.div`
  min-width: 0;
  strong { display: block; color: #fff; font-size: ${({ theme }) => theme.typography.size.sm}; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  span { font-size: ${({ theme }) => theme.typography.size.xs}; color: ${({ theme }) => theme.palette.secondary[400]}; }
`;

interface SidebarProps { isDesktop: boolean; collapsed: boolean; open: boolean; onNavigate: () => void }

export const Sidebar = ({ isDesktop, collapsed, open, onNavigate }: SidebarProps) => {
  const { user, logout } = useAuth();
  const { can } = usePermission();
  const compact = isDesktop && collapsed;
  const groups = getVisibleNavGroups((permission) =>
    (user?.role !== 'CUSTOMER' || permission === 'tickets.view') && can(permission)
  );

  return (
    <Aside id="app-sidebar" $desktop={isDesktop} $collapsed={collapsed} $open={open} aria-label={fa.app.mainNavigation}>
      <Brand $compact={compact}>
        <LogoMark>
          <MapnaLogo size="100%" backgroundColor="transparent" title={fa.app.name} />
        </LogoMark>
        {!compact && <span>{fa.app.name}</span>}
      </Brand>

      <Nav>
        {groups.map((group, index) => (
          <div key={group.key}>
            {group.title && !compact && <GroupTitle>{group.title}</GroupTitle>}
            {group.title && compact && index > 0 && <Divider />}
            {group.items.map((item) => (
              <Link
                key={item.key}
                to={item.path}
                end={item.path === '/'}
                $compact={compact}
                title={compact ? item.label : undefined}
                aria-label={compact ? item.label : undefined}
                onClick={onNavigate}
              >
                <item.icon size={20} />
                {!compact && <span>{item.label}</span>}
              </Link>
            ))}
          </div>
        ))}
      </Nav>

      {user && (
        <UserBox $compact={compact}>
          {!compact && (
            <UserText>
              <strong>{user.fullName}</strong>
              <span>{fa.roles[user.role]}</span>
            </UserText>
          )}
          <IconButton label={fa.auth.logout} onClick={logout}><LogoutIcon /></IconButton>
        </UserBox>
      )}
    </Aside>
  );
};
