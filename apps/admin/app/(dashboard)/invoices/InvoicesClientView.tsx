'use client';

import React, { useState, useTransition, useMemo, useEffect, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import {
  FileText,
  Search,
  Filter,
  RefreshCw,
  Printer,
  Download,
  Receipt,
  Building2,
  DollarSign,
  CheckCircle2,
  Clock,
  AlertCircle
} from 'lucide-react';
import { Button, Badge, DataTable, MoneyDisplay, type Column } from '@egp/ui';
import { type InvoiceDto, type ClientDto, type CursorPagedResult, InvoiceStatus, InvoiceType } from '@egp/api-client';
import { formatFriendlyDate } from '@/lib/date-utils';
import { syncInvoicesAction, fetchInvoicesAction, fetchInvoicePdfAction } from '@/app/actions/invoiceActions';
import { CursorPagination } from '@/components/common/CursorPagination';
import { toast } from 'sonner';

interface InvoicesClientViewProps {
  initialData: CursorPagedResult<InvoiceDto>;
  clients: ClientDto[];
}

export function InvoicesClientView({ initialData, clients }: InvoicesClientViewProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Read URL searchParams on initial load to preserve state across page refresh
  const initialSearch = searchParams.get('search') || '';
  const initialType = searchParams.get('type') || 'ALL';
  const initialStatus = searchParams.get('status') || 'ALL';
  const initialClientId = searchParams.get('clientId') || 'ALL';
  const initialPageSize = Number(searchParams.get('pageSize')) || 15;
  const initialCursor = searchParams.get('cursor') ? Number(searchParams.get('cursor')) : undefined;

  const [data, setData] = useState<CursorPagedResult<InvoiceDto>>(initialData);
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [selectedType, setSelectedType] = useState<string>(initialType);
  const [selectedStatus, setSelectedStatus] = useState<string>(initialStatus);
  const [selectedClientId, setSelectedClientId] = useState<string>(initialClientId);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [cursorHistory, setCursorHistory] = useState<(number | undefined)[]>([initialCursor]);
  const [currentCursorIndex, setCurrentCursorIndex] = useState(0);

  const [loadingPdfId, setLoadingPdfId] = useState<number | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [isLoading, startLoading] = useTransition();
  const [isSyncing, startSync] = useTransition();

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Sync state to URL search parameters
  const updateUrlParams = (newParams: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'ALL' && !(k === 'pageSize' && v === 15)) {
        params.set(k, String(v));
      } else {
        params.delete(k);
      }
    });
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  // Load data from backend whenever filters or cursor changes
  const loadPage = (cursor?: number) => {
    startLoading(async () => {
      const res = await fetchInvoicesAction({
        clientId: selectedClientId !== 'ALL' ? Number(selectedClientId) : undefined,
        invoiceType: selectedType !== 'ALL' ? selectedType : undefined,
        status: selectedStatus !== 'ALL' ? selectedStatus : undefined,
        search: debouncedSearch.trim() || undefined,
        cursor,
        pageSize,
      });
      setData(res);
      updateUrlParams({
        search: debouncedSearch.trim() || undefined,
        type: selectedType,
        status: selectedStatus,
        clientId: selectedClientId,
        pageSize: pageSize !== 15 ? pageSize : undefined,
        cursor,
      });
    });
  };

  // Reset to first page when filters change
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setCursorHistory([undefined]);
    setCurrentCursorIndex(0);
    loadPage(undefined);
  }, [debouncedSearch, selectedType, selectedStatus, selectedClientId, pageSize]);

  const handleNextPage = () => {
    if (!data.nextCursor || !data.hasNextPage) return;
    const nextCursor = data.nextCursor;
    setCursorHistory((prev) => [...prev.slice(0, currentCursorIndex + 1), nextCursor]);
    setCurrentCursorIndex((prev) => prev + 1);
    loadPage(nextCursor);
  };

  const handlePrevPage = () => {
    if (currentCursorIndex <= 0) return;
    const prevIndex = currentCursorIndex - 1;
    setCurrentCursorIndex(prevIndex);
    const prevCursor = cursorHistory[prevIndex];
    loadPage(prevCursor);
  };

  const handleCopySalesId = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    navigator.clipboard.writeText(id.toString());
    setCopiedId(id);
    toast.success(`Sales ID ${id} copied to clipboard`);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSync = () => {
    startSync(async () => {
      const res = await syncInvoicesAction();
      if (res.success) {
        toast.success(res.message);
        loadPage(cursorHistory[currentCursorIndex]);
      } else {
        toast.error(res.message);
      }
    });
  };

  const invoices = data.items;

  // Aggregate Metrics for current view
  const totalInvoicedAmount = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);
  }, [invoices]);

  const totalPaidAmount = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + (inv.totalPaid || 0), 0);
  }, [invoices]);

  const totalDueAmount = useMemo(() => {
    return invoices.reduce((sum, inv) => sum + (inv.dueAmount || 0), 0);
  }, [invoices]);

  const handleOpenInvoicePdf = async (invoiceId: number, download = false) => {
    setLoadingPdfId(invoiceId);
    try {
      const res = await fetchInvoicePdfAction(invoiceId);
      if (!res.success || !res.data) {
        toast.error(res.message || 'Failed to generate invoice PDF');
        return;
      }

      const byteCharacters = atob(res.data.base64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) {
        byteNumbers[i] = byteCharacters.charCodeAt(i);
      }
      const blob = new Blob([new Uint8Array(byteNumbers)], { type: 'application/pdf' });
      const blobUrl = URL.createObjectURL(blob);

      if (download) {
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = res.data.fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
      } else {
        window.open(blobUrl, '_blank', 'noopener,noreferrer');
      }
    } catch {
      toast.error('Failed to load invoice PDF');
    } finally {
      setLoadingPdfId(null);
    }
  };

  const getStatusText = (status: InvoiceStatus) => {
    switch (status) {
      case InvoiceStatus.Paid:
        return <span style={{ fontWeight: 700, fontSize: '0.8rem', color: '#059669' }}>PAID</span>;
      case InvoiceStatus.PartiallyPaid:
        return <span style={{ fontWeight: 700, fontSize: '0.8rem', color: '#D97706' }}>PARTIALLY PAID</span>;
      case InvoiceStatus.Cancelled:
        return <span style={{ fontWeight: 700, fontSize: '0.8rem', color: '#64748B' }}>CANCELLED</span>;
      case InvoiceStatus.Unpaid:
      default:
        return <span style={{ fontWeight: 700, fontSize: '0.8rem', color: '#E11D48' }}>UNPAID</span>;
    }
  };

  const getTypeText = (type: InvoiceType | string) => {
    if (type === InvoiceType.OpeningBalance || type === 'OpeningBalance') {
      return (
        <span style={{ fontSize: '0.825rem', fontWeight: 600, color: '#B45309' }}>
          Opening Balance
        </span>
      );
    }
    if (type === InvoiceType.TenderSale || type === 'TenderSale') {
      return (
        <span style={{ fontSize: '0.825rem', fontWeight: 600, color: '#0F766E' }}>
          Tender Sale
        </span>
      );
    }
    return (
      <span style={{ fontSize: '0.825rem', fontWeight: 600, color: '#4338CA' }}>
        Tender
      </span>
    );
  };

  const columns: Column<InvoiceDto>[] = [
    {
      header: 'Invoice #',
      accessorKey: 'invoiceNumber',
      width: '180px',
      cell: (inv) => (
        <button
          onClick={() => handleOpenInvoicePdf(inv.id, false)}
          title="Preview Official PDF"
          style={{
            background: 'none',
            border: 'none',
            padding: 0,
            fontFamily: 'monospace',
            fontSize: '0.85rem',
            fontWeight: 700,
            color: '#0F766E',
            cursor: 'pointer',
            textAlign: 'left',
            textDecoration: 'none'
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = '#0D9488')}
          onMouseLeave={(e) => (e.currentTarget.style.color = '#0F766E')}
        >
          {inv.invoiceNumber}
        </button>
      ),
    },
    {
      header: 'Date',
      accessorKey: 'invoiceDateUtc',
      width: '140px',
      cell: (inv) => (
        <span style={{ fontSize: '0.825rem', color: '#475569', fontWeight: 500 }} suppressHydrationWarning>
          {formatFriendlyDate(inv.invoiceDateUtc)}
        </span>
      ),
    },
    {
      header: 'Client / Firm',
      accessorKey: 'clientName',
      cell: (inv) => {
        if (inv.tenderSaleId || inv.invoiceType === 'TenderSale' || !inv.clientId) {
          const saleId = inv.tenderSaleId;
          return (
            <div>
              <div style={{ fontWeight: 600, color: '#1F2937' }}>
                {inv.clientName && inv.clientName !== 'Tender Sale' ? inv.clientName : 'Tender Sale'}
              </div>
              {saleId ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
                  <span style={{ fontSize: '0.75rem', color: '#0F766E', fontWeight: 600 }}>
                    Sales ID: {saleId}
                  </span>
                  <button
                    onClick={(e) => handleCopySalesId(e, saleId)}
                    title="Copy Sales ID"
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: '2px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: copiedId === saleId ? '#059669' : '#0F766E',
                      opacity: 0.85,
                      borderRadius: '3px',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.opacity = '1')}
                    onMouseLeave={(e) => (e.currentTarget.style.opacity = '0.85')}
                  >
                    {copiedId === saleId ? (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                      </svg>
                    )}
                  </button>
                </div>
              ) : (
                <div style={{ fontSize: '0.75rem', color: '#0F766E', fontWeight: 600 }}>
                  Tender Sale
                </div>
              )}
            </div>
          );
        }

        return (
          <div>
            <div style={{ fontWeight: 600, color: '#1F2937' }}>{inv.clientName}</div>
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
              {inv.clientPhone || (inv.clientId ? `ID #${inv.clientId}` : '')}
            </div>
          </div>
        );
      },
    },
    {
      header: 'Type',
      accessorKey: 'invoiceType',
      width: '130px',
      cell: (inv) => getTypeText(inv.invoiceType),
    },
    {
      header: 'Items',
      width: '80px',
      cell: (inv) => (
        <span style={{ fontSize: '0.8rem', color: '#475569', fontWeight: 600 }}>
          {inv.itemCount || inv.items.length} item{inv.items.length > 1 ? 's' : ''}
        </span>
      ),
    },
    {
      header: 'Total (৳)',
      accessorKey: 'totalAmount',
      width: '120px',
      cell: (inv) => (
        <span style={{ fontWeight: 700, color: '#0F172A' }}>
          ৳{inv.totalAmount.toLocaleString()}
        </span>
      ),
    },
    {
      header: 'Paid (৳)',
      accessorKey: 'totalPaid',
      width: '110px',
      cell: (inv) => (
        <span style={{ fontWeight: 600, color: '#059669' }}>
          ৳{inv.totalPaid.toLocaleString()}
        </span>
      ),
    },
    {
      header: 'Due (৳)',
      accessorKey: 'dueAmount',
      width: '120px',
      cell: (inv) => (
        <span style={{ fontWeight: 700, color: inv.dueAmount > 0 ? '#E11D48' : '#64748B' }}>
          ৳{inv.dueAmount.toLocaleString()}
        </span>
      ),
    },
    {
      header: 'Status',
      accessorKey: 'status',
      width: '110px',
      cell: (inv) => getStatusText(inv.status),
    },
    {
      header: 'Action',
      width: '100px',
      cell: (inv) => (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleOpenInvoicePdf(inv.id, false)}
            isLoading={loadingPdfId === inv.id}
            title="Preview Official PDF"
          >
            <Printer size={14} style={{ marginRight: '4px' }} />
            PDF
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleOpenInvoicePdf(inv.id, true)}
            disabled={loadingPdfId === inv.id}
            title="Download Official PDF"
          >
            <Download size={14} />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginTop: '1.25rem' }}>
      {/* Metric KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
        {/* Card 1 */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '10px', backgroundColor: '#F0FDFA', color: '#0F766E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Receipt size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748B' }}>Total Invoices</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#0F172A' }}>{data.totalCount}</div>
          </div>
        </div>

        {/* Card 2 */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '10px', backgroundColor: '#EEF2FF', color: '#4338CA', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <DollarSign size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748B' }}>Total Invoiced</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#4338CA' }}>৳{totalInvoicedAmount.toLocaleString()}</div>
          </div>
        </div>

        {/* Card 3 */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '10px', backgroundColor: '#ECFDF5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <CheckCircle2 size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748B' }}>Total Collected</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>৳{totalPaidAmount.toLocaleString()}</div>
          </div>
        </div>

        {/* Card 4 */}
        <div style={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <div style={{ width: '48px', height: '48px', borderRadius: '10px', backgroundColor: '#FFF1F2', color: '#E11D48', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <AlertCircle size={24} />
          </div>
          <div>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748B' }}>Total Outstanding Due</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#E11D48' }}>৳{totalDueAmount.toLocaleString()}</div>
          </div>
        </div>
      </div>

      {/* Control Bar: Search & Filters */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', flex: 1 }}>
          {/* Search */}
          <div style={{ position: 'relative', minWidth: '240px', flex: '1 1 240px' }}>
            <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }} />
            <input
              type="text"
              placeholder="Search by invoice #, client, tender, license..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                width: '100%',
                padding: '8px 12px 8px 34px',
                fontSize: '0.875rem',
                border: '1px solid #CBD5E1',
                borderRadius: '6px',
                outline: 'none'
              }}
            />
          </div>

          {/* Type Filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            style={{
              padding: '8px 12px',
              fontSize: '0.875rem',
              border: '1px solid #CBD5E1',
              borderRadius: '6px',
              backgroundColor: '#ffffff',
              color: '#334155'
            }}
          >
            <option value="ALL">All Types</option>
            <option value={InvoiceType.Tender}>Tender Invoices</option>
            <option value={InvoiceType.OpeningBalance}>Opening Balance</option>
            <option value={InvoiceType.TenderSale}>Tender Sales</option>
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            style={{
              padding: '8px 12px',
              fontSize: '0.875rem',
              border: '1px solid #CBD5E1',
              borderRadius: '6px',
              backgroundColor: '#ffffff',
              color: '#334155'
            }}
          >
            <option value="ALL">All Statuses</option>
            <option value={InvoiceStatus.Unpaid}>Unpaid</option>
            <option value={InvoiceStatus.PartiallyPaid}>Partially Paid</option>
            <option value={InvoiceStatus.Paid}>Paid</option>
            <option value={InvoiceStatus.Cancelled}>Cancelled</option>
          </select>

          {/* Client Filter */}
          <select
            value={selectedClientId}
            onChange={(e) => setSelectedClientId(e.target.value)}
            style={{
              padding: '8px 12px',
              fontSize: '0.875rem',
              border: '1px solid #CBD5E1',
              borderRadius: '6px',
              backgroundColor: '#ffffff',
              color: '#334155',
              maxWidth: '220px'
            }}
          >
            <option value="ALL">All Clients ({clients.length})</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id.toString()}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {/* Sync Button */}
        <div>
          <Button
            variant="secondary"
            size="sm"
            onClick={handleSync}
            disabled={isSyncing}
            title="Scan database & sync all tenders, licenses and opening balances into invoices"
          >
            <RefreshCw size={14} style={{ marginRight: '6px', animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
            {isSyncing ? 'Syncing...' : 'Sync Invoices'}
          </Button>
        </div>
      </div>

      {/* Main Table */}
      <div style={{ backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '10px', padding: '1rem', boxShadow: '0 1px 3px rgba(0,0,0,0.04)', opacity: isLoading ? 0.7 : 1, transition: 'opacity 0.2s ease' }}>
        <DataTable
          columns={columns}
          data={invoices}
          keyExtractor={(inv) => inv.id}
          emptyTitle="No invoices found"
          emptySubtitle="No invoices match your selected filters."
        />
        <CursorPagination
          totalCount={data.totalCount}
          itemCount={invoices.length}
          hasNextPage={data.hasNextPage}
          hasPreviousPage={currentCursorIndex > 0}
          onNext={handleNextPage}
          onPrev={handlePrevPage}
          isLoading={isLoading}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => setPageSize(newSize)}
        />
      </div>
    </div>
  );
}
