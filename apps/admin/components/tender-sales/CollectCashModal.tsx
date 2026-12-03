'use client';

import React, { useState, useTransition } from 'react';
import { Button, Modal, Input } from '@egp/ui';
import type { TenderSaleDto } from '@egp/api-client';
import { collectTenderSaleCashAction } from '@/app/actions/tenderSaleActions';
import { toast } from 'sonner';
import { AmountInWords } from '@/components/common/AmountInWords';

interface CollectCashModalProps {
  isOpen: boolean;
  onClose: () => void;
  sale: TenderSaleDto | null;
  onSuccess?: () => void;
}

export function CollectCashModal({
  isOpen,
  onClose,
  sale,
  onSuccess,
}: CollectCashModalProps) {
  if (!sale) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Collect Cash - Tender Sale #${sale.id}`}
      maxWidth="560px"
    >
      <CollectCashForm
        key={sale.id}
        sale={sale}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </Modal>
  );
}

interface CollectCashFormProps {
  sale: TenderSaleDto;
  onClose: () => void;
  onSuccess?: () => void;
}

function CollectCashForm({ sale, onClose, onSuccess }: CollectCashFormProps) {
  const [isPending, startTransition] = useTransition();
  const [serverError, setServerError] = useState<string | null>(null);

  const [amount, setAmount] = useState<number>(sale.due > 0 ? sale.due : 0);
  const [discount, setDiscount] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash');
  const [collectionDate, setCollectionDate] = useState<string>(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  });
  const [trxId, setTrxId] = useState('');
  const [bankName, setBankName] = useState('');
  const [remarks, setRemarks] = useState('');

  const totalDeduction = (Number(amount) || 0) + (Number(discount) || 0);
  const dueRemaining = Math.max(0, sale.due - totalDeduction);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const collAmount = Number(amount) || 0;
    const discAmount = Number(discount) || 0;

    if (collAmount <= 0 && discAmount <= 0) {
      setServerError('Please enter either a collected amount or discount amount.');
      return;
    }

    if (collAmount + discAmount > sale.due) {
      setServerError(`Total deduction (৳ ${collAmount + discAmount}) cannot exceed current due (৳ ${sale.due}).`);
      return;
    }

    let dateUtc: string | undefined;
    if (collectionDate) {
      const d = new Date(`${collectionDate}T00:00:00`);
      dateUtc = isNaN(d.getTime()) ? undefined : d.toISOString();
    }

    startTransition(async () => {
      const res = await collectTenderSaleCashAction({
        tenderSaleId: sale.id,
        amountCollected: collAmount,
        discountAmount: discAmount,
        paymentMethod: paymentMethod.trim() || 'Cash',
        collectionDateUtc: dateUtc,
        trxId: trxId.trim() || undefined,
        bankName: bankName.trim() || undefined,
        remarks: remarks.trim() || undefined,
      });

      if (res.success) {
        toast.success(res.message);
        onSuccess?.();
        onClose();
      } else {
        setServerError(res.message);
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {serverError && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '10px 14px',
          borderRadius: '8px',
          background: 'rgba(239, 68, 68, 0.1)',
          color: '#ef4444',
          fontSize: '0.85rem'
        }}>
          <span>{serverError}</span>
        </div>
      )}

      {/* Summary Box */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(3, 1fr)',
        gap: '0.75rem',
        padding: '1rem',
        background: 'var(--muted)',
        borderRadius: '8px',
        border: '1px solid var(--border)'
      }}>
        <div>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', display: 'block' }}>Total Sell</span>
          <span style={{ fontSize: '1rem', fontWeight: 600 }}>৳ {sale.sell.toLocaleString()}</span>
        </div>
        <div>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', display: 'block' }}>Already Paid</span>
          <span style={{ fontSize: '1rem', fontWeight: 600, color: '#10b981' }}>৳ {sale.paid.toLocaleString()}</span>
        </div>
        <div>
          <span style={{ fontSize: '0.75rem', color: 'var(--muted-foreground)', display: 'block' }}>Current Due</span>
          <span style={{ fontSize: '1rem', fontWeight: 700, color: '#ef4444' }}>৳ {sale.due.toLocaleString()}</span>
        </div>
      </div>

      {/* Input Group */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
            COLLECTED AMOUNT (Tk) <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <Input
            type="number"
            min={0}
            step="any"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value) || 0)}
            placeholder="0"
            required
          />
          <AmountInWords value={amount} />
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
            DISCOUNT AMOUNT (Tk)
          </label>
          <Input
            type="number"
            min={0}
            step="any"
            value={discount}
            onChange={(e) => setDiscount(Number(e.target.value) || 0)}
            placeholder="0"
          />
          <AmountInWords value={discount} />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
            PAYMENT METHOD <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            value={paymentMethod}
            onChange={(e) => setPaymentMethod(e.target.value)}
            style={{
              width: '100%',
              height: '38px',
              padding: '0 10px',
              borderRadius: '6px',
              border: '1px solid var(--border)',
              background: 'var(--background)',
              color: 'var(--foreground)',
              fontSize: '0.875rem'
            }}
          >
            <option value="Cash">Cash</option>
            <option value="bKash">bKash</option>
            <option value="Nagad">Nagad</option>
            <option value="Rocket">Rocket</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Cheque">Cheque</option>
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
            COLLECTION DATE
          </label>
          <Input
            type="date"
            value={collectionDate}
            onChange={(e) => setCollectionDate(e.target.value)}
          />
        </div>
      </div>

      {(paymentMethod === 'bKash' || paymentMethod === 'Nagad' || paymentMethod === 'Rocket' || paymentMethod === 'Bank Transfer') && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
              TrxID / Transaction Ref
            </label>
            <Input
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              placeholder="e.g. 9J3K8DF3"
            />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
              Bank / Platform Name
            </label>
            <Input
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="e.g. City Bank"
            />
          </div>
        </div>
      )}

      <div>
        <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: '6px' }}>
          REMARKS / NOTE
        </label>
        <Input
          value={remarks}
          onChange={(e) => setRemarks(e.target.value)}
          placeholder="e.g. Received via bKash personal"
        />
      </div>

      {/* Due preview */}
      <div style={{
        padding: '0.75rem 1rem',
        background: dueRemaining === 0 ? 'rgba(16, 185, 129, 0.08)' : 'rgba(239, 68, 68, 0.08)',
        borderRadius: '6px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: '0.85rem'
      }}>
        <span>Remaining Due After Collection:</span>
        <strong style={{ color: dueRemaining === 0 ? '#10b981' : '#ef4444' }}>
          ৳ {dueRemaining.toLocaleString()}
        </strong>
      </div>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
        <Button type="button" variant="secondary" onClick={onClose} disabled={isPending}>
          Cancel
        </Button>
        <Button type="submit" variant="primary" isLoading={isPending}>
          Confirm Collection
        </Button>
      </div>
    </form>
  );
}
