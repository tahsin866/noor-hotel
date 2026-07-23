export interface Product {
  id: number;
  name: string;
  code: string;
  unit: string;
  unit_price: number;
  vat_rate: number;
  description: string | null;
  customer_po_number: string | null;
  party_id: number | null;
  created_at: string;
  updated_at: string;
}

export interface ProductMeal {
  id: number;
  product_id: number;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  quantity: number;
  unit_price: number;
  delivered_quantity: number;
  description: string | null;
  created_at: string;
}

export interface Party {
  id: number;
  name: string;
  type: 'supplier' | 'customer' | 'both';
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  has_agreement: number;
  agreement_type: string | null;
  agreement_start_date: string | null;
  agreement_end_date: string | null;
  agreement_value: number | null;
  agreement_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RFQ {
  id: number;
  rfq_number: string;
  party_id: number;
  user_id: number;
  date: string;
  status: 'pending' | 'quoted' | 'cancelled';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface RFQItem {
  id: number;
  rfq_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
}

export interface Quotation {
  id: number;
  quote_number: string;
  rfq_id: number;
  party_id: number;
  user_id: number;
  date: string;
  status: 'pending' | 'accepted' | 'rejected';
  total_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuotationItem {
  id: number;
  quotation_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  vat_rate: number;
  total: number;
}

export interface PurchaseOrder {
  id: number;
  po_number: string;
  quotation_id: number;
  party_id: number;
  user_id: number;
  date: string;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  status: 'pending' | 'partially_delivered' | 'fully_delivered' | 'closed' | 'cancelled';
  total_amount: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface PurchaseOrderItem {
  id: number;
  po_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  delivered_quantity: number;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface Delivery {
  id: number;
  delivery_number: string;
  po_id: number | null;
  product_id: number | null;
  user_id: number;
  date: string;
  status: 'pending' | 'dispatched' | 'delivered' | 'cancelled';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeliveryItem {
  id: number;
  delivery_id: number;
  po_item_id: number | null;
  product_meal_id: number | null;
  quantity: number;
}

export interface Challan {
  id: number;
  challan_number: string;
  delivery_id: number | null;
  po_id: number | null;
  product_id: number | null;
  user_id: number;
  date: string;
  address: string | null;
  status: 'draft' | 'pending' | 'dispatched' | 'confirmed' | 'cancelled';
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChallanItem {
  id: number;
  challan_id: number;
  po_item_id: number | null;
  product_meal_id: number | null;
  quantity: number;
}

export interface Invoice {
  id: number;
  invoice_number: string;
  party_id: number;
  user_id: number;
  date: string;
  due_date: string;
  status: 'draft' | 'sent' | 'paid' | 'partially_paid' | 'overdue' | 'cancelled';
  subtotal: number;
  total_vat: number;
  total_amount: number;
  amount_paid: number;
  amount_due: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: number;
  invoice_id: number;
  product_id: number;
  quantity: number;
  unit_price: number;
  vat_rate: number;
  vat_amount: number;
  total: number;
}

export interface InvoiceChallan {
  id: number;
  invoice_id: number;
  challan_id: number;
}

export interface Payment {
  id: number;
  payment_number: string;
  invoice_id: number;
  party_id: number;
  user_id: number;
  amount: number;
  method: 'cash' | 'bank_transfer' | 'cheque' | 'card';
  date: string;
  reference: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceWithItems extends Invoice {
  items: (InvoiceItem & { product_name: string; product_code: string })[];
  challans: (InvoiceChallan & { challan_number: string })[];
}

export interface POWithItems extends PurchaseOrder {
  items: (PurchaseOrderItem & { product_name: string; product_code: string })[];
}

export interface DeliveryWithItems extends Delivery {
  items: (DeliveryItem & { product_name: string; meal_type?: string; unit_price?: number })[];
}

export interface ChallanWithItems extends Challan {
  items: (ChallanItem & { product_name: string; po_item_id: number })[];
}
