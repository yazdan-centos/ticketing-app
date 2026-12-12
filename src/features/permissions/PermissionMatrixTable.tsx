import { Fragment, type ReactNode } from 'react';
import styled from 'styled-components';
import { Checkbox } from '@/components/ui/Checkbox';
import { Table, TableScroller, Td, Th, Tr } from '@/components/ui/Table';
import { fa } from '@/i18n/fa';
import {
  PERMISSION_MODULE_LIST, actionsOf, permissionKey, type PermissionKey, type PermissionModule,
} from '@/types';

export interface MatrixColumn {
  id: string;
  header: ReactNode;
  has: (key: PermissionKey) => boolean;
  /** Omit for a read-only column. */
  onToggle?: (key: PermissionKey, value: boolean) => void;
  /** Cells that can never be changed (e.g. the admin's own `permissions.manage`). */
  isLocked?: (key: PermissionKey) => boolean;
}

const ModuleRow = styled.tr`
  background: ${({ theme }) => theme.colors.bg};
  td { font-weight: ${({ theme }) => theme.typography.weight.semibold}; border-block: 1px solid ${({ theme }) => theme.colors.border}; }
`;

const Center = styled.div`display: flex; justify-content: center;`;

interface Props {
  columns: readonly MatrixColumn[];
  note?: { header: ReactNode; render: (key: PermissionKey) => ReactNode };
}

/** Permission × (role | user) toggle grid; each module has a row of "toggle whole module" boxes. */
export const PermissionMatrixTable = ({ columns, note }: Props) => {
  const keysOf = (module: PermissionModule): PermissionKey[] => actionsOf(module).map((action) => permissionKey(module, action));

  return (
    <TableScroller>
      <Table>
        <thead>
          <tr>
            <Th scope="col">{fa.permissions.permission}</Th>
            {columns.map((column) => <Th key={column.id} scope="col" $align="center">{column.header}</Th>)}
            {note && <Th scope="col">{note.header}</Th>}
          </tr>
        </thead>
        <tbody>
          {PERMISSION_MODULE_LIST.map((module) => {
            const keys = keysOf(module);
            return (
              <Fragment key={module}>
                <ModuleRow>
                  <Td>{fa.permissions.modules[module]}</Td>
                  {columns.map((column) => {
                    const editable = keys.filter((key) => !column.isLocked?.(key));
                    const canToggleModule = column.onToggle !== undefined && editable.length > 0;
                    const allOn = keys.every((key) => column.has(key));
                    return (
                      <Td key={column.id} $align="center">
                        {canToggleModule && (
                          <Center>
                            <Checkbox
                              ariaLabel={`${fa.permissions.modules[module]} — ${String(column.id)}`}
                              checked={allOn}
                              onChange={(event) => editable.forEach((key) => column.onToggle?.(key, event.target.checked))}
                            />
                          </Center>
                        )}
                      </Td>
                    );
                  })}
                  {note && <Td />}
                </ModuleRow>
                {keys.map((key) => (
                  <Tr key={key}>
                    <Td style={{ paddingInlineStart: '2rem' }}>{fa.permissions.actions[key]}</Td>
                    {columns.map((column) => (
                      <Td key={column.id} $align="center">
                        <Center>
                          <Checkbox
                            ariaLabel={`${fa.permissions.modules[module]} · ${fa.permissions.actions[key]}`}
                            checked={column.has(key)}
                            disabled={column.onToggle === undefined || column.isLocked?.(key) === true}
                            title={column.isLocked?.(key) ? fa.permissions.adminLocked : undefined}
                            onChange={(event) => column.onToggle?.(key, event.target.checked)}
                          />
                        </Center>
                      </Td>
                    ))}
                    {note && <Td>{note.render(key)}</Td>}
                  </Tr>
                ))}
              </Fragment>
            );
          })}
        </tbody>
      </Table>
    </TableScroller>
  );
};
