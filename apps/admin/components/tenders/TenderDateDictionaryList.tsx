'use client';

import React, { useState } from 'react';
import { Calendar, Layers, FileSpreadsheet } from 'lucide-react';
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

  // Local date strings in YYYY-MM-DD
  const now = new Date();
  const todayStr = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = new Date(tomorrow.getTime() - tomorrow.getTimezoneOffset() * 60000).toISOString().split('T')[0];

  const handleCustomDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setCustomDate(val);
    if (val) {
      onSelectDate(val);
    }
  };

  const totalUpcomingTenders = indexItems.reduce((acc, item) => acc + item.tenderCount, 0);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '0.75rem',
        backgroundColor: '#F1F5F9',
        border: '1px solid #CBD5E1',
        borderRadius: '10px',
        padding: '0.4rem 0.65rem 0 0.65rem',
        width: '100%',
        flexWrap: 'wrap',
      }}
    >
      {/* Google Sheets-style Horizontal Scrollable Tabs */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: '0.25rem',
          overflowX: 'auto',
          flex: 1,
          minWidth: 0,
          scrollbarWidth: 'thin',
          paddingBottom: '0px',
        }}
      >
        {/* Sheet 0: All Active Tenders */}
        <button
          type="button"
          onClick={() => {
            setCustomDate('');
            onSelectDate(null);
          }}
          disabled={isLoading}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.45rem',
            padding: '0.5rem 0.85rem',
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

        {/* Sheet Tabs for each Closing Date */}
        {indexItems.map((item) => {
          const isSelected = selectedDate === item.date;
          const isToday = item.date === todayStr;
          const isTomorrow = item.date === tomorrowStr;

          const dateObj = new Date(item.date + 'T00:00:00Z');
          const dayName = dateObj.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' });
          const monthDay = dateObj.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });

          const label = isToday
            ? `Today (${monthDay})`
            : isTomorrow
            ? `Tomorrow (${monthDay})`
            : `${monthDay} (${dayName})`;

          return (
            <button
              key={item.date}
              type="button"
              onClick={() => {
                setCustomDate('');
                onSelectDate(item.date);
              }}
              disabled={isLoading}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 0.85rem',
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
      </div>

      {/* Compact Custom Date Picker */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          paddingBottom: '0.4rem',
          flexShrink: 0,
        }}
      >
        <Calendar size={14} style={{ color: '#64748B' }} />
        <input
          id="custom-date-picker"
          type="date"
          value={customDate}
          onChange={handleCustomDateChange}
          disabled={isLoading}
          title="Jump to any custom date"
          style={{
            padding: '0.25rem 0.5rem',
            fontSize: '0.78rem',
            border: customDate === selectedDate && selectedDate !== null ? '1px solid #4F46E5' : '1px solid #CBD5E1',
            borderRadius: '6px',
            backgroundColor: '#FFFFFF',
            color: '#1E293B',
            outline: 'none',
            cursor: 'pointer',
          }}
        />
      </div>
    </div>
  );
}
