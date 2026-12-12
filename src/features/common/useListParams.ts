import { useCallback, useMemo, useState } from 'react';
import type { SortState } from '@/data-table/types';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';

/** Pagination + debounced search + filters + sort for a server-paged table; any change returns to page 1. */
export const useListParams = <F extends object>(
  initialFilters: F,
  initialSize = 10,
  initialSort: SortState = null,
) => {
  const [page, setPage] = useState(0);
  const [size, setSizeState] = useState(initialSize);
  const [search, setSearchState] = useState('');
  const [filters, setFilters] = useState<F>(initialFilters);
  const [sort, setSortState] = useState<SortState>(initialSort);
  const debouncedSearch = useDebouncedValue(search);

  const setSearch = useCallback((value: string) => { setSearchState(value); setPage(0); }, []);
  const setSize = useCallback((value: number) => { setSizeState(value); setPage(0); }, []);
  const setSort = useCallback((value: SortState) => { setSortState(value); setPage(0); }, []);
  const setFilter = useCallback(<K extends keyof F>(key: K, value: F[K]) => {
    setFilters((current) => ({ ...current, [key]: value }));
    setPage(0);
  }, []);
  const reset = useCallback(() => {
    setFilters(initialFilters);
    setSearchState('');
    setSortState(initialSort);
    setPage(0);
  }, [initialFilters, initialSort]);

  const params = useMemo(
    () => ({
      ...filters,
      search: debouncedSearch.trim() || undefined,
      page,
      size,
      sort: sort ? `${sort.key},${sort.direction}` : undefined,
    }),
    [filters, debouncedSearch, page, size, sort],
  );
  const hasActiveFilters = search !== '' || Object.values(filters).some((value) => value !== undefined && value !== '');

  return {
    params, page, size, sort, search, filters,
    setPage, setSize, setSort, setSearch, setFilter, reset, hasActiveFilters,
  };
};

/** `<select>` value → optional numeric id. */
export const toId = (value: string): number | undefined => (value === '' ? undefined : Number(value));
