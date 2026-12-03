'use client';

import React, { useState, useTransition, useMemo } from 'react';
import { Button, Modal, Input, Select, Combobox } from '@egp/ui';
import { AlertCircle, ShieldAlert } from 'lucide-react';
import type { TenderSaleDto } from '@egp/api-client';
import {
  collectTenderSaleCashAction,
  fetchCollectibleTenderSalesAction,
} from '@/app/actions/tenderSaleActions';
import { AmountInWords } from '@/components/common/AmountInWords';
import { toast } from 'sonner';

interface CollectTenderSaleCashModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function CollectTenderSaleCashModal({
  isOpen,
  onClose,
  onSuccess,
}: CollectTenderSaleCashModalProps) {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);
  const [salesCache, setSalesCache] = useState<Record<number, TenderSaleDto>>({});
  const [selectedSaleId, setSelectedSaleId] = useState<number | ''>('');

  const todayStr = new Date().toISOString().split('T')[0];

  const [amount, setAmount] = useState<number | ''>('');
  const [discountAmount, setDiscountAmount] = useState<number | ''>(0);
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [collectionDate, setCollectionDate] = useState(todayStr);
  const [remarks, setRemarks] = useState('');

  const [trxId, setTrxId] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [bankName, setBankName] = useState('');
  const [branchName, setBranchName] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [chequeNo, setChequeNo] = useState('');
  const [chequeDate, setChequeDate] = useState('');
  const [referenceNo, setReferenceNo] = useState('');

  const selectedSale = useMemo(() => {
    if (!selectedSaleId) return null;
    return salesCache[Number(selectedSaleId)] ?? null;
  }, [salesCache, selectedSaleId]);

  const currentDue = selectedSale ? selectedSale.due : 0;
  const numAmount = typeof amount === 'number' ? amount : 0;
  const numDiscount = typeof discountAmount === 'number' ? discountAmount : 0;
  const totalRelief = numAmount + numDiscount;
  const discountExceedsDue = selectedSale ? numDiscount > currentDue : false;
  const exceedsDue = selectedSale ? totalRelief > currentDue : false;
  const remainingDue = selectedSale ? Math.max(0, currentDue - totalRelief) : 0;

  const loadOptions = async (search?: string) => {
    const list = await fetchCollectibleTenderSalesAction(search, 20);
    setSalesCache((prev) => {
      const next = { ...prev };
      for (const item of list) next[item.id] = item;
      return next;
    });
    return list.map((s) => ({
      value: s.id,
      label: s.soldClient || s.organization || `Sale #${s.id}`,
      subLabel: `${s.tenderId ? `Tender: ${s.tenderId}` : 'No Tender ID'}${s.organization ? ` | ${s.organization}` : ''}`,
      badge: `Due: ৳${s.due.toLocaleString()}`,
    }));
  };

  const handlePaymentMethodChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setPaymentMethod(e.target.value);
    setTrxId('');
    setSenderPhone('');
    setBankName('');
    setBranchName('');
    setBankAccountNo('');
    setChequeNo('');
    setChequeDate('');
    setReferenceNo('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    if (!selectedSaleId || !selectedSale) {
      setServerError('Please select a tender sale.');
      return;
    }

    if (currentDue <= 0) {
      setServerError('This tender sale has no outstanding due.');
      return;
    }

    if (numAmount + numDiscount <= 0) {
      setServerError('Please enter a collection amount or discount greater than zero.');
      return;
    }

    if (discountExceedsDue || exceedsDue) {
      setServerError(`Total collection and discount (৳${totalRelief.toLocaleString()}) cannot exceed current due (৳${currentDue.toLocaleString()}).`);
      return;
    }

    startTransition(async () => {
      const res = await collectTenderSaleCashAction({
        tenderSaleId: Number(selectedSaleId),
        amountCollected: numAmount,
        discountAmount: numDiscount,
        paymentMethod,
        collectionDateUtc: collectionDate ? new Date(collectionDate).toISOString() : undefined,
        trxId: trxId || undefined,
        senderPhone: senderPhone || undefined,
        bankName: bankName || undefined,
        branchName: branchName || undefined,
        bankAccountNo: bankAccountNo || undefined,
        chequeNo: chequeNo || undefined,
        chequeDate: chequeDate || undefined,
        referenceNo: referenceNo || undefined,
        remarks: remarks || undefined,
      });

      if (res.success) {
        toast.success(res.message || 'Tender sale cash collected successfully.');
        onSuccess?.();
        onClose();
      } else {
        setServerError(res.message || 'Failed to record collection.');
        toast.error(res.message || 'Failed to record collection.');
      }
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      closeOnBackdropClick={false}
      maxWidth="580px"
      title="Receive Tender Sale Collection"
      subtitle="Collect due payment against a sold tender with money receipt generation."
    >
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        {serverError && (
          <div
            style={{
              padding: '0.75rem',
              backgroundColor: '#FFF1F2',
              border: '1px solid #FECDD3',
              borderRadius: '8px',
              color: '#BE123C',
              fontSize: '0.85rem',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
            }}
          >
            <AlertCircle size={16} />
            <span>{serverError}</span>
          </div>
        )}

        <div>
          <Combobox
            label="Select Tender Sale *"
            placeholder="-- Select Sold Tender --"
            searchPlaceholder="Search by client, tender ID, or organization..."
            value={selectedSaleId || null}
            onChange={(val) => {
              setSelectedSaleId(val ? Number(val) : '');
              setServerError(null);
            }}
            onOpenFetch={() => loadOptions()}
            onSearchFetch={(q) => loadOptions(q)}
          />
        </div>

        {selectedSale && (
          <div
            style={{
              padding: '0.75rem 1rem',
              backgroundColor: '#FFF1F2',
              border: '1px solid #FECDD3',
              borderRadius: '8px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.75rem',
              flexWrap: 'wrap',
            }}
          >
            <div>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B', display: 'block' }}>
                Outstanding Due ({selectedSale.soldClient})
              </span>
              <span style={{ fontSize: '1.25rem', fontWeight: 800, color: '#BE123C' }}>
                ৳ {currentDue.toLocaleString()}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setAmount(Math.max(0, currentDue - numDiscount));
                setServerError(null);
              }}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid #E11D48',
                backgroundColor: '#FFFFFF',
                color: '#BE123C',
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Pay Full Due
            </button>
          </div>
        )}

        <div className="modal-form-grid-even" style={{ alignItems: 'start' }}>
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.35rem', marginBottom: '0.25rem', minHeight: '1.25rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>
                Collection Amount (৳) *
              </label>
              {selectedSale && currentDue > 0 && (
                <span style={{ fontSize: '0.7rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                  Max: ৳{currentDue.toLocaleString()}
                </span>
              )}
            </div>
            <input
              type="number"
              min="0"
              max={currentDue}
              step="any"
              placeholder="0.00"
              value={amount}
              disabled={!selectedSale || currentDue <= 0}
              onChange={(e) => setAmount(e.target.value === '' ? '' : Number(e.target.value))}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                borderRadius: '6px',
                border: exceedsDue ? '1.5px solid #E11D48' : '1px solid #CBD5E1',
                fontSize: '0.875rem',
                color: '#0F172A',
                fontWeight: 600,
                outline: 'none',
                backgroundColor: !selectedSale || currentDue <= 0 ? '#F1F5F9' : '#FFFFFF',
                boxSizing: 'border-box',
              }}
            />
            <AmountInWords value={amount} />
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', marginBottom: '0.25rem', minHeight: '1.25rem' }}>
              <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>
                Discount (৳)
              </label>
            </div>
            <input
              type="number"
              min="0"
              max={currentDue}
              step="any"
              placeholder="0.00"
              value={discountAmount}
              disabled={!selectedSale || currentDue <= 0}
              onChange={(e) => setDiscountAmount(e.target.value === '' ? '' : Number(e.target.value))}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                borderRadius: '6px',
                border: discountExceedsDue || exceedsDue ? '1.5px solid #E11D48' : '1px solid #CBD5E1',
                fontSize: '0.875rem',
                color: '#0F172A',
                fontWeight: 600,
                outline: 'none',
                backgroundColor: !selectedSale || currentDue <= 0 ? '#F1F5F9' : '#FFFFFF',
                boxSizing: 'border-box',
              }}
            />
            <AmountInWords value={discountAmount} />
          </div>
        </div>

        {exceedsDue && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', color: '#E11D48', fontWeight: 600 }}>
            <ShieldAlert size={15} />
            <span>Total amount &amp; discount cannot exceed ৳{currentDue.toLocaleString()}!</span>
          </div>
        )}

        {selectedSale && totalRelief > 0 && !exceedsDue && (
          <div style={{ padding: '0.6rem 0.875rem', backgroundColor: '#F8FAFC', borderRadius: '6px', border: '1px solid #E2E8F0', fontSize: '0.8125rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ color: '#475569' }}>Remaining Due after collection:</span>
            <strong style={{ color: remainingDue === 0 ? '#059669' : '#0F172A' }}>
              ৳ {remainingDue.toLocaleString()} {remainingDue === 0 ? '(Fully Cleared)' : ''}
            </strong>
          </div>
        )}

        <div>
          <Select
            label="Payment Method *"
            value={paymentMethod}
            onChange={handlePaymentMethodChange}
            options={[
              { value: 'Cash', label: 'Cash' },
              { value: 'bKash', label: 'bKash' },
              { value: 'Nagad', label: 'Nagad' },
              { value: 'Rocket', label: 'Rocket' },
              { value: 'Bank Transfer', label: 'Bank Transfer / Deposit' },
              { value: 'Cheque', label: 'Cheque' },
              { value: 'Others', label: 'Others' },
            ]}
          />
        </div>

        {(paymentMethod === 'bKash' || paymentMethod === 'Nagad' || paymentMethod === 'Rocket') && (
          <div className="modal-form-grid-even" style={{ padding: '0.75rem', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
            <Input
              label="Sender Mobile No."
              placeholder="e.g. 017xxxxxxxx"
              value={senderPhone}
              onChange={(e) => setSenderPhone(e.target.value)}
            />
            <Input
              label="Transaction ID (TrxID) *"
              placeholder="e.g. 9G65DF12KL"
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              required
            />
          </div>
        )}

        {paymentMethod === 'Bank Transfer' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', padding: '0.75rem', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
            <div className="modal-form-grid-even">
              <Input label="Bank Name *" placeholder="e.g. Islami Bank" value={bankName} onChange={(e) => setBankName(e.target.value)} required />
              <Input label="Branch Name" placeholder="e.g. Motijheel" value={branchName} onChange={(e) => setBranchName(e.target.value)} />
            </div>
            <div className="modal-form-grid-even">
              <Input label="Deposit Account No." placeholder="Account number" value={bankAccountNo} onChange={(e) => setBankAccountNo(e.target.value)} />
              <Input label="Reference / Slip No." placeholder="Optional slip #" value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} />
            </div>
          </div>
        )}

        {paymentMethod === 'Cheque' && (
          <div className="modal-form-grid-even" style={{ padding: '0.75rem', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
            <Input label="Cheque No. *" placeholder="Cheque number" value={chequeNo} onChange={(e) => setChequeNo(e.target.value)} required />
            <Input label="Cheque Date" type="date" value={chequeDate} onChange={(e) => setChequeDate(e.target.value)} />
            <Input label="Issuing Bank Name *" placeholder="e.g. DBBL" value={bankName} onChange={(e) => setBankName(e.target.value)} required />
          </div>
        )}

        {paymentMethod === 'Others' && (
          <div style={{ padding: '0.75rem', backgroundColor: '#F8FAFC', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
            <Input label="Payment Reference / Details *" placeholder="Describe method or reference..." value={referenceNo} onChange={(e) => setReferenceNo(e.target.value)} required />
          </div>
        )}

        <div>
          <label style={{ fontSize: '0.8125rem', fontWeight: 600, color: '#334155', display: 'block', marginBottom: '0.25rem' }}>
            Collection Date *
          </label>
          <input
            type="date"
            value={collectionDate}
            onChange={(e) => setCollectionDate(e.target.value)}
            style={{
              width: '100%',
              padding: '0.5rem 0.75rem',
              borderRadius: '6px',
              border: '1px solid #CBD5E1',
              fontSize: '0.875rem',
              color: '#0F172A',
              boxSizing: 'border-box',
            }}
          />
        </div>

        <Input
          label="Remarks"
          placeholder="Optional notes or settlement details..."
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
        />

        <div className="modal-form-actions">
          <Button variant="secondary" onClick={onClose} disabled={isPending} type="button">
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            disabled={isPending || !selectedSale || exceedsDue || discountExceedsDue || numAmount + numDiscount <= 0 || currentDue <= 0}
          >
            {isPending ? 'Recording Collection...' : 'Confirm Collection'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
