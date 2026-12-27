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
  const initialFromDate = searchParams.get('fromDate') || '';
  const initialToDate = searchParams.get('toDate') || '';
  const initialPageSize = Number(searchParams.get('pageSize')) || 15;
  const initialCursor = searchParams.get('cursor') ? Number(searchParams.get('cursor')) : undefined;

  const [data, setData] = useState<CursorPagedResult<CashCollectionDto>>(initialData);
  const [summary, setSummary] = useState<CashCollectionSummaryDto>(initialSummary);

  const [search, setSearch] = useState(initialSearch);
  const [saleSearch, setSaleSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [selectedMethod, setSelectedMethod] = useState(initialMethod);
  const [fromDate, setFromDate] = useState(initialFromDate);
  const [toDate, setToDate] = useState(initialToDate);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [cursorHistory, setCursorHistory] = useState<(number | undefined)[]>([initialCursor]);
  const [currentCursorIndex, setCurrentCursorIndex] = useState(0);

  const [isCollectOpen, setIsCollectOpen] = useState(false);
  const [isTenderSaleCollectOpen, setIsTenderSaleCollectOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [showSummary, setShowSummary] = useState(true);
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
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        search: debouncedSearch.trim() || undefined,
        cursor,
        pageSize,
      });
      setData(res);
      updateUrlParams({
        search: debouncedSearch.trim() || undefined,
        method: selectedMethod,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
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
  }, [debouncedSearch, selectedMethod, fromDate, toDate, pageSize]);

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
          fromDate: fromDate || undefined,
          toDate: toDate || undefined,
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

  const sparklineGeometry = (() => {
    const pts = summary.dailyTrend && summary.dailyTrend.length > 1 ? summary.dailyTrend : [0, 0];
    const maxVal = Math.max(...pts, 1);
    const width = 92;
    const height = 28;
    const coords = pts.map((v, idx) => {
      const x = (idx / Math.max(pts.length - 1, 1)) * width;
      const y = height - 3 - (v / maxVal) * (height - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const linePath = `M ${coords.join(' L ')}`;
    const areaPath = `${linePath} L ${width},${height} L 0,${height} Z`;
    return { linePath, areaPath };
  })();

  const lastMonth = summary.totalCollectedLastMonth ?? 0;
  const monthDeltaPct =
    lastMonth > 0
      ? ((summary.totalCollectedThisMonth - lastMonth) / lastMonth) * 100
      : null;

  return (
    <>
      {/* Minimalist Page Title + Inline Hide Data Toggle */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', paddingBottom: '0.25rem' }}>
        <h1 style={{ fontSize: '1.45rem', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: 0 }}>
          Cash Collection &amp; Due Settlement
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.8rem', color: '#6B7280', flexWrap: 'wrap' }}>
          <span>Voucher tracking for client payments and tender sales</span>
          {canSeeKpis && (
            <button
              type="button"
              onClick={() => setShowSummary((prev) => !prev)}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                color: '#111827',
                fontWeight: 600,
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '3px',
              }}
            >
              {showSummary ? 'Hide data ⌃' : 'Show data ⌄'}
            </button>
          )}
        </div>
      </div>

      {/* Borderless Flat Metric Strip (Everbee Reference Style) */}
      {canSeeKpis && showSummary && (
      <div
        className="everbee-kpi-strip"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '0',
          padding: '0.5rem 0 0.75rem',
          borderBottom: '1px solid #F3F4F6',
        }}
      >
        {/* 1. Today's Collection + Real 14-day Sparkline */}
        <div style={{ paddingRight: '1.25rem', borderRight: '1px solid #F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div>
            <div style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 500 }}>Today&apos;s Collection</div>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#111827', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }} suppressHydrationWarning>
              ৳{summary.totalCollectedToday.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
            </div>
            <div style={{ fontSize: '0.72rem', color: '#059669', marginTop: '0.15rem', fontWeight: 500 }}>
              14-day recovery trend
            </div>
          </div>
          <svg width="92" height="28" viewBox="0 0 92 28" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
            <path d={sparklineGeometry.areaPath} fill="rgba(59, 130, 246, 0.08)" />
            <path d={sparklineGeometry.linePath} stroke="#3B82F6" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        {/* 2. This Month's Collection + Real % vs Last Month */}
        <div style={{ padding: '0 1.25rem', borderRight: '1px solid #F3F4F6' }}>
          <div style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 500 }}>This Month&apos;s Collection</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#111827', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }} suppressHydrationWarning>
            ৳{summary.totalCollectedThisMonth.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div
            style={{
              fontSize: '0.72rem',
              marginTop: '0.15rem',
              fontWeight: 500,
              color: monthDeltaPct === null ? '#6B7280' : monthDeltaPct >= 0 ? '#059669' : '#DC2626',
            }}
          >
            {monthDeltaPct === null
              ? 'Current calendar month'
              : `${monthDeltaPct >= 0 ? '+' : ''}${monthDeltaPct.toFixed(1)}% from last month`}
          </div>
        </div>

        {/* 3. All-Time Recoveries */}
        <div style={{ padding: '0 1.25rem', borderRight: '1px solid #F3F4F6' }}>
          <div style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 500 }}>All-Time Recoveries</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#111827', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }} suppressHydrationWarning>
            ৳{summary.totalCollectedAllTime.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#6B7280', marginTop: '0.15rem' }}>
            {summary.totalVouchersCount} generated vouchers
          </div>
        </div>

        {/* 4. Total Market Due */}
        <div style={{ paddingLeft: '1.25rem' }}>
          <div style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 500 }}>Total Market Due</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#BE123C', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }} suppressHydrationWarning>
            ৳{summary.totalMarketDue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </div>
          <div style={{ fontSize: '0.72rem', color: '#DC2626', marginTop: '0.15rem', fontWeight: 500 }}>
            Remaining client receivable
          </div>
        </div>
      </div>
      )}

      {/* Single-Row Unified Control Bar: Segmented Tabs (Left) + Search / Filter / Action (Right) */}
      <div
        className="cash-filter-action-bar"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.65rem',
          paddingBottom: '0.65rem',
          borderBottom: '1px solid #F3F4F6',
        }}
      >
        {/* Segmented Gray Pill Tabs */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '2px',
            backgroundColor: '#F3F4F6',
            padding: '3px',
            borderRadius: '8px',
            maxWidth: '100%',
            overflowX: 'auto',
          }}
        >
          {canSeeClientsTab && (
          <button
            type="button"
            onClick={() => setActiveTab('clients')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.35rem',
              padding: '0.38rem 0.8rem',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'clients' ? '#FFFFFF' : 'transparent',
              color: activeTab === 'clients' ? '#111827' : '#6B7280',
              fontSize: '0.82rem',
              fontWeight: activeTab === 'clients' ? 600 : 500,
              boxShadow: activeTab === 'clients' ? '0 1px 2px rgba(0, 0, 0, 0.08)' : 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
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
              gap: '0.35rem',
              padding: '0.38rem 0.8rem',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: activeTab === 'tender-sales' ? '#FFFFFF' : 'transparent',
              color: activeTab === 'tender-sales' ? '#111827' : '#6B7280',
              fontSize: '0.82rem',
              fontWeight: activeTab === 'tender-sales' ? 600 : 500,
              boxShadow: activeTab === 'tender-sales' ? '0 1px 2px rgba(0, 0, 0, 0.08)' : 'none',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            <span>Tender Sales Collection</span>
          </button>
          )}
        </div>

        {/* Right Controls: Search + Method Filter + Primary Action */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', width: '100%', maxWidth: '100%' }}>
          <div style={{ position: 'relative', flex: '1 1 210px', minWidth: 0, maxWidth: '100%' }}>
            <Search
              size={14}
              style={{
                position: 'absolute',
                left: '0.65rem',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#9CA3AF',
                pointerEvents: 'none',
              }}
            />
            <input
              type="text"
              placeholder={activeTab === 'clients' ? 'Search voucher, client, TrxID...' : 'Search voucher, tender ID...'}
              value={activeTab === 'clients' ? search : saleSearch}
              onChange={(e) => (activeTab === 'clients' ? setSearch(e.target.value) : setSaleSearch(e.target.value))}
              style={{
                width: '100%',
                height: '34px',
                padding: '0 0.7rem 0 1.95rem',
                borderRadius: '7px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                color: '#111827',
                fontSize: '0.82rem',
                outline: 'none',
              }}
            />
          </div>

          <select
            id="cash-method-filter"
            aria-label="Payment Method"
            value={selectedMethod}
            onChange={(e) => setSelectedMethod(e.target.value)}
            style={{
              height: '34px',
              padding: '0 0.7rem',
              borderRadius: '7px',
              border: '1px solid #E5E7EB',
              backgroundColor: '#FFFFFF',
              color: '#374151',
              fontSize: '0.82rem',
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

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap', maxWidth: '100%' }}>
            <input
              type="date"
              aria-label="From Date"
              title="From Date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              style={{
                height: '34px',
                padding: '0 0.5rem',
                borderRadius: '7px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                fontSize: '0.78rem',
                outline: 'none',
                maxWidth: '100%',
              }}
            />
            <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>to</span>
            <input
              type="date"
              aria-label="To Date"
              title="To Date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              style={{
                height: '34px',
                padding: '0 0.5rem',
                borderRadius: '7px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                color: '#374151',
                fontSize: '0.78rem',
                outline: 'none',
                maxWidth: '100%',
              }}
            />
          </div>
          {(fromDate || toDate) && (
            <button
              type="button"
              onClick={() => { setFromDate(''); setToDate(''); }}
              style={{
                height: '34px',
                padding: '0 0.55rem',
                borderRadius: '7px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#F9FAFB',
                color: '#4B5563',
                fontSize: '0.78rem',
                fontWeight: 500,
                cursor: 'pointer',
              }}
              title="Clear date filter"
            >
              Clear
            </button>
          )}

          {((activeTab === 'clients' && canCollectClient) || (activeTab === 'tender-sales' && canCollectSale)) && (
            <Button
              variant="primary"
              size="sm"
              icon={<Plus size={15} />}
              onClick={() =>
                activeTab === 'clients'
                  ? setIsCollectOpen(true)
                  : setIsTenderSaleCollectOpen(true)
              }
              className="cash-receive-btn"
              style={{ height: '34px', backgroundColor: '#0F766E' }}
            >
              {activeTab === 'clients' ? 'Receive Cash' : 'Receive Sale Cash'}
            </Button>
          )}
        </div>
      </div>

      {activeTab === 'tender-sales' ? (
        <TenderSaleCollectionsTab
          selectedMethod={selectedMethod}
          fromDate={fromDate}
          toDate={toDate}
          search={saleSearch}
          isCollectOpen={isTenderSaleCollectOpen}
          onCloseCollect={() => setIsTenderSaleCollectOpen(false)}
        />
      ) : (
        <>

      {/* Main Collections Data Table (Borderless, No Duplicate Toolbar) */}
      <div style={{ opacity: isLoading ? 0.7 : 1, transition: 'opacity 0.2s ease' }}>
        <DataTable
          borderless
          data={collections}
          columns={columns}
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
