import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Clock,
  IndianRupee,
  Plus,
  RefreshCw,
  Search,
  Wallet,
} from 'lucide-react';
import { getDashboardSummary } from '../api/dashboardApi';
import { deleteInvoice, getInvoices } from '../api/invoiceApi';
import { extractErrorMessage } from '../api/axiosConfig';
import AlertBanner from '../components/AlertBanner';
import InvoiceTable from '../components/InvoiceTable';
import LoadingSpinner from '../components/LoadingSpinner';
import { formatCurrency } from '../utils/formatters';

const STATUS_TABS = [
  { key: 'ALL', label: 'All Invoices' },
  { key: 'UNPAID', label: 'Unpaid' },
  { key: 'PARTIALLY_PAID', label: 'Partially Paid' },
  { key: 'PAID', label: 'Paid' },
];

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [activeTab, setActiveTab] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [summaryData, invoiceData] = await Promise.all([
        getDashboardSummary(),
        getInvoices('ALL'),
      ]);
      setSummary(summaryData);
      setInvoices(invoiceData);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const filteredInvoices = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return invoices.filter((inv) => {
      const matchesStatus = activeTab === 'ALL' || inv.paymentStatus === activeTab;
      const matchesSearch =
        !query ||
        inv.invoiceNumber.toLowerCase().includes(query) ||
        inv.customerName.toLowerCase().includes(query) ||
        inv.customerState.toLowerCase().includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [invoices, activeTab, searchTerm]);

  const handleDelete = async (invoice) => {
    const confirmed = window.confirm(
      `Delete unpaid invoice ${invoice.invoiceNumber} for ${invoice.customerName}?`
    );
    if (!confirmed) return;

    setDeletingId(invoice.id);
    setError('');
    setSuccess('');
    try {
      await deleteInvoice(invoice.id);
      setSuccess(`Invoice ${invoice.invoiceNumber} deleted successfully.`);
      await loadData();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete invoice.'));
    } finally {
      setDeletingId(null);
    }
  };

  const tabCount = (key) => {
    if (!summary) return 0;
    if (key === 'ALL') return summary.totalInvoiceCount;
    if (key === 'UNPAID') return summary.unpaidInvoiceCount;
    if (key === 'PARTIALLY_PAID') return summary.partiallyPaidInvoiceCount;
    if (key === 'PAID') return summary.paidInvoiceCount;
    return 0;
  };

  if (loading) {
    return <LoadingSpinner label="Loading dashboard summary..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Invoice Overview</h2>
          <p className="mt-1 text-sm text-slate-500">
            Track GST invoices, outstanding balances, and payment collections in real time.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-xs transition hover:bg-slate-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <Link
            to="/invoices/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Invoice
          </Link>
        </div>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Amount Due
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <IndianRupee className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(summary?.totalOutstandingAmount ?? 0)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {(summary?.unpaidInvoiceCount ?? 0) + (summary?.partiallyPaidInvoiceCount ?? 0)} open
            invoice(s)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Total Collected
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Wallet className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(summary?.totalCollectedAmount ?? 0)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Out of {formatCurrency(summary?.totalBilledAmount ?? 0)} billed
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Unpaid / Partial
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
            {summary?.unpaidInvoiceCount ?? 0}{' '}
            <span className="text-base font-medium text-slate-400">/</span>{' '}
            {summary?.partiallyPaidInvoiceCount ?? 0}
          </div>
          <p className="mt-1 text-xs text-slate-500">Unpaid / Partially paid invoices</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Paid Invoices
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-bold text-slate-900 tabular-nums">
            {summary?.paidInvoiceCount ?? 0}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {summary?.totalInvoiceCount ?? 0} total invoice(s) created
          </p>
        </div>
      </div>

      {/* Invoice Management Card */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums ${
                      active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tabCount(tab.key)}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search invoice # or customer..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        <InvoiceTable
          invoices={filteredInvoices}
          onDelete={handleDelete}
          deletingId={deletingId}
        />
      </div>
    </div>
  );
}
