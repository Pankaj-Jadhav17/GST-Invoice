import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Info, Plus, ReceiptIndianRupee, Trash2 } from 'lucide-react';
import { getClients } from '../api/clientApi';
import { createInvoice, getNextInvoiceNumber } from '../api/invoiceApi';
import { extractErrorMessage } from '../api/axiosConfig';
import AlertBanner from '../components/AlertBanner';
import { GST_RATES, INDIAN_STATES, SHOP_STATE } from '../utils/constants';
import { formatCurrency, todayIsoDate } from '../utils/formatters';
import { calculateInvoicePreview } from '../utils/gstCalculator';

const EMPTY_ITEM = () => ({
  description: '',
  quantity: '1',
  unitPrice: '',
  gstRate: 18,
});

export default function CreateInvoice() {
  const navigate = useNavigate();

  const [clients, setClients] = useState([]);
  const [selectedClientId, setSelectedClientId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerState, setCustomerState] = useState('Maharashtra');
  const [invoiceDate, setInvoiceDate] = useState(todayIsoDate());
  const [invoiceNumberPreview, setInvoiceNumberPreview] = useState('Generating...');
  const [items, setItems] = useState([EMPTY_ITEM()]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    getClients()
      .then((data) => setClients(data))
      .catch(() => {
        // Non-blocking: user can still type a new customer name manually
      });
  }, []);

  useEffect(() => {
    let active = true;
    getNextInvoiceNumber(invoiceDate)
      .then((num) => {
        if (active) setInvoiceNumberPreview(num);
      })
      .catch(() => {
        if (active) setInvoiceNumberPreview('Auto-generated on save');
      });
    return () => {
      active = false;
    };
  }, [invoiceDate]);

  const preview = useMemo(
    () => calculateInvoicePreview(items, customerState, SHOP_STATE),
    [items, customerState]
  );

  const handleSelectClient = (clientId) => {
    setSelectedClientId(clientId);
    if (!clientId) {
      return;
    }
    const found = clients.find((c) => String(c.id) === String(clientId));
    if (found) {
      setCustomerName(found.customerName);
      setCustomerState(found.customerState);
    }
  };

  const updateItem = (index, field, value) => {
    setItems((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addItem = () => {
    setItems((prev) => [...prev, EMPTY_ITEM()]);
  };

  const removeItem = (index) => {
    setItems((prev) => (prev.length === 1 ? prev : prev.filter((_, idx) => idx !== index)));
  };

  const validateForm = () => {
    if (!selectedClientId && !customerName.trim()) {
      return 'Customer name is required.';
    }
    if (!customerState.trim()) {
      return 'Please select a customer state.';
    }
    if (!invoiceDate) {
      return 'Invoice date is required.';
    }
    if (items.length === 0) {
      return 'Add at least one invoice item.';
    }

    for (let i = 0; i < items.length; i++) {
      const row = items[i];
      const num = i + 1;
      if (!row.description.trim()) {
        return `Item ${num}: description is required.`;
      }
      const qty = Number(row.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        return `Item ${num}: quantity must be greater than zero.`;
      }
      const price = Number(row.unitPrice);
      if (!Number.isFinite(price) || price <= 0) {
        return `Item ${num}: unit price must be greater than zero.`;
      }
      if (!GST_RATES.includes(Number(row.gstRate))) {
        return `Item ${num}: GST rate must be 0%, 5%, 18%, or 40%.`;
      }
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        clientId: selectedClientId ? Number(selectedClientId) : null,
        customerName: customerName.trim(),
        customerState: customerState.trim(),
        invoiceDate,
        items: items.map((item) => ({
          description: item.description.trim(),
          quantity: Number(item.quantity),
          unitPrice: Number(item.unitPrice),
          gstRate: Number(item.gstRate),
        })),
      };

      const created = await createInvoice(payload);
      navigate(`/invoices/${created.id}`, {
        state: { message: `Invoice ${created.invoiceNumber} created successfully.` },
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to create invoice.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Link>
          <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Create GST Invoice
          </h2>
        </div>

        <span
          className={`inline-flex items-center self-start rounded-full px-3 py-1 text-xs font-semibold ${
            preview.isIntraState
              ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200'
              : 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200'
          }`}
        >
          {preview.isIntraState
            ? 'Intra-State (Maharashtra) — CGST + SGST'
            : `Inter-State (${customerState}) — IGST`}
        </span>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      {/* Section A & B: Customer Details and Invoice Information */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Section A: Customer Details
          </h3>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {clients.length > 0 && (
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-xs font-medium text-slate-600">
                  Select Existing Client (Optional)
                </label>
                <select
                  value={selectedClientId}
                  onChange={(e) => handleSelectClient(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="">+ Enter new customer details</option>
                  {clients.map((client) => (
                    <option key={client.id} value={client.id}>
                      {client.customerName} ({client.customerState})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Customer Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  setSelectedClientId('');
                }}
                placeholder="e.g., Shree Traders"
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Customer State <span className="text-rose-500">*</span>
              </label>
              <select
                value={customerState}
                onChange={(e) => {
                  setCustomerState(e.target.value);
                  setSelectedClientId('');
                }}
                required
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                {INDIAN_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                    {state === SHOP_STATE ? ' (Home State)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Section B: Invoice Info
          </h3>

          <div className="mt-4 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Invoice Number (Auto-generated)
              </label>
              <input
                type="text"
                value={invoiceNumberPreview}
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-indigo-700"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Invoice Date <span className="text-rose-500">*</span>
              </label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section C: Invoice Items */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Section C: Invoice Items
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              GST is calculated item-by-item and rounded HALF_UP to 2 decimal places.
            </p>
          </div>
          <button
            type="button"
            onClick={addItem}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="min-w-[220px] px-4 py-3 text-left">Description</th>
                <th className="w-24 px-3 py-3 text-right">Qty</th>
                <th className="w-32 px-3 py-3 text-right">Unit Price (₹)</th>
                <th className="w-28 px-3 py-3 text-right">GST Rate</th>
                <th className="w-32 px-3 py-3 text-right">Taxable Value</th>
                <th className="w-28 px-3 py-3 text-right">GST Amt</th>
                <th className="w-32 px-3 py-3 text-right">Final Amount</th>
                <th className="w-14 px-3 py-3 text-center"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((item, idx) => {
                const rowCalc = preview.items[idx];
                return (
                  <tr key={idx}>
                    <td className="px-4 py-3">
                      <input
                        type="text"
                        value={item.description}
                        onChange={(e) => updateItem(idx, 'description', e.target.value)}
                        placeholder="e.g., Visiting cards"
                        required
                        className="w-full rounded-md border border-slate-200 px-2.5 py-1.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                        required
                        className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-right text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={item.unitPrice}
                        onChange={(e) => updateItem(idx, 'unitPrice', e.target.value)}
                        placeholder="0.00"
                        required
                        className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-right text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={item.gstRate}
                        onChange={(e) => updateItem(idx, 'gstRate', Number(e.target.value))}
                        className="w-full rounded-md border border-slate-200 bg-white px-2 py-1.5 text-right text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      >
                        {GST_RATES.map((rate) => (
                          <option key={rate} value={rate}>
                            {rate}%
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-medium text-slate-700 tabular-nums">
                      {formatCurrency(rowCalc.taxableValue)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right text-slate-600 tabular-nums">
                      {formatCurrency(rowCalc.gstAmount)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(rowCalc.totalAmount)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        disabled={items.length === 1}
                        className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                        title="Remove Item"
                        aria-label={`Remove item ${idx + 1}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section D: Invoice Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-xs text-indigo-800 lg:col-span-2">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <div className="leading-relaxed">
            <span className="font-semibold">Backend Verification Notice:</span> The live summary
            on this form is provided for instant feedback. When you click{' '}
            <strong>Create Invoice</strong>, the Spring Boot server independently recalculates and
            verifies all item taxes, rounding (HALF_UP), and totals before saving to MySQL.
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            Section D: Invoice Summary
          </h3>

          <dl className="mt-4 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Total Taxable Value</dt>
              <dd className="font-medium text-slate-900 tabular-nums">
                {formatCurrency(preview.taxableTotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">CGST</dt>
              <dd className="font-medium text-slate-900 tabular-nums">
                {formatCurrency(preview.cgstTotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">SGST</dt>
              <dd className="font-medium text-slate-900 tabular-nums">
                {formatCurrency(preview.sgstTotal)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">IGST</dt>
              <dd className="font-medium text-slate-900 tabular-nums">
                {formatCurrency(preview.igstTotal)}
              </dd>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <dt className="text-base font-bold text-slate-900">Grand Total</dt>
              <dd className="text-xl font-bold text-indigo-700 tabular-nums">
                {formatCurrency(preview.grandTotal)}
              </dd>
            </div>
          </dl>

          <button
            type="submit"
            disabled={submitting}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <ReceiptIndianRupee className="h-4 w-4" />
            {submitting ? 'Creating Invoice...' : 'Create Invoice'}
          </button>
        </div>
      </div>
    </form>
  );
}
