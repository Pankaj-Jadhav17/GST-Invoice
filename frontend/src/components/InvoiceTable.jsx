import React from 'react';
import { Link } from 'react-router-dom';
import { Eye, FileText, Plus, Trash2 } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatCurrency, formatDate } from '../utils/formatters';

export default function InvoiceTable({ invoices, onDelete, deletingId }) {
  if (!invoices || invoices.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
          <FileText className="h-6 w-6" />
        </div>
        <h3 className="mt-4 text-base font-semibold text-slate-900">No invoices found</h3>
        <p className="mt-1 max-w-sm text-sm text-slate-500">
          Create your first GST invoice or adjust the selected status filter.
        </p>
        <Link
          to="/invoices/new"
          className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Invoice
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50/80">
          <tr>
            <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Invoice #
            </th>
            <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Customer
            </th>
            <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Invoice Date
            </th>
            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
              Invoice Total
            </th>
            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
              Balance Due
            </th>
            <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              Status
            </th>
            <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">
              Actions
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {invoices.map((invoice) => {
            const canDelete = invoice.paymentStatus === 'UNPAID' && Number(invoice.totalPaid) === 0;
            return (
              <tr key={invoice.id} className="transition hover:bg-slate-50/70">
                <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-indigo-700">
                  <Link to={`/invoices/${invoice.id}`} className="hover:underline">
                    {invoice.invoiceNumber}
                  </Link>
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-medium text-slate-900">{invoice.customerName}</div>
                  <div className="text-xs text-slate-500">{invoice.customerState}</div>
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-slate-600">
                  {formatDate(invoice.invoiceDate)}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium text-slate-900 tabular-nums">
                  {formatCurrency(invoice.grandTotal)}
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right font-semibold tabular-nums">
                  <span
                    className={
                      Number(invoice.balance) > 0 ? 'text-slate-900' : 'text-emerald-600'
                    }
                  >
                    {formatCurrency(invoice.balance)}
                  </span>
                </td>
                <td className="whitespace-nowrap px-5 py-3.5">
                  <StatusBadge status={invoice.paymentStatus} />
                </td>
                <td className="whitespace-nowrap px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-2">
                    <Link
                      to={`/invoices/${invoice.id}`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </Link>
                    {onDelete && canDelete && (
                      <button
                        type="button"
                        onClick={() => onDelete(invoice)}
                        disabled={deletingId === invoice.id}
                        className="inline-flex items-center rounded-md border border-slate-200 p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        title="Delete unpaid invoice"
                        aria-label={`Delete invoice ${invoice.invoiceNumber}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
