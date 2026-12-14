'use client';

import React, { useState, useOptimistic, useMemo, useTransition } from 'react';
import { Plus, Search, X, Calendar as CalendarIcon, RefreshCw, AlertTriangle } from 'lucide-react';
import { Button, Modal, MoneyDisplay } from '@egp/ui';
import type { TenderDto, ClientDto, TendererDto, TendererMappingDto, TenderClosingIndexDto } from '@egp/api-client';
import { toast } from 'sonner';
import {
  CreateTenderModal,
  EditTenderModal,
  AddClientToTenderModal,
  ReassignClientModal,
  AddTendererModal,
  EditTendererModal,
} from '@/components/tenders/TenderModals';
import { TenderExcelMatrix } from '@/components/tenders/TenderExcelMatrix';
import { TenderDateDictionaryList } from '@/components/tenders/TenderDateDictionaryList';
import {
  deleteTenderAction,
  removeTendererAction,
  removeClientFromTenderAction,
  fetchTendersByDateAction,
  fetchTenderClosingIndexAction,
} from '@/app/actions/tenderActions';
import { useAuth } from '@/context/AuthContext';

export function TendersClientView({
  initialClosingIndex = [],
  initialTenders = [],
  defaultDate,
  clients,
  tenderers,
}: {
  initialClosingIndex?: TenderClosingIndexDto[];
  initialTenders: TenderDto[];
  defaultDate?: string;
  clients?: ClientDto[];
  tenderers?: TendererDto[];
}) {
  const { can } = useAuth();
  const canCreateTender = can('action.tenders.create');
  const canEditTender = can('action.tenders.edit');
  const canDeleteTender = can('action.tenders.delete');
  const canAssignClient = can('action.tenders.assign_client');
  const canReassignClient = can('action.tenders.reassign_client');
  const canRemoveClient = can('action.tenders.remove_client');
  const canAddLicense = can('action.tenders.add_license');
  const canEditLicense = can('action.tenders.edit_license');
  const canRemoveLicense = can('action.tenders.remove_license');
  const canSeeFinancials = can('visibility.tenders.financials');
  const [closingIndex, setClosingIndex] = useState<TenderClosingIndexDto[]>(initialClosingIndex);
  const [selectedDate, setSelectedDate] = useState<string | null>(defaultDate ?? null);
  const [tenders, setTenders] = useState<TenderDto[]>(initialTenders);

  const [search, setSearch] = useState('');
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTender, setEditingTender] = useState<TenderDto | null>(null);
  const [addingClientFor, setAddingClientFor] = useState<TenderDto | null>(null);
  const [reassigningClient, setReassigningClient] = useState<{
    tender: TenderDto;
    clientId: number;
    clientName: string;
  } | null>(null);
  const [addingTendererFor, setAddingTendererFor] = useState<{
    tender: TenderDto;
    clientId?: number;
  } | null>(null);
  const [editingTenderer, setEditingTenderer] = useState<{
    tenderId: number;
    mapping: TendererMappingDto;
  } | null>(null);
  const [confirmRemoval, setConfirmRemoval] = useState<
    | { type: 'tender'; tenderId: number; name: string }
    | { type: 'client'; tenderId: number; clientId: number; name: string }
    | { type: 'tenderer'; tenderId: number; tendererId: number; name: string; clientId?: number }
    | null
  >(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const [isSwitchingDate, startDateTransition] = useTransition();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const optimisticTenders = tenders;

  const getBrowserTzOffset = () => -new Date().getTimezoneOffset();

  // On-demand fetch when user clicks a date in the dictionary index
  const handleSelectDate = (date: string | null) => {
    setSelectedDate(date);
    startDateTransition(async () => {
      const data = await fetchTendersByDateAction(date ?? undefined, getBrowserTzOffset());
      setTenders(data);
    });
  };

  // Refresh both current list and the 30-day index in the background without unmounting the matrix
  const refreshData = async () => {
    setIsRefreshing(true);
    try {
      const [newIndex, newTenders] = await Promise.all([
        fetchTenderClosingIndexAction(30, getBrowserTzOffset()),
        fetchTendersByDateAction(selectedDate ?? undefined, getBrowserTzOffset()),
      ]);
      setClosingIndex(newIndex);
      setTenders(newTenders);
    } finally {
      setIsRefreshing(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    if (!q) return optimisticTenders;

    return optimisticTenders.filter((t) => {
      const matchTender =
        (t.tenderId || '').toLowerCase().includes(q) ||
        (t.clientName || '').toLowerCase().includes(q) ||
        (t.department || '').toLowerCase().includes(q) ||
        (t.appCode || '').toLowerCase().includes(q);

      const matchClients = (t.clients || []).some((c) =>
        (c.clientName || '').toLowerCase().includes(q)
      );

      const matchTenderer = (t.tenderers || []).some(
        (m) =>
          (m.tendererName || '').toLowerCase().includes(q) ||
          (m.username || '').toLowerCase().includes(q)
      );

      return matchTender || matchClients || matchTenderer;
    });
  }, [optimisticTenders, search]);

  const totalCharge = optimisticTenders.reduce((sum, t) => sum + t.chargeAmount, 0);
  const totalLicensesCount = optimisticTenders.reduce((sum, t) => sum + (t.tenderers?.length || 0), 0);
  const totalClientsCount = optimisticTenders.reduce((sum, t) => sum + (t.clients?.length || 0), 0);

  const formattedSelectedDate = useMemo(() => {
    if (!selectedDate) return 'All Active Tenders';
    const dateObj = new Date(selectedDate + 'T00:00:00Z');
    return dateObj.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
  }, [selectedDate]);


  const handleRemoveClient = (tenderId: number, clientId: number, clientName: string) => {
    setConfirmRemoval({ type: 'client', tenderId, clientId, name: clientName });
  };

  const handleRemoveTenderer = (
    tenderId: number,
    tendererId: number,
    tendererName: string,
    clientId?: number
  ) => {
    setConfirmRemoval({ type: 'tenderer', tenderId, tendererId, name: tendererName, clientId });
  };

  const executeConfirmRemoval = async () => {
    if (!confirmRemoval || isRemoving) return;
    setIsRemoving(true);

    try {
      if (confirmRemoval.type === 'tender') {
        const { tenderId } = confirmRemoval;
        const res = await deleteTenderAction(tenderId);
        if (res.success) {
          toast.success(res.message || 'Tender deleted successfully.');
          setTenders((prev) => prev.filter((t) => t.id !== tenderId));
          setConfirmRemoval(null);
          void refreshData();
        } else {
          toast.error(res.message || 'Failed to delete tender.');
        }
      } else if (confirmRemoval.type === 'client') {
        const { tenderId, clientId } = confirmRemoval;
        const res = await removeClientFromTenderAction(tenderId, clientId);
        if (res.success) {
          toast.success(res.message || 'Client removed successfully.');
          setTenders((prev) =>
            prev.map((t) =>
              t.id === tenderId
                ? {
                    ...t,
                    clients: (t.clients || []).filter((c) => c.clientId !== clientId),
                    tenderers: (t.tenderers || []).filter((m) => m.clientId !== clientId),
                  }
                : t
            )
          );
          setConfirmRemoval(null);
          void refreshData();
        } else {
          toast.error(res.message || 'Failed to remove client.');
        }
      } else {
        const { tenderId, tendererId, clientId } = confirmRemoval;
        const res = await removeTendererAction(tenderId, tendererId, clientId);
        if (res.success) {
          toast.success(res.message || 'License removed successfully.');
          setTenders((prev) =>
            prev.map((t) =>
              t.id === tenderId
                ? {
                    ...t,
                    tenderers: (t.tenderers || []).filter(
                      (m) => !(m.tendererId === tendererId && (clientId == null || m.clientId === clientId))
                    ),
                  }
                : t
            )
          );
          setConfirmRemoval(null);
          void refreshData();
        } else {
          toast.error(res.message || 'Failed to remove license.');
        }
      }
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.15rem',
        width: '100%',
      }}
    >
      {/* Full-Width Content & SpreadSheet Matrix */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1.15rem',
          width: '100%',
          minWidth: 0,
        }}
      >
        {/* Selected Date Summary & Header Bar */}
        <div
          style={{
            padding: '1rem 1.25rem',
            backgroundColor: 'var(--surface, #FFFFFF)',
            border: '1px solid var(--border, #E2E8F0)',
            borderRadius: 'var(--radius-card, 10px)',
            boxShadow: 'var(--shadow-sm)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
              <CalendarIcon size={20} style={{ color: 'var(--primary, #4F46E5)' }} />
              <h2
                style={{
                  fontSize: '1.25rem',
                  fontWeight: 800,
                  color: '#0F172A',
                  letterSpacing: '-0.02em',
                  margin: 0,
                }}
              >
                {formattedSelectedDate}
              </h2>

              {selectedDate && (
                <button
                  type="button"
                  onClick={() => handleSelectDate(null)}
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    color: '#4F46E5',
                    backgroundColor: '#EEF2FF',
                    padding: '3px 8px',
                    borderRadius: '4px',
                    border: '1px solid #C7D2FE',
                    cursor: 'pointer',
                  }}
                >
                  View All Dates
                </button>
              )}
            </div>

            <div style={{ fontSize: '0.8125rem', color: '#64748B' }}>
              {isSwitchingDate || isRefreshing ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <RefreshCw size={13} style={{ animation: 'spin 1s linear infinite' }} />
                  {isSwitchingDate ? 'Loading tenders for this date...' : 'Syncing updates...'}
                </span>
              ) : (
                <span>
                  Showing <strong>{filtered.length}</strong> {filtered.length === 1 ? 'tender' : 'tenders'} closing on this date
                </span>
              )}
            </div>
          </div>

          {canCreateTender && (
            <Button
              variant="primary"
              icon={<Plus size={16} />}
              onClick={() => setIsCreateOpen(true)}
              className="tenders-control-btn"
            >
              New Tender
            </Button>
          )}
        </div>

        {/* Compact Financial Metric Cards */}
        <div className="kpi-cards-grid">
          <div
            style={{
              padding: '0.7rem 0.95rem',
              backgroundColor: 'var(--surface, #FFFFFF)',
              borderRadius: 'var(--radius-card, 10px)',
              border: '1px solid var(--border, #E2E8F0)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground, #64748B)', fontWeight: 600 }}>
              Tenders in View
            </span>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--foreground, #1F2937)', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums' }}>
              {optimisticTenders.length}
            </div>
          </div>

          {canSeeFinancials && (
            <div
              style={{
                padding: '0.7rem 0.95rem',
                backgroundColor: 'var(--surface, #FFFFFF)',
                borderRadius: 'var(--radius-card, 10px)',
                border: '1px solid var(--border, #E2E8F0)',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground, #64748B)', fontWeight: 600 }}>Total Charge</span>
              <div style={{ marginTop: '0.15rem' }}>
                <MoneyDisplay amount={totalCharge} size="md" />
              </div>
            </div>
          )}

          <div
            style={{
              padding: '0.7rem 0.95rem',
              backgroundColor: 'var(--surface, #FFFFFF)',
              borderRadius: 'var(--radius-card, 10px)',
              border: '1px solid var(--border, #E2E8F0)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground, #64748B)', fontWeight: 600 }}>Participating Clients</span>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--foreground, #1F2937)', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums' }}>
              {totalClientsCount}
            </div>
          </div>

          <div
            style={{
              padding: '0.7rem 0.95rem',
              backgroundColor: 'var(--surface, #FFFFFF)',
              borderRadius: 'var(--radius-card, 10px)',
              border: '1px solid var(--border, #E2E8F0)',
              boxShadow: 'var(--shadow-sm)',
            }}
          >
            <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground, #64748B)', fontWeight: 600 }}>Assigned Licenses</span>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--foreground, #1F2937)', marginTop: '0.15rem', fontVariantNumeric: 'tabular-nums' }}>
              {totalLicensesCount}
            </div>
          </div>
        </div>

        {/* Search Control Bar */}
        <div className="tenders-control-bar">
          <div className="tenders-search-container">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search tenders by Ref ID, Client name, Department, or License..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="search-input"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="search-clear-btn"
                title="Clear search"
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div className="mobile-scroll-hint">
          <span>⇄ Swipe horizontally to inspect all spreadsheet matrix columns</span>
        </div>

        {/* Google Sheets-style Date Sheet Tabs */}
        <TenderDateDictionaryList
          indexItems={closingIndex}
          selectedDate={selectedDate}
          onSelectDate={handleSelectDate}
          isLoading={isSwitchingDate}
        />

        {/* Table View or Smooth Loading Skeleton */}
        {isSwitchingDate ? (
          <div
            style={{
              padding: '4rem 2rem',
              textAlign: 'center',
              backgroundColor: '#FFFFFF',
              borderRadius: '10px',
              border: '1px solid #E2E8F0',
              boxShadow: 'var(--shadow-sm)',
              color: '#64748B',
            }}
          >
            <div
              style={{
                display: 'inline-block',
                width: '32px',
                height: '32px',
                border: '3px solid #E2E8F0',
                borderTopColor: '#4F46E5',
                borderRadius: '50%',
                animation: 'spin 0.7s linear infinite',
              }}
            />
            <div style={{ marginTop: '1rem', fontSize: '0.9375rem', fontWeight: 600, color: '#1E293B' }}>
              Loading tenders for {formattedSelectedDate}...
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#94A3B8', marginTop: '4px' }}>
              Fetching on-demand data from server with zero pre-fetch overhead.
            </div>
          </div>
        ) : (
          <TenderExcelMatrix
            tenders={filtered}
            showFinancials={canSeeFinancials}
            onEditTender={canEditTender ? (t) => setEditingTender(t) : undefined}
            onDeleteTender={canDeleteTender ? (t) => setConfirmRemoval({ type: 'tender', tenderId: t.id, name: t.tenderId }) : undefined}
            onAddClient={canAssignClient ? (t) => setAddingClientFor(t) : undefined}
            onReassignClient={canReassignClient ? (t, clientId, clientName) =>
              setReassigningClient({ tender: t, clientId, clientName }) : undefined
            }
            onRemoveClient={canRemoveClient ? handleRemoveClient : undefined}
            onAddTenderer={canAddLicense ? (t, clientId) => setAddingTendererFor({ tender: t, clientId }) : undefined}
            onEditTenderer={canEditLicense ? (tenderId, mapping) => setEditingTenderer({ tenderId, mapping }) : undefined}
            onRemoveTenderer={canRemoveLicense ? handleRemoveTenderer : undefined}
          />
        )}

        {/* Modals */}
        <CreateTenderModal
          isOpen={isCreateOpen}
          defaultDate={selectedDate}
          onClose={() => {
            setIsCreateOpen(false);
            refreshData();
          }}
        />

        <EditTenderModal
          isOpen={!!editingTender}
          onClose={() => {
            setEditingTender(null);
            refreshData();
          }}
          tender={editingTender}
        />

        <AddClientToTenderModal
          isOpen={!!addingClientFor}
          onClose={() => {
            setAddingClientFor(null);
            refreshData();
          }}
          tender={addingClientFor}
        />

        <ReassignClientModal
          isOpen={!!reassigningClient}
          onClose={() => {
            setReassigningClient(null);
            refreshData();
          }}
          tender={reassigningClient?.tender ?? null}
          oldClientId={reassigningClient?.clientId ?? null}
          oldClientName={reassigningClient?.clientName ?? ''}
        />

        <AddTendererModal
          isOpen={!!addingTendererFor}
          onClose={() => {
            setAddingTendererFor(null);
            refreshData();
          }}
          tender={addingTendererFor?.tender ?? null}
          defaultClientId={addingTendererFor?.clientId}
        />

        {editingTenderer && (
          <EditTendererModal
            isOpen={true}
            onClose={() => {
              setEditingTenderer(null);
              refreshData();
            }}
            tenderId={editingTenderer.tenderId}
            mapping={editingTenderer.mapping}
          />
        )}

        <Modal
          isOpen={!!confirmRemoval}
          onClose={() => {
            if (!isRemoving) setConfirmRemoval(null);
          }}
          closeOnBackdropClick={!isRemoving}
          title={
            confirmRemoval?.type === 'tender'
              ? 'Delete Empty Tender'
              : confirmRemoval?.type === 'client'
              ? 'Remove Client from Tender'
              : 'Remove License from Tender'
          }
          maxWidth="440px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.15rem' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.75rem',
                padding: '0.85rem 1rem',
                backgroundColor: '#FFF1F2',
                border: '1px solid #FECDD3',
                borderRadius: '10px',
                color: '#881337',
              }}
            >
              <AlertTriangle size={20} style={{ color: '#E11D48', flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.875rem', lineHeight: 1.5 }}>
                {confirmRemoval?.type === 'tender' ? (
                  <>
                    Are you sure you want to permanently delete tender{' '}
                    <strong>&ldquo;#{confirmRemoval.name}&rdquo;</strong>?
                  </>
                ) : confirmRemoval?.type === 'client' ? (
                  <>
                    Are you sure you want to remove client{' '}
                    <strong>&ldquo;{confirmRemoval.name}&rdquo;</strong> from this tender? Any
                    mapped license charges will be reversed from the client balance.
                  </>
                ) : (
                  <>
                    Are you sure you want to remove license{' '}
                    <strong>&ldquo;{confirmRemoval?.name}&rdquo;</strong> from this tender? The
                    charge will be reversed from the client balance.
                  </>
                )}
              </div>
            </div>

            <div className="modal-form-actions">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmRemoval(null)}
                disabled={isRemoving}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={executeConfirmRemoval}
                isLoading={isRemoving}
              >
                {confirmRemoval?.type === 'tender'
                  ? 'Delete Tender'
                  : confirmRemoval?.type === 'client'
                  ? 'Remove Client'
                  : 'Remove License'}
              </Button>
            </div>
          </div>
        </Modal>

      </div>
    </div>
  );
}
