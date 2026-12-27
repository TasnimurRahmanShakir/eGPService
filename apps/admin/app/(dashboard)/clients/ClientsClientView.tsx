'use client';

import React, { useState, useTransition, useEffect, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Plus, Sparkles, CheckCircle2, XCircle, AlertCircle, ShieldCheck, Pencil, FileText, Search } from 'lucide-react';
import { Button, Badge, DataTable, MoneyDisplay, type Column } from '@egp/ui';
import type { ClientDto, ClientDetailDto, CursorPagedResult } from '@egp/api-client';
import { CreateClientModal, EditClientModal, AddSubscriptionModal } from '@/components/clients/ClientModals';
import { ClientLedgerModal } from '@/components/clients/ClientLedgerModal';
import { getClientDetailAction, fetchClientsAction } from '@/app/actions/clientActions';
import { CursorPagination } from '@/components/common/CursorPagination';
import { formatLocalDate } from '@/lib/date-utils';
import { useAuth } from '@/context/AuthContext';

interface ClientsClientViewProps {
  initialData: CursorPagedResult<ClientDto>;
}

export function ClientsClientView({ initialData }: ClientsClientViewProps) {
  const { can } = useAuth();
  const canSeeFinancials = can('visibility.clients.financials');
  const canSeeContact = can('visibility.clients.contact_info');
  const canCreate = can('action.clients.create');
  const canEdit = can('action.clients.edit');
  const canViewLedger = can('tab.clients.ledger') && canSeeFinancials;
  const canAddSub = can('action.clients.add_subscription');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialSearch = searchParams.get('search') || '';
  const initialPageSize = Number(searchParams.get('pageSize')) || 15;
  const initialCursor = searchParams.get('cursor') ? Number(searchParams.get('cursor')) : undefined;
  const [data, setData] = useState<CursorPagedResult<ClientDto>>(initialData);
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [cursorHistory, setCursorHistory] = useState<(number | undefined)[]>([initialCursor]);
  const [currentCursorIndex, setCurrentCursorIndex] = useState(0);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<ClientDto | null>(null);
  const [selectedSubClient, setSelectedSubClient] = useState<{ id: number; name: string } | null>(null);
  const [selectedLedgerClient, setSelectedLedgerClient] = useState<ClientDetailDto | null>(null);
  const [loadingLedgerId, setLoadingLedgerId] = useState<number | null>(null);
  const [showSummary, setShowSummary] = useState(true);
  const [isLoading, startLoading] = useTransition();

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
      const res = await fetchClientsAction({
        search: debouncedSearch.trim() || undefined,
        cursor,
        pageSize,
      });
      setData(res);
      updateUrlParams({
        search: debouncedSearch.trim() || undefined,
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
  }, [debouncedSearch, pageSize]);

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

  const clients = data.items;
  const totalClients = data.totalCount;
  const purchasedCount = clients.filter((c) => c.hasPurchasedSolution).length;
  const totalChargeSum = clients.reduce((sum, c) => sum + (c.totalCharge || 0), 0);
  const totalPaymentSum = clients.reduce((sum, c) => sum + (c.totalPayment || 0), 0);
  const totalAdvanceSum = clients.reduce((sum, c) => sum + (c.currentAdvance || 0), 0);
  const totalDueSum = clients.reduce((sum, c) => sum + (c.currentDue || 0), 0);

  const allColumns: Column<ClientDto>[] = [
    {
      header: 'Client ID',
      accessorKey: 'id',
      width: '100px',
      cell: (c) => <span style={{ fontFamily: 'monospace', color: '#0F766E', fontWeight: 600 }}>#{c.id}</span>,
    },
    {
      header: 'Client / Firm Name',
      accessorKey: 'name',
      cell: (c) => (
        <div>
          <div style={{ fontWeight: 600, color: '#1F2937' }}>{c.name}</div>
          {canSeeContact && <div style={{ fontSize: '0.775rem', color: '#64748B' }}>{c.phone || 'No phone'}</div>}
        </div>
      ),
    },
    {
      header: 'Email',
      accessorKey: 'email',
      cell: (c) => <span style={{ color: '#64748B' }}>{canSeeContact ? (c.email || '—') : '—'}</span>,
    },
    {
      header: 'Opening Balance',
      cell: (c) => {
        if (!c.openingBalance || c.openingBalance <= 0) {
          return <span style={{ color: '#94A3B8' }}>—</span>;
        }
        const isAdvance = c.openingBalanceType === 0;
        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <span
              style={{
                fontSize: '0.75rem',
                fontWeight: 700,
                color: isAdvance ? '#047857' : '#BE123C',
              }}
            >
              {isAdvance ? 'Advance' : 'Due'}
            </span>
            <MoneyDisplay
              amount={c.openingBalance}
              type={isAdvance ? 'advance' : 'due'}
              size="sm"
            />
          </div>
        );
      },
    },
    {
      header: 'Charge',
      align: 'right',
      cell: (c) => (
        (c.totalCharge || 0) > 0 ? (
          <MoneyDisplay amount={c.totalCharge} type="neutral" size="sm" />
        ) : (
          <span style={{ color: '#94A3B8' }}>—</span>
        )
      ),
    },
    {
      header: 'Payment',
      align: 'right',
      cell: (c) => (
        (c.totalPayment || 0) > 0 ? (
          <MoneyDisplay amount={c.totalPayment} type="advance" size="sm" />
        ) : (
          <span style={{ color: '#94A3B8' }}>—</span>
        )
      ),
    },
    {
      header: 'Discount',
      align: 'right',
      cell: (c) => (
        (c.totalDiscount || 0) > 0 ? (
          <MoneyDisplay amount={c.totalDiscount} type="neutral" size="sm" />
        ) : (
          <span style={{ color: '#94A3B8' }}>—</span>
        )
      ),
    },
    {
      header: 'Advance',
      align: 'right',
      cell: (c) => (
        c.currentAdvance > 0 ? (
          <MoneyDisplay amount={c.currentAdvance} type="advance" size="sm" />
        ) : (
          <span style={{ color: '#94A3B8' }}>—</span>
        )
      ),
    },
    {
      header: 'Due',
      align: 'right',
      cell: (c) => (
        c.currentDue > 0 ? (
          <MoneyDisplay amount={c.currentDue} type="due" size="sm" />
        ) : (
          <span style={{ fontWeight: 700, color: '#059669', fontSize: '0.825rem' }}>Clear</span>
        )
      ),
    },
    {
      header: 'Solution Purchased?',
      cell: (c) => {
        if (c.hasPurchasedSolution) {
          const validDate = c.solutionValidUptoUtc
            ? formatLocalDate(c.solutionValidUptoUtc)
            : null;
          return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#059669' }}>
                Purchased
              </span>
              {validDate && (
                <span style={{ fontSize: '0.725rem', color: '#64748B' }}>
                  Valid upto {validDate}
                </span>
              )}
            </div>
          );
        }
        return (
          <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#64748B' }}>
            Not Purchased
          </span>
        );
      },
    },
    {
      header: 'Actions',
      align: 'right',
      cell: (c) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          {canViewLedger && (
            <Button
              size="sm"
              variant="ghost"
              icon={<FileText size={15} />}
              isLoading={loadingLedgerId === c.id}
              onClick={async () => {
                setLoadingLedgerId(c.id);
                try {
                  const res = await getClientDetailAction(c.id);
                  if (res.success && res.data) {
                    setSelectedLedgerClient(res.data);
                  }
                } finally {
                  setLoadingLedgerId(null);
                }
              }}
              title="View Ledger Statement"
              aria-label="View Ledger Statement"
            />
          )}
          {canEdit && (
            <Button
              size="sm"
              variant="ghost"
              icon={<Pencil size={15} />}
              onClick={() => setEditingClient(c)}
              title="Edit Client Information"
              aria-label="Edit Client Information"
            />
          )}
          {canAddSub && (
            <Button
              size="sm"
              variant="outline"
              icon={<Sparkles size={15} />}
              onClick={() => setSelectedSubClient({ id: c.id, name: c.name })}
              title={c.hasPurchasedSolution ? 'Renew Solution' : 'Add Solution'}
              aria-label={c.hasPurchasedSolution ? 'Renew Solution' : 'Add Solution'}
            />
          )}
        </div>
      ),
    },
  ];

  const columns = allColumns.filter((col) => {
    if (!canSeeContact && col.header === 'Email') return false;
    if (!canSeeFinancials && ['Opening Balance', 'Charge', 'Payment', 'Discount', 'Advance', 'Due'].includes(col.header)) return false;
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
      {/* Minimalist Page Title + Inline Hide Data Toggle */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', paddingBottom: '0.2rem' }}>
        <h1 style={{ fontSize: '1.45rem', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: 0 }}>
          Client Management
        </h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.8rem', color: '#6B7280', flexWrap: 'wrap' }}>
          <span>Client accounts, solution subscriptions, advances and ledgers</span>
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

      {/* Borderless Flat Metric Strip (Everbee Reference Style) */}
      {showSummary && (
      <div
        className="everbee-kpi-strip"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '0',
          padding: '0.45rem 0 0.7rem',
          borderBottom: '1px solid #F3F4F6',
        }}
      >
        <div style={{ paddingRight: '1.25rem', borderRight: canSeeFinancials ? '1px solid #F3F4F6' : 'none' }}>
          <div style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 500 }}>Total Registered Clients</div>
          <div style={{ fontSize: '1.4rem', fontWeight: 700, color: '#111827', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{totalClients}</div>
          <div style={{ fontSize: '0.72rem', color: '#059669', marginTop: '0.15rem', fontWeight: 500 }}>
            {purchasedCount} active subscriptions
          </div>
        </div>

        {canSeeFinancials && (
          <>
            <div style={{ padding: '0 1.25rem', borderRight: '1px solid #F3F4F6' }}>
              <div style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 500 }}>Total Payments</div>
              <div style={{ marginTop: '0.15rem' }}>
                <MoneyDisplay amount={totalPaymentSum} type="advance" size="md" />
              </div>
              <div style={{ fontSize: '0.72rem', color: '#6B7280', marginTop: '0.15rem' }}>
                Collected in current view
              </div>
            </div>

            <div style={{ padding: '0 1.25rem', borderRight: '1px solid #F3F4F6' }}>
              <div style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 500 }}>Available Advance</div>
              <div style={{ marginTop: '0.15rem' }}>
                <MoneyDisplay amount={totalAdvanceSum} type="advance" size="md" />
              </div>
              <div style={{ fontSize: '0.72rem', color: '#059669', marginTop: '0.15rem', fontWeight: 500 }}>
                Remaining advance credit
              </div>
            </div>

            <div style={{ paddingLeft: '1.25rem' }}>
              <div style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 500 }}>Outstanding Due</div>
              <div style={{ marginTop: '0.15rem' }}>
                <MoneyDisplay amount={totalDueSum} type="due" size="md" />
              </div>
              <div style={{ fontSize: '0.72rem', color: '#DC2626', marginTop: '0.15rem', fontWeight: 500 }}>
                Accumulated client due
              </div>
            </div>
          </>
        )}
      </div>
      )}

      {/* Single-Row Control Bar */}
      <div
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
        <div style={{ position: 'relative', width: '300px', maxWidth: '100%' }}>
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
            placeholder="Search clients by name, phone or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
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

        {canCreate && (
          <Button variant="primary" size="sm" icon={<Plus size={15} />} onClick={() => setIsCreateOpen(true)} style={{ height: '34px', backgroundColor: '#0F766E' }}>
            Add Client
          </Button>
        )}
      </div>

      {/* Borderless Data Table */}
      <div style={{ opacity: isLoading ? 0.7 : 1, transition: 'opacity 0.2s ease' }}>
        <DataTable
          borderless
          data={clients}
          columns={columns}
          emptyTitle="No clients found"
          emptySubtitle="Register your first procurement client to track tenders and opening balances."
        />
        <CursorPagination
          totalCount={totalClients}
          itemCount={clients.length}
          hasNextPage={data.hasNextPage}
          hasPreviousPage={currentCursorIndex > 0}
          onNext={handleNextPage}
          onPrev={handlePrevPage}
          isLoading={isLoading}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => setPageSize(newSize)}
        />
      </div>

      {/* Modals */}
      <CreateClientModal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          loadPage(cursorHistory[currentCursorIndex]);
          router.refresh();
        }}
      />
      <EditClientModal
        isOpen={!!editingClient}
        onClose={() => {
          setEditingClient(null);
          loadPage(cursorHistory[currentCursorIndex]);
          router.refresh();
        }}
        client={editingClient}
      />

      {selectedSubClient && (
        <AddSubscriptionModal
          isOpen={true}
          onClose={() => {
            setSelectedSubClient(null);
            loadPage(cursorHistory[currentCursorIndex]);
            router.refresh();
          }}
          clientId={selectedSubClient.id}
          clientName={selectedSubClient.name}
        />
      )}

      <ClientLedgerModal
        isOpen={!!selectedLedgerClient}
        client={selectedLedgerClient}
        onClose={() => setSelectedLedgerClient(null)}
      />
    </div>
  );
}
