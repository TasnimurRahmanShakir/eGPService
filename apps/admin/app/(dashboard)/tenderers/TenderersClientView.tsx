'use client';

import React, { useState, useTransition, useEffect, useRef } from 'react';
import { useRouter, useSearchParams, usePathname } from 'next/navigation';
import { Plus, KeyRound, ShieldCheck, Eye, EyeOff, Pencil, Copy, Check, Trash2, AlertTriangle } from 'lucide-react';
import { Button, Badge, DataTable, Modal, type Column } from '@egp/ui';
import { toast } from 'sonner';
import type { TendererDto, CursorPagedResult } from '@egp/api-client';
import { CreateTendererModal, EditTendererModal } from '@/components/tenderers/TendererModals';
import { fetchTenderersAction, deleteTendererAction, revealTendererPasswordAction } from '@/app/actions/tendererActions';
import { CursorPagination } from '@/components/common/CursorPagination';
import { formatLocalDate } from '@/lib/date-utils';
import { useAuth } from '@/context/AuthContext';

export function TenderersClientView({ initialData }: { initialData: CursorPagedResult<TendererDto> }) {
  const { can } = useAuth();
  const canCreate = can('action.tenderers.create');
  const canEdit = can('action.tenderers.edit');
  const canDelete = can('action.tenderers.delete');
  const canRevealPassword = can('visibility.tenderers.passwords');
  const [revealedPasswords, setRevealedPasswords] = useState<Record<number, string>>({});
  const [revealingId, setRevealingId] = useState<number | null>(null);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Read URL params on initial load
  const initialSearch = searchParams.get('search') || '';
  const initialPageSize = Number(searchParams.get('pageSize')) || 15;
  const initialCursor = searchParams.get('cursor') ? Number(searchParams.get('cursor')) : undefined;

  const [data, setData] = useState<CursorPagedResult<TendererDto>>(initialData);
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch);
  const [pageSize, setPageSize] = useState(initialPageSize);
  const [cursorHistory, setCursorHistory] = useState<(number | undefined)[]>([initialCursor]);
  const [currentCursorIndex, setCurrentCursorIndex] = useState(0);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingTenderer, setEditingTenderer] = useState<TendererDto | null>(null);
  const [deletingTenderer, setDeletingTenderer] = useState<TendererDto | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [visiblePasswords, setVisiblePasswords] = useState<Record<number, boolean>>({});
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [isLoading, startLoading] = useTransition();

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(search);
    }, 300);
    return () => clearTimeout(handler);
  }, [search]);

  // Sync to URL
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

  const loadPage = (cursor?: number) => {
    startLoading(async () => {
      const res = await fetchTenderersAction({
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

  const tenderers = data.items;

  const togglePasswordVisibility = async (id: number) => {
    if (!canRevealPassword) return;
    if (visiblePasswords[id]) {
      setVisiblePasswords((prev) => ({ ...prev, [id]: false }));
      return;
    }

    if (!revealedPasswords[id]) {
      setRevealingId(id);
      try {
        const res = await revealTendererPasswordAction(id);
        if (res.success && res.password !== undefined) {
          setRevealedPasswords((prev) => ({ ...prev, [id]: res.password! }));
        } else {
          toast.error(res.message || 'Failed to reveal password');
          return;
        }
      } finally {
        setRevealingId(null);
      }
    }

    setVisiblePasswords((prev) => ({ ...prev, [id]: true }));
  };

  const handleCopyPassword = (id: number, pwd?: string) => {
    if (!pwd) return;
    navigator.clipboard.writeText(pwd);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const columns: Column<TendererDto>[] = [
    {
      header: 'ID',
      accessorKey: 'id',
      width: '80px',
      cell: (t) => <span style={{ fontFamily: 'monospace', color: '#0F766E', fontWeight: 600 }}>#{t.id}</span>,
    },
    {
      header: 'License Name (Bidder)',
      accessorKey: 'name',
      cell: (t) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <div
            style={{
              width: '28px',
              height: '28px',
              borderRadius: '6px',
              backgroundColor: '#F0FDFA',
              color: '#0F766E',
              border: '1px solid #99F6E4',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
              fontSize: '0.8rem',
            }}
          >
            {t.name.slice(0, 2).toUpperCase()}
          </div>
          <span style={{ fontWeight: 600, color: '#1F2937' }}>{t.name}</span>
        </div>
      ),
    },
    {
      header: 'Username',
      accessorKey: 'username',
      cell: (t) => <span style={{ fontFamily: 'monospace', color: '#64748B' }}>{t.username}</span>,
    },
    {
      header: 'Password Storage',
      cell: (t) => {
        const isVisible = !!visiblePasswords[t.id];
        const actualPwd = revealedPasswords[t.id] || t.password;
        return (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
            {isVisible ? (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  backgroundColor: '#F1F5F9',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  border: '1px solid #E2E8F0',
                }}
              >
                <code
                  style={{
                    fontFamily: "'JetBrains Mono', monospace",
                    fontSize: '0.825rem',
                    color: '#0F172A',
                    fontWeight: 600,
                  }}
                >
                  {actualPwd || '—'}
                </code>
                {actualPwd && (
                  <button
                    type="button"
                    onClick={() => handleCopyPassword(t.id, actualPwd)}
                    title={copiedId === t.id ? 'Copied!' : 'Copy password'}
                    style={{
                      border: 'none',
                      background: 'none',
                      color: copiedId === t.id ? '#16A34A' : '#64748B',
                      cursor: 'pointer',
                      padding: '2px',
                      display: 'flex',
                      alignItems: 'center',
                    }}
                  >
                    {copiedId === t.id ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                )}
              </div>
            ) : (
              <Badge variant="emerald" dot size="sm">
                AES-256 Encrypted
              </Badge>
            )}

            {canRevealPassword && (
              <button
                type="button"
                onClick={() => togglePasswordVisibility(t.id)}
                disabled={revealingId === t.id}
                title={isVisible ? 'Hide password' : 'Show password'}
                aria-label={isVisible ? 'Hide password' : 'Show password'}
                aria-pressed={isVisible}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  color: isVisible ? '#64748B' : '#0F766E',
                  cursor: 'pointer',
                  padding: '5px 8px',
                  minHeight: '30px',
                  borderRadius: '5px',
                  fontSize: '0.75rem',
                  gap: '3px',
                  transition: 'all 0.15s ease',
                }}
              >
                {isVisible ? <EyeOff size={13} /> : <Eye size={13} />}
                <span style={{ fontSize: '0.725rem', fontWeight: 600 }}>
                  {revealingId === t.id ? '...' : isVisible ? 'Hide' : 'Show'}
                </span>
              </button>
            )}
          </div>
        );
      },
    },
    {
      header: 'Created Date',
      cell: (t) => (
        <span style={{ color: '#64748b', fontSize: '0.825rem' }} suppressHydrationWarning>
          {formatLocalDate(t.createdAtUtc)}
        </span>
      ),
    },
    {
      header: 'Actions',
      align: 'right',
      cell: (t) => (
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
          {canEdit && (
            <Button
              size="sm"
              variant="ghost"
              icon={<Pencil size={15} />}
              onClick={() => setEditingTenderer(t)}
              title="Edit License Information"
              aria-label="Edit License Information"
            />
          )}
          {canDelete && (
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 size={15} style={{ color: '#E11D48' }} />}
              onClick={() => setDeletingTenderer(t)}
              title="Delete Unused License"
              aria-label="Delete Unused License"
            />
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <div style={{ opacity: isLoading ? 0.7 : 1, transition: 'opacity 0.2s ease' }}>
        <DataTable
          data={tenderers}
          columns={columns}
          searchPlaceholder="Search licenses by name or username..."
          searchValue={search}
          onSearchChange={setSearch}
          headerActions={
            canCreate ? (
              <Button variant="primary" icon={<Plus size={16} />} onClick={() => setIsCreateOpen(true)}>
                Add License
              </Button>
            ) : undefined
          }
          emptyTitle="No licenses registered"
          emptySubtitle="Register license accounts to map to tender matrix records."
        />
        <CursorPagination
          totalCount={data.totalCount}
          itemCount={tenderers.length}
          hasNextPage={data.hasNextPage}
          hasPreviousPage={currentCursorIndex > 0}
          onNext={handleNextPage}
          onPrev={handlePrevPage}
          isLoading={isLoading}
          pageSize={pageSize}
          onPageSizeChange={(newSize) => setPageSize(newSize)}
        />
      </div>

      <CreateTendererModal
        isOpen={isCreateOpen}
        onClose={() => {
          setIsCreateOpen(false);
          loadPage(cursorHistory[currentCursorIndex]);
          router.refresh();
        }}
      />
      <EditTendererModal
        isOpen={!!editingTenderer}
        onClose={() => {
          setEditingTenderer(null);
          loadPage(cursorHistory[currentCursorIndex]);
          router.refresh();
        }}
        tenderer={editingTenderer}
      />

      <Modal
        isOpen={!!deletingTenderer}
        onClose={() => {
          if (!isDeleting) setDeletingTenderer(null);
        }}
        closeOnBackdropClick={!isDeleting}
        title="Delete License"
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
              Are you sure you want to delete license{' '}
              <strong>&ldquo;{deletingTenderer?.name}&rdquo;</strong> ({deletingTenderer?.username})?
              Only licenses never used in tender history can be deleted.
            </div>
          </div>
          <div className="modal-form-actions">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingTenderer(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="danger"
              isLoading={isDeleting}
              onClick={async () => {
                if (!deletingTenderer || isDeleting) return;
                setIsDeleting(true);
                try {
                  const res = await deleteTendererAction(deletingTenderer.id);
                  if (res.success) {
                    toast.success(res.message || 'License deleted successfully.');
                    setData((prev) => ({
                      ...prev,
                      items: prev.items.filter((item) => item.id !== deletingTenderer.id),
                      totalCount: Math.max(0, prev.totalCount - 1),
                    }));
                    setDeletingTenderer(null);
                  } else {
                    toast.error(res.message || 'Failed to delete license.');
                  }
                } finally {
                  setIsDeleting(false);
                }
              }}
            >
              Delete License
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
