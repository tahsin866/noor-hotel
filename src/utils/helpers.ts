import { getDb } from '../config/database';

let counters: Record<string, number> = {};

export function loadCounters(): void {
  const db = getDb();
  const tables = [
    'rfqs', 'quotations', 'purchase_orders', 'deliveries',
    'challans', 'invoices', 'payments',
  ];
  for (const table of tables) {
    const row = db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get() as { c: number };
    counters[table] = row.c;
  }
}

export function nextNumber(prefix: string, table: string): string {
  if (!(table in counters)) loadCounters();
  counters[table] = (counters[table] || 0) + 1;
  const num = String(counters[table]).padStart(5, '0');
  return `${prefix}-${num}`;
}

export function calculateVAT(amount: number, vatRate: number): number {
  return Math.round(amount * vatRate * 100) / 100;
}

export function today(): string {
  return new Date().toISOString().split('T')[0];
}
