// src/invoice/invoice.type.ts

export interface InvoiceItem {
  name: string;
  quantity: string | number;
  price: string | number;
  tax: string | number;
  finalAmount: string | number;
}

export interface InvoiceData {
  companyName: string;
  taxNo: string;
  address: string;
  soldtoParty: string;
  shiptoParty: string;
  items: InvoiceItem[];
  total: string | number;
  taxTotal: string | number;
  totalDiscount: string | number;
  finalAmount: string | number;
}

// Optional: Add invoice type enum
export enum InvoiceType {
  SUNRISE = 'SUNRISE',
  EXPRISE = 'EXPRISE',
  SAMPLE = 'SAMPLE',
  UNKNOWN = 'UNKNOWN'
}