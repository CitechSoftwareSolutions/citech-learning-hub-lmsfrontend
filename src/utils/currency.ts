/**
 * Currency formatting utilities using standard ISO codes and Intl.NumberFormat
 */

export function formatCurrency(
  amount: number | string | null | undefined,
  currencyCode?: string | null,
  locale: string = "en-GB"
): string {
  if (amount === null || amount === undefined || amount === "") {
    return "—";
  }

  const numeric = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(numeric)) {
    return String(amount);
  }

  // Graceful handling for legacy rows where currency was not configured
  if (!currencyCode || !currencyCode.trim()) {
    return numeric.toLocaleString(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: currencyCode.trim().toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(numeric);
  } catch {
    // Fallback if an unsupported currency code is supplied
    return `${currencyCode.toUpperCase()} ${numeric.toFixed(2)}`;
  }
}

/**
 * Formats a numeric or string value to a standard 2-decimal currency string (e.g. 1540 -> "1540.00").
 * Returns an empty string if input is empty, null, or undefined.
 */
export function formatCurrencyDecimal(
  value: number | string | null | undefined
): string {
  if (value === null || value === undefined || value === "") {
    return "";
  }
  const numeric =
    typeof value === "string" ? parseFloat(value.replace(/,/g, "").trim()) : value;
  if (isNaN(numeric)) {
    return "";
  }
  return numeric.toFixed(2);
}
