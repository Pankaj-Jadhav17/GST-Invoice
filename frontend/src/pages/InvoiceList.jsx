import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { deleteInvoice, getInvoices } from '../api/invoiceApi';
import { extractErrorMessage } from '../api/axiosConfig';
import AlertBanner from '../components/AlertBanner';
import InvoiceTable from '../components/InvoiceTable';
import LoadingSpinner from '../components/LoadingSpinner';

const FILTERS = [
  { key: 'ALL', label: 'All' },
  { key: 'UNPAID', label: 'Unpaid' },
  { key: 'PARTIALLY_PAID', label: 'Partially Paid' },
  { key: 'PAID', label: 'Paid' },
];

export default function InvoiceList() {
  const [invoices, setInvoices] = useState([]);
  const [filter, setFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchInvoices = useCallback(async (status) => {
    setLoading(true);
    setError('');
    try {
      const data = await getInvoices(status);
      setInvoices(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load invoices.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices(filter);
  }, [filter, fetchInvoices]);

  const filtered = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return invoices;
    return invoices.filter(
      (inv) =>
        inv.invoiceNumber.toLowerCase().includes(query) ||
        inv.customerName.toLowerCase().includes(query) ||
        inv.customerState.toLowerCase().includes(query)
    );
  }, [invoices, searchTerm]);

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
      await fetchInvoices(filter);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete invoice.'));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">All Invoices</h2>
          <p className="mt-1 text-sm text-slate-500">
            Browse, filter, print, and record payments for all GST invoices.
          </p>
        </div>
        <Link
          to="/invoices/new"
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Invoice
        </Link>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-col gap-4 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  filter === tab.key
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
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

        {loading ? (
          <LoadingSpinner label="Loading invoices..." />
        ) : (
          <InvoiceTable invoices={filtered} onDelete={handleDelete} deletingId={deletingId} />
        )}
      </div>
    </div>
  );
}
