import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Contract test for adminService.getRejectedFossils — the frontend
 * method that consumes GET /admin/fossils/rejected.
 */

const { apiGetMock } = vi.hoisted(() => ({
  apiGetMock: vi.fn(),
}));

vi.mock('./api', () => ({
  default: {
    get: apiGetMock,
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

import { adminService } from './adminService';

describe('adminService.getRejectedFossils', () => {
  beforeEach(() => apiGetMock.mockReset());

  it('GETs /admin/fossils/rejected and unwraps the paginated payload', async () => {
    const payload = {
      data: [{ id: 'f-1', status: 'RECHAZADO', rejection: { id: 'v-1' } }],
      total: 1,
      page: 1,
      pageSize: 10,
      totalPages: 1,
    };
    apiGetMock.mockResolvedValue({ data: { success: true, data: payload } });

    const result = await adminService.getRejectedFossils({ page: 1, search: 'mito' });

    expect(apiGetMock).toHaveBeenCalledWith('/admin/fossils/rejected', {
      params: { page: 1, search: 'mito' },
    });
    expect(result).toEqual(payload);
  });
});
