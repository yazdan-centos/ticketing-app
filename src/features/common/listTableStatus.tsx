import { Button } from '@/components/ui/Button';
import { fa } from '@/i18n/fa';

export function listTableStatus(
  query: { isError: boolean; refetch: () => Promise<unknown> },
  emptyState: string,
) {
  return {
    labels: { emptyState: query.isError ? fa.table.errorHint : emptyState },
    statusMessage: query.isError ? fa.table.errorTitle : undefined,
    statusAction: query.isError ? (
      <Button size="sm" variant="secondary" onClick={() => void query.refetch()}>
        {fa.common.retry}
      </Button>
    ) : undefined,
  };
}
