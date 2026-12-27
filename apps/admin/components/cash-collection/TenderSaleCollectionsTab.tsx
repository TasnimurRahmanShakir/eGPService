'use client';

import React, { useState, useEffect, useTransition, useRef } from 'react';
import {
  Plus,
  Receipt,
  Building2,
  Smartphone,
  CreditCard,
  WalletCards,
  ArrowRight,
  Printer,
  Download,
} from 'lucide-react';
import { Button, DataTable, type Column } from '@egp/ui';
import type { TenderSaleCashCollectionDto, CursorPagedResult } from '@egp/api-client';
import { formatFriendlyDate } from '@/lib/date-utils';
import { fetchTenderSaleCollectionsAction } from '@/app/actions/tenderSaleActions';
import { CollectTenderSaleCashModal } from '@/components/cash-collection/CollectTenderSaleCashModal';
import { CursorPagination } from '@/components/common/CursorPagination';

interface TenderSaleCollectionsTabProps {
  selectedMethod: string;
  fromDate: string;
  toDate: string;
  search: string;
  isCollectOpen: boolean;
  onCloseCollect: () => void;
}

export function TenderSaleCollectionsTab({
  selectedMethod,
  fromDate,
  toDate,
  search,
  isCollectOpen,
  onCloseCollect,
}: TenderSaleCollectionsTabProps) {
  const [data, setData] = useState<CursorPagedResult<TenderSaleCashCollectionDto>>({
    items: [],
    nextCursor: null,
    prevCursor: null,
    hasNextPage: false,
    hasPreviousPage: false,
    totalCount: 0,
  });
  const [pageSize, setPageSize] = useState(30);
  const [cursorHistory, setCursorHistory] = useState<(number | undefined)[]>([undefined]);
  const [currentCursorIndex, setCurrentCursorIndex] = useState(0);
  const [isLoading, startTransition] = useTransition();

  const loadCollections = (cursor?: number) => {
    startTransition(async () => {
      const res = await fetchTenderSaleCollectionsAction({
        paymentMethod: selectedMethod === 'All' ? undefined : selectedMethod,
        fromDate: fromDate || undefined,
        toDate: toDate || undefined,
        search: search || undefined,
        cursor,
        pageSize,
      });
      setData(res);
    });
  };

  const isMounted = useRef(false);
  useEffect(() => {
    if (!isMounted.current) {
      isMounted.current = true;
      loadCollections(undefined);
      return;
    }

    const timer = setTimeout(() => {
      setCursorHistory([undefined]);
      setCurrentCursorIndex(0);
      loadCollections(undefined);
    }, 300);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, selectedMethod, fromDate, toDate, pageSize]);

  const handleNextPage = () => {
    if (!data.nextCursor) return;
    const nextCursor = data.nextCursor;
    const nextIdx = currentCursorIndex + 1;
    setCursorHistory((prev) => [...prev.slice(0, nextIdx), nextCursor]);
    setCurrentCursorIndex(nextIdx);
    loadCollections(nextCursor);
  };

  const handlePrevPage = () => {
    if (currentCursorIndex <= 0) return;
    const prevIdx = currentCursorIndex - 1;
    setCurrentCursorIndex(prevIdx);
    loadCollections(cursorHistory[prevIdx]);
  };

  const getMethodIcon = (method: string) => {
    switch (method) {
      case 'Cash':
        return <WalletCards size={14} style={{ color: '#047857' }} />;
      case 'bKash':
      case 'Nagad':
      case 'Rocket':
        return <Smartphone size={14} style={{ color: '#DB2777' }} />;
      case 'Bank Transfer':
        return <Building2 size={14} style={{ color: '#2563EB' }} />;
      case 'Cheque':
        return <CreditCard size={14} style={{ color: '#7C3AED' }} />;
      default:
        return <Receipt size={14} style={{ color: '#64748B' }} />;
    }
  };

  const openReceiptPdf = (id: number, download = false) => {
    const url = `/api/tender-sales/collections/${id}/pdf${download ? '?download=true' : ''}`;
    if (download) {
      const link = document.createElement('a');
      link.href = url;
      link.download = `TenderSaleReceipt-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const columns: Column<TenderSaleCashCollectionDto>[] = [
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
      header: 'Sold Client & Tender',
      accessorKey: 'soldClient',
      cell: (c) => (
        <div>
          <div style={{ fontWeight: 600, color: '#0F172A' }}>{c.soldClient || '-'}</div>
          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
            {c.tenderId ? `Tender: ${c.tenderId}` : ''}
            {c.tenderId && c.organization ? ' | ' : ''}
            {c.organization || ''}
          </div>
        </div>
      ),
    },
    {
      header: 'Payment Details',
      accessorKey: 'paymentMethod',
      cell: (c) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px', fontWeight: 600, fontSize: '0.8125rem' }}>
            {getMethodIcon(c.paymentMethod)}
            <span>{c.paymentMethod}</span>
          </div>
          {c.trxId && (
            <span style={{ fontSize: '0.7rem', color: '#047857', fontFamily: 'monospace' }}>
              Trx: {c.trxId}
            </span>
          )}
          {c.bankName && (
            <span style={{ fontSize: '0.7rem', color: '#475569' }}>{c.bankName}</span>
          )}
          {c.chequeNo && (
            <span style={{ fontSize: '0.7rem', color: '#6366F1' }}>Chq: {c.chequeNo}</span>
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
          <strong style={{ color: c.totalDueAfter === 0 ? '#059669' : '#BE123C' }}>
            ৳{c.totalDueAfter.toLocaleString()}
          </strong>
        </div>
      ),
    },
    {
      header: 'Date',
      accessorKey: 'collectionDateUtc',
      cell: (c) => (
        <div style={{ fontSize: '0.8125rem', color: '#475569' }}>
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
          />
        </div>
      ),
    },
  ];

  return (
    <>
      <div style={{ opacity: isLoading ? 0.7 : 1, transition: 'opacity 0.2s ease' }}>
        <DataTable
          borderless
          data={data.items}
          columns={columns}
          emptyTitle="No tender sale collection vouchers found"
          emptySubtitle="Click 'Receive Tender Sale Collection' to collect due from sold tenders."
        />
        <CursorPagination
          totalCount={data.totalCount}
          itemCount={data.items.length}
          hasNextPage={data.hasNextPage}
          hasPreviousPage={currentCursorIndex > 0}
          onNext={handleNextPage}
          onPrev={handlePrevPage}
          isLoading={isLoading}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => setPageSize(newSize)}
        />
      </div>

      {isCollectOpen && (
        <CollectTenderSaleCashModal
          isOpen={isCollectOpen}
          onClose={onCloseCollect}
          onSuccess={() => loadCollections(undefined)}
        />
      )}
    </>
  );
}
