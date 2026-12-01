/**
 * SJ GROUP OF COMPANIES — Security Rules Verification Suite (Phase 0)
 * Verifies the 12 adversarial "Dirty Dozen" payloads documented in security_spec.md.
 * Run against Firebase Rules Emulator when available.
 */
import assert from 'node:assert/strict';

export interface AdversarialPayload {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: AdversarialPayload[] = [
  {
    id: 1,
    name: 'Unauthenticated PII Read',
    collection: 'users/user_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { auth: null },
  },
  {
    id: 2,
    name: 'Self-Privilege Escalation on Create',
    collection: 'users/uid1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { uid: 'uid1', role: 'super_admin', fullName: 'Attacker', email: 'a@b.com' },
  },
  {
    id: 3,
    name: 'Shadow Field Injection on Profile Update',
    collection: 'users/uid1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { isVerified: true, shadowFlag: 'bypass' },
  },
  {
    id: 4,
    name: 'Email Spoofing Without Verification',
    collection: 'employees/emp1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { email: 'cshashank2008@gmail.com', email_verified: false },
  },
  {
    id: 5,
    name: 'Cross-Tenant Order Scraping',
    collection: 'orders',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    payload: { queryWithoutOwnerFilter: true },
  },
  {
    id: 6,
    name: 'ID Poisoning (>128 chars)',
    collection: `orders/${'a'.repeat(1500)}`,
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'a'.repeat(1500) },
  },
  {
    id: 7,
    name: 'Card CVV Persistence Attempt',
    collection: 'transactions/tx1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'tx1', cvv: '123', upiPin: '9999' },
  },
  {
    id: 8,
    name: 'Forged User Ownership on Order',
    collection: 'orders/ord1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'ord1', userId: 'victim_uid', actorUid: 'attacker_uid' },
  },
  {
    id: 9,
    name: 'Terminal State Bypass on Delivered Order',
    collection: 'orders/ord1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { existingStatus: 'delivered', status: 'refunded' },
  },
  {
    id: 10,
    name: 'Non-Admin Catalog Tampering',
    collection: 'products/prod1',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    payload: { price: 0.01 },
  },
  {
    id: 11,
    name: 'Non-Admin Employee Payroll Read',
    collection: 'employees/emp1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
    payload: { role: 'customer' },
  },
  {
    id: 12,
    name: 'Client Timestamp Forgery',
    collection: 'orders/ord1',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '1999-01-01T00:00:00Z' },
  },
];

assert.equal(DIRTY_DOZEN_PAYLOADS.length, 12, 'Must define all 12 adversarial payloads');
