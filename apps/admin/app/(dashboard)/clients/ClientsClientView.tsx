'use client';

import React, { useState, useTransition, useEffect, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Plus, Sparkles, CheckCircle2, XCircle, AlertCircle, ShieldCheck, Pencil, FileText } from 'lucide-react';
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
    <>
      {/* Metric Cards */}
      <div className="kpi-cards-grid">
        <div style={{ padding: '0.7rem 0.95rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
          <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total Registered Clients</span>
          <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1F2937', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums' }}>{totalClients}</div>
          <div style={{ fontSize: '0.7rem', color: '#047857', marginTop: '0.1rem', fontWeight: 500 }}>
            {purchasedCount} active solution subscriptions
          </div>
        </div>

        {canSeeFinancials && (
          <>
            <div style={{ padding: '0.7rem 0.95rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total Payments</span>
              <div style={{ marginTop: '0.15rem' }}>
                <MoneyDisplay amount={totalPaymentSum} type="advance" size="md" />
              </div>
              <div style={{ fontSize: '0.7rem', color: '#64748B', marginTop: '0.1rem' }}>
                Total cash collected from clients
              </div>
            </div>

            <div style={{ padding: '0.7rem 0.95rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total Available Advance</span>
              <div style={{ marginTop: '0.15rem' }}>
                <MoneyDisplay amount={totalAdvanceSum} type="advance" size="md" />
              </div>
              <div style={{ fontSize: '0.7rem', color: '#047857', marginTop: '0.1rem', fontWeight: 500 }}>
                Remaining advance credit available
              </div>
            </div>

            <div style={{ padding: '0.7rem 0.95rem', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0', boxShadow: 'var(--shadow-sm)' }}>
              <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total Outstanding Due</span>
              <div style={{ marginTop: '0.15rem' }}>
                <MoneyDisplay amount={totalDueSum} type="due" size="md" />
              </div>
              <div style={{ fontSize: '0.7rem', color: '#BE123C', marginTop: '0.1rem', fontWeight: 500 }}>
                Accumulated due across all clients
              </div>
            </div>
          </>
        )}
      </div>

      {/* Reusable Data Table */}
      <div style={{ opacity: isLoading ? 0.7 : 1, transition: 'opacity 0.2s ease' }}>
        <DataTable
          data={clients}
          columns={columns}
          searchPlaceholder="Search clients by name, phone or email..."
          searchValue={search}
          onSearchChange={setSearch}
          headerActions={
            canCreate ? (
              <Button variant="primary" icon={<Plus size={16} />} onClick={() => setIsCreateOpen(true)}>
                Add Client
              </Button>
            ) : undefined
          }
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
    </>
  );
}
