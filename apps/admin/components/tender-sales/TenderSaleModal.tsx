'use client';

import React, { useState, useEffect, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Modal, Input } from '@egp/ui';
import type { TenderSaleDto } from '@egp/api-client';
import { TenderSaleCreateSchema, type TenderSaleCreateInput } from '@egp/schema';
import {
  createTenderSaleAction,
  updateTenderSaleAction,
  fetchTenderSaleByIdAction,
} from '@/app/actions/tenderSaleActions';
import { parseUtcDate } from '@/lib/date-utils';
import { toast } from 'sonner';
import { AmountInWords } from '@/components/common/AmountInWords';
import {
  FileText,
  DollarSign,
  UserCheck,
  TrendingUp,
  Briefcase,
  Calendar,
  Layers,
  Sparkles,
  HelpCircle,
} from 'lucide-react';

interface TenderSaleModalProps {
  isOpen: boolean;
  onClose: () => void;
  saleToEdit?: TenderSaleDto | null;
  onSuccess?: () => void;
}

export function TenderSaleModal({
  isOpen,
  onClose,
  saleToEdit,
  onSuccess,
}: TenderSaleModalProps) {
  const [freshSale, setFreshSale] = useState<TenderSaleDto | null | undefined>(undefined);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);

  // When modal opens for edit, fetch fresh details from DB by ID
  useEffect(() => {
    if (!isOpen) {
      setFreshSale(undefined);
      return;
    }

    if (saleToEdit?.id) {
      setIsLoadingDetails(true);
      fetchTenderSaleByIdAction(saleToEdit.id)
        .then((res) => {
          if (res.success && res.data) {
            setFreshSale(res.data);
          } else {
            setFreshSale(saleToEdit);
          }
        })
        .catch(() => {
          setFreshSale(saleToEdit);
        })
        .finally(() => {
          setIsLoadingDetails(false);
        });
    } else {
      setFreshSale(null);
      setIsLoadingDetails(false);
    }
  }, [isOpen, saleToEdit?.id]);

  const modalTitle = saleToEdit
    ? `Edit Tender Sale — #${saleToEdit.tenderId || saleToEdit.id}`
    : 'Create Tender Sale Entry';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      maxWidth="880px"
    >
      {isOpen && (
        isLoadingDetails ? (
          <div style={{ padding: '4rem 1rem', textAlign: 'center', color: '#64748B' }}>
            <div
              style={{
                width: '36px',
                height: '36px',
                border: '3px solid #E2E8F0',
                borderTopColor: '#059669',
                borderRadius: '50%',
                animation: 'spin 0.8s linear infinite',
                margin: '0 auto 1.25rem',
              }}
            />
            <p style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#1E293B' }}>
              Fetching latest sale record from database...
            </p>
            <p style={{ fontSize: '0.8125rem', color: '#64748B', marginTop: '4px' }}>
              Synchronizing ledger state &amp; investment formulas
            </p>
          </div>
        ) : (
          <TenderSaleForm
            key={freshSale?.id ?? 'create'}
            saleToEdit={freshSale ?? saleToEdit}
            onClose={onClose}
            onSuccess={onSuccess}
          />
        )
      )}
    </Modal>
  );
}

interface TenderSaleFormProps {
  saleToEdit?: TenderSaleDto | null;
  onClose: () => void;
  onSuccess?: () => void;
}

