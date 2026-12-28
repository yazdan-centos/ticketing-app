import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { queryKeys } from '@/api/queryKeys';
import { findNavItem } from '@/app/navigation';
import { useAuth } from '@/auth';
import { RoleBadge } from '@/components/domain/Badges';
import { IconButton } from '@/components/ui/Button';
import { MenuIcon } from '@/components/ui/icons';
import { customerService } from '@/services';
import { ThemeToggle } from '@/theme/ThemeToggle';
import { fa } from '@/i18n/fa';
import { shouldShowRoleLabel } from '@/utils/userPresentation';

const Bar = styled.header`
  position: sticky;
  top: 0;
  z-index: ${({ theme }) => theme.zIndex.sticky};
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  height: ${({ theme }) => theme.layout.headerHeight};
  padding-inline: ${({ theme }) => theme.spacing[4]};
  background: ${({ theme }) => theme.colors.surface};
  border-block-end: 1px solid ${({ theme }) => theme.colors.border};
  ${({ theme }) => theme.media.up.lg} { padding-inline: ${({ theme }) => theme.spacing[6]}; }
`;

const Title = styled.h1`
  flex: 1;
  min-width: 0;
  font-size: ${({ theme }) => theme.typography.size.lg};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const UserInfo = styled.div`
  display: none;
  align-items: center;
  gap: ${({ theme }) => theme.spacing[3]};
  font-size: ${({ theme }) => theme.typography.size.sm};
  ${({ theme }) => theme.media.up.md} { display: flex; }
`;

const Names = styled.div`
  display: flex;
  align-items: baseline;
  gap: ${({ theme }) => theme.spacing[2]};
  min-width: 0;
`;

const CustomerName = styled.span`
  color: #402425;
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

interface HeaderProps { onToggleSidebar: () => void; sidebarExpanded: boolean }

export const Header = ({ onToggleSidebar, sidebarExpanded }: HeaderProps) => {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const title = findNavItem(pathname)?.label ?? fa.app.name;
  const customerId = user?.customerId ?? null;
  const { data: customer } = useQuery({
    queryKey: queryKeys.customers.detail(customerId ?? 0),
    queryFn: () => customerService.get(customerId as number),
    enabled: customerId !== null,
  });

  useEffect(() => { document.title = `${title} | ${fa.app.name}`; }, [title]);

  return (
    <Bar>
      <IconButton
        label={fa.app.toggleSidebar}
        onClick={onToggleSidebar}
        aria-controls="app-sidebar"
        aria-expanded={sidebarExpanded}
      >
        <MenuIcon size={22} />
      </IconButton>
      <Title>{title}</Title>
      <ThemeToggle />
      {user && (
        <UserInfo aria-label={fa.app.currentUser}>
          <Names>
            <span>{user.fullName}</span>
            {customer?.name && <CustomerName>{customer.name}</CustomerName>}
          </Names>
          {shouldShowRoleLabel(user.role) && <RoleBadge role={user.role} />}
        </UserInfo>
      )}
    </Bar>
  );
};
