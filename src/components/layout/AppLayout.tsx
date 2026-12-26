import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { useMediaQuery, usePersistentBoolean } from '@/hooks';
import { NotificationConsentBanner } from '@/features/notifications/NotificationConsentBanner';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

const Main = styled.div<{ $desktop: boolean; $collapsed: boolean }>`
  min-height: 100vh;
  padding-inline-start: ${({ theme, $desktop, $collapsed }) =>
    $desktop ? ($collapsed ? theme.layout.sidebarCollapsedWidth : theme.layout.sidebarWidth) : '0'};
  transition: padding ${({ theme }) => theme.transition.base};
`;

const Content = styled.main`
  width: 100%;
  max-width: ${({ theme }) => theme.layout.contentMaxWidth};
  margin-inline: auto;
  padding: ${({ theme }) => theme.spacing[4]};
  ${({ theme }) => theme.media.up.lg} { padding: ${({ theme }) => theme.spacing[6]}; }
`;

const Scrim = styled.div`
  position: fixed;
  inset: 0;
  z-index: ${({ theme }) => theme.zIndex.sidebar - 1};
  background: ${({ theme }) => theme.colors.overlay};
`;

/** Authenticated shell: collapsible RTL sidebar (icon rail on desktop, off-canvas on mobile) + sticky header. */
export const AppLayout = () => {
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [collapsed, setCollapsed] = usePersistentBoolean('ticketing.sidebarCollapsed', false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => { setMobileOpen(false); }, [pathname, isDesktop]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setMobileOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const toggle = () => (isDesktop ? setCollapsed((value) => !value) : setMobileOpen((value) => !value));

  return (
    <>
      <Sidebar isDesktop={isDesktop} collapsed={collapsed} open={mobileOpen} onNavigate={() => setMobileOpen(false)} />
      {!isDesktop && mobileOpen && <Scrim onClick={() => setMobileOpen(false)} aria-hidden="true" />}
      <Main $desktop={isDesktop} $collapsed={collapsed}>
        <Header onToggleSidebar={toggle} sidebarExpanded={isDesktop ? !collapsed : mobileOpen} />
        <Content>
          <NotificationConsentBanner />
          <Outlet />
        </Content>
      </Main>
    </>
  );
};