function TenderSaleForm({ saleToEdit, onClose, onSuccess }: TenderSaleFormProps) {
  const isEdit = Boolean(saleToEdit);
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  // Helper to format UTC Date to user's local YYYY-MM-DD
  const getInitialLocalDate = (utcDateStr?: string | null): string => {
    if (!utcDateStr) {
      const now = new Date();
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const d = String(now.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    const d = parseUtcDate(utcDateStr);
    if (!d) return '';
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    getValues,
    formState: { errors },
  } = useForm<TenderSaleCreateInput>({
    resolver: zodResolver(TenderSaleCreateSchema),
    defaultValues: {
      date: getInitialLocalDate(saleToEdit?.date),
      organization: saleToEdit?.organization ?? '',
      workName: saleToEdit?.workName ?? '',
      tenderId: saleToEdit?.tenderId ?? '',
      license: saleToEdit?.license ?? '',
      documentFee: saleToEdit?.documentFee ?? 0,
      paymentBy: saleToEdit?.paymentBy ?? '',
      ts: saleToEdit?.ts ?? 0,
      margin: saleToEdit?.margin ?? 0,
      poCommission: saleToEdit?.poCommission ?? 0,
      cs: saleToEdit?.cs ?? 0,
      pg: saleToEdit?.pg ?? 0,
      tenderWinner: saleToEdit?.tenderWinner ?? '',
      workValue: saleToEdit?.workValue ?? 0,
      sell: saleToEdit?.sell ?? 0,
      totalInvest: saleToEdit?.totalInvest ?? 0,
      commission: saleToEdit?.commission ?? 0,
      paid: saleToEdit?.paid ?? 0,
      totalDiscount: saleToEdit?.totalDiscount ?? 0,
      due: saleToEdit?.due ?? 0,
      soldClient: saleToEdit?.soldClient ?? '',
      soldClientPhone: saleToEdit?.soldClientPhone ?? '',
      remarks: saleToEdit?.remarks ?? '',
    },
  });

  // Watch calculated values for live display
  const watchTotalInvest = watch('totalInvest') ?? 0;
  const watchSell = watch('sell') ?? 0;
  const watchCommission = watch('commission') ?? 0;

  // Helper to parse numeric inputs safely so clearing/deleting text falls back to 0
  const parseNum = (val: unknown): number => {
    if (val === '' || val === null || val === undefined) return 0;
    const n = Number(val);
    return isNaN(n) ? 0 : Math.max(0, n);
  };

  // Calculate Total Invest = DocFee + PoComm + CS + PG
  const onInvestComponentsChange = () => {
    const values = getValues();
    const fee = parseNum(values.documentFee);
    const poComm = parseNum(values.poCommission);
    const cs = parseNum(values.cs);
    const pg = parseNum(values.pg);
    const newInvest = Math.max(0, fee + poComm + cs + pg);

    setValue('totalInvest', newInvest, { shouldValidate: true });

    const sell = parseNum(values.sell);
    // Only calculate commission if sell is provided (> 0)
    setValue('commission', sell > 0 ? sell - newInvest : 0, { shouldValidate: true });
  };

  const onSellChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawVal = e.target.value;
    const sellNum = parseNum(rawVal);

    setValue('sell', sellNum, { shouldValidate: true });

    const values = getValues();
    const currentInvest = parseNum(values.totalInvest);
    const currentPaid = parseNum(values.paid);
    const currentDiscount = parseNum(values.totalDiscount);

    // Only calculate commission and due if sell is entered
    setValue('commission', sellNum > 0 ? sellNum - currentInvest : 0, { shouldValidate: true });
    setValue('due', sellNum > 0 ? Math.max(0, sellNum - currentPaid - currentDiscount) : 0, { shouldValidate: true });
  };

  const applyAutoCalculations = () => {
    const values = getValues();
    const fee = parseNum(values.documentFee);
    const poComm = parseNum(values.poCommission);
    const cs = parseNum(values.cs);
    const pg = parseNum(values.pg);
    const newInvest = Math.max(0, fee + poComm + cs + pg);

    setValue('totalInvest', newInvest, { shouldValidate: true });

    const sell = parseNum(values.sell);
    const currentPaid = parseNum(values.paid);
    const currentDiscount = parseNum(values.totalDiscount);

    setValue('commission', sell > 0 ? sell - newInvest : 0, { shouldValidate: true });
    setValue('due', sell > 0 ? Math.max(0, sell - currentPaid - currentDiscount) : 0, { shouldValidate: true });
    toast.info('Calculations synchronized with current inputs');
  };

  const formatTk = (amount: number) => {
    return Number(amount || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const onSubmit = (data: TenderSaleCreateInput) => {
    setServerError(null);

    let utcDateIso: string | null = null;
    if (data.date) {
      const localDate = new Date(`${data.date}T00:00:00`);
      utcDateIso = isNaN(localDate.getTime()) ? null : localDate.toISOString();
    }

    const payload = {
      ...data,
      date: utcDateIso,
      organization: (data.organization || '').trim(),
      workName: (data.workName || '').trim(),
      tenderId: (data.tenderId || '').trim(),
      license: (data.license || '').trim(),
      paymentBy: (data.paymentBy || '').trim(),
      tenderWinner: (data.tenderWinner || '').trim(),
      workValue: Number(data.workValue) || 0,
      soldClient: (data.soldClient || '').trim(),
      soldClientPhone: (data.soldClientPhone || '').trim(),
      remarks: (data.remarks || '').trim(),
      documentFee: Number(data.documentFee) || 0,
      ts: Number(data.ts) || 0,
      margin: Number(data.margin) || 0,
      poCommission: Number(data.poCommission) || 0,
      cs: Number(data.cs) || 0,
      pg: Number(data.pg) || 0,
      sell: Number(data.sell) || 0,
      totalInvest: Number(data.totalInvest) || 0,
      commission: Number(data.commission) || 0,
      // Retain existing ledger values
      paid: Number(saleToEdit?.paid ?? 0),
      totalDiscount: Number(saleToEdit?.totalDiscount ?? 0),
      due: Math.max(0, (Number(data.sell) || 0) - Number(saleToEdit?.paid ?? 0) - Number(saleToEdit?.totalDiscount ?? 0)),
    };

    startTransition(async () => {
      let res;
      if (isEdit && saleToEdit) {
        res = await updateTenderSaleAction({ ...payload, id: saleToEdit.id });
      } else {
        res = await createTenderSaleAction(payload);
      }

      if (res.success) {
        toast.success(res.message);
        onSuccess?.();
        onClose();
      } else {
        setServerError(res.message);
      }
    });
  };

  const onInvalid = (fieldErrors: any) => {
    console.warn('[TenderSaleForm] Validation Errors:', fieldErrors);
    const firstKey = Object.keys(fieldErrors)[0];
    if (firstKey) {
      toast.error(`Please check ${firstKey}: ${fieldErrors[firstKey]?.message || 'Invalid input'}`);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="saas-modal-form">
      {/* Error banner */}
      {serverError && (
        <div className="saas-alert saas-alert-danger">
          <span>{serverError}</span>
        </div>
      )}

      {/* 1. TENDER & PROCUREMENT IDENTITY */}
      <div className="saas-card-section">
        <div className="saas-card-header">
          <div className="saas-card-header-title">
            <span className="saas-icon-badge">
              <FileText size={16} />
            </span>
            <div>
              <h4 className="saas-title-text">Tender Information</h4>
              <p className="saas-subtitle-text">Tender specification, license &amp; department details</p>
            </div>
          </div>
        </div>

        <div className="saas-grid saas-grid-cols-3">
          <div>
            <label className="saas-label">
              Date <span className="saas-required">*</span>
            </label>
            <Input type="date" {...register('date')} />
          </div>

          <div>
            <label className="saas-label">
              Tender ID <span className="saas-required">*</span>
            </label>
            <Input placeholder="e.g. 1262034" {...register('tenderId')} />
            {errors.tenderId && (
              <span className="saas-field-error">{errors.tenderId.message}</span>
            )}
          </div>

          <div>
            <label className="saas-label">
              Organization <span className="saas-required">*</span>
            </label>
            <Input placeholder="e.g. LGED, Tangail" {...register('organization')} />
            {errors.organization && (
              <span className="saas-field-error">{errors.organization.message}</span>
            )}
          </div>

          <div>
            <label className="saas-label">Work Name</label>
            <Input placeholder="e.g. Construction of RCC Road..." {...register('workName')} />
          </div>

          <div>
            <label className="saas-label">
              License <span className="saas-required">*</span>
            </label>
            <Input placeholder="e.g. M/S RAHMAN TRADERS" {...register('license')} />
            {errors.license && (
              <span className="saas-field-error">{errors.license.message}</span>
            )}
          </div>

          <div>
            <label className="saas-label">Payment By</label>
            <Input placeholder="e.g. Cash / Bank" {...register('paymentBy')} />
          </div>

          <div>
            <label className="saas-label">Tender Winner</label>
            <Input placeholder="e.g. Joynal Abedin" {...register('tenderWinner')} />
          </div>

          <div>
            <label className="saas-label">Work Value (৳)</label>
            <Input
              type="number"
              min={0}
              step="any"
              placeholder="0"
              {...register('workValue', {
                setValueAs: (v) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0),
              })}
            />
            <AmountInWords value={watch('workValue')} />
          </div>

          <div>
            <label className="saas-label">TS (৳)</label>
            <Input
              type="number"
              min={0}
              placeholder="0"
              {...register('ts', {
                setValueAs: (v) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0),
              })}
            />
            <AmountInWords value={watch('ts')} />
          </div>

          <div>
            <label className="saas-label">Margin (৳)</label>
            <Input
              type="number"
              min={0}
              placeholder="0"
              {...register('margin', {
                setValueAs: (v) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0),
              })}
            />
            <AmountInWords value={watch('margin')} />
          </div>
        </div>
      </div>

      {/* 2. INVESTMENT & SALES FINANCIALS */}
      <div className="saas-card-section saas-card-highlight">
        <div className="saas-card-header">
          <div className="saas-card-header-title">
            <span className="saas-icon-badge saas-icon-badge-emerald">
              <DollarSign size={16} />
            </span>
            <div>
              <h4 className="saas-title-text">Investment &amp; Sales Pricing</h4>
              <p className="saas-subtitle-text">Manage acquisition costs, selling amount &amp; commission profit</p>
            </div>
          </div>

          <button
            type="button"
            onClick={applyAutoCalculations}
            className="saas-btn-action-soft"
            title="Recalculate formulas based on inputs"
          >
            <Sparkles size={13} /> Re-calculate Formulas
          </button>
        </div>

        {/* 4 Cost Components */}
        <div className="saas-cost-grid">
          <div>
            <label className="saas-label">Document Fee (৳)</label>
            <Input
              type="number"
              min={0}
              placeholder="0"
              {...register('documentFee', {
                setValueAs: (v) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0),
                onChange: onInvestComponentsChange,
              })}
            />
            <AmountInWords value={watch('documentFee')} />
          </div>

          <div>
            <label className="saas-label">PO Commission (৳)</label>
            <Input
              type="number"
              min={0}
              placeholder="0"
              {...register('poCommission', {
                setValueAs: (v) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0),
                onChange: onInvestComponentsChange,
              })}
            />
            <AmountInWords value={watch('poCommission')} />
          </div>

          <div>
            <label className="saas-label">CS (৳)</label>
            <Input
              type="number"
              min={0}
              placeholder="0"
              {...register('cs', {
                setValueAs: (v) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0),
                onChange: onInvestComponentsChange,
              })}
            />
            <AmountInWords value={watch('cs')} />
          </div>

          <div>
            <label className="saas-label">PG (৳)</label>
            <Input
              type="number"
              min={0}
              placeholder="0"
              {...register('pg', {
                setValueAs: (v) => (v === '' || v === null || v === undefined ? 0 : Number(v) || 0),
                onChange: onInvestComponentsChange,
              })}
            />
            <AmountInWords value={watch('pg')} />
          </div>
        </div>

        {/* Financial KPI Banner */}
        <div className="saas-kpi-banner">
          <div className="saas-kpi-block saas-kpi-invest">
            <span className="saas-kpi-label">TOTAL INVESTMENT</span>
            <span className="saas-kpi-value">৳ {formatTk(watchTotalInvest)}</span>
            <span className="saas-kpi-subtext">Doc + PO + CS + PG</span>
          </div>

          <div className="saas-kpi-input-block">
            <label className="saas-label saas-label-emphasis">
              SELLING PRICE (৳) <span className="saas-required">*</span>
            </label>
            <Input
              type="number"
              min={0}
              placeholder="0"
              className="saas-input-selling"
              {...register('sell', {
                valueAsNumber: true,
                onChange: onSellChange,
              })}
            />
            <AmountInWords value={watchSell} />
            {errors.sell && (
              <span className="saas-field-error">{errors.sell.message}</span>
            )}
          </div>

          <div className="saas-kpi-block saas-kpi-profit">
            <span className="saas-kpi-label">NET COMMISSION / PROFIT</span>
            {watchSell > 0 ? (
              <>
                <span
                  className="saas-kpi-value"
                  style={{ color: watchCommission < 0 ? '#DC2626' : '#059669' }}
                >
                  ৳ {formatTk(watchCommission)}
                </span>
                <span className="saas-kpi-subtext">Sell - Total Investment</span>
              </>
            ) : (
              <>
                <span className="saas-kpi-value" style={{ color: '#94A3B8', fontSize: '1rem' }}>
                  —
                </span>
                <span className="saas-kpi-subtext">Awaiting Sell Amount</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 3. CLIENT ALLOCATION & NOTES */}
      <div className="saas-card-section">
        <div className="saas-card-header">
          <div className="saas-card-header-title">
            <span className="saas-icon-badge">
              <UserCheck size={16} />
            </span>
            <div>
              <h4 className="saas-title-text">Client Allocation &amp; Notes</h4>
              <p className="saas-subtitle-text">Assign client receiver and add contextual transaction notes</p>
            </div>
          </div>
        </div>

        <div className="saas-grid saas-grid-cols-2">
          <div>
            <label className="saas-label">Sold Client Name</label>
            <Input placeholder="e.g. Mahfuj" {...register('soldClient')} />
            {errors.soldClient && (
              <span className="saas-field-error">{errors.soldClient.message}</span>
            )}
          </div>

          <div>
            <label className="saas-label">Client Phone Number</label>
            <Input placeholder="e.g. +880 17XX-XXXXXX" {...register('soldClientPhone')} />
          </div>
        </div>

        <div style={{ marginTop: '0.75rem' }}>
          <label className="saas-label">Remarks &amp; References</label>
          <Input placeholder="e.g. Payment agreed over bank transfer..." {...register('remarks')} />
        </div>
      </div>

      {/* Footer Actions */}
      <div className="saas-modal-footer">
        <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isPending}>
          {isEdit ? 'Save Changes' : 'Create Tender Sale'}
        </Button>
      </div>
    </form>
  );
}
