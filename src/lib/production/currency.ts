const ZERO_DECIMAL_CURRENCIES = new Set([
  "BIF", "CLP", "DJF", "GNF", "ISK", "JPY", "KMF", "KRW",
  "PYG", "RWF", "UGX", "UYI", "VND", "VUV", "XAF", "XOF", "XPF",
]);

const THREE_DECIMAL_CURRENCIES = new Set([
  "BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND",
]);

const FOUR_DECIMAL_CURRENCIES = new Set(["CLF"]);

export function currencyMinorUnitExponent(currency: string): number {
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error("currency must be an uppercase ISO 4217 code");
  }
  if (ZERO_DECIMAL_CURRENCIES.has(currency)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(currency)) return 3;
  if (FOUR_DECIMAL_CURRENCIES.has(currency)) return 4;
  return 2;
}

export function parseCurrencyAmountToMinor(
  amount: string,
  currency: string,
): string {
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(amount);
  if (!match) throw new Error("invalid currency amount");

  const exponent = currencyMinorUnitExponent(currency);
  const sign = match[1] === "-" ? -1n : 1n;
  const whole = match[2] ?? "0";
  const fraction = match[3] ?? "";
  const discarded = fraction.slice(exponent);
  if (/[1-9]/.test(discarded)) {
    throw new Error(
      `amount has more precision than ${currency} minor units allow`,
    );
  }
  const normalizedFraction = fraction.slice(0, exponent).padEnd(exponent, "0");
  const scale = 10n ** BigInt(exponent);
  const minor =
    BigInt(whole) * scale +
    BigInt(normalizedFraction === "" ? "0" : normalizedFraction);
  return (minor * sign).toString();
}

export function formatMinorCurrency(
  amountMinor: string,
  currency: string,
): string {
  if (!/^-?\d+$/.test(amountMinor)) {
    throw new Error("amountMinor must be an integer string");
  }
  const exponent = currencyMinorUnitExponent(currency);
  const minor = BigInt(amountMinor);
  const sign = minor < 0n ? "-" : "";
  const absolute = minor < 0n ? -minor : minor;
  if (exponent === 0) return `${sign}${currency} ${absolute}`;

  const scale = 10n ** BigInt(exponent);
  return (
    `${sign}${currency} ${absolute / scale}.` +
    (absolute % scale).toString().padStart(exponent, "0")
  );
}
