'use client';

import React, { useEffect, useRef, useState, useTransition } from 'react';
import Link from 'next/link';
import {
  ArrowUpRight,
  Clock,
  RefreshCw,
  TrendingUp,
  FileSpreadsheet,
  BarChart3,
  Activity,
  Wallet,
  AlertCircle,
  CheckCircle2,
  ListChecks,
  Eye,
  EyeOff,
  Calendar,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import type {
  DashboardSummaryDto,
  TenderDto,
} from '@egp/api-client';
import { fetchDashboardSummaryAction } from '@/app/actions/dashboardActions';
import { RecentTendersTable } from '@/components/dashboard/RecentTendersTable';
import { formatLocalDate, formatLocalTime } from '@/lib/date-utils';

interface DashboardClientViewProps {
  initialSummary: DashboardSummaryDto | null;
  initialError: string | null;
  recentTenders: TenderDto[];
  canSeeFinancialKpis: boolean;
  canSeeTenders: boolean;
  canSeeClients: boolean;
  canSeeTenderers: boolean;
  canSeeTenderSales: boolean;
  defaultDay: string;
  defaultMonth: string;
  defaultYear: number;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const METHOD_COLORS = ['#0F766E', '#3B82F6', '#8B5CF6', '#F59E0B', '#EC4899', '#64748B'];

function DatePickerPopover({
  value,
  onChange,
  todayStr,
  ariaLabel,
}: {
  value: string;
  onChange: (next: string) => void;
  todayStr: string;
  ariaLabel: string;
}) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => Number(value.slice(0, 4)) || 2026);
  const [viewMonth, setViewMonth] = useState(() => (Number(value.slice(5, 7)) || 1) - 1);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDocClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstDayOfWeek }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const [y, m, d] = value.split('-');
  const displayLabel = y && m && d ? `${d} ${MONTH_NAMES[Number(m) - 1] || m} ${y}` : value;

  const shiftMonth = (delta: number) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
  };

  return (
    <div ref={containerRef} style={{ position: 'relative' }}>
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={() => {
          const yr = Number(value.slice(0, 4));
          const mo = Number(value.slice(5, 7)) - 1;
          if (yr) setViewYear(yr);
          if (mo >= 0 && mo <= 11) setViewMonth(mo);
          setOpen((p) => !p);
        }}
        style={{
          height: '34px',
          padding: '0 0.65rem',
          borderRadius: '7px',
          border: '1px solid #E5E7EB',
          backgroundColor: '#FFFFFF',
          fontSize: '0.79rem',
          fontWeight: 500,
          color: '#111827',
          cursor: 'pointer',
          display: 'inline-flex',
          alignItems: 'center',
          gap: '0.4rem',
          whiteSpace: 'nowrap',
        }}
      >
        <span>{displayLabel}</span>
        <Calendar size={13} style={{ color: '#6B7280' }} />
      </button>

      {open && (
        <div
          style={{
            position: 'absolute',
            top: 'calc(100% + 6px)',
            right: 0,
            width: '252px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #E5E7EB',
            borderRadius: '12px',
            boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
            padding: '0.75rem',
            zIndex: 60,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', marginBottom: '0.55rem' }}>
            <button
              type="button"
              aria-label="Previous month"
              onClick={() => shiftMonth(-1)}
              style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: '6px', width: '26px', height: '26px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#374151', flexShrink: 0 }}
            >
              <ChevronLeft size={14} />
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
              <select
                aria-label="Select month"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                style={{
                  height: '26px',
                  padding: '0 4px',
                  borderRadius: '6px',
                  border: '1px solid #E5E7EB',
                  backgroundColor: '#F9FAFB',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: '#111827',
                  cursor: 'pointer',
                }}
              >
                {MONTH_NAMES.map((mName, idx) => (
                  <option key={mName} value={idx}>
                    {mName}
                  </option>
                ))}
              </select>
              <select
                aria-label="Select year"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                style={{
                  height: '26px',
                  padding: '0 4px',
                  borderRadius: '6px',
                  border: '1px solid #E5E7EB',
                  backgroundColor: '#F9FAFB',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  color: '#111827',
                  cursor: 'pointer',
                }}
              >
                {Array.from({ length: 11 }, (_, i) => Number(todayStr.slice(0, 4)) - 5 + i).map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              aria-label="Next month"
              onClick={() => shiftMonth(1)}
              style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: '6px', width: '26px', height: '26px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#374151', flexShrink: 0 }}
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px', marginBottom: '4px' }}>
            {WEEKDAYS.map((w) => (
              <div key={w} style={{ textAlign: 'center', fontSize: '0.68rem', fontWeight: 600, color: '#9CA3AF', padding: '2px 0' }}>
                {w}
              </div>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '2px' }}>
            {cells.map((dayNum, i) => {
              if (!dayNum) return <div key={`empty-${i}`} />;
              const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
              const isSelected = iso === value;
              const isToday = iso === todayStr;
              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => {
                    onChange(iso);
                    setOpen(false);
                  }}
                  style={{
                    height: '28px',
                    borderRadius: '6px',
                    border: isToday && !isSelected ? '1px solid #0F766E' : 'none',
                    backgroundColor: isSelected ? '#0F766E' : 'transparent',
                    color: isSelected ? '#FFFFFF' : '#111827',
                    fontSize: '0.76rem',
                    fontWeight: isSelected || isToday ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {dayNum}
                </button>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem', paddingTop: '0.4rem', borderTop: '1px solid #F3F4F6' }}>
            <button
              type="button"
              onClick={() => {
                onChange(todayStr);
                setOpen(false);
              }}
              style={{ border: 'none', background: 'none', color: '#0F766E', fontSize: '0.74rem', fontWeight: 600, cursor: 'pointer', padding: '2px 4px' }}
            >
              Today
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function formatTk(amount: number): string {
  return amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function formatCompactTk(amount: number): string {
  if (Math.abs(amount) >= 10_000_000) return `৳${(amount / 10_000_000).toFixed(1)}Cr`;
  if (Math.abs(amount) >= 100_000) return `৳${(amount / 100_000).toFixed(1)}L`;
  if (Math.abs(amount) >= 1_000) return `৳${(amount / 1_000).toFixed(0)}k`;
  return `৳${amount}`;
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  dataKey?: string;
  color?: string;
}

function CashflowTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const collected = payload.find((p) => p.dataKey === 'collected')?.value ?? 0;
  const billed = payload.find((p) => p.dataKey === 'billed')?.value ?? 0;
  return (
    <div
      style={{
        backgroundColor: '#111827',
        color: '#FFFFFF',
        padding: '0.5rem 0.75rem',
        borderRadius: '10px',
        fontSize: '0.74rem',
        boxShadow: '0 10px 25px rgba(17, 24, 39, 0.25)',
        fontVariantNumeric: 'tabular-nums',
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: '3px', color: '#E5E7EB' }}>{label}</div>
      <div>Collected: <strong style={{ color: '#34D399' }}>৳{formatTk(Number(collected))}</strong></div>
      <div>Billed: <strong style={{ color: '#93C5FD' }}>৳{formatTk(Number(billed))}</strong></div>
    </div>
  );
}

function WorkloadTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { payload?: { tenderCount: number; licenseCount: number } }[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0 || !payload[0].payload) return null;
  const { tenderCount, licenseCount } = payload[0].payload;
  return (
    <div
      style={{
        backgroundColor: '#111827',
        color: '#FFFFFF',
        padding: '0.45rem 0.7rem',
        borderRadius: '9px',
        fontSize: '0.73rem',
        boxShadow: '0 8px 20px rgba(17, 24, 39, 0.24)',
      }}
    >
      <div style={{ fontWeight: 700, color: '#E5E7EB', marginBottom: '2px' }}>{label}</div>
      <div>{tenderCount} Tenders • {licenseCount} Licenses</div>
    </div>
  );
}

export function DashboardClientView({
  initialSummary,
  initialError,
  recentTenders,
  canSeeFinancialKpis,
  canSeeTenders,
  canSeeClients,
  canSeeTenderers,
  canSeeTenderSales,
  defaultDay,
  defaultMonth,
  defaultYear,
}: DashboardClientViewProps) {
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(initialSummary);
  const [errorMsg, setErrorMsg] = useState<string | null>(initialError);
  const [period, setPeriod] = useState<'day' | 'month' | 'year' | 'range'>(
    (initialSummary?.period as 'day' | 'month' | 'year' | 'range') || 'month'
  );
  const [selectedDay, setSelectedDay] = useState(defaultDay);
  const [selectedMonth, setSelectedMonth] = useState(defaultMonth);
  const [selectedYear, setSelectedYear] = useState(defaultYear);
  const [fromDate, setFromDate] = useState(defaultMonth + '-01');
  const [toDate, setToDate] = useState(defaultDay);
  const [showKpis, setShowKpis] = useState(true);
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const [yScale, setYScale] = useState<'sqrt' | 'linear'>('sqrt');
  const [monthOpen, setMonthOpen] = useState(false);
  const [pickerYear, setPickerYear] = useState(() => Number(defaultMonth.slice(0, 4)) || defaultYear);
  const monthRef = useRef<HTMLDivElement | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (!monthOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (monthRef.current && !monthRef.current.contains(e.target as Node)) {
        setMonthOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [monthOpen]);

  const loadPeriod = (params: {
    period: 'day' | 'month' | 'year' | 'range';
    date?: string;
    month?: string;
    year?: number;
    fromDate?: string;
    toDate?: string;
  }) => {
    setErrorMsg(null);
    startTransition(async () => {
      try {
        const res = await fetchDashboardSummaryAction({
          ...params,
          tzOffsetMinutes: 360,
        });
        setSummary(res);
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load dashboard summary.');
      }
    });
  };

  const handlePeriodClick = (next: 'day' | 'month' | 'year' | 'range') => {
    setPeriod(next);
    if (next === 'day') loadPeriod({ period: 'day', date: selectedDay });
    else if (next === 'month') loadPeriod({ period: 'month', month: selectedMonth });
    else if (next === 'year') loadPeriod({ period: 'year', year: selectedYear });
    else loadPeriod({ period: 'range', fromDate, toDate });
  };

  const cashDeltaPct =
    summary && summary.previousCashCollected > 0
      ? ((summary.cashCollected - summary.previousCashCollected) / summary.previousCashCollected) * 100
      : null;

  const profitMarginPct =
    summary && summary.tenderSalesRevenue > 0
      ? (summary.tenderSalesNetProfit / summary.tenderSalesRevenue) * 100
      : 0;

  const series = summary?.cashflowSeries || [];
  const totalMethodAmount = (summary?.paymentMethodBreakdown || []).reduce((s, m) => s + m.amount, 0);
  const donutSegments = (summary?.paymentMethodBreakdown || []).map((m, i) => ({
    ...m,
    sharePct: totalMethodAmount > 0 ? (m.amount / totalMethodAmount) * 100 : 0,
    color: METHOD_COLORS[i % METHOD_COLORS.length],
  }));

  const yearOptions = Array.from({ length: 5 }, (_, i) => defaultYear - 2 + i);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {/* Top Header + Reference-Style Period & Date Switcher */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem',
          paddingBottom: '0.35rem',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem' }}>
            <h1 style={{ fontSize: '1.45rem', fontWeight: 700, color: '#111827', letterSpacing: '-0.02em', margin: 0 }}>
              Dashboard Overview
            </h1>
            {isPending && (
              <RefreshCw size={14} style={{ color: '#0F766E', animation: 'spin 1s linear infinite' }} />
            )}
          </div>
          <div style={{ fontSize: '0.8rem', color: '#6B7280' }}>
            Showing insights for <strong style={{ color: '#111827' }}>{summary?.periodLabel || selectedMonth}</strong>
          </div>
        </div>

        {/* Timeframe Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          {canSeeFinancialKpis && (
            <button
              type="button"
              onClick={() => setShowKpis((p) => !p)}
              style={{
                height: '34px',
                padding: '0 0.75rem',
                borderRadius: '7px',
                border: '1px solid #E5E7EB',
                backgroundColor: showKpis ? '#FFFFFF' : '#F3F4F6',
                color: '#374151',
                fontWeight: 600,
                fontSize: '0.78rem',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
                boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
                transition: 'background-color 150ms ease, border-color 150ms ease',
              }}
            >
              {showKpis ? <EyeOff size={14} /> : <Eye size={14} />}
              {showKpis ? 'Hide KPIs' : 'Show KPIs'}
            </button>
          )}
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '2px',
              backgroundColor: '#F3F4F6',
              padding: '3px',
              borderRadius: '8px',
            }}
          >
            {(
              [
                { id: 'day', label: 'Today / Day' },
                { id: 'month', label: 'Month' },
                { id: 'year', label: 'Year' },
                { id: 'range', label: 'Range' },
              ] as const
            ).map((t) => {
              const active = period === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handlePeriodClick(t.id)}
                  style={{
                    padding: '0.35rem 0.72rem',
                    borderRadius: '6px',
                    border: 'none',
                    backgroundColor: active ? '#FFFFFF' : 'transparent',
                    color: active ? '#111827' : '#6B7280',
                    fontSize: '0.8rem',
                    fontWeight: active ? 600 : 500,
                    boxShadow: active ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          {period === 'day' && (
            <DatePickerPopover
              ariaLabel="Select day"
              value={selectedDay}
              todayStr={defaultDay}
              onChange={(val) => {
                setSelectedDay(val);
                loadPeriod({ period: 'day', date: val });
              }}
            />
          )}

          {period === 'month' && (() => {
            const [selYrStr, selMoStr] = selectedMonth.split('-');
            const selYr = Number(selYrStr);
            const selMo = Number(selMoStr);
            const label = selMo >= 1 && selMo <= 12 ? `${FULL_MONTH_NAMES[selMo - 1]} ${selYr}` : selectedMonth;
            return (
              <div ref={monthRef} style={{ position: 'relative' }}>
                <button
                  type="button"
                  aria-label="Select month"
                  onClick={() => {
                    setPickerYear(selYr || defaultYear);
                    setMonthOpen((p) => !p);
                  }}
                  style={{
                    height: '34px',
                    padding: '0 0.7rem',
                    borderRadius: '7px',
                    border: '1px solid #E5E7EB',
                    backgroundColor: '#FFFFFF',
                    fontSize: '0.8rem',
                    fontWeight: 500,
                    color: '#111827',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  <span>{label}</span>
                  <Calendar size={14} style={{ color: '#6B7280' }} />
                </button>

                {monthOpen && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      right: 0,
                      width: '236px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E5E7EB',
                      borderRadius: '12px',
                      boxShadow: '0 12px 28px rgba(15, 23, 42, 0.14)',
                      padding: '0.75rem',
                      zIndex: 60,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                      <button
                        type="button"
                        aria-label="Previous year"
                        onClick={() => setPickerYear((y) => y - 1)}
                        style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: '6px', width: '26px', height: '26px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#374151' }}
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <span style={{ fontWeight: 700, fontSize: '0.86rem', color: '#111827' }}>{pickerYear}</span>
                      <button
                        type="button"
                        aria-label="Next year"
                        onClick={() => setPickerYear((y) => y + 1)}
                        style={{ border: '1px solid #E5E7EB', background: '#FFFFFF', borderRadius: '6px', width: '26px', height: '26px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: '#374151' }}
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.35rem' }}>
                      {MONTH_NAMES.map((mName, idx) => {
                        const mm = String(idx + 1).padStart(2, '0');
                        const val = `${pickerYear}-${mm}`;
                        const isSelected = val === selectedMonth;
                        return (
                          <button
                            key={mm}
                            type="button"
                            onClick={() => {
                              setSelectedMonth(val);
                              setMonthOpen(false);
                              loadPeriod({ period: 'month', month: val });
                            }}
                            style={{
                              padding: '0.42rem 0.25rem',
                              borderRadius: '7px',
                              border: 'none',
                              fontSize: '0.78rem',
                              fontWeight: isSelected ? 700 : 500,
                              cursor: 'pointer',
                              backgroundColor: isSelected ? '#0F766E' : '#F9FAFB',
                              color: isSelected ? '#FFFFFF' : '#374151',
                            }}
                          >
                            {mName}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {period === 'year' && (
            <select
              aria-label="Select year"
              value={selectedYear}
              onChange={(e) => {
                const yr = Number(e.target.value);
                setSelectedYear(yr);
                loadPeriod({ period: 'year', year: yr });
              }}
              style={{
                height: '34px',
                padding: '0 0.65rem',
                borderRadius: '7px',
                border: '1px solid #E5E7EB',
                backgroundColor: '#FFFFFF',
                fontSize: '0.8rem',
                fontWeight: 500,
                color: '#111827',
              }}
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          )}

          {period === 'range' && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
              <DatePickerPopover
                ariaLabel="From Date"
                value={fromDate}
                todayStr={defaultDay}
                onChange={(val) => {
                  setFromDate(val);
                  if (val && toDate) loadPeriod({ period: 'range', fromDate: val, toDate });
                }}
              />
              <span style={{ fontSize: '0.75rem', color: '#9CA3AF' }}>to</span>
              <DatePickerPopover
                ariaLabel="To Date"
                value={toDate}
                todayStr={defaultDay}
                onChange={(val) => {
                  setToDate(val);
                  if (fromDate && val) loadPeriod({ period: 'range', fromDate, toDate: val });
                }}
              />
            </div>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FECACA',
            color: '#991B1B',
            padding: '0.75rem 1rem',
            borderRadius: '10px',
            fontSize: '0.84rem',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.75rem',
          }}
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => handlePeriodClick(period)}
            style={{
              padding: '0.3rem 0.7rem',
              borderRadius: '6px',
              border: '1px solid #FCA5A5',
              backgroundColor: '#FFFFFF',
              color: '#991B1B',
              fontSize: '0.78rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Retry
          </button>
        </div>
      )}

      {summary && (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '1.1rem',
          opacity: isPending ? 0.55 : 1,
          transition: 'opacity 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
      >
      {/* Row 1: Reference-Style KPI Strip */}
      {showKpis && (
        <div
          className="everbee-kpi-strip dash-animate-in dash-delay-1"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '0.85rem',
            padding: '0.25rem 0 0.5rem',
          }}
        >
          {canSeeFinancialKpis && (
            <>
              {/* 1. Cash Collected */}
              <div className="dash-card" style={{ padding: '0.95rem 1.1rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', minWidth: 0 }}>
                    <span style={{ width: '30px', height: '30px', borderRadius: '9px', backgroundColor: '#ECFDF5', color: '#059669', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <Wallet size={15} />
                    </span>
                    <span style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>
                      Cash Collected
                    </span>
                  </div>
                  <div style={{ width: '68px', height: '24px', flexShrink: 0 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={series.length > 0 ? series : [{ label: '0', collected: 0, billed: 0 }, { label: '1', collected: 0, billed: 0 }]}>
                        <defs>
                          <linearGradient id="sparkGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10B981" stopOpacity={0.28} />
                            <stop offset="100%" stopColor="#10B981" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <Area
                          type="monotone"
                          dataKey="collected"
                          stroke="#0F766E"
                          strokeWidth={1.8}
                          fill="url(#sparkGrad)"
                          dot={false}
                          isAnimationActive
                          animationDuration={650}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginTop: '0.45rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '1.38rem', fontWeight: 800, color: '#111827', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                    ৳{formatTk(summary.cashCollected)}
                  </span>
                  {cashDeltaPct !== null && Math.abs(cashDeltaPct) <= 500 ? (
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        color: cashDeltaPct >= 0 ? '#059669' : '#DC2626',
                      }}
                    >
                      {cashDeltaPct >= 0 ? '+' : ''}
                      {cashDeltaPct.toFixed(1)}% vs prev
                    </span>
                  ) : (
                    <span style={{ fontSize: '0.72rem', color: '#6B7280', fontWeight: 500 }}>
                      Billed {formatCompactTk(summary.totalInvoiced)}
                    </span>
                  )}
                </div>
                <div style={{ fontSize: '0.71rem', color: '#9CA3AF', marginTop: '0.2rem' }}>
                  {summary.periodLabel}
                </div>
              </div>

              {/* 2. Total Market Due */}
              <div className="dash-card" style={{ padding: '0.9rem 1.05rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ width: '30px', height: '30px', borderRadius: '9px', backgroundColor: '#FFF1F2', color: '#E11D48', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <AlertCircle size={15} />
                  </span>
                  <span style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>Total Market Due</span>
                </div>
                <div style={{ fontSize: '1.38rem', fontWeight: 800, color: '#BE123C', marginTop: '0.45rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                  ৳{formatTk(summary.totalMarketDue)}
                </div>
                <div style={{ fontSize: '0.71rem', color: '#6B7280', marginTop: '0.2rem', fontVariantNumeric: 'tabular-nums' }}>
                  Client: {formatCompactTk(summary.totalClientDue)} • Sales: {formatCompactTk(summary.totalTenderSaleDue)}
                </div>
              </div>

              {/* 3. Tender Sales Net Profit (or Operations Checklist if Tender Sales hidden) */}
              {canSeeTenderSales ? (
                <div className="dash-card" style={{ padding: '0.9rem 1.05rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: '30px', height: '30px', borderRadius: '9px', backgroundColor: summary.tenderSalesNetProfit >= 0 ? '#EEF2FF' : '#FEF2F2', color: summary.tenderSalesNetProfit >= 0 ? '#4F46E5' : '#DC2626', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <TrendingUp size={15} />
                    </span>
                    <span style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>
                      Tender Sales Profit
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.45rem', marginTop: '0.45rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '1.38rem', fontWeight: 800, color: summary.tenderSalesNetProfit >= 0 ? '#111827' : '#DC2626', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                      ৳{formatTk(summary.tenderSalesNetProfit)}
                    </span>
                    {summary.tenderSalesRevenue > 0 && (
                      <span style={{ fontSize: '0.72rem', fontWeight: 600, color: '#4F46E5' }}>
                        {profitMarginPct.toFixed(0)}% margin
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.71rem', color: '#6B7280', marginTop: '0.2rem', fontVariantNumeric: 'tabular-nums' }}>
                    Rev: ৳{formatTk(summary.tenderSalesRevenue)} • {summary.periodLabel}
                  </div>
                </div>
              ) : (
                <div className="dash-card" style={{ padding: '0.9rem 1.05rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: '30px', height: '30px', borderRadius: '9px', backgroundColor: '#FFFBEB', color: '#D97706', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <ListChecks size={15} />
                    </span>
                    <span style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>Pending Submissions</span>
                  </div>
                  <div style={{ fontSize: '1.38rem', fontWeight: 800, color: '#D97706', marginTop: '0.45rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                    {summary.pendingSubmissionsCount} Licenses
                  </div>
                  <div style={{ fontSize: '0.71rem', color: '#6B7280', marginTop: '0.2rem', fontVariantNumeric: 'tabular-nums' }}>
                    {summary.completedSubmissionsCount} submitted • BoQ: {summary.pendingBoqCount}
                  </div>
                </div>
              )}
            </>
          )}

          {!canSeeFinancialKpis && (
            <>
              {canSeeTenders && (
                <>
                  <div className="dash-card" style={{ padding: '0.9rem 1.05rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ width: '30px', height: '30px', borderRadius: '9px', backgroundColor: '#ECFDF5', color: '#059669', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <FileSpreadsheet size={15} />
                      </span>
                      <span style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>Active Tenders</span>
                    </div>
                    <div style={{ fontSize: '1.38rem', fontWeight: 800, color: '#111827', marginTop: '0.45rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                      {summary.totalTendersCount} Tenders
                    </div>
                    <div style={{ fontSize: '0.71rem', color: '#059669', marginTop: '0.2rem', fontWeight: 600 }}>
                      {summary.closingSoonCount} closing in next 48h
                    </div>
                  </div>

                  <div className="dash-card" style={{ padding: '0.9rem 1.05rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ width: '30px', height: '30px', borderRadius: '9px', backgroundColor: '#FFFBEB', color: '#D97706', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <CheckCircle2 size={15} />
                      </span>
                      <span style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>Pending Submissions</span>
                    </div>
                    <div style={{ fontSize: '1.38rem', fontWeight: 800, color: summary.pendingSubmissionsCount > 0 ? '#D97706' : '#059669', marginTop: '0.45rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                      {summary.pendingSubmissionsCount} Pending
                    </div>
                    <div style={{ fontSize: '0.71rem', color: '#6B7280', marginTop: '0.2rem', fontVariantNumeric: 'tabular-nums' }}>
                      {summary.completedSubmissionsCount} submitted across active tenders
                    </div>
                  </div>

                  <div className="dash-card" style={{ padding: '0.9rem 1.05rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ width: '30px', height: '30px', borderRadius: '9px', backgroundColor: '#EEF2FF', color: '#4F46E5', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <ListChecks size={15} />
                      </span>
                      <span style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>Checklist Bottlenecks</span>
                    </div>
                    <div style={{ fontSize: '1.38rem', fontWeight: 800, color: '#111827', marginTop: '0.45rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                      {summary.pendingBoqCount + summary.pendingRateCount} Items
                    </div>
                    <div style={{ fontSize: '0.71rem', color: '#6B7280', marginTop: '0.2rem', fontVariantNumeric: 'tabular-nums' }}>
                      BoQ pending: {summary.pendingBoqCount} • Rate pending: {summary.pendingRateCount}
                    </div>
                  </div>
                </>
              )}

              {(canSeeTenderers || canSeeClients) && (
                <div className="dash-card" style={{ padding: '0.9rem 1.05rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{ width: '30px', height: '30px', borderRadius: '9px', backgroundColor: '#F0FDFA', color: '#0F766E', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <FileSpreadsheet size={15} />
                    </span>
                    <span style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>
                      {canSeeTenderers ? 'e-GP Licenses & Clients' : 'Active Clients'}
                    </span>
                  </div>
                  <div style={{ fontSize: '1.38rem', fontWeight: 800, color: '#111827', marginTop: '0.45rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                    {canSeeTenderers ? `${summary.activeLicensesCount} Licenses` : `${summary.activeClientsCount} Clients`}
                  </div>
                  <div style={{ fontSize: '0.71rem', color: '#059669', marginTop: '0.2rem', fontWeight: 600 }}>
                    {canSeeClients
                      ? `${summary.activeClientsCount} clients • ${summary.subscribedClientsCount} subscribers`
                      : 'Active e-GP accounts'}
                  </div>
                </div>
              )}
            </>
          )}

          {/* 4. Active Operations (shown on Finance View) */}
          {canSeeFinancialKpis && (
            <div className="dash-card" style={{ padding: '0.9rem 1.05rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span style={{ width: '30px', height: '30px', borderRadius: '9px', backgroundColor: '#F0FDFA', color: '#0F766E', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <FileSpreadsheet size={15} />
                </span>
                <span style={{ fontSize: '0.76rem', color: '#6B7280', fontWeight: 600 }}>Active Operations</span>
              </div>
              <div style={{ fontSize: '1.38rem', fontWeight: 800, color: '#111827', marginTop: '0.45rem', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>
                {canSeeTenders ? `${summary.totalTendersCount} Tenders` : `${summary.activeClientsCount} Clients`}
              </div>
              <div style={{ fontSize: '0.71rem', color: '#059669', marginTop: '0.2rem', fontWeight: 600 }}>
                {canSeeTenders ? `${summary.closingSoonCount} closing soon` : 'Overview'}
                {canSeeClients ? ` • ${summary.subscribedClientsCount}/${summary.activeClientsCount} subscribers` : ''}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Row 2: Interactive Graphs & Diagrams (8 + 4 Grid) */}
      {canSeeFinancialKpis && (
        <div className="dashboard-charts-grid dash-animate-in dash-delay-2">
          {/* Left: Cashflow & Billing Trend Chart */}
          <div
            className="dash-card"
            style={{
              padding: '1.1rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.85rem',
              minWidth: 0,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Cashflow &amp; Billing Trend
                </h3>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', fontSize: '0.74rem', color: '#6B7280', marginTop: '2px' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#0F766E' }} />
                    Collected
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#3B82F6' }} />
                    Billed
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexWrap: 'wrap' }}>
                <div style={{ display: 'inline-flex', gap: '2px', backgroundColor: '#F3F4F6', padding: '2px', borderRadius: '7px' }} title="Y-axis scale">
                  {(['sqrt', 'linear'] as const).map((sc) => (
                    <button
                      key={sc}
                      type="button"
                      onClick={() => setYScale(sc)}
                      style={{
                        padding: '0.25rem 0.55rem',
                        borderRadius: '5px',
                        border: 'none',
                        fontSize: '0.72rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        backgroundColor: yScale === sc ? '#FFFFFF' : 'transparent',
                        color: yScale === sc ? '#111827' : '#6B7280',
                      }}
                    >
                      {sc === 'sqrt' ? 'Balanced' : 'Linear'}
                    </button>
                  ))}
                </div>
                <div style={{ display: 'inline-flex', gap: '2px', backgroundColor: '#F3F4F6', padding: '2px', borderRadius: '7px' }}>
                  <button
                    type="button"
                    onClick={() => setChartType('area')}
                    style={{
                      padding: '0.25rem 0.6rem',
                      borderRadius: '5px',
                      border: 'none',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      backgroundColor: chartType === 'area' ? '#FFFFFF' : 'transparent',
                      color: chartType === 'area' ? '#111827' : '#6B7280',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <Activity size={12} /> Trend
                  </button>
                  <button
                    type="button"
                    onClick={() => setChartType('bar')}
                    style={{
                      padding: '0.25rem 0.6rem',
                      borderRadius: '5px',
                      border: 'none',
                      fontSize: '0.74rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      backgroundColor: chartType === 'bar' ? '#FFFFFF' : 'transparent',
                      color: chartType === 'bar' ? '#111827' : '#6B7280',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                    }}
                  >
                    <BarChart3 size={12} /> Bars
                  </button>
                </div>
              </div>
            </div>

            {series.length === 0 ? (
              <div style={{ padding: '3rem 0', textAlign: 'center', color: '#6B7280', fontSize: '0.85rem' }}>
                No cashflow data for this period
              </div>
            ) : (
              <div style={{ width: '100%', height: '240px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'area' ? (
                    <AreaChart data={series} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="dashCollectedGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#0F766E" stopOpacity={0.24} />
                          <stop offset="85%" stopColor="#0F766E" stopOpacity={0.02} />
                          <stop offset="100%" stopColor="#0F766E" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="dashBilledGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#3B82F6" stopOpacity={0.14} />
                          <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E5E7EB" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#9CA3AF' }}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={20}
                      />
                      <YAxis
                        scale={yScale}
                        domain={[0, 'auto']}
                        tickFormatter={(v) => formatCompactTk(Number(v))}
                        tick={{ fontSize: 11, fill: '#9CA3AF' }}
                        axisLine={false}
                        tickLine={false}
                        width={54}
                      />
                      <Tooltip content={<CashflowTooltip />} />
                      <Area
                        type="monotone"
                        dataKey="billed"
                        stroke="#3B82F6"
                        strokeWidth={2}
                        fill="url(#dashBilledGrad)"
                        dot={(p) =>
                          p.value && p.value > 0 && p.cx != null && p.cy != null ? (
                            <circle key={`b-${p.index}`} cx={p.cx} cy={p.cy} r={2.5} fill="#3B82F6" stroke="#FFFFFF" strokeWidth={1.2} />
                          ) : (
                            <g key={`b-${p.index}`} />
                          )
                        }
                        activeDot={{ r: 4, fill: '#FFFFFF', stroke: '#3B82F6', strokeWidth: 2 }}
                        isAnimationActive
                        animationDuration={750}
                      />
                      <Area
                        type="monotone"
                        dataKey="collected"
                        stroke="#0F766E"
                        strokeWidth={2.5}
                        fill="url(#dashCollectedGrad)"
                        dot={(p) =>
                          p.value && p.value > 0 && p.cx != null && p.cy != null ? (
                            <circle key={`c-${p.index}`} cx={p.cx} cy={p.cy} r={3} fill="#0F766E" stroke="#FFFFFF" strokeWidth={1.5} />
                          ) : (
                            <g key={`c-${p.index}`} />
                          )
                        }
                        activeDot={{ r: 5, fill: '#0F766E', stroke: '#FFFFFF', strokeWidth: 2 }}
                        isAnimationActive
                        animationDuration={750}
                      />
                    </AreaChart>
                  ) : (
                    <BarChart data={series} margin={{ top: 10, right: 12, left: 0, bottom: 0 }} barGap={2}>
                      <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E5E7EB" />
                      <XAxis
                        dataKey="label"
                        tick={{ fontSize: 11, fill: '#9CA3AF' }}
                        axisLine={false}
                        tickLine={false}
                        minTickGap={20}
                      />
                      <YAxis
                        scale={yScale}
                        domain={[0, 'auto']}
                        tickFormatter={(v) => formatCompactTk(Number(v))}
                        tick={{ fontSize: 11, fill: '#9CA3AF' }}
                        axisLine={false}
                        tickLine={false}
                        width={54}
                      />
                      <Tooltip content={<CashflowTooltip />} cursor={{ fill: 'rgba(243, 244, 246, 0.7)' }} />
                      <Bar dataKey="billed" fill="#BFDBFE" radius={[4, 4, 0, 0]} maxBarSize={20} isAnimationActive animationDuration={600} />
                      <Bar dataKey="collected" fill="#0F766E" radius={[4, 4, 0, 0]} maxBarSize={20} isAnimationActive animationDuration={650} />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Right: Payment Method Donut Diagram */}
          <div
            className="dash-card"
            style={{
              padding: '1.1rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              gap: '0.85rem',
              minWidth: 0,
            }}
          >
            <div>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                Payment Breakdown
              </h3>
              <span style={{ fontSize: '0.74rem', color: '#6B7280' }}>By collection method ({summary.periodLabel})</span>
            </div>

            {donutSegments.length === 0 ? (
              <div style={{ padding: '3rem 0', textAlign: 'center', color: '#6B7280', fontSize: '0.85rem' }}>
                No collections in this period
              </div>
            ) : (
              <>
                <div style={{ position: 'relative', width: '100%', height: '168px' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={donutSegments}
                        dataKey="amount"
                        nameKey="method"
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={68}
                        paddingAngle={donutSegments.length > 1 ? 4 : 0}
                        cornerRadius={donutSegments.length > 1 ? 6 : 0}
                        stroke="none"
                        isAnimationActive
                        animationDuration={650}
                      >
                        {donutSegments.map((seg) => (
                          <Cell key={seg.method} fill={seg.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val) => [`৳${formatTk(Number(val ?? 0))}`, 'Collected']}
                        contentStyle={{
                          backgroundColor: '#111827',
                          border: 'none',
                          borderRadius: '8px',
                          color: '#FFFFFF',
                          fontSize: '0.75rem',
                        }}
                        itemStyle={{ color: '#FFFFFF' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                    <div style={{ fontSize: '0.68rem', color: '#6B7280', fontWeight: 600, letterSpacing: '0.04em' }}>TOTAL</div>
                    <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#111827', fontVariantNumeric: 'tabular-nums' }}>
                      {formatCompactTk(totalMethodAmount)}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                  {donutSegments.map((seg) => (
                    <div key={seg.method} className="dash-row-hover" style={{ display: 'flex', flexDirection: 'column', gap: '4px', padding: '0.25rem 0.35rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', color: '#374151', fontWeight: 600 }}>
                          <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: seg.color }} />
                          {seg.method}
                        </span>
                        <span style={{ fontWeight: 700, color: '#111827', fontVariantNumeric: 'tabular-nums' }}>
                          ৳{formatTk(seg.amount)} <span style={{ color: '#6B7280', fontWeight: 600 }}>({seg.sharePct.toFixed(0)}%)</span>
                        </span>
                      </div>
                      <div style={{ height: '5px', backgroundColor: '#F1F5F9', borderRadius: '999px', overflow: 'hidden' }}>
                        <div style={{ width: `${Math.max(4, seg.sharePct)}%`, height: '100%', backgroundColor: seg.color, borderRadius: '999px', transition: 'width 500ms ease' }} />
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Row 2B: Operations Visuals (when Financial KPIs are hidden) */}
      {!canSeeFinancialKpis && canSeeTenders && (
        <div className="dashboard-charts-grid dash-animate-in dash-delay-2">
          <div className="dash-card" style={{ padding: '1.1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                  14-Day Closing Workload
                </h3>
                <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                  Upcoming tender deadlines &amp; mapped licenses per day
                </span>
              </div>
              <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#0F766E' }}>Next 14 Days</span>
            </div>
            <div style={{ width: '100%', height: '190px' }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.closingWorkloadSeries || []} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#9CA3AF' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<WorkloadTooltip />} cursor={{ fill: 'rgba(243, 244, 246, 0.7)' }} />
                  <Bar dataKey="tenderCount" fill="#0F766E" radius={[5, 5, 0, 0]} maxBarSize={24} isAnimationActive animationDuration={600} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '1rem 1.25rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
            <div>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                Checklist Readiness
              </h3>
              <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                Submission &amp; preparation status
              </span>
            </div>
            {(() => {
              const totalSub = Math.max(1, summary.completedSubmissionsCount + summary.pendingSubmissionsCount);
              const subPct = Math.round((summary.completedSubmissionsCount / totalSub) * 100);
              return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: '0.3rem' }}>
                      <span style={{ fontWeight: 600, color: '#374151' }}>Submitted Licenses</span>
                      <span style={{ fontWeight: 700, color: '#059669', fontVariantNumeric: 'tabular-nums' }}>
                        {summary.completedSubmissionsCount}/{summary.completedSubmissionsCount + summary.pendingSubmissionsCount} ({subPct}%)
                      </span>
                    </div>
                    <div style={{ height: '8px', backgroundColor: '#F3F4F6', borderRadius: '999px', overflow: 'hidden' }}>
                      <div style={{ width: `${subPct}%`, height: '100%', backgroundColor: '#059669', borderRadius: '999px' }} />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.6rem', paddingTop: '0.35rem' }}>
                    <div style={{ padding: '0.65rem 0.75rem', backgroundColor: '#FFFBEB', borderRadius: '8px', border: '1px solid #FDE68A' }}>
                      <div style={{ fontSize: '0.72rem', color: '#92400E', fontWeight: 500 }}>Pending BoQ</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#B45309', fontVariantNumeric: 'tabular-nums' }}>{summary.pendingBoqCount}</div>
                    </div>
                    <div style={{ padding: '0.65rem 0.75rem', backgroundColor: '#FEF2F2', borderRadius: '8px', border: '1px solid #FECACA' }}>
                      <div style={{ fontSize: '0.72rem', color: '#991B1B', fontWeight: 500 }}>Pending Rate</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#B91C1C', fontVariantNumeric: 'tabular-nums' }}>{summary.pendingRateCount}</div>
                    </div>
                  </div>
                  <Link href="/tenders" style={{ fontSize: '0.78rem', color: '#0F766E', fontWeight: 600, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: 'auto' }}>
                    Go to Tenders Matrix <ArrowUpRight size={13} />
                  </Link>
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Row 3: Actionable Lists (Top Debtors + Upcoming Closing Schedule) */}
      {(canSeeFinancialKpis || canSeeTenders) && (
        <div
          className="dashboard-action-grid"
          style={!(canSeeFinancialKpis && canSeeTenders) ? { gridTemplateColumns: '1fr' } : undefined}
        >
        {canSeeFinancialKpis && (
          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                Top Outstanding Dues
              </h3>
              <Link href="/cash-collection" style={{ fontSize: '0.78rem', color: '#0F766E', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                Collect Cash <ArrowUpRight size={13} />
              </Link>
            </div>
            {summary.topDebtors.length === 0 ? (
              <span style={{ color: '#6B7280', fontSize: '0.84rem', padding: '1rem 0' }}>No outstanding dues</span>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {summary.topDebtors.map((d) => (
                  <div
                    key={`${d.sourceType}-${d.id}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.55rem 0',
                      borderBottom: '1px solid #F3F4F6',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: '0.84rem', color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {d.name}
                      </div>
                      <div style={{ fontSize: '0.73rem', color: '#6B7280' }}>
                        {d.sourceType}{d.subLabel ? ` • ${d.subLabel}` : ''}
                      </div>
                    </div>
                    <span style={{ fontWeight: 700, color: '#BE123C', fontSize: '0.84rem', fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
                      ৳{formatTk(d.dueAmount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Upcoming Closing Tenders */}
        {canSeeTenders && (
          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '1rem 1.15rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                Upcoming Closing Schedule
              </h3>
              <Link href="/tenders" style={{ fontSize: '0.78rem', color: '#0F766E', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                Open Matrix <ArrowUpRight size={13} />
              </Link>
            </div>
            {summary.upcomingClosings.length === 0 ? (
              <span style={{ color: '#6B7280', fontSize: '0.84rem', padding: '1rem 0' }}>No upcoming closings scheduled</span>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {summary.upcomingClosings.map((t) => (
                  <div
                    key={t.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.55rem 0',
                      borderBottom: '1px solid #F3F4F6',
                      gap: '0.5rem',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.83rem', color: '#0F766E' }}>
                          {t.tenderId}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: '#6B7280', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {t.department}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.72rem', color: '#6B7280', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                        <Clock size={11} />
                        <span suppressHydrationWarning>
                          {formatLocalDate(t.closingDateTimeUtc)} • {formatLocalTime(t.closingDateTimeUtc, { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                    <span style={{ fontSize: '0.74rem', fontWeight: 600, color: '#4B5563', flexShrink: 0, whiteSpace: 'nowrap' }}>
                      {t.clientCount} {t.clientCount === 1 ? 'Client' : 'Clients'} • {t.licenseCount} {t.licenseCount === 1 ? 'License' : 'Licenses'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      )}

      {/* Row 4: Recent Tenders (Full Width) */}
      {canSeeTenders && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: 0 }}>Recent Tenders</h3>
            <Link href="/tenders" style={{ fontSize: '0.78rem', color: '#0F766E', textDecoration: 'none', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
              View All <ArrowUpRight size={13} />
            </Link>
          </div>
          <RecentTendersTable tenders={recentTenders} />
        </div>
      )}
      </div>
      )}
    </div>
  );
}
