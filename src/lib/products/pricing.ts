export function isAvailablePriceInr(
  priceInr: unknown,
  currency = 'INR'
): priceInr is number {
  return (
    currency === 'INR' &&
    typeof priceInr === 'number' &&
    Number.isFinite(priceInr) &&
    priceInr > 0 &&
    Number.isSafeInteger(Math.round(priceInr * 100))
  );
}

export function toPaise(priceInr: number): number {
  if (!isAvailablePriceInr(priceInr)) {
    throw new RangeError('A valid INR price is required to calculate paise.');
  }

  return Math.round(priceInr * 100);
}
