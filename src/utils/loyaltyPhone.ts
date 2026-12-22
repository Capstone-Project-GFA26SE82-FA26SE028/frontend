export function normalizeLoyaltyPhone(input: string): string | null {
  if (!input.trim() || input.length > 40) return null
  let value = input.trim().replace(/[\s().-]/g, '')
  if (/^\+?84[0-9]{9}$/.test(value)) {
    value = '0' + value.slice(value.startsWith('+') ? 3 : 2)
  } else if (/^[1-9][0-9]{8}$/.test(value)) {
    value = '0' + value
  }
  return /^0[1-9][0-9]{8}$/.test(value) ? value : null
}
