import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Printer,
  ReceiptIndianRupee,
  Trash2,
} from 'lucide-react';
import { getShopSettings } from '../api/dashboardApi';
import { deleteInvoice, getInvoiceById } from '../api/invoiceApi';
import { recordPayment } from '../api/paymentApi';
import { extractErrorMessage } from '../api/axiosConfig';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { PAYMENT_METHODS } from '../utils/constants';
import { formatCurrency, formatDate, formatQuantity, todayIsoDate } from '../utils/formatters';

export default function InvoiceDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [invoice, setInvoice] = useState(null);
  const [shop, setShop] = useState({
    name: 'Pankaj Business Supplies',
    state: 'Maharashtra',
    address: 'Pune, Maharashtra, India',
    gstin: '',
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(location.state?.message || '');

  // Payment form state
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(todayIsoDate());
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [submittingPayment, setSubmittingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  const loadInvoice = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [invData, shopData] = await Promise.all([
        getInvoiceById(id),
        getShopSettings().catch(() => null),
      ]);
      setInvoice(invData);
      if (shopData) setShop(shopData);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load invoice details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadInvoice();
  }, [loadInvoice]);

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    setPaymentError('');
    setSuccess('');

    const amount = Number(paymentAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError('Payment amount must be greater than zero.');
      return;
    }
    if (amount > Number(invoice.balance)) {
      setPaymentError(
        `Payment amount ${formatCurrency(amount)} exceeds the outstanding balance of ${formatCurrency(
          invoice.balance
        )}.`
      );
      return;
    }

    setSubmittingPayment(true);
    try {
      await recordPayment(invoice.id, {
        paymentAmount: amount,
        paymentDate,
        paymentMethod,
      });
      setPaymentAmount('');
      setSuccess(`Payment of ${formatCurrency(amount)} recorded successfully.`);
      await loadInvoice();
    } catch (err) {
      setPaymentError(extractErrorMessage(err, 'Failed to record payment.'));
    } finally {
      setSubmittingPayment(false);
    }
  };

  const handleDelete = async () => {
    const confirmed = window.confirm(
      `Delete unpaid invoice ${invoice.invoiceNumber}? This action cannot be undone.`
    );
    if (!confirmed) return;

    setError('');
    try {
      await deleteInvoice(invoice.id);
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete invoice.'));
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading invoice details..." />;
  }

  if (!invoice) {
    return (
      <div className="space-y-4">
        <AlertBanner type="error" message={error || 'Invoice not found.'} />
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const isPaid = invoice.paymentStatus === 'PAID' || Number(invoice.balance) <= 0;
  const canDelete = invoice.paymentStatus === 'UNPAID' && Number(invoice.totalPaid) === 0;
  const isIntraState = Number(invoice.igstTotal) === 0 && (Number(invoice.cgstTotal) > 0 || invoice.customerState.toLowerCase() === shop.state.toLowerCase());

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition hover:text-indigo-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <Printer className="h-4 w-4" />
            Print Invoice
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
            >
              <Trash2 className="h-4 w-4" />
              Delete Invoice
            </button>
          )}
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3 print:block">
        {/* Printable Tax Invoice Document */}
        <article className="print-area overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs xl:col-span-2">
          {/* Header */}
          <div className="flex flex-col gap-4 border-b border-slate-200 bg-slate-50/70 p-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex items-center gap-2 text-indigo-700">
                <ReceiptIndianRupee className="h-5 w-5" />
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  {shop.name}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{shop.address}</p>
              {shop.gstin && (
                <p className="mt-0.5 text-xs font-medium text-slate-600">GSTIN: {shop.gstin}</p>
              )}
              <p className="mt-0.5 text-xs text-slate-500">State: {shop.state}</p>
            </div>

            <div className="sm:text-right">
              <div className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
                Tax Invoice
              </div>
              <div className="mt-1 text-xl font-bold text-slate-900">
                {invoice.invoiceNumber}
              </div>
              <div className="mt-2">
                <StatusBadge status={invoice.paymentStatus} />
              </div>
            </div>
          </div>

          {/* Bill To & Meta */}
          <div className="grid grid-cols-1 gap-4 border-b border-slate-200 p-6 sm:grid-cols-2">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Bill To
              </div>
              <div className="mt-1 text-base font-semibold text-slate-900">
                {invoice.customerName}
              </div>
              <div className="mt-0.5 text-sm text-slate-600">State: {invoice.customerState}</div>
            </div>

            <div className="sm:text-right">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Invoice Details
              </div>
              <div className="mt-1 text-sm text-slate-700">
                <span className="text-slate-500">Invoice Date:</span>{' '}
                <span className="font-medium text-slate-900">
                  {formatDate(invoice.invoiceDate)}
                </span>
              </div>
              <div className="mt-0.5 text-sm text-slate-700">
                <span className="text-slate-500">Supply Type:</span>{' '}
                <span className="font-medium text-slate-900">
                  {isIntraState ? 'Intra-State (CGST + SGST)' : 'Inter-State (IGST)'}
                </span>
              </div>
            </div>
          </div>

          {/* Line Items */}
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead className="bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-4 py-3 text-left">Item Description</th>
                  <th className="px-2 py-3 text-right">Qty</th>
                  <th className="px-2 py-3 text-right">Rate</th>
                  <th className="px-2 py-3 text-right">GST</th>
                  <th className="px-3 py-3 text-right">Taxable</th>
                  <th className="px-2 py-3 text-right">CGST</th>
                  <th className="px-2 py-3 text-right">SGST</th>
                  <th className="px-2 py-3 text-right">IGST</th>
                  <th className="px-4 py-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                {invoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 text-sm font-medium text-slate-900">
                      {item.description}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums">
                      {formatQuantity(item.quantity)}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums">
                      {formatCurrency(item.unitPrice)}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums">{item.gstRate}%</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {formatCurrency(item.taxableValue)}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums">
                      {formatCurrency(item.cgstAmount)}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums">
                      {formatCurrency(item.sgstAmount)}
                    </td>
                    <td className="px-2 py-3 text-right tabular-nums">
                      {formatCurrency(item.igstAmount)}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(item.totalAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Totals Section */}
          <div className="border-t border-slate-200 bg-slate-50/50 p-6">
            <div className="ml-auto max-w-xs space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Taxable Total</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatCurrency(invoice.taxableTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">CGST</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatCurrency(invoice.cgstTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">SGST</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatCurrency(invoice.sgstTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">IGST</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatCurrency(invoice.igstTotal)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-300 pt-2.5 text-base font-bold text-slate-900">
                <span>Invoice Total</span>
                <span className="tabular-nums">{formatCurrency(invoice.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-emerald-700">
                <span>Total Amount Paid</span>
                <span className="font-semibold tabular-nums">
                  {formatCurrency(invoice.totalPaid)}
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
                <span className="text-slate-900">Outstanding Balance</span>
                <span
                  className={`tabular-nums ${
                    Number(invoice.balance) > 0 ? 'text-rose-600' : 'text-emerald-600'
                  }`}
                >
                  {formatCurrency(invoice.balance)}
                </span>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 px-6 py-4 text-center text-xs text-slate-400">
            Thank you for your business. This is a computer-generated GST tax invoice.
          </div>
        </article>

        {/* Payment Panel (hidden in print) */}
        <div className="no-print space-y-6">
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-indigo-600" />
              <h3 className="text-base font-semibold text-slate-900">Record Payment</h3>
            </div>

            {isPaid ? (
              <div className="mt-4 flex flex-col items-center rounded-lg border border-emerald-200 bg-emerald-50 p-5 text-center">
                <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                <p className="mt-2 text-sm font-semibold text-emerald-800">
                  Invoice Fully Paid
                </p>
                <p className="mt-1 text-xs text-emerald-700">
                  No outstanding balance remains on this invoice.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRecordPayment} className="mt-4 space-y-4">
                <div className="rounded-lg bg-slate-50 p-3">
                  <div className="text-xs text-slate-500">Outstanding Balance</div>
                  <div className="mt-0.5 flex items-center justify-between">
                    <span className="text-lg font-bold text-slate-900 tabular-nums">
                      {formatCurrency(invoice.balance)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPaymentAmount(String(Number(invoice.balance).toFixed(2)))}
                      className="rounded-md bg-indigo-50 px-2 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      Pay Full
                    </button>
                  </div>
                </div>

                <AlertBanner
                  type="error"
                  message={paymentError}
                  onClose={() => setPaymentError('')}
                />

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600">
                    Payment Amount (₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(e.target.value)}
                    placeholder="Enter amount"
                    required
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  >
                    {PAYMENT_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {method}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={submittingPayment}
                  className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submittingPayment ? 'Recording...' : 'Record Payment'}
                </button>
              </form>
            )}
          </section>

          {/* Payment History */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900">Payment History</h3>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">
                {invoice.payments?.length || 0}
              </span>
            </div>

            {!invoice.payments || invoice.payments.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">No payments recorded yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-100">
                {invoice.payments.map((payment) => (
                  <li key={payment.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(payment.paymentAmount)}
                      </div>
                      <div className="text-xs text-slate-500">
                        {formatDate(payment.paymentDate)}
                        {payment.paymentMethod ? ` • ${payment.paymentMethod}` : ''}
                      </div>
                    </div>
                    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      Received
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
