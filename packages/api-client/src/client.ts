import {
  ProblemDetails,
  CursorPagedResult,
  ClientDto,
  ClientDetailDto,
  TenderDto,
  TenderDetailDto,
  TendererDto,
  AuditLogDto,
  TenderClosingIndexDto,
  CashCollectionDto,
  CashCollectionSummaryDto,
  TenderSaleDto,
  TenderSaleSummaryDto,
  TenderSaleCashCollectionDto,
  InvoiceDto,
  PaymentAccountDto
} from './types';
import type {
  ClientCreateInput,
  ClientUpdateInput,
  ClientSubscriptionCreateInput,
  TenderCreateInput,
  TenderUpdateInput,
  TenderPaymentCreateInput,
  TendererAssignInput,
  TendererCreateInput,
  TendererUpdateInput,
  CashCollectionCreateInput,
  TenderSaleCreateInput,
  TenderSaleUpdateInput,
  PaymentAccountCreateInput,
  PaymentAccountUpdateInput
} from '@egp/schema';

export class ApiError extends Error {
  public status: number;
  public problemDetails?: ProblemDetails;

  constructor(status: number, message: string, problemDetails?: ProblemDetails) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.problemDetails = problemDetails;
  }
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, string | number | boolean | undefined | null>;
}

export const getBaseUrl = (): string => {
  const internalUrl = typeof window === 'undefined' ? process.env.INTERNAL_API_URL : undefined;

  const publicUrl = process.env.NEXT_PUBLIC_API_URL;

  const resolved = (internalUrl || publicUrl)?.trim();
  if (resolved) {
    return resolved.replace(/\/+$/, '');
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      '[api-client] Configuration Error: Neither INTERNAL_API_URL nor NEXT_PUBLIC_API_URL is defined. ' +
      'Please configure NEXT_PUBLIC_API_URL in your environment (.env.production or server environment variables).'
    );
  }

  // 4. Development local default
  return 'http://localhost:5000/api';
};

export const getApiBaseUrl = getBaseUrl;
export const API_BASE_URL = typeof process !== 'undefined' && process.env?.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL : '';

