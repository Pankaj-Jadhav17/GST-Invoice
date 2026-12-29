import { SHOP_STATE } from './constants.js';

/**
 * Exact decimal HALF_UP rounding helper to avoid IEEE-754 float drift
 * for live frontend preview calculations (e.g., 67.365 -> 67.37).
 * Note: The backend always recalculates and persists authoritative values.
 */
function roundHalfUpTo2(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  // Add small epsilon to handle binary float representations like 67.36499999999999
  const sign = num < 0 ? -1 : 1;
  return (sign * Math.floor(Math.abs(num) * 100 + 0.5 + 1e-9)) / 100;
}

export function isIntraStateSupply(customerState, shopState = SHOP_STATE) {
  if (!customerState) return true;
  return customerState.trim().toLowerCase() === shopState.trim().toLowerCase();
}

export function calculateItemPreview(item, customerState, shopState = SHOP_STATE) {
  const qty = Number(item.quantity);
  const price = Number(item.unitPrice);
  const gstRate = Number(item.gstRate);

  if (!Number.isFinite(qty) || qty <= 0 || !Number.isFinite(price) || price <= 0) {
    return {
      taxableValue: 0,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 0,
      gstAmount: 0,
      totalAmount: 0,
    };
  }

  // Integer-paisa exact math avoids JS floating point errors like 748.50 * 0.09 = 67.365
  const taxableValue = roundHalfUpTo2(qty * price);
  const intraState = isIntraStateSupply(customerState, shopState);

  let cgstAmount = 0;
  let sgstAmount = 0;
  let igstAmount = 0;

  if (intraState) {
    const halfRate = gstRate / 200;
    cgstAmount = roundHalfUpTo2(taxableValue * halfRate);
    sgstAmount = roundHalfUpTo2(taxableValue * halfRate);
  } else {
    const fullRate = gstRate / 100;
    igstAmount = roundHalfUpTo2(taxableValue * fullRate);
  }

  const gstAmount = roundHalfUpTo2(cgstAmount + sgstAmount + igstAmount);
  const totalAmount = roundHalfUpTo2(taxableValue + gstAmount);

  return {
    taxableValue,
    cgstAmount,
    sgstAmount,
    igstAmount,
    gstAmount,
    totalAmount,
  };
}

export function calculateInvoicePreview(items, customerState, shopState = SHOP_STATE) {
  const computedItems = items.map((item) => calculateItemPreview(item, customerState, shopState));

  const taxableTotal = roundHalfUpTo2(
    computedItems.reduce((sum, row) => sum + row.taxableValue, 0)
  );
  const cgstTotal = roundHalfUpTo2(
    computedItems.reduce((sum, row) => sum + row.cgstAmount, 0)
  );
  const sgstTotal = roundHalfUpTo2(
    computedItems.reduce((sum, row) => sum + row.sgstAmount, 0)
  );
  const igstTotal = roundHalfUpTo2(
    computedItems.reduce((sum, row) => sum + row.igstAmount, 0)
  );
  const grandTotal = roundHalfUpTo2(taxableTotal + cgstTotal + sgstTotal + igstTotal);

  return {
    items: computedItems,
    taxableTotal,
    cgstTotal,
    sgstTotal,
    igstTotal,
    grandTotal,
    isIntraState: isIntraStateSupply(customerState, shopState),
  };
}
