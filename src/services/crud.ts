import { apiClient } from '@/api/client';
import type { PageParams, PageResponse } from '@/types';

/** Drops empty filter values so they are not sent as `?status=`. */
export const cleanParams = <T extends object>(params: T): Partial<T> =>
  Object.fromEntries(
    Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== ''),
  ) as Partial<T>;

export async function collectPages<T>(load: (page: number) => Promise<PageResponse<T>>): Promise<T[]> {
  const first = await load(0);
  const rows = [...first.content];
  for (let page = 1; page < first.totalPages; page++) {
    const next = await load(page);
    rows.push(...next.content);
  }
  return rows;
}

export interface CrudService<T, Req, F extends PageParams> {
  list: (filter?: F) => Promise<PageResponse<T>>;
  listAll: (filter?: Omit<F, 'page' | 'size'>) => Promise<T[]>;
  get: (id: number) => Promise<T>;
  create: (payload: Req) => Promise<T>;
  update: (id: number, payload: Req) => Promise<T>;
  remove: (id: number) => Promise<void>;
}

/** Standard Spring-style REST resource: GET/POST `/x`, GET/PUT/DELETE `/x/{id}`. */
export const createCrudService = <T, Req, F extends PageParams = PageParams>(
  basePath: string,
): CrudService<T, Req, F> => {
  const list: CrudService<T, Req, F>['list'] = async (filter) =>
    (await apiClient.get<PageResponse<T>>(basePath, { params: filter ? cleanParams(filter) : undefined })).data;

  return {
    list,
    listAll: (filter) => collectPages((page) => list({ ...filter, page, size: 1000 } as F)),
    get: async (id) => (await apiClient.get<T>(`${basePath}/${id}`)).data,
    create: async (payload) => (await apiClient.post<T>(basePath, payload)).data,
    update: async (id, payload) => (await apiClient.put<T>(`${basePath}/${id}`, payload)).data,
    remove: async (id) => { await apiClient.delete(`${basePath}/${id}`); },
  };
};
