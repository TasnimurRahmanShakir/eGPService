'use client';

import React from 'react';

interface CursorPaginationProps {
  totalCount: number;
  itemCount: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  onNext: () => void;
  onPrev: () => void;
  isLoading?: boolean;
  pageSize?: number;
  onPageSizeChange?: (newSize: number) => void;
}

export function CursorPagination({
  totalCount,
  itemCount,
  hasNextPage,
  hasPreviousPage,
  onNext,
  onPrev,
  isLoading = false,
  pageSize = 30,
  onPageSizeChange,
}: CursorPaginationProps) {
  return (
    <div
      className="cursor-pagination-bar"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '0.75rem',
        padding: '0.875rem 1rem',
        backgroundColor: '#ffffff',
        border: '1px solid #E2E8F0',
        borderRadius: '8px',
        marginTop: '0.75rem',
        fontSize: '0.875rem',
        color: '#475569',
      }}
    >
      <div className="cursor-pagination-info" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
        <span style={{ whiteSpace: 'nowrap' }}>
          Showing <strong style={{ color: '#0F172A' }}>{itemCount}</strong> of{' '}
          <strong style={{ color: '#0F172A' }}>{totalCount}</strong> records
        </span>

        {onPageSizeChange && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', whiteSpace: 'nowrap' }}>
            <span style={{ fontSize: '0.8125rem', color: '#64748B' }}>Rows per page:</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              style={{
                padding: '4px 8px',
                fontSize: '0.8125rem',
                border: '1px solid #CBD5E1',
                borderRadius: '5px',
                backgroundColor: '#ffffff',
                color: '#334155',
                outline: 'none',
              }}
            >
              <option value={15}>15</option>
              <option value={30}>30</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        )}
      </div>

      <div className="cursor-pagination-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <button
          onClick={onPrev}
          disabled={!hasPreviousPage || isLoading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '6px 14px',
            fontSize: '0.8125rem',
            fontWeight: 600,
            borderRadius: '6px',
            border: '1px solid #CBD5E1',
            backgroundColor: !hasPreviousPage || isLoading ? '#F1F5F9' : '#ffffff',
            color: !hasPreviousPage || isLoading ? '#94A3B8' : '#334155',
            cursor: !hasPreviousPage || isLoading ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6" />
          </svg>
          Previous
        </button>

        <button
          onClick={onNext}
          disabled={!hasNextPage || isLoading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            padding: '6px 14px',
            fontSize: '0.8125rem',
            fontWeight: 600,
            borderRadius: '6px',
            border: '1px solid #CBD5E1',
            backgroundColor: !hasNextPage || isLoading ? '#F1F5F9' : '#ffffff',
            color: !hasNextPage || isLoading ? '#94A3B8' : '#334155',
            cursor: !hasNextPage || isLoading ? 'not-allowed' : 'pointer',
            transition: 'all 0.15s ease',
          }}
        >
          Next
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
