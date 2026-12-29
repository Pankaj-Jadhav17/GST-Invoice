import React from 'react';

const STATUS_STYLES = {
  UNPAID: {
    label: 'Unpaid',
    className: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
    dot: 'bg-rose-500',
  },
  PARTIALLY_PAID: {
    label: 'Partially Paid',
    className: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
    dot: 'bg-amber-500',
  },
  PAID: {
    label: 'Paid',
    className: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
    dot: 'bg-emerald-500',
  },
};

export default function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || {
    label: status || 'Unknown',
    className: 'bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-300',
    dot: 'bg-slate-400',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${style.className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {style.label}
    </span>
  );
}
