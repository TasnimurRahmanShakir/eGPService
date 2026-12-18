'use client';

import React, { useState, useEffect, useRef } from 'react';
import { Calendar, Layers, FileSpreadsheet, ChevronDown } from 'lucide-react';
import type { TenderClosingIndexDto } from '@egp/api-client';

interface TenderDateDictionaryListProps {
  indexItems: TenderClosingIndexDto[];
  selectedDate: string | null; // 'YYYY-MM-DD' or null for 'all'
  onSelectDate: (date: string | null) => void;
  isLoading?: boolean;
}

export function TenderDateDictionaryList({
  indexItems,
  selectedDate,
  onSelectDate,
  isLoading = false,
}: TenderDateDictionaryListProps) {
  const [customDate, setCustomDate] = useState('');
  const [visibleCount, setVisibleCount] = useState<number>(6);
  const [isMoreOpen, setIsMoreOpen] = useState(false);

  const barRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  // Local date strings in YYYY-MM-DD
  const now = new Date();
  const todayStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().split('T')[0];

  // Dynamically calculate how many date tabs fit in the current viewport width
  useEffect(() => {
    const el = barRef.current;
    if (!el) return;

    const calculateFit = () => {
      const totalWidth = el.clientWidth;
      // Reserve space for: All Active tab (~130px), Custom Date (~165px), padding/gaps (~45px)
      const reservedWithoutMore = 340;
      const moreButtonWidth = 145;
      const avgTabWidth = 162;

      const maxWithoutMore = Math.floor((totalWidth - reservedWithoutMore) / avgTabWidth);
      if (totalWidth < 640) {
        setVisibleCount(0);
      } else if (indexItems.length <= maxWithoutMore) {
        setVisibleCount(Math.max(0, indexItems.length));
      } else {
        const availableForDates = Math.max(0, totalWidth - (reservedWithoutMore + moreButtonWidth));
        setVisibleCount(Math.max(0, Math.floor(availableForDates / avgTabWidth)));
      }
    };

    calculateFit();
    const observer = new ResizeObserver(calculateFit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [indexItems.length]);

  // Close overflow dropdown on outside click
  useEffect(() => {
    if (!isMoreOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setIsMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMoreOpen]);

  const handleCustomDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomDate(val);
    if (val) {
      onSelectDate(val);
      setIsMoreOpen(false);
    }
  };

  const formatDateLabel = (dateStr: string) => {
    const isToday = dateStr === todayStr;
    const isTomorrow = dateStr === tomorrowStr;
    const dateObj = new Date(dateStr + 'T00:00:00Z');
    const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
    const monthDay = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

    if (isToday) return `Today (${monthDay})`;
    if (isTomorrow) return `Tomorrow (${monthDay})`;
    return `${monthDay} (${dayName})`;
  };

  const totalUpcomingTenders = indexItems.reduce((acc, item) => acc + item.tenderCount, 0);
  const visibleItems = indexItems.slice(0, visibleCount);
  const overflowItems = indexItems.slice(visibleCount);
  const selectedOverflowItem = overflowItems.find((item) => item.date === selectedDate);

  return (
    <div
      ref={barRef}
      className="date-dict-bar"
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.5rem',
        backgroundColor: '#F1F5F9',
        border: '1px solid #CBD5E1',
        borderRadius: '10px',
        padding: '0.4rem 0.65rem 0 0.65rem',
        width: '100%',
        boxSizing: 'border-box',
        position: 'relative',
      }}
    >
      {/* Visible Tabs + More Overflow Button */}
      <div
        className="date-dict-tabs"
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '0.25rem',
          flex: 1,
          minWidth: 0,
        }}
      >
        {/* Sheet 0: All Active Tenders */}
        <button
          type="button"
          onClick={() => {
            setCustomDate('');
            setIsMoreOpen(false);
            onSelectDate(null);
          }}
          disabled={isLoading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.5rem 0.8rem',
            borderTopLeftRadius: '8px',
            borderTopRightRadius: '8px',
            border: selectedDate === null ? '1px solid #CBD5E1' : '1px solid transparent',
            borderBottom: selectedDate === null ? '2px solid #059669' : '1px solid transparent',
            backgroundColor: selectedDate === null ? '#FFFFFF' : 'transparent',
            color: selectedDate === null ? '#065F46' : '#475569',
            fontWeight: selectedDate === null ? 700 : 600,
            fontSize: '0.8125rem',
            cursor: 'pointer',
            whiteSpace: 'nowrap',
            flexShrink: 0,
            transition: 'all 0.15s ease',
            boxShadow: selectedDate === null ? '0 -1px 3px rgba(0,0,0,0.04)' : 'none',
          }}
        >
          <Layers size={14} style={{ color: selectedDate === null ? '#059669' : '#64748B' }} />
          <span>All Active</span>
          <span
            style={{
              padding: '1px 6px',
              borderRadius: '10px',
              fontSize: '0.7rem',
              fontWeight: 700,
              backgroundColor: selectedDate === null ? '#ECFDF5' : '#E2E8F0',
              color: selectedDate === null ? '#059669' : '#475569',
            }}
          >
            {totalUpcomingTenders}
          </span>
        </button>

        {/* Visible Date Tabs */}
        {visibleItems.map((item) => {
          const isSelected = selectedDate === item.date;
          const label = formatDateLabel(item.date);

          return (
            <button
              key={item.date}
              type="button"
              onClick={() => {
                setCustomDate('');
                setIsMoreOpen(false);
                onSelectDate(item.date);
              }}
              disabled={isLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 0.8rem',
                borderTopLeftRadius: '8px',
                borderTopRightRadius: '8px',
                border: isSelected ? '1px solid #CBD5E1' : '1px solid transparent',
                borderBottom: isSelected ? '2px solid #4F46E5' : '1px solid transparent',
                backgroundColor: isSelected ? '#FFFFFF' : 'transparent',
                color: isSelected ? '#3730A3' : '#475569',
                fontWeight: isSelected ? 700 : 600,
                fontSize: '0.8125rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
                transition: 'all 0.15s ease',
                boxShadow: isSelected ? '0 -1px 3px rgba(0,0,0,0.04)' : 'none',
              }}
            >
              <FileSpreadsheet size={13} style={{ color: isSelected ? '#4F46E5' : '#94A3B8' }} />
              <span>{label}</span>
              <span
                style={{
                  padding: '1px 6px',
                  borderRadius: '10px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  backgroundColor: isSelected ? '#EEF2FF' : '#E2E8F0',
                  color: isSelected ? '#4F46E5' : '#475569',
                }}
              >
                {item.tenderCount}
              </span>
            </button>
          );
        })}

        {/* Overflow "More (+N)" Dropdown Button */}
        {overflowItems.length > 0 && (
          <div ref={moreRef} style={{ position: 'relative', paddingBottom: '0.35rem', flexShrink: 0 }}>
            <button
              type="button"
              onClick={() => setIsMoreOpen((prev) => !prev)}
              disabled={isLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.35rem',
                padding: '0.38rem 0.7rem',
                borderRadius: '6px',
                border: selectedOverflowItem ? '1px solid #4F46E5' : '1px solid #CBD5E1',
                backgroundColor: selectedOverflowItem ? '#EEF2FF' : '#FFFFFF',
                color: selectedOverflowItem ? '#3730A3' : '#334155',
                fontWeight: 600,
                fontSize: '0.78rem',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              <span>
                {selectedOverflowItem
                  ? formatDateLabel(selectedOverflowItem.date)
                  : `More (+${overflowItems.length})`}
              </span>
              <ChevronDown size={14} style={{ transform: isMoreOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.15s' }} />
            </button>

            {isMoreOpen && (
              <div
                className="date-dict-more-menu"
                style={{
                  position: 'absolute',
                  top: 'calc(100% + 6px)',
                  left: 0,
                  minWidth: '220px',
                  maxHeight: '300px',
                  overflowY: 'auto',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '10px',
                  boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12), 0 4px 10px -2px rgba(15, 23, 42, 0.06)',
                  padding: '0.4rem',
                  zIndex: 50,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '2px',
                }}
              >
                <div
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    color: '#64748B',
                    textTransform: 'uppercase',
                    letterSpacing: '0.04em',
                    padding: '0.3rem 0.5rem',
                  }}
                >
                  More Closing Dates ({overflowItems.length})
                </div>

                {overflowItems.map((item) => {
                  const isSelected = selectedDate === item.date;
                  return (
                    <button
                      key={item.date}
                      type="button"
                      onClick={() => {
                        setCustomDate('');
                        setIsMoreOpen(false);
                        onSelectDate(item.date);
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        width: '100%',
                        padding: '0.45rem 0.6rem',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: isSelected ? '#EEF2FF' : 'transparent',
                        color: isSelected ? '#3730A3' : '#1E293B',
                        fontWeight: isSelected ? 700 : 500,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                    >
                      <span>{formatDateLabel(item.date)}</span>
                      <span
                        style={{
                          padding: '1px 7px',
                          borderRadius: '10px',
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          backgroundColor: isSelected ? '#4F46E5' : '#F1F5F9',
                          color: isSelected ? '#FFFFFF' : '#475569',
                        }}
                      >
                        {item.tenderCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Compact Custom Date Picker */}
      <div
        className="date-dict-picker"
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.35rem',
          paddingBottom: '0.35rem',
          flexShrink: 0,
        }}
      >
        <Calendar size={14} style={{ color: '#64748B', flexShrink: 0 }} />
        <span className="date-dict-picker-label">Jump to date:</span>
        <input
          id="custom-date-picker"
          type="date"
          value={customDate}
          onChange={handleCustomDateChange}
          disabled={isLoading}
          title="Jump to any custom date"
          style={{
            padding: '0.25rem 0.45rem',
            fontSize: '0.75rem',
            border: customDate === selectedDate && selectedDate !== null ? '1px solid #4F46E5' : '1px solid #CBD5E1',
            borderRadius: '6px',
            backgroundColor: '#FFFFFF',
            color: '#1E293B',
            outline: 'none',
            cursor: 'pointer',
            maxWidth: '130px',
          }}
        />
      </div>
    </div>
  );
}
