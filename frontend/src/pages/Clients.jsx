import React, { useCallback, useEffect, useState } from 'react';
import { MapPin, Plus, Users, X } from 'lucide-react';
import { createClient, getClients } from '../api/clientApi';
import { extractErrorMessage } from '../api/axiosConfig';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';
import { INDIAN_STATES, SHOP_STATE } from '../utils/constants';
import { formatDate } from '../utils/formatters';

export default function Clients() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerState, setCustomerState] = useState('Maharashtra');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadClients = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getClients();
      setClients(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load clients.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClients();
  }, [loadClients]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!customerName.trim()) {
      setError('Customer name is required.');
      return;
    }

    setSubmitting(true);
    try {
      await createClient({
        customerName: customerName.trim(),
        customerState,
      });
      setCustomerName('');
      setCustomerState('Maharashtra');
      setShowForm(false);
      setSuccess('Client added successfully.');
      await loadClients();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to add client.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900">Clients</h2>
          <p className="mt-1 text-sm text-slate-500">
            Manage customers and their billing states for accurate GST calculation.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? 'Cancel' : 'Add Client'}
        </button>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="rounded-xl border border-indigo-200 bg-white p-5 shadow-xs"
        >
          <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
            New Client
          </h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Customer Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g., Deccan Enterprises"
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="mb-1.5 block text-xs font-medium text-slate-600">
                Customer State <span className="text-rose-500">*</span>
              </label>
              <select
                value={customerState}
                onChange={(e) => setCustomerState(e.target.value)}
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

            <div className="flex items-end">
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? 'Saving...' : 'Save Client'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <LoadingSpinner label="Loading clients..." />
        ) : clients.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
              <Users className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-semibold text-slate-900">No clients yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Add a client here or create an invoice to add one automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50/80">
                <tr>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Customer Name
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    State
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    GST Type
                  </th>
                  <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Invoices
                  </th>
                  <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Added On
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {clients.map((client) => {
                  const intra = client.customerState.trim().toLowerCase() === SHOP_STATE.toLowerCase();
                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-semibold text-slate-900">
                        {client.customerName}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {client.customerState}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            intra
                              ? 'bg-indigo-50 text-indigo-700'
                              : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {intra ? 'CGST + SGST' : 'IGST'}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right font-medium text-slate-900 tabular-nums">
                        {client.invoiceCount}
                      </td>
                      <td className="px-5 py-3.5 text-slate-500">
                        {formatDate(client.createdAt?.slice(0, 10))}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
