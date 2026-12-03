'use client';

import React, { useState, useTransition } from 'react';
import {
  Landmark,
  Smartphone,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { Button, Input, Modal, Select, Badge, DataTable, type Column } from '@egp/ui';
import type { PaymentAccountDto } from '@egp/api-client';
import {
  fetchPaymentAccountsAction,
  createPaymentAccountAction,
  updatePaymentAccountAction,
  deletePaymentAccountAction,
} from '@/app/actions/paymentAccountActions';
import { toast } from 'sonner';

const MFS_PROVIDERS = ['bKash', 'Nagad', 'Rocket', 'Upay'];
const MFS_CATEGORIES = ['Merchant', 'Personal', 'Agent'];
const BANK_CATEGORIES = ['Current Account', 'Savings Account', 'SND Account'];

interface PaymentAccountsClientViewProps {
  initialAccounts: PaymentAccountDto[];
}

export function PaymentAccountsClientView({ initialAccounts }: PaymentAccountsClientViewProps) {
  const [accounts, setAccounts] = useState<PaymentAccountDto[]>(initialAccounts);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<PaymentAccountDto | null>(null);
  const [isPending, startTransition] = useTransition();

  // Form state
  const [accountType, setAccountType] = useState<'Bank' | 'MFS'>('Bank');
  const [providerName, setProviderName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [branchName, setBranchName] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');
  const [accountCategory, setAccountCategory] = useState('Current Account');
  const [displayOrder, setDisplayOrder] = useState<number>(0);
  const [isActive, setIsActive] = useState<boolean>(true);

  const refreshAccounts = async () => {
    const fresh = await fetchPaymentAccountsAction();
    setAccounts(fresh);
  };

  const openCreateModal = () => {
    setEditingAccount(null);
    setAccountType('Bank');
    setProviderName('');
    setAccountName('e-GP Tender BD');
    setAccountNumber('');
    setBranchName('');
    setRoutingNumber('');
    setAccountCategory('Current Account');
    setDisplayOrder(0);
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (acc: PaymentAccountDto) => {
    setEditingAccount(acc);
    setAccountType(acc.accountType);
    setProviderName(acc.providerName);
    setAccountName(acc.accountName || '');
    setAccountNumber(acc.accountNumber);
    setBranchName(acc.branchName || '');
    setRoutingNumber(acc.routingNumber || '');
    setAccountCategory(
      acc.accountCategory || (acc.accountType === 'MFS' ? 'Merchant' : 'Current Account')
    );
    setDisplayOrder(acc.displayOrder || 0);
    setIsActive(acc.isActive);
    setIsModalOpen(true);
  };

  const handleAccountTypeChange = (nextType: 'Bank' | 'MFS') => {
    setAccountType(nextType);
    if (nextType === 'MFS') {
      if (!MFS_PROVIDERS.includes(providerName)) {
        setProviderName('bKash');
      }
      if (!MFS_CATEGORIES.includes(accountCategory)) {
        setAccountCategory('Merchant');
      }
      setBranchName('');
      setRoutingNumber('');
    } else {
      if (MFS_PROVIDERS.includes(providerName)) {
        setProviderName('');
      }
      if (!BANK_CATEGORIES.includes(accountCategory)) {
        setAccountCategory('Current Account');
      }
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      ...(editingAccount ? { id: editingAccount.id } : {}),
      accountType,
      providerName: providerName.trim(),
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      branchName: accountType === 'Bank' ? branchName.trim() : null,
      routingNumber: accountType === 'Bank' ? routingNumber.trim() : null,
      accountCategory: accountCategory.trim(),
      displayOrder: Number(displayOrder) || 0,
      isActive,
    };

    startTransition(async () => {
      const res = editingAccount
        ? await updatePaymentAccountAction(payload)
        : await createPaymentAccountAction(payload);

      if (res.success) {
        toast.success(res.message);
        setIsModalOpen(false);
        await refreshAccounts();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleToggleActive = (acc: PaymentAccountDto) => {
    startTransition(async () => {
      const res = await updatePaymentAccountAction({
        ...acc,
        isActive: !acc.isActive,
      });
      if (res.success) {
        toast.success(`${acc.providerName} is now ${!acc.isActive ? 'Active' : 'Inactive'}`);
        await refreshAccounts();
      } else {
        toast.error(res.message);
      }
    });
  };

  const handleDelete = (acc: PaymentAccountDto) => {
    if (!window.confirm(`Delete ${acc.providerName} (${acc.accountNumber})?`)) return;
    startTransition(async () => {
      const res = await deletePaymentAccountAction(acc.id);
      if (res.success) {
        toast.success(res.message);
        await refreshAccounts();
      } else {
        toast.error(res.message);
      }
    });
  };

  const columns: Column<PaymentAccountDto>[] = [
    {
      header: 'Type',
      accessorKey: 'accountType',
      width: '100px',
      cell: (acc) =>
        acc.accountType === 'Bank' ? (
          <Badge variant="blue">
            <Landmark size={12} style={{ marginRight: '4px' }} /> Bank
          </Badge>
        ) : (
          <Badge variant="emerald">
            <Smartphone size={12} style={{ marginRight: '4px' }} /> MFS
          </Badge>
        ),
    },
    {
      header: 'Provider / Bank',
      accessorKey: 'providerName',
      cell: (acc) => (
        <div>
          <div style={{ fontWeight: 700, color: '#0F172A' }}>{acc.providerName}</div>
          {acc.accountCategory && (
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{acc.accountCategory}</div>
          )}
        </div>
      ),
    },
    {
      header: 'Account / Wallet Number',
      accessorKey: 'accountNumber',
      cell: (acc) => (
        <div>
          <div style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.9rem', color: '#065F46' }}>
            {acc.accountNumber}
          </div>
          {acc.accountName && (
            <div style={{ fontSize: '0.75rem', color: '#64748B' }}>{acc.accountName}</div>
          )}
        </div>
      ),
    },
    {
      header: 'Branch & Routing',
      accessorKey: 'branchName',
      cell: (acc) =>
        acc.accountType === 'Bank' ? (
          <div style={{ fontSize: '0.8rem', color: '#334155' }}>
            <div>{acc.branchName || '—'}</div>
            {acc.routingNumber && (
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Routing: {acc.routingNumber}</div>
            )}
          </div>
        ) : (
          <span style={{ color: '#94A3B8', fontSize: '0.8rem' }}>N/A (MFS)</span>
        ),
    },
    {
      header: 'Order',
      accessorKey: 'displayOrder',
      width: '75px',
      align: 'center',
      cell: (acc) => <span style={{ fontWeight: 600, color: '#475569' }}>{acc.displayOrder}</span>,
    },
    {
      header: 'Status',
      accessorKey: 'isActive',
      width: '110px',
      cell: (acc) => (
        <button
          type="button"
          onClick={() => handleToggleActive(acc)}
          disabled={isPending}
          aria-pressed={acc.isActive}
          style={{
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: '4px 6px',
            minHeight: '30px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            fontWeight: 600,
            fontSize: '0.8rem',
            color: acc.isActive ? '#059669' : '#64748B',
          }}
          title="Click to toggle Active / Inactive on Invoices"
        >
          {acc.isActive ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
          {acc.isActive ? 'Active' : 'Hidden'}
        </button>
      ),
    },
    {
      header: 'Actions',
      accessorKey: 'id',
      width: '110px',
      align: 'right',
      cell: (acc) => (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '6px' }}>
          <Button variant="secondary" size="sm" onClick={() => openEditModal(acc)} title="Edit">
            <Pencil size={13} />
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => handleDelete(acc)}
            disabled={isPending}
            title="Delete"
          >
            <Trash2 size={13} />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ fontSize: '0.85rem', color: '#475569' }}>
          Active accounts: <strong>{accounts.filter((a) => a.isActive).length}</strong> of {accounts.length} (automatically printed on all Invoices)
        </div>
        <Button variant="primary" onClick={openCreateModal}>
          <Plus size={16} style={{ marginRight: '6px' }} />
          Add Bank / MFS Account
        </Button>
      </div>

      <div
        style={{
          background: '#FFFFFF',
          borderRadius: '10px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 1px 2px rgba(0,0,0,0.03)',
          overflow: 'hidden',
        }}
      >
        {accounts.length === 0 ? (
          <div style={{ padding: '3rem 1.5rem', textAlign: 'center', color: '#64748B', fontSize: '0.9rem' }}>
            No Bank or MFS accounts added yet. Click &quot;+ Add Bank / MFS Account&quot; to get started.
          </div>
        ) : (
          <DataTable data={accounts} columns={columns} />
        )}
      </div>

      {/* Add / Edit Modal with Dynamic Fields based on AccountType */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingAccount ? 'Edit Payment Account' : 'Add Bank / MFS Account'}
        subtitle="Active accounts are automatically embedded on generated official Invoice PDFs."
        maxWidth="600px"
      >
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {/* Account Type Dropdown */}
          <div className="modal-form-grid-even">
            <Select
              label="Account Type *"
              value={accountType}
              onChange={(e) => handleAccountTypeChange(e.target.value as 'Bank' | 'MFS')}
              options={[
                { value: 'Bank', label: 'Bank Account' },
                { value: 'MFS', label: 'MFS (bKash / Nagad / Rocket)' },
              ]}
            />

            {accountType === 'MFS' ? (
              <Select
                label="MFS Provider *"
                value={providerName || 'bKash'}
                onChange={(e) => setProviderName(e.target.value)}
                options={MFS_PROVIDERS.map((p) => ({ value: p, label: p }))}
              />
            ) : (
              <Input
                label="Bank Name *"
                placeholder="e.g. Islami Bank Bangladesh PLC"
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                required
              />
            )}
          </div>

          {/* Account Number & Category */}
          <div className="modal-form-grid-even">
            <Input
              label={accountType === 'MFS' ? 'MFS Wallet Number *' : 'Bank Account Number *'}
              placeholder={accountType === 'MFS' ? 'e.g. 01886970197' : 'e.g. 2050123456789'}
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              required
            />

            <Select
              label="Account Category"
              value={accountCategory}
              onChange={(e) => setAccountCategory(e.target.value)}
              options={(accountType === 'MFS' ? MFS_CATEGORIES : BANK_CATEGORIES).map((c) => ({
                value: c,
                label: c,
              }))}
            />
          </div>

          {/* Account Name */}
          <Input
            label={accountType === 'MFS' ? 'Account Holder / Business Name (Optional)' : 'Account Title / Name'}
            placeholder="e.g. e-GP Tender BD"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
          />

          {/* Bank-only fields (Hidden when MFS is selected) */}
          {accountType === 'Bank' && (
            <div className="modal-form-grid-even">
              <Input
                label="Branch Name"
                placeholder="e.g. Baridhara Branch"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
              />
              <Input
                label="Routing Number (Optional)"
                placeholder="e.g. 125260458"
                value={routingNumber}
                onChange={(e) => setRoutingNumber(e.target.value)}
              />
            </div>
          )}

          {/* Display Order & Active Toggle */}
          <div className="modal-form-grid-even" style={{ alignItems: 'center' }}>
            <Input
              label="Display Order"
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value) || 0)}
            />

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                marginTop: '1.25rem',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
                color: '#1E293B',
              }}
            >
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                style={{ width: '16px', height: '16px', accentColor: '#059669' }}
              />
              Show on Official Invoices (Active)
            </label>
          </div>

          <div className="modal-form-actions">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isPending}>
              {editingAccount ? 'Save Changes' : 'Add Account'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
