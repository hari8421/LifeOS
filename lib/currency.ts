export const CURRENCIES = [
  { code: "INR", label: "Indian Rupee", symbol: "₹", locale: "en-IN" },
  { code: "USD", label: "US Dollar", symbol: "$", locale: "en-US" },
  { code: "EUR", label: "Euro", symbol: "€", locale: "en-IE" },
  { code: "GBP", label: "British Pound", symbol: "£", locale: "en-GB" },
  { code: "AED", label: "UAE Dirham", symbol: "AED", locale: "en-AE" },
  { code: "SGD", label: "Singapore Dollar", symbol: "S$", locale: "en-SG" },
  { code: "AUD", label: "Australian Dollar", symbol: "A$", locale: "en-AU" },
  { code: "CAD", label: "Canadian Dollar", symbol: "C$", locale: "en-CA" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export function localeForCurrency(currency = "INR") {
  return CURRENCIES.find((c) => c.code === currency)?.locale ?? "en-IN";
}

export function currencySymbol(currency = "INR") {
  return CURRENCIES.find((c) => c.code === currency)?.symbol ?? "₹";
}

export function formatCurrency(
  amount: number,
  currency = "INR",
  options: { compact?: boolean; decimals?: boolean } = {},
) {
  const { compact = false, decimals = false } = options;
  try {
    return new Intl.NumberFormat(localeForCurrency(currency), {
      style: "currency",
      currency,
      notation: compact ? "compact" : "standard",
      maximumFractionDigits: compact ? 1 : decimals ? 2 : 0,
      minimumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currencySymbol(currency)}${Math.round(amount).toLocaleString("en-IN")}`;
  }
}

export function formatNumber(amount: number, currency = "INR") {
  return new Intl.NumberFormat(localeForCurrency(currency), {
    maximumFractionDigits: 2,
  }).format(amount);
}
