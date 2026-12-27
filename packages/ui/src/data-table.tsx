'use client';

import React, { useRef } from 'react';

export interface Column<T> {
  header: string;
  accessorKey?: keyof T | string;
  cell?: (item: T, index: number) => React.ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
}

export interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  keyExtractor?: (item: T, index: number) => string | number;
  searchPlaceholder?: string;
  searchValue?: string;
  onSearchChange?: (val: string) => void;
  headerActions?: React.ReactNode;
  isLoading?: boolean;
  emptyTitle?: string;
  emptySubtitle?: string;
  currentPage?: number;
  totalPages?: number;
  onPageChange?: (page: number) => void;
  className?: string;
  tableClassName?: string;
  borderless?: boolean;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  searchPlaceholder = 'Search records...',
  searchValue,
  onSearchChange,
  headerActions,
  isLoading = false,
  emptyTitle = 'No records found',
  emptySubtitle = 'Try adjusting your search or filters to find what you are looking for.',
  currentPage = 1,
  totalPages = 1,
  onPageChange,
  className = '',
  tableClassName = '',
  borderless = false,
}: DataTableProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea, [role="button"]')) return;
    const el = scrollRef.current;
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

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        backgroundColor: 'var(--surface, #FFFFFF)',
        border: borderless ? 'none' : '1px solid var(--border, #E5E7EB)',
        borderRadius: borderless ? '0px' : 'var(--radius-card, 10px)',
        overflow: 'hidden',
        boxShadow: borderless ? 'none' : 'var(--shadow-sm)',
      }}
      className={`egp-data-table-container ${className}`}
    >
      {/* Table Toolbar */}
      {(onSearchChange || headerActions) && (
        <div
          className="egp-data-table-toolbar"
          style={{
            padding: '0.75rem 1rem',
            backgroundColor: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '0.85rem',
            borderBottom: '1px solid #F3F4F6',
            flexWrap: 'wrap',
          }}
        >
          {onSearchChange ? (
            <div className="egp-data-table-search" style={{ position: 'relative', width: '340px', maxWidth: '100%' }}>
              <svg
                width="15"
                height="15"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{
                  position: 'absolute',
                  left: '0.75rem',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--muted-foreground, #64748B)',
                  pointerEvents: 'none',
                }}
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
              <input
                type="text"
                placeholder={searchPlaceholder}
                value={searchValue ?? ''}
                onChange={(e) => onSearchChange(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.48rem 0.85rem 0.48rem 2.2rem',
                  fontSize: '0.84rem',
                  backgroundColor: 'var(--input-bg, #FFFFFF)',
                  border: '1px solid var(--border-strong, #CBD5E1)',
                  borderRadius: 'var(--radius-control, 7px)',
                  color: 'var(--foreground, #0F172A)',
                  outline: 'none',
                  transition: 'border-color var(--duration-fast) var(--ease-standard), box-shadow var(--duration-fast) var(--ease-standard)',
                }}
                onFocus={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary, #0F766E)';
                  e.currentTarget.style.boxShadow = '0 0 0 3px rgba(15, 118, 110, 0.15)';
                }}
                onBlur={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-strong, #CBD5E1)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              />
            </div>
          ) : <div />}

          {headerActions && <div className="egp-data-table-actions">{headerActions}</div>}
        </div>
      )}

      {/* Table Body with Sticky Header, Always-Visible Scrollbar & Drag-to-Scroll */}
      <div
        ref={scrollRef}
        onMouseDown={handleMouseDown}
        style={{
          overflow: 'auto',
          maxHeight: 'calc(100dvh - 290px)',
          width: '100%',
          cursor: 'grab',
        }}
        className="data-table-container"
      >
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            textAlign: 'left',
            fontSize: '0.875rem',
          }}
          className={`egp-table ${
            columns.length > 0 &&
            typeof columns[columns.length - 1]?.header === 'string' &&
            ['Actions', 'Action', 'Details', 'Receipt'].includes(
              String(columns[columns.length - 1].header).trim()
            )
              ? 'egp-table-sticky-actions'
              : ''
          } ${tableClassName}`}
        >
          <thead
            style={{
              position: 'sticky',
              top: 0,
              zIndex: 10,
              backgroundColor: '#F9FAFB',
              boxShadow: '0 1px 0 #E5E7EB',
            }}
          >
            <tr
              style={{
                backgroundColor: '#F9FAFB',
                borderBottom: '1px solid #E5E7EB',
              }}
            >
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  style={{
                    padding: '0.625rem 0.9rem',
                    color: 'var(--muted-foreground, #64748B)',
                    fontWeight: 700,
                    fontSize: '11px',
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    textAlign: col.align || 'left',
                    width: col.width,
                    whiteSpace: 'nowrap',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                  className={col.className}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td colSpan={columns.length} style={{ padding: '3.5rem', textAlign: 'center' }}>
                  <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
                    <div
                      style={{
                        width: '26px',
                        height: '26px',
                        border: '2.5px solid var(--primary, #0F766E)',
                        borderRightColor: 'transparent',
                        borderRadius: '50%',
                        animation: 'spin 0.6s linear infinite',
                      }}
                    />
                    <span style={{ color: 'var(--muted-foreground, #64748B)', fontSize: '0.85rem' }}>Loading records...</span>
                  </div>
                </td>
              </tr>
            ) : data.length === 0 ? (
              <tr>
                <td colSpan={columns.length} style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
                  <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
                    <h4 style={{ color: 'var(--foreground, #1F2937)', fontSize: '1rem', fontWeight: 600 }}>{emptyTitle}</h4>
                    <p style={{ color: 'var(--muted-foreground, #64748B)', fontSize: '0.85rem', maxWidth: '380px' }}>{emptySubtitle}</p>
                  </div>
                </td>
              </tr>
            ) : (
              data.map((item, rowIdx) => (
                <tr
                  key={keyExtractor ? keyExtractor(item, rowIdx) : rowIdx}
                  style={{
                    borderBottom: '1px solid #F3F4F6',
                    transition: 'background-color var(--duration-fast) var(--ease-standard)',
                    backgroundColor: '#FFFFFF',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#F9FAFB')}
                  onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = '#FFFFFF')}
                >
                  {columns.map((col, colIdx) => (
                    <td
                      key={colIdx}
                      style={{
                        padding: '0.68rem 0.9rem',
                        color: 'var(--foreground, #111827)',
                        textAlign: col.align || 'left',
                        verticalAlign: 'middle',
                        fontVariantNumeric: 'tabular-nums',
                      }}
                      className={col.className}
                    >
                      {col.cell
                        ? col.cell(item, rowIdx)
                        : col.accessorKey
                          ? String((item as Record<string, unknown>)[col.accessorKey as string] ?? '')
                          : null}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && onPageChange && (
        <div
          style={{
            padding: '0.75rem 1.25rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid var(--admin-border, #E2E8F0)',
            fontSize: '0.815rem',
            color: 'var(--text-muted, #64748B)',
            backgroundColor: '#F8FAFC',
          }}
        >
          <span>
            Page {currentPage} of {totalPages}
          </span>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button
              onClick={() => onPageChange(currentPage - 1)}
              disabled={currentPage <= 1}
              style={{
                padding: '0.35rem 0.75rem',
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--admin-border, #CBD5E1)',
                borderRadius: '6px',
                color: currentPage <= 1 ? '#94A3B8' : 'var(--text-main, #0F172A)',
                cursor: currentPage <= 1 ? 'not-allowed' : 'pointer',
                fontWeight: 500,
              }}
            >
              Previous
            </button>
            <button
              onClick={() => onPageChange(currentPage + 1)}
              disabled={currentPage >= totalPages}
              style={{
                padding: '0.35rem 0.75rem',
                backgroundColor: '#FFFFFF',
                border: '1px solid var(--admin-border, #CBD5E1)',
                borderRadius: '6px',
                color: currentPage >= totalPages ? '#94A3B8' : 'var(--text-main, #0F172A)',
                cursor: currentPage >= totalPages ? 'not-allowed' : 'pointer',
                fontWeight: 500,
              }}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
