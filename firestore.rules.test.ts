/**
 * Adversarial Security Rule Verification Suite (Payload-First TDD)
 * Documents the 12 Dirty Dozen verification assertions matching security_spec.md.
 * Run against Firebase Emulator Suite when installed locally.
 */
export const dirtyDozenSecurityCases = [
  { name: 'Self-promotion on users create', collection: 'users', payload: { role: 'admin' }, expected: 'PERMISSION_DENIED' },
  { name: 'Role escalation on users update', collection: 'users', payload: { role: 'admin' }, expected: 'PERMISSION_DENIED' },
  { name: 'Unverified email spoofing admin check', collection: 'products', auth: { email: 'ankushbind6388@gmail.com', email_verified: false }, expected: 'PERMISSION_DENIED' },
  { name: 'Customer creating pre-verified online payment', collection: 'orders', payload: { paymentMethod: 'online', paymentStatus: 'verified' }, expected: 'PERMISSION_DENIED' },
  { name: 'Customer jumping orderStatus to delivered', collection: 'orders', payload: { orderStatus: 'delivered' }, expected: 'PERMISSION_DENIED' },
  { name: 'Customer tampering order totalInr', collection: 'orders', payload: { totalInr: 1 }, expected: 'PERMISSION_DENIED' },
  { name: 'Shadow ghost field injection on orders', collection: 'orders', payload: { isFreeOrder: true }, expected: 'PERMISSION_DENIED' },
  { name: 'Cross-user order read/list snooping', collection: 'orders', expected: 'PERMISSION_DENIED' },
  { name: 'Customer creating pre-approved review', collection: 'reviews', payload: { status: 'approved' }, expected: 'PERMISSION_DENIED' },
  { name: 'Customer creating pre-approved booking', collection: 'bookings', payload: { status: 'approved' }, expected: 'PERMISSION_DENIED' },
  { name: 'Non-admin reading/listing contactMessages PII', collection: 'contactMessages', expected: 'PERMISSION_DENIED' },
  { name: 'Oversized document ID or unbounded items array', collection: 'orders', docIdLength: 200, itemsLength: 60, expected: 'PERMISSION_DENIED' },
];
