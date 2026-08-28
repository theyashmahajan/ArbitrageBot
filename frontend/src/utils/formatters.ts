export function formatRupees(val: number | null | undefined, showSign: boolean = false): string {
  if (val === null || val === undefined || isNaN(val)) return '₹0.00';
  const isNeg = val < 0;
  const absVal = Math.abs(val);
  
  // Indian currency format (e.g. 1,23,456.78)
  const parts = absVal.toFixed(2).split('.');
  let integerPart = parts[0];
  const decimalPart = parts[1];
  
  if (integerPart.length > 3) {
    const lastThree = integerPart.substring(integerPart.length - 3);
    const otherNumbers = integerPart.substring(0, integerPart.length - 3);
    integerPart = otherNumbers.replace(/\B(?=(\d{2})+(?!\d))/g, ",") + "," + lastThree;
  }
  
  const formatted = `₹${integerPart}.${decimalPart}`;
  if (isNeg) {
    return `-${formatted}`;
  }
  if (showSign && val > 0) {
    return `+${formatted}`;
  }
  return formatted;
}

export function formatPercent(val: number | null | undefined, showSign: boolean = true): string {
  if (val === null || val === undefined || isNaN(val)) return '0.00%';
  const sign = showSign && val > 0 ? '+' : '';
  return `${sign}${val.toFixed(2)}%`;
}

export function formatDate(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const [y, m, d] = dateStr.split('-');
    const date = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  } catch {
    return dateStr;
  }
}
