'use client';

import React, { useState, useTransition, useEffect, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Button, Input, Modal } from '@egp/ui';
import type { TenderSaleDto, TenderSaleSummaryDto, CursorPagedResult } from '@egp/api-client';
import { TenderSaleModal } from '@/components/tender-sales/TenderSaleModal';
import {
  fetchTenderSalesAction,
  fetchTenderSaleSummaryAction,
  deleteTenderSaleAction,
  auditTenderSalesExportAction,
} from '@/app/actions/tenderSaleActions';
import { CursorPagination } from '@/components/common/CursorPagination';
import { formatLocalDate } from '@/lib/date-utils';
import { toast } from 'sonner';
import { Briefcase, Package, TrendingUp, AlertCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface TenderSalesClientViewProps {
  initialData: CursorPagedResult<TenderSaleDto>;
  initialSummary: TenderSaleSummaryDto;
}

export function TenderSalesClientView({
  initialData,
  initialSummary,
}: TenderSalesClientViewProps) {
  const { can } = useAuth();
  const canCreate = can('action.tender_sales.create');
  const canEdit = can('action.tender_sales.edit');
  const canDelete = can('action.tender_sales.delete');
  const canExportCsv = can('action.tender_sales.export_csv');
  const canSeeInvestProfit = can('visibility.tender_sales.investment_profit');
  const canSeePricingDue = can('visibility.tender_sales.pricing_due');
  const canSeeContact = can('visibility.tender_sales.client_contact');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const initialFromDate = searchParams.get('fromDate') || '';
  const initialToDate = searchParams.get('toDate') || '';
  const initialPageSize = Number(searchParams.get('pageSize')) || 15;
  const initialCursor = searchParams.get('cursor') ? Number(searchParams.get('cursor')) : undefined;

  const [data, setData] = useState<CursorPagedResult<TenderSaleDto>>(initialData);
  const [summary, setSummary] = useState<TenderSaleSummaryDto>(initialSummary);

  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [fromDate, setFromDate] = useState(initialFromDate);
  const [toDate, setToDate] = useState(initialToDate);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [cursorHistory, setCursorHistory] = useState<(number | undefined)[]>([initialCursor]);
  const [currentCursorIndex, setCurrentCursorIndex] = useState(0);

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<TenderSaleDto | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [viewingText, setViewingText] = useState<{
    title: string;
    subtitle?: string;
    content: string;
  } | null>(null);
  const [isLoading, startLoading] = useTransition();
  const [showSummary, setShowSummary] = useState(true);
  const tableScrollRef = useRef<HTMLDivElement>(null);

  const handleTableMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea, [role="button"]')) return;
    const el = tableScrollRef.current;
    if (!el || el.scrollWidth <= el.clientWidth) return;

    const startX = e.pageX - el.offsetLeft;
    const startScrollLeft = el.scrollLeft;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const x = moveEvent.pageX - el.offsetLeft;
      el.scrollLeft = startScrollLeft - (x - startX);
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
      if (el) el.style.cursor = 'grab';
    };

    el.style.cursor = 'grabbing';
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  };

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  const updateUrlParams = (newParams: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(newParams).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && !(k === 'pageSize' && v === 15)) {
        params.set(k, String(v));
      } else {
        params.delete(k);
      }
    });
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const loadPage = (cursor?: number) => {
    startLoading(async () => {
      const fromUtc = fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined;
      const toUtc = toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : undefined;

      const res = await fetchTenderSalesAction({
        search: debouncedSearch.trim() || undefined,
        fromDate: fromUtc,
        toDate: toUtc,
        cursor,
        pageSize,
      });
      setData(res);
      updateUrlParams({
        search: debouncedSearch.trim() || undefined,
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
  }, [debouncedSearch, fromDate, toDate, pageSize]);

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

  const refreshData = async () => {
    startLoading(async () => {
      const fromUtc = fromDate ? new Date(`${fromDate}T00:00:00`).toISOString() : undefined;
      const toUtc = toDate ? new Date(`${toDate}T23:59:59.999`).toISOString() : undefined;

      const [newSales, newSummary] = await Promise.all([
        fetchTenderSalesAction({
          search: debouncedSearch.trim() || undefined,
          fromDate: fromUtc,
          toDate: toUtc,
          cursor: cursorHistory[currentCursorIndex],
          pageSize,
        }),
        fetchTenderSaleSummaryAction(),
      ]);
      setData(newSales);
      setSummary(newSummary);
      router.refresh();
    });
  };

  const sales = data.items;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    refreshData();
  };

  const handleClearFilters = () => {
    setSearch('');
    setFromDate('');
    setToDate('');
    startLoading(async () => {
      const [newSales, newSummary] = await Promise.all([
        fetchTenderSalesAction({ pageSize }),
        fetchTenderSaleSummaryAction(),
      ]);
      setData(newSales);
      setSummary(newSummary);
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deletingId) return;
    startLoading(async () => {
      const res = await deleteTenderSaleAction(deletingId);
      if (res.success) {
        toast.success(res.message);
        setDeletingId(null);
        refreshData();
      } else {
        toast.error(res.message);
      }
    });
  };

  const formatTk = (amount?: number | null) => {
    if (amount === undefined || amount === null) return '0.00';
    return Number(amount).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const exportToCsv = () => {
    if (!sales.length) {
      toast.info('No data available to export.');
      return;
    }

    const headers = [
      'ID',
      'Date',
      'Tender ID',
      'Organization',
      'Work Name',
      'License',
      'Document Fee',
      'Payment By',
      'TS',
      'Margin',
      'PO Commission',
      'CS',
      'PG',
      'Tender Winner',
      'Work Value (Tk)',
      'Sell (Tk)',
      'Total Invest',
      'Commission',
      'Paid',
      'Discount',
      'Due',
      'Sold Client',
      'Client Phone',
      'Remarks',
    ];

    const rows = sales.map((s) => [
      s.id,
      s.date ? formatLocalDate(s.date) : '',
      `"${(s.tenderId || '').replace(/"/g, '""')}"`,
      `"${(s.organization || '').replace(/"/g, '""')}"`,
      `"${(s.workName || '').replace(/"/g, '""')}"`,
      `"${(s.license || '').replace(/"/g, '""')}"`,
      s.documentFee,
      `"${(s.paymentBy || '').replace(/"/g, '""')}"`,
      s.ts,
      s.margin,
      s.poCommission,
      s.cs,
      s.pg,
      `"${(s.tenderWinner || '').replace(/"/g, '""')}"`,
      s.workValue ?? 0,
      s.sell,
      s.totalInvest,
      s.commission,
      s.paid,
      s.totalDiscount,
      s.due,
      `"${(s.soldClient || '').replace(/"/g, '""')}"`,
      `"${(s.soldClientPhone || '').replace(/"/g, '""')}"`,
      `"${(s.remarks || '').replace(/"/g, '""')}"`,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Tender_Sales_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    void auditTenderSalesExportAction(sales.length);
  };

  const collectedPct =
    summary.totalSell > 0
      ? Math.min(100, Math.round((summary.totalPaid / summary.totalSell) * 100))
      : 0;

  return (
    <div className="tender-sales-wrapper" style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {/* Minimalist Page Title + Inline Hide Data Toggle */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', paddingBottom: '0.2rem' }}>
        <h1 style={{ fontSize: '1.45rem', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: 0 }}>
          Tender Sales
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.8rem', color: '#6B7280', flexWrap: 'wrap' }}>
          <span>Tender purchase/sell transactions, investments, profits, and receivables</span>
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
        </div>
      </div>

      {/* Borderless Flat 5-Metric KPI Strip (Everbee Reference Style) */}
      {showSummary && (
      <div
        className="everbee-kpi-strip"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
          gap: '0',
          padding: '0.45rem 0 0.7rem',
          borderBottom: '1px solid #F3F4F6',
        }}
      >
        <div style={{ paddingRight: '1rem', borderRight: '1px solid #F3F4F6' }}>
          <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>Total Revenue</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#111827', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
            ৳{formatTk(summary.totalSell)}
          </div>
          <div style={{ fontSize: '0.71rem', color: '#059669', marginTop: '0.15rem', fontWeight: 500 }}>
            {summary.totalCount} deals completed
          </div>
        </div>

        <div style={{ padding: '0 1rem', borderRight: '1px solid #F3F4F6' }}>
          <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>Total Investment</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#111827', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
            ৳{formatTk(summary.totalInvest)}
          </div>
          <div style={{ fontSize: '0.71rem', color: '#6B7280', marginTop: '0.15rem' }}>
            Doc + PO + CS + PG
          </div>
        </div>

        <div style={{ padding: '0 1rem', borderRight: '1px solid #F3F4F6' }}>
          <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>Net Profit / Commission</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, color: summary.totalCommission >= 0 ? '#059669' : '#DC2626', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
            ৳{formatTk(summary.totalCommission)}
          </div>
          <div style={{ fontSize: '0.71rem', color: '#6B7280', marginTop: '0.15rem' }}>
            Revenue − Investment
          </div>
        </div>

        <div style={{ padding: '0 1rem', borderRight: '1px solid #F3F4F6' }}>
          <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>Outstanding Due</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, color: summary.totalDue > 0 ? '#BE123C' : '#111827', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
            ৳{formatTk(summary.totalDue)}
          </div>
          <div style={{ fontSize: '0.71rem', color: '#6B7280', marginTop: '0.15rem' }}>
            Collected: ৳{formatTk(summary.totalPaid)} ({collectedPct}%)
          </div>
        </div>

        <div style={{ paddingLeft: '1rem' }}>
          <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 500 }}>Total Work Value</div>
          <div style={{ fontSize: '1.3rem', fontWeight: 700, color: '#111827', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
            ৳{formatTk(summary.totalWorkValue || 0)}
          </div>
          <div style={{ fontSize: '0.71rem', color: '#6B7280', marginTop: '0.15rem' }}>
            Estimated contract value
          </div>
        </div>
      </div>
      )}

      {/* Action / Filter Bar */}
      <div className="tender-sales-filter-card">
        <form onSubmit={handleSearchSubmit} className="tender-sales-filter-form">
          <div className="tender-sales-search-wrapper">
            <Input
              className="tender-sales-search-input"
              placeholder="Search Tender ID, Client, Remarks, Org..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="tender-sales-date-group">
            <Input
              type="date"
              label="From Date"
              className="tender-sales-date-input"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              title="From Date"
            />
            <span className="tender-sales-date-separator">to</span>
            <Input
              type="date"
              label="To Date"
              className="tender-sales-date-input"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              title="To Date"
            />
          </div>

          <Button type="submit" variant="primary" disabled={isLoading}>
            Filter
          </Button>

          {(search || fromDate || toDate) && (
            <Button
              type="button"
              variant="secondary"
              onClick={handleClearFilters}
              disabled={isLoading}
              title="Reset Search and Date Filters"
            >
              Reset
            </Button>
          )}
        </form>

        <div className="tender-sales-btn-group">
          {canExportCsv && (
            <Button
              type="button"
              variant="secondary"
              onClick={exportToCsv}
              disabled={sales.length === 0}
              title="Export all rows to CSV"
            >
              Export CSV
            </Button>
          )}

          {canCreate && (
            <Button
              type="button"
              variant="primary"
              onClick={() => {
                setEditingSale(null);
                setIsModalOpen(true);
              }}
            >
              + New Tender Sale
            </Button>
          )}
        </div>
      </div>

      {/* Spreadsheet-like Table Container */}
      <div className="tender-sales-table-wrapper">
        <div
          ref={tableScrollRef}
          onMouseDown={handleTableMouseDown}
          className="tender-sales-table-scroll"
        >
          <table className="tender-sales-sheet-table">
            <thead>
              <tr>
                <th className="tender-sales-cell-center">ID</th>
                <th>DATE</th>
                <th className="col-primary">Tender ID</th>
                <th>Organization</th>
                <th>Work Name</th>
                <th>LICENSE</th>
                {/* 4 Investment columns grouped together */}
                <th className="tender-sales-cell-num" style={{ background: 'rgba(99, 102, 241, 0.08)' }}>DOC FEE</th>
                <th className="tender-sales-cell-num" style={{ background: 'rgba(99, 102, 241, 0.08)' }}>PO COMM</th>
                <th className="tender-sales-cell-num" style={{ background: 'rgba(99, 102, 241, 0.08)' }}>CS</th>
                <th className="tender-sales-cell-num" style={{ background: 'rgba(99, 102, 241, 0.08)' }}>PG</th>
                <th>Payment By</th>
                <th className="tender-sales-cell-num">TS</th>
                <th className="tender-sales-cell-num">MARGIN</th>
                <th>TENDER WINNER</th>
                <th className="col-primary tender-sales-cell-num">WORK VALUE (Tk)</th>
                <th className="col-sell tender-sales-cell-num">SELL (Tk)</th>
                <th className="col-invest tender-sales-cell-num">Total Invest</th>
                <th className="col-profit tender-sales-cell-num">Commission</th>
                <th className="col-paid tender-sales-cell-num">Paid</th>
                <th className="tender-sales-cell-num" style={{ color: '#f59e0b' }}>Discount</th>
                <th className="col-due tender-sales-cell-num">Due</th>
                <th>SOLD CLIENT</th>
                <th>CLIENT PHONE</th>
                <th>Remarks</th>
                <th className="tender-sales-cell-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sales.length === 0 ? (
                <tr>
                  <td colSpan={25} style={{ padding: '3rem', textAlign: 'center', color: 'var(--muted-foreground)' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.95rem', fontWeight: 500 }}>No tender sale records found</span>
                      <span style={{ fontSize: '0.8rem' }}>Click &quot;+ New Tender Sale&quot; above to create the first record</span>
                    </div>
                  </td>
                </tr>
              ) : (
                sales.map((item) => (
                  <tr key={item.id}>
                    <td className="tender-sales-cell-center tender-sales-cell-bold" style={{ color: 'var(--primary)' }}>
                      #{item.id}
                    </td>
                    <td>{formatLocalDate(item.date)}</td>
                    <td
                      className="tender-sales-cell-bold tender-sales-cell-truncate"
                      title={item.tenderId || undefined}
                      onClick={() => {
                        if (item.tenderId && (item.tenderId.length > 16 || item.tenderId.includes(','))) {
                          setViewingText({
                            title: 'Tender ID(s)',
                            subtitle: `Tender Sale #${item.id}${item.organization ? ` • ${item.organization}` : ''}`,
                            content: item.tenderId,
                          });
                        }
                      }}
                      style={{
                        color: 'var(--primary)',
                        maxWidth: '145px',
                        ...(item.tenderId && (item.tenderId.length > 16 || item.tenderId.includes(','))
                          ? { cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: '3px' }
                          : {}),
                      }}
                    >
                      {item.tenderId || '-'}
                    </td>
                    <td className="tender-sales-cell-bold">{item.organization || '-'}</td>
                    <td
                      className="tender-sales-cell-truncate"
                      title={item.workName}
                      onClick={() => {
                        if (item.workName) {
                          setViewingText({
                            title: 'Work Name',
                            subtitle: `Tender Sale #${item.id}${item.tenderId ? ` (${item.tenderId})` : ''}`,
                            content: item.workName,
                          });
                        }
                      }}
                      style={item.workName ? { cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: '3px' } : undefined}
                    >
                      {item.workName || '-'}
                    </td>
                    <td
                      className="tender-sales-cell-truncate"
                      title={item.license}
                      onClick={() => {
                        if (item.license) {
                          setViewingText({
                            title: 'License',
                            subtitle: `Tender Sale #${item.id}${item.tenderId ? ` (${item.tenderId})` : ''}`,
                            content: item.license,
                          });
                        }
                      }}
                      style={item.license ? { cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: '3px' } : undefined}
                    >
                      {item.license || '-'}
                    </td>
                    {/* 4 Investment columns */}
                    <td className="tender-sales-cell-num" style={{ background: 'rgba(99, 102, 241, 0.04)' }}>
                      {formatTk(item.documentFee)}
                    </td>
                    <td className="tender-sales-cell-num" style={{ background: 'rgba(99, 102, 241, 0.04)' }}>
                      {formatTk(item.poCommission)}
                    </td>
                    <td className="tender-sales-cell-num" style={{ background: 'rgba(99, 102, 241, 0.04)' }}>
                      {formatTk(item.cs)}
                    </td>
                    <td className="tender-sales-cell-num" style={{ background: 'rgba(99, 102, 241, 0.04)' }}>
                      {formatTk(item.pg)}
                    </td>
                    <td>{item.paymentBy || '-'}</td>
                    <td className="tender-sales-cell-num">{formatTk(item.ts)}</td>
                    <td className="tender-sales-cell-num">{formatTk(item.margin)}</td>
                    <td>{item.tenderWinner || '-'}</td>
                    <td className="tender-sales-cell-num tender-sales-cell-bold" style={{ color: 'var(--primary)' }}>
                      {item.workValue > 0 ? formatTk(item.workValue) : '-'}
                    </td>
                    <td className="tender-sales-cell-num tender-sales-cell-sell">
                      {formatTk(item.sell)}
                    </td>
                    <td className="tender-sales-cell-num tender-sales-cell-invest">
                      {formatTk(item.totalInvest)}
                    </td>
                    <td className={`tender-sales-cell-num ${item.commission >= 0 ? 'tender-sales-cell-profit-pos' : 'tender-sales-cell-profit-neg'}`}>
                      {formatTk(item.commission)}
                    </td>
                    <td className="tender-sales-cell-num tender-sales-cell-paid">
                      {formatTk(item.paid)}
                    </td>
                    <td className="tender-sales-cell-num" style={{ color: '#f59e0b', fontWeight: 600 }}>
                      {formatTk(item.totalDiscount)}
                    </td>
                    <td className={`tender-sales-cell-num ${item.due > 0 ? 'tender-sales-cell-due-pos' : 'tender-sales-cell-due-zero'}`}>
                      {formatTk(item.due)}
                    </td>
                    <td className="tender-sales-cell-bold">{item.soldClient || '-'}</td>
                    <td>{item.soldClientPhone || '-'}</td>
                    <td
                      className="tender-sales-cell-truncate"
                      title={item.remarks}
                      onClick={() => {
                        if (item.remarks) {
                          setViewingText({
                            title: 'Remarks',
                            subtitle: `Tender Sale #${item.id}${item.tenderId ? ` (${item.tenderId})` : ''}`,
                            content: item.remarks,
                          });
                        }
                      }}
                      style={item.remarks ? { cursor: 'pointer', textDecoration: 'underline', textDecorationStyle: 'dotted', textUnderlineOffset: '3px' } : undefined}
                    >
                      {item.remarks || '-'}
                    </td>
                    <td className="tender-sales-cell-center">
                      <div className="tender-sales-actions-wrapper">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingSale(item);
                              setIsModalOpen(true);
                            }}
                            className="tender-sales-btn-action"
                            title="Edit Tender Sale"
                          >
                            ✎
                          </button>
                        )}

                        {canDelete && (item.paid > 0 ? (
                          <button
                            type="button"
                            className="tender-sales-btn-action"
                            style={{ opacity: 0.4, cursor: 'not-allowed' }}
                            title={`Cannot delete: ৳ ${formatTk(item.paid)} has already been paid`}
                            disabled
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 6h18" />
                              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                            </svg>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setDeletingId(item.id)}
                            className="tender-sales-btn-action action-danger"
                            title="Delete Tender Sale"
                          >
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                              <path d="M3 6h18" />
                              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                            </svg>
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <CursorPagination
          totalCount={summary.totalCount}
          itemCount={sales.length}
          hasNextPage={data.hasNextPage}
          hasPreviousPage={currentCursorIndex > 0}
          onNext={handleNextPage}
          onPrev={handlePrevPage}
          isLoading={isLoading}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => setPageSize(newSize)}
        />
      </div>

      {/* Tender Sale Form Modal */}
      <TenderSaleModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingSale(null);
        }}
        saleToEdit={editingSale}
        onSuccess={refreshData}
      />

      {/* Full Text Viewer Modal (for truncated Work Name / License / Remarks on Mobile & Desktop) */}
      <Modal
        isOpen={!!viewingText}
        onClose={() => setViewingText(null)}
        title={viewingText?.title || ''}
        subtitle={viewingText?.subtitle}
        maxWidth="460px"
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <div
            style={{
              padding: '0.85rem 1rem',
              backgroundColor: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              fontSize: '0.875rem',
              color: '#0F172A',
              lineHeight: 1.6,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word',
            }}
          >
            {viewingText?.content}
          </div>
          <div className="modal-form-actions">
            <Button type="button" variant="primary" onClick={() => setViewingText(null)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>

      {/* Delete Confirmation Dialog */}
      {deletingId && (
        <div className="tender-sales-dialog-backdrop">
          <div className="tender-sales-dialog-box">
            <div className="tender-sales-dialog-header">
              <h3 className="tender-sales-dialog-title">Delete Tender Sale</h3>
            </div>
            <p className="tender-sales-dialog-text">
              Are you sure you want to delete this tender sale record? This action cannot be undone.
            </p>
            <div className="tender-sales-dialog-actions">
              <Button type="button" variant="secondary" onClick={() => setDeletingId(null)} disabled={isLoading}>
                Cancel
              </Button>
              <Button type="button" variant="danger" onClick={handleDeleteConfirm} isLoading={isLoading}>
                Yes, Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
