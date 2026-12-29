import React, { useEffect, useState } from 'react';
import { Building2, Calculator, ShieldCheck } from 'lucide-react';
import { getShopSettings } from '../api/dashboardApi';
import { extractErrorMessage } from '../api/axiosConfig';
import AlertBanner from '../components/AlertBanner';
import LoadingSpinner from '../components/LoadingSpinner';

export default function Settings() {
  const [shop, setShop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getShopSettings()
      .then((data) => setShop(data))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load shop settings.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading settings..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h2>
        <p className="mt-1 text-sm text-slate-500">
          Business profile and active GST calculation rules configured on the backend.
        </p>
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Building2 className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">Shop Profile</h3>
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <dt className="text-slate-500">Business Name</dt>
              <dd className="font-semibold text-slate-900">{shop?.name || '-'}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <dt className="text-slate-500">Home State</dt>
              <dd className="font-semibold text-indigo-700">{shop?.state || 'Maharashtra'}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-slate-100 pb-3">
              <dt className="text-slate-500">Address</dt>
              <dd className="text-right font-medium text-slate-900">{shop?.address || '-'}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">GSTIN</dt>
              <dd className="font-mono text-xs font-semibold text-slate-900">
                {shop?.gstin || '-'}
              </dd>
            </div>
          </dl>

          <p className="mt-5 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
            Update these values via environment variables (<code>SHOP_NAME</code>,{' '}
            <code>SHOP_STATE</code>, <code>SHOP_ADDRESS</code>, <code>SHOP_GSTIN</code>) or{' '}
            <code>application.properties</code>.
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <Calculator className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900">GST Calculation Rules</h3>
          </div>

          <ul className="mt-5 space-y-3 text-sm text-slate-700">
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Allowed GST Rates:</strong> 0%, 5%, 18%, and 40%.
              </span>
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Intra-State (Maharashtra):</strong> CGST = Taxable × (Rate / 2), SGST =
                Taxable × (Rate / 2), IGST = ₹0.00.
              </span>
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Inter-State (Other States):</strong> IGST = Taxable × Rate, CGST = SGST =
                ₹0.00.
              </span>
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Rounding:</strong> Item-wise tax calculation using Java{' '}
                <code>BigDecimal</code> with <code>RoundingMode.HALF_UP</code> to 2 decimal places
                (e.g., 67.365 → 67.37).
              </span>
            </li>
            <li className="flex gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>
                <strong>Single Source of Truth:</strong> The Spring Boot backend always
                recalculates and validates every financial value before persisting to MySQL.
              </span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
