'use client';

import React, { useState, useTransition, useEffect, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import {
  Plus,
  Receipt,
  WalletCards,
  Search,
  Building2,
  Smartphone,
  CreditCard,
  ArrowRight,
  Printer,
  UserCheck,
  Calendar,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Download
} from 'lucide-react';
import { Button, DataTable, MoneyDisplay, type Column, Select } from '@egp/ui';
import type { CashCollectionDto, CashCollectionSummaryDto, ClientDto, CursorPagedResult } from '@egp/api-client';
import { formatFriendlyDate } from '@/lib/date-utils';
import { CollectCashModal } from '@/components/cash-collection/CollectCashModal';
import { TenderSaleCollectionsTab } from '@/components/cash-collection/TenderSaleCollectionsTab';
import { fetchCashCollectionsAction, fetchCashCollectionSummaryAction } from '@/app/actions/cashCollectionActions';
import { CursorPagination } from '@/components/common/CursorPagination';
import { toast } from 'sonner';
import { useAuth } from '@/context/AuthContext';

interface CashCollectionClientViewProps {
  initialData: CursorPagedResult<CashCollectionDto>;
  initialSummary: CashCollectionSummaryDto;
  clients: ClientDto[];
}

const PAYMENT_METHODS = [
  'All',
  'Cash',
  'bKash',
  'Nagad',
  'Rocket',
  'Bank Transfer',
  'Cheque',
  'Others',
];

export function CashCollectionClientView({
  initialData,
  initialSummary,
  clients,
}: CashCollectionClientViewProps) {
  const { can } = useAuth();
  const canSeeClientsTab = can('tab.cash_collection.clients');
  const canSeeTenderSalesTab = can('tab.cash_collection.tender_sales');
  const canSeeKpis = can('visibility.cash_collection.summary_kpis');
  const canCollectClient = can('action.cash_collection.collect');
  const canCollectSale = can('action.cash_collection.tender_sale_collect');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const initialMethod = searchParams.get('method') || 'All';
  const initialPageSize = Number(searchParams.get('pageSize')) || 15;
  const initialCursor = searchParams.get('cursor') ? Number(searchParams.get('cursor')) : undefined;

  const [data, setData] = useState<CursorPagedResult<CashCollectionDto>>(initialData);
  const [summary, setSummary] = useState<CashCollectionSummaryDto>(initialSummary);

  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [selectedMethod, setSelectedMethod] = useState(initialMethod);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [cursorHistory, setCursorHistory] = useState<(number | undefined)[]>([initialCursor]);
  const [currentCursorIndex, setCurrentCursorIndex] = useState(0);

  const [isCollectOpen, setIsCollectOpen] = useState(false);
  const [isTenderSaleCollectOpen, setIsTenderSaleCollectOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'clients' | 'tender-sales'>(canSeeClientsTab ? 'clients' : 'tender-sales');

  const openReceiptPdf = (id: number, download = false) => {
    if (download) {
      const link = document.createElement('a');
      link.href = `/api/cash-collections/${id}/pdf?download=true`;
      link.download = `MoneyReceipt-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }
    window.open(`/api/cash-collections/${id}/pdf`, '_blank', 'noopener,noreferrer');
  };
  const [isLoading, startLoading] = useTransition();

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const updateUrlParams = (newParams: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== 'All' && !(k === 'pageSize' && v === 15)) {
        params.set(k, String(v));
      } else {
        params.delete(k);
      }
    });
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const loadPage = (cursor?: number) => {
    startLoading(async () => {
      const res = await fetchCashCollectionsAction({
        paymentMethod: selectedMethod !== 'All' ? selectedMethod : undefined,
        search: debouncedSearch.trim() || undefined,
        cursor,
        pageSize,
      });
      setData(res);
      updateUrlParams({
        search: debouncedSearch.trim() || undefined,
        method: selectedMethod,
        pageSize: pageSize !== 15 ? pageSize : undefined,
        cursor,
      });
    });
  };

  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setCursorHistory([undefined]);
    setCurrentCursorIndex(0);
    loadPage(undefined);
  }, [debouncedSearch, selectedMethod, pageSize]);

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

  const handleCopyText = (e: React.MouseEvent, text: string, label: string) => {
    e.stopPropagation();
    navigator.clipboard.writeText(text);
    setCopiedKey(text);
    toast.success(`${label} copied to clipboard`);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const refreshData = async () => {
    startLoading(async () => {
      const [newCollections, newSummary] = await Promise.all([
        fetchCashCollectionsAction({
          paymentMethod: selectedMethod !== 'All' ? selectedMethod : undefined,
          search: debouncedSearch.trim() || undefined,
          cursor: cursorHistory[currentCursorIndex],
          pageSize,
        }),
        fetchCashCollectionSummaryAction(),
      ]);
      setData(newCollections);
      setSummary(newSummary);
      router.refresh();
    });
  };

  const collections = data.items;

  const getMethodTextColor = (method: string): string => {
    switch (method.toLowerCase()) {
      case 'cash':
        return '#059669'; // Emerald
      case 'bkash':
      case 'nagad':
      case 'rocket':
        return '#D97706'; // Amber
      case 'bank transfer':
      case 'cheque':
        return '#2563EB'; // Blue
      default:
        return '#475569'; // Slate
    }
  };

  const columns: Column<CashCollectionDto>[] = [
    {
      header: 'Voucher #',
      accessorKey: 'voucherNo',
      cell: (c) => (
        <span style={{ fontWeight: 700, color: '#4F46E5', fontSize: '0.8125rem', fontFamily: 'monospace' }}>
          {c.voucherNo}
        </span>
      ),
    },
    {
      header: 'Client',
      accessorKey: 'clientName',
      cell: (c) => (
        <div>
          <div style={{ fontWeight: 600, color: '#0F172A' }}>{c.clientName}</div>
          {c.clientPhone ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px', marginTop: '2px' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>{c.clientPhone}</span>
              <button
                onClick={(e) => handleCopyText(e, c.clientPhone || '', 'Phone number')}
                title="Copy phone number"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '2px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: copiedKey === c.clientPhone ? '#059669' : '#94A3B8',
                  borderRadius: '3px',
                }}
              >
                {copiedKey === c.clientPhone ? (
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
          ) : null}
        </div>
      ),
    },
    {
      header: 'Payment Details',
      accessorKey: 'paymentMethod',
      cell: (c) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div>
            <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: getMethodTextColor(c.paymentMethod) }}>
              {c.paymentMethod}
            </span>
          </div>
          {c.trxId && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span style={{ fontSize: '0.7rem', color: '#047857', fontFamily: 'monospace' }}>
                Trx: {c.trxId} {c.senderPhone ? `(${c.senderPhone})` : ''}
              </span>
              <button
                onClick={(e) => handleCopyText(e, c.trxId || '', 'Trx ID')}
                title="Copy Trx ID"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: '1px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: copiedKey === c.trxId ? '#059669' : '#94A3B8',
                }}
              >
                {copiedKey === c.trxId ? (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                )}
              </button>
            </div>
          )}
          {c.bankName && (
            <span style={{ fontSize: '0.7rem', color: '#475569' }}>
              {c.bankName} {c.branchName ? `(${c.branchName})` : ''}
            </span>
          )}
          {c.chequeNo && (
            <span style={{ fontSize: '0.7rem', color: '#6366F1' }}>
              Chq: {c.chequeNo}
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Paid Amount',
      accessorKey: 'amountCollected',
      cell: (c) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <span style={{ fontWeight: 700, color: '#047857', fontSize: '0.875rem' }}>
            ৳ {c.amountCollected.toLocaleString()}
          </span>
          {c.discountAmount > 0 && (
            <span style={{ fontSize: '0.7rem', color: '#D97706', fontWeight: 600 }}>
              + ৳{c.discountAmount.toLocaleString()} Discount
            </span>
          )}
        </div>
      ),
    },
    {
      header: 'Due Adjusted',
      accessorKey: 'totalDueAfter',
      cell: (c) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '0.75rem', color: '#64748B' }}>
          <span>৳{c.totalDueBefore.toLocaleString()}</span>
          <ArrowRight size={11} />
          <strong style={{ color: c.totalDueAfter <= 0 ? '#059669' : '#BE123C' }}>
            ৳{c.totalDueAfter.toLocaleString()}
          </strong>
        </div>
      ),
    },
    {
      header: 'Date',
      accessorKey: 'collectionDateUtc',
      cell: (c) => (
        <div style={{ fontSize: '0.8125rem', color: '#475569' }} suppressHydrationWarning>
          <div>{formatFriendlyDate(c.collectionDateUtc)}</div>
          <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
            By: {c.collectedByName || c.collectedById}
          </div>
        </div>
      ),
    },
    {
      header: 'Receipt',
      accessorKey: 'id',
      cell: (c) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Button
            variant="secondary"
            size="sm"
            icon={<Printer size={13} />}
            onClick={() => openReceiptPdf(c.id, false)}
            title="View / Print Money Receipt PDF"
          >
            Print
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<Download size={13} />}
            onClick={() => openReceiptPdf(c.id, true)}
            title="Download Money Receipt PDF"
            aria-label="Download Money Receipt PDF"
          />
        </div>
      ),
    },
  ];

  return (
    <>
      {/* Metric / KPI Cards */}
      {canSeeKpis && (
      <div className="kpi-cards-grid" style={{ marginBottom: '1.5rem' }}>
        {/* Today's Collections */}
        <div style={{ padding: '1.25rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.875rem', color: '#64748B', fontWeight: 500 }}>Today&apos;s Collection</span>
            <span style={{ padding: '4px', backgroundColor: '#ECFDF5', borderRadius: '6px', color: '#047857' }}>
              <TrendingUp size={18} />
            </span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#047857', marginTop: '0.35rem', fontVariantNumeric: 'tabular-nums' }} suppressHydrationWarning>
            ৳{summary.totalCollectedToday.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.25rem' }}>
            Cash &amp; bank receipts collected today
          </div>
        </div>

        {/* This Month's Collections */}
        <div style={{ padding: '1.25rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.875rem', color: '#64748B', fontWeight: 500 }}>This Month&apos;s Collection</span>
            <span style={{ padding: '4px', backgroundColor: '#EEF2FF', borderRadius: '6px', color: '#4F46E5' }}>
              <Calendar size={18} />
            </span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1E293B', marginTop: '0.35rem', fontVariantNumeric: 'tabular-nums' }} suppressHydrationWarning>
            ৳{summary.totalCollectedThisMonth.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.25rem' }}>
            Total recovery in current calendar month
          </div>
        </div>

        {/* All-Time Collection */}
        <div style={{ padding: '1.25rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.875rem', color: '#64748B', fontWeight: 500 }}>All-Time Recoveries</span>
            <span style={{ padding: '4px', backgroundColor: '#F0FDF4', borderRadius: '6px', color: '#15803D' }}>
              <WalletCards size={18} />
            </span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1E293B', marginTop: '0.35rem', fontVariantNumeric: 'tabular-nums' }} suppressHydrationWarning>
            ৳{summary.totalCollectedAllTime.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.25rem' }}>
            Across {summary.totalVouchersCount} generated money vouchers
          </div>
        </div>

        {/* Total Outstanding Market Due */}
        <div style={{ padding: '1.25rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontSize: '0.875rem', color: '#64748B', fontWeight: 500 }}>Total Market Due</span>
            <span style={{ padding: '4px', backgroundColor: '#FFF1F2', borderRadius: '6px', color: '#BE123C' }}>
              <AlertTriangle size={18} />
            </span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#BE123C', marginTop: '0.35rem', fontVariantNumeric: 'tabular-nums' }} suppressHydrationWarning>
            ৳{summary.totalMarketDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#BE123C', marginTop: '0.25rem', fontWeight: 500 }}>
            Remaining uncollected client due
          </div>
        </div>
      </div>
      )}

      {/* Top Filter & Action Bar */}
      <div className="cash-filter-action-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div className="cash-method-filter-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <label htmlFor="cash-method-filter" style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#475569', whiteSpace: 'nowrap' }}>
            Payment Method:
          </label>
          <select
            id="cash-method-filter"
            value={selectedMethod}
            onChange={(e) => setSelectedMethod(e.target.value)}
            style={{
              minWidth: '170px',
              height: '38px',
              padding: '0 0.75rem',
              borderRadius: '8px',
              border: '1px solid #CBD5E1',
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              fontSize: '0.875rem',
              fontWeight: 500,
              cursor: 'pointer',
              outline: 'none',
            }}
          >
            {PAYMENT_METHODS.map((method) => (
              <option key={method} value={method}>
                {method === 'All' ? 'All Methods' : method}
              </option>
            ))}
          </select>
        </div>

        {((activeTab === 'clients' && canCollectClient) || (activeTab === 'tender-sales' && canCollectSale)) && (
          <Button
            variant="primary"
            icon={<Plus size={16} />}
            onClick={() =>
              activeTab === 'clients'
                ? setIsCollectOpen(true)
                : setIsTenderSaleCollectOpen(true)
            }
            className="cash-receive-btn"
            style={{ backgroundColor: '#047857' }}
          >
            {activeTab === 'clients'
              ? 'Receive Cash Collection'
              : 'Receive Tender Sale Collection'}
          </Button>
        )}
      </div>

      {/* Table-Attached Collection Tabs */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          marginBottom: '0.75rem',
          flexWrap: 'wrap',
        }}
      >
        {canSeeClientsTab && (
        <button
          type="button"
          onClick={() => setActiveTab('clients')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.55rem 1.1rem',
            borderRadius: '8px',
            border: activeTab === 'clients' ? '1px solid #047857' : '1px solid #CBD5E1',
            backgroundColor: activeTab === 'clients' ? '#047857' : '#FFFFFF',
            color: activeTab === 'clients' ? '#FFFFFF' : '#334155',
            fontSize: '0.875rem',
            fontWeight: 600,
            boxShadow: activeTab === 'clients' ? '0 1px 3px rgba(4, 120, 87, 0.25)' : '0 1px 2px rgba(0, 0, 0, 0.04)',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'all 0.15s ease',
          }}
        >
          <UserCheck size={15} />
          <span>Client Due Collection</span>
        </button>
        )}
        {canSeeTenderSalesTab && (
        <button
          type="button"
          onClick={() => setActiveTab('tender-sales')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.55rem 1.1rem',
            borderRadius: '8px',
            border: activeTab === 'tender-sales' ? '1px solid #047857' : '1px solid #CBD5E1',
            backgroundColor: activeTab === 'tender-sales' ? '#047857' : '#FFFFFF',
            color: activeTab === 'tender-sales' ? '#FFFFFF' : '#334155',
            fontSize: '0.875rem',
            fontWeight: 600,
            boxShadow: activeTab === 'tender-sales' ? '0 1px 3px rgba(4, 120, 87, 0.25)' : '0 1px 2px rgba(0, 0, 0, 0.04)',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            transition: 'all 0.15s ease',
          }}
        >
          <WalletCards size={15} />
          <span>Tender Sales Collection</span>
        </button>
        )}
      </div>

      {activeTab === 'tender-sales' ? (
        <TenderSaleCollectionsTab
          selectedMethod={selectedMethod}
          isCollectOpen={isTenderSaleCollectOpen}
          onCloseCollect={() => setIsTenderSaleCollectOpen(false)}
        />
      ) : (
        <>

      {/* Main Collections Data Table */}
      <div style={{ opacity: isLoading ? 0.7 : 1, transition: 'opacity 0.2s ease' }}>
        <DataTable
          data={collections}
          columns={columns}
          searchPlaceholder="Search by voucher #, client, phone, TrxID, bank, officer..."
          searchValue={search}
          onSearchChange={setSearch}
          emptyTitle="No cash collection vouchers found"
          emptySubtitle="Click 'Receive Cash Collection' to record client due payments with money receipt generation."
        />
        <CursorPagination
          totalCount={data.totalCount}
          itemCount={collections.length}
          hasNextPage={data.hasNextPage}
          hasPreviousPage={currentCursorIndex > 0}
          onNext={handleNextPage}
          onPrev={handlePrevPage}
          isLoading={isLoading}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => setPageSize(newSize)}
        />
      </div>

      {/* Receive Cash Modal */}
      {isCollectOpen && (
        <CollectCashModal
          isOpen={isCollectOpen}
          onClose={() => setIsCollectOpen(false)}
          clients={clients}
          onSuccess={() => {
            setIsCollectOpen(false);
            refreshData();
          }}
        />
      )}
        </>
      )}
    </>
  );
}
