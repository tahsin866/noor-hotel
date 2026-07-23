import * as XLSX from 'xlsx';
import { ProductModel } from './product.model';
import { Product } from '../../types/erp';
const model = new ProductModel();

export class ProductService {
  getAll(page: number, limit: number, search?: string, status?: string) { return model.findAll(page, limit, search, status); }
  getById(id: number) { const r = model.findById(id); if (!r) throw new Error('Product not found'); return r; }
  create(data: Parameters<ProductModel['create']>[0]) { return model.create(data); }
  update(id: number, data: Record<string, unknown>) { return model.update(id, data); }
  delete(id: number) { return model.delete(id); }

  exportExcel() {
    const products = model.findAllAll();
    const rows = products.map((p: Product) => ({
      Code: p.code,
      Name: p.name,
      Unit: p.unit,
      'Unit Price': p.unit_price,
      'VAT Rate': p.vat_rate,
      'Customer PO No': (p as any).customer_po_number || '',
      Description: p.description || '',
    }));
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 15 },
      { wch: 30 },
      { wch: 10 },
      { wch: 12 },
      { wch: 10 },
      { wch: 40 },
    ];
    XLSX.utils.book_append_sheet(wb, ws, 'Products');
    return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
  }

  importExcel(rows: Record<string, unknown>[]) {
    const mapped = rows.map((r) => ({
      code: String(r['Code'] || r['code'] || '').trim(),
      name: String(r['Name'] || r['name'] || '').trim(),
      unit: String(r['Unit'] || r['unit'] || 'pcs').trim(),
      unit_price: parseFloat(String(r['Unit Price'] || r['unit_price'] || 0)),
      vat_rate: parseFloat(String(r['VAT Rate'] || r['vat_rate'] || 15)),
      description: String(r['Description'] || r['description'] || '').trim() || null,
      customer_po_number: String(r['Customer PO No'] || r['customer_po_number'] || '').trim() || null,
      party_id: null as number | null,
    }));
    const valid = mapped.filter((r) => r.name);
    const skippedValidation = mapped.length - valid.length;
    const result = model.bulkCreate(valid);
    return { ...result, skipped: result.skipped + skippedValidation };
  }
}
