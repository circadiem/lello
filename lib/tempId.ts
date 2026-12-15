// Optimistic row ids. A counter is unique for the session and does not call
// Date.now during render, which the React compiler treats as impure.
let serial = 0;

export function nextTempId(prefix = 'temp'): string {
  serial += 1;
  return `${prefix}-${serial}`;
}

export function nextNonce(): number {
  serial += 1;
  return serial;
}