export function createApiClient(customBaseUrl?: string, customHeaders?: Record<string, string>) {
  const resolveBaseUrl = () => customBaseUrl || getBaseUrl();

  async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
    const { params, headers, ...rest } = options;
    const baseUrl = resolveBaseUrl();

    let url = `${baseUrl}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    if (params) {
      const searchParams = new URLSearchParams();
      Object.entries(params).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          searchParams.append(key, String(val));
        }
      });
      const queryString = searchParams.toString();
      if (queryString) {
        url += (url.includes('?') ? '&' : '?') + queryString;
      }
    }

    let authHeader = customHeaders?.Authorization;
    let roleHeader = customHeaders?.['X-User-Role'];

    if (!authHeader && typeof window === 'undefined') {
      const secret = process.env.API_AUTH_SECRET || process.env.ADMIN_SESSION_SECRET;
      if (secret) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-require-imports
          const crypto = require('crypto');
          const now = Math.floor(Date.now() / 1000);
          const payload = {
            user: 'admin',
            role: 'SuperAdmin',
            iat: now,
            exp: now + 3600,
            nonce: crypto.randomUUID()
          };
          const pB64 = Buffer.from(JSON.stringify(payload)).toString('base64url');
          const sig = crypto.createHmac('sha256', secret.trim()).update(pB64).digest('base64url');
          authHeader = `Bearer ${pB64}.${sig}`;
          if (!roleHeader) roleHeader = 'SuperAdmin';
        } catch {
          // fallback
        }
      }
    }

    const defaultHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json, application/problem+json',
      ...(authHeader ? { Authorization: authHeader } : {}),
      ...(roleHeader ? { 'X-User-Role': roleHeader } : {}),
      ...customHeaders,
    };

    let res: Response;
    try {
      res = await fetch(url, {
        ...rest,
        headers: {
          ...defaultHeaders,
          ...headers
        }
      });
    } catch (err: any) {
      const cause = err?.cause?.message || err?.cause?.code || err?.message || 'Network error';
      console.error(`[ApiClient Error] Failed to fetch ${url}:`, err);
      throw new ApiError(
        0,
        `Cannot connect to Backend API at ${baseUrl} (${cause})`
      );
    }

    if (!res.ok) {
      let problemDetails: ProblemDetails | undefined;
      let errorMessage = `HTTP Request failed with status ${res.status}`;

      try {
        const data = await res.json();
        if (data && (data.title || data.detail || data.errors)) {
          problemDetails = data as ProblemDetails;
          if (problemDetails.errors && Object.keys(problemDetails.errors).length > 0) {
            errorMessage = Object.entries(problemDetails.errors)
              .map(([f, errs]) => `${f}: ${Array.isArray(errs) ? errs.join(', ') : errs}`)
              .join('; ');
          } else {
            errorMessage = problemDetails.detail || problemDetails.title || errorMessage;
          }
        } else if (data && data.message) {
          errorMessage = data.message;
        }
      } catch {
        // Response was not JSON
      }

      throw new ApiError(res.status, errorMessage, problemDetails);
    }

    if (res.status === 204) {
      return { ok: true } as unknown as T;
    }

    const data = await res.json();
    if (typeof data === 'object' && data !== null && !('ok' in data)) {
      (data as any).ok = true;
    }
    return data as T;
  }

  return {
    clients: {
      getAll: (
        paramsOrOptions?: {
          search?: string;
          hasDue?: boolean;
          cursor?: number;
          pageSize?: number;
        } | RequestOptions,
        options?: RequestOptions
      ) => {
        let params: Record<string, any> = {};
        let opt: RequestOptions | undefined = options;
        if (paramsOrOptions && ('next' in paramsOrOptions || 'headers' in paramsOrOptions || 'cache' in paramsOrOptions)) {
          opt = paramsOrOptions as RequestOptions;
        } else if (paramsOrOptions) {
          params = paramsOrOptions as Record<string, any>;
        }
        return request<CursorPagedResult<ClientDto>>('/clients', {
          ...opt,
          params: { ...opt?.params, ...params }
        });
      },
      getById: (id: number, options?: RequestOptions) => request<ClientDetailDto>(`/clients/${id}`, options),
      create: (data: ClientCreateInput) =>
        request<number>('/clients', {
          method: 'POST',
          body: JSON.stringify(data)
        }),
      update: (id: number, data: ClientUpdateInput) =>
        request<void>(`/clients/${id}`, {
          method: 'PUT',
          body: JSON.stringify(data)
        }),
      addSubscription: (id: number, data: Omit<ClientSubscriptionCreateInput, 'clientId'>) =>
        request<{ subscriptionId: number; message: string; ok: boolean }>(`/clients/${id}/subscriptions`, {
          method: 'POST',
          body: JSON.stringify(data)
        })
    },

    tenders: {
      getAll: (
        paramsOrClientId?: number | {
          clientId?: number;
          search?: string;
          closingDate?: string;
          utcOffsetMinutes?: number;
          cursor?: number;
          pageSize?: number;
        },
        closingDateOrOptions?: string | RequestOptions,
        options?: RequestOptions,
        utcOffsetMinutes?: number
      ) => {
        let params: Record<string, any> = {};
        let opt: RequestOptions | undefined = options;

        if (typeof paramsOrClientId === 'object' && paramsOrClientId !== null) {
          params = { ...paramsOrClientId };
          if (typeof closingDateOrOptions === 'object') opt = closingDateOrOptions;
        } else {
          params.clientId = paramsOrClientId;
          if (typeof closingDateOrOptions === 'string') {
            params.closingDate = closingDateOrOptions;
          } else if (typeof closingDateOrOptions === 'object') {
            opt = closingDateOrOptions;
          }
          if (utcOffsetMinutes !== undefined) params.utcOffsetMinutes = utcOffsetMinutes;
        }

        return request<CursorPagedResult<TenderDto>>('/tenders', {
          ...opt,
          params: { ...opt?.params, ...params }
        });
      },
      getClosingIndex: (days: number = 30, utcOffsetMinutes?: number, options?: RequestOptions) =>
        request<TenderClosingIndexDto[]>('/tenders/closing-index', {
          ...options,
          params: { ...options?.params, days, utcOffsetMinutes }
        }),
      getById: (id: number, options?: RequestOptions) => request<TenderDetailDto>(`/tenders/${id}`, options),
      create: (data: TenderCreateInput) =>
        request<number>('/tenders', {
          method: 'POST',
          body: JSON.stringify(data)
        }),
      update: (id: number, data: TenderUpdateInput) =>
        request<void>(`/tenders/${id}`, {
          method: 'PUT',
          body: JSON.stringify(data)
        }),
      delete: (id: number) =>
        request<{ message: string; ok: boolean }>(`/tenders/${id}`, {
          method: 'DELETE'
        }),
      addClient: (id: number, clientId: number) =>
        request<{ tenderClientId: number; message: string; ok: boolean }>(`/tenders/${id}/clients`, {
          method: 'POST',
          body: JSON.stringify({ clientId })
        }),
      reassignClient: (id: number, clientId: number, newClientId: number) =>
        request<{ message: string; ok: boolean }>(`/tenders/${id}/clients/${clientId}/reassign`, {
          method: 'PUT',
          body: JSON.stringify({ newClientId })
        }),
      removeClient: (id: number, clientId: number) =>
        request<{ message: string; ok: boolean }>(`/tenders/${id}/clients/${clientId}`, {
          method: 'DELETE'
        }),
      addPayment: (
        idOrData: number | TenderPaymentCreateInput,
        maybeData?: Omit<TenderPaymentCreateInput, 'tenderId'>
      ) => {
        if (typeof idOrData === 'number') {
          return request<{ paymentId: number; message: string; ok: boolean }>(`/tenders/${idOrData}/payments`, {
            method: 'POST',
            body: JSON.stringify(maybeData)
          });
        }
        const { tenderId, ...data } = idOrData;
        return request<{ paymentId: number; message: string; ok: boolean }>(`/tenders/${tenderId}/payments`, {
          method: 'POST',
          body: JSON.stringify(data)
        });
      },
      mapTenderers: (id: number, data: any) =>
        request<{ message: string }>(`/tenders/${id}/tenderers`, {
          method: 'POST',
          body: JSON.stringify(data)
        }),
      addTenderer: (id: number, data: any) =>
        request<{ mappingId: number; message: string; ok: boolean }>(`/tenders/${id}/tenderers`, {
          method: 'POST',
          body: JSON.stringify(data)
        }),
      updateTenderer: (id: number, tendererId: number, data: any) =>
        request<{ message: string; ok: boolean }>(`/tenders/${id}/tenderers/${tendererId}`, {
          method: 'PUT',
          body: JSON.stringify(data)
        }),
      removeTenderer: (id: number, tendererId: number) =>
        request<{ message: string; ok: boolean }>(`/tenders/${id}/tenderers/${tendererId}`, {
          method: 'DELETE'
        })
    },

    tenderers: {
      getAll: (
        paramsOrOptions?: {
          search?: string;
          cursor?: number;
          pageSize?: number;
        } | RequestOptions,
        options?: RequestOptions
      ) => {
        let params: Record<string, any> = {};
        let opt: RequestOptions | undefined = options;
        if (paramsOrOptions && ('next' in paramsOrOptions || 'headers' in paramsOrOptions || 'cache' in paramsOrOptions)) {
          opt = paramsOrOptions as RequestOptions;
        } else if (paramsOrOptions) {
          params = paramsOrOptions as Record<string, any>;
        }
        return request<CursorPagedResult<TendererDto>>('/tenderers', {
          ...opt,
          params: { ...opt?.params, ...params }
        });
      },
      create: (data: TendererCreateInput) =>
        request<number>('/tenderers', {
          method: 'POST',
          body: JSON.stringify(data)
        }),
      update: (id: number, data: TendererUpdateInput) =>
        request<void>(`/tenderers/${id}`, {
          method: 'PUT',
          body: JSON.stringify(data)
        }),
      delete: (id: number) =>
        request<{ message: string; ok: boolean }>(`/tenderers/${id}`, {
          method: 'DELETE'
        })
    },

    cashCollections: {
      getAll: (
        params?: {
          clientId?: number;
          paymentMethod?: string;
          fromDate?: string;
          toDate?: string;
          search?: string;
          cursor?: number;
          pageSize?: number;
        },
        options?: RequestOptions
      ) =>
        request<CursorPagedResult<CashCollectionDto>>('/cashcollections', {
          ...options,
          params: { ...options?.params, ...params }
        }),
      getSummary: (options?: RequestOptions) =>
        request<CashCollectionSummaryDto>('/cashcollections/summary', options),
      create: (data: CashCollectionCreateInput) =>
        request<{ id: number; message: string; ok: boolean }>('/cashcollections', {
          method: 'POST',
          body: JSON.stringify(data)
        })
    },

    tenderSales: {
      getAll: (
        params?: {
          search?: string;
          fromDate?: string;
          toDate?: string;
          cursor?: number;
          pageSize?: number;
        },
        options?: RequestOptions
      ) =>
        request<CursorPagedResult<TenderSaleDto>>('/tendersales', {
          ...options,
          params: { ...options?.params, ...params }
        }),
      getById: (id: number, options?: RequestOptions) =>
        request<TenderSaleDto>('/tendersales/' + id, options),
      getSummary: (options?: RequestOptions) =>
        request<TenderSaleSummaryDto>('/tendersales/summary', options),
      create: (data: TenderSaleCreateInput) =>
        request<{ id: number; message: string; ok: boolean }>('/tendersales', {
          method: 'POST',
          body: JSON.stringify(data)
        }),
      update: (id: number, data: TenderSaleUpdateInput) =>
        request<void>('/tendersales/' + id, {
          method: 'PUT',
          body: JSON.stringify(data)
        }),
      delete: (id: number) =>
        request<void>('/tendersales/' + id, {
          method: 'DELETE'
        }),
      collectCash: (data: any) =>
        request<{ voucherNo: string; message: string }>('/tendersales/collect-cash', {
          method: 'POST',
          body: JSON.stringify(data)
        }),
      getCollections: (
        params?: {
          paymentMethod?: string;
          search?: string;
          cursor?: number;
          pageSize?: number;
        },
        options?: RequestOptions
      ) =>
        request<CursorPagedResult<TenderSaleCashCollectionDto>>('/tendersales/collections', {
          ...options,
          params: { ...options?.params, ...params }
        }),
      getCollectible: (params?: { search?: string; limit?: number }, options?: RequestOptions) =>
        request<TenderSaleDto[]>('/tendersales/collectible', {
          ...options,
          params: { ...options?.params, ...params }
        }),
    },

    auditLogs: {
      getLogs: (params?: { moduleName?: string; recordId?: number; pageNumber?: number; pageSize?: number; cursor?: number }, options?: RequestOptions) =>
        request<AuditLogDto[]>('/auditlogs', {
          ...options,
          params: { ...options?.params, ...params }
        })
    },

    invoices: {
      getAll: (
        params?: {
          clientId?: number;
          tenderId?: number;
          invoiceType?: string;
          status?: string;
          search?: string;
          fromDate?: string;
          toDate?: string;
          cursor?: number;
          pageSize?: number;
        },
        options?: RequestOptions
      ) =>
        request<CursorPagedResult<InvoiceDto>>('/invoices', {
          ...options,
          params: { ...options?.params, ...params }
        }),
      getById: (id: number, options?: RequestOptions) =>
        request<InvoiceDto>(`/invoices/${id}`, options),
      sync: () =>
        request<{ message: string }>('/invoices/sync', {
          method: 'POST'
        })
    },

    paymentAccounts: {
      getAll: (activeOnly = false, options?: RequestOptions) =>
        request<PaymentAccountDto[]>('/paymentaccounts', {
          ...options,
          params: { ...options?.params, activeOnly }
        }),
      create: (data: PaymentAccountCreateInput) =>
        request<{ id: number; message: string }>('/paymentaccounts', {
          method: 'POST',
          body: JSON.stringify(data)
        }),
      update: (id: number, data: PaymentAccountUpdateInput) =>
        request<void>(`/paymentaccounts/${id}`, {
          method: 'PUT',
          body: JSON.stringify(data)
        }),
      delete: (id: number) =>
        request<void>(`/paymentaccounts/${id}`, {
          method: 'DELETE'
        })
    }
  };
}

export const apiClient = createApiClient();
