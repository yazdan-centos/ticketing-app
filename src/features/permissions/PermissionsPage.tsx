import { useState } from 'react';
import styled from 'styled-components';
import { PageHeader } from '@/components/ui/Layout';
import { fa } from '@/i18n/fa';
import { RolesMatrix } from './RolesMatrix';
import { UserMatrix } from './UserMatrix';

type Tab = 'roles' | 'users';

const Tabs = styled.div`
  display: inline-flex;
  gap: ${({ theme }) => theme.spacing[1]};
  padding: ${({ theme }) => theme.spacing[1]};
  margin-block-end: ${({ theme }) => theme.spacing[4]};
  border: 1px solid ${({ theme }) => theme.colors.border};
  border-radius: ${({ theme }) => theme.radius.lg};
  background: ${({ theme }) => theme.colors.surface};
`;

const TabButton = styled.button<{ $active: boolean }>`
  padding: ${({ theme }) => `${theme.spacing[2]} ${theme.spacing[5]}`};
  border: 0;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme, $active }) => ($active ? theme.colors.brand : 'transparent')};
  color: ${({ theme, $active }) => ($active ? theme.colors.textOnBrand : theme.colors.textSecondary)};
  font-weight: ${({ theme }) => theme.typography.weight.medium};
`;

export const PermissionsPage = () => {
  const [tab, setTab] = useState<Tab>('roles');
  const tabs: Array<{ key: Tab; label: string }> = [
    { key: 'roles', label: fa.permissions.tabRoles },
    { key: 'users', label: fa.permissions.tabUsers },
  ];

  return (
    <>
      <PageHeader title={fa.permissions.title} subtitle={fa.permissions.subtitle} />
      <Tabs role="tablist">
        {tabs.map((item) => (
          <TabButton
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            $active={tab === item.key}
            onClick={() => setTab(item.key)}
          >
            {item.label}
          </TabButton>
        ))}
      </Tabs>
      {tab === 'roles' ? <RolesMatrix /> : <UserMatrix />}
    </>
  );
};
