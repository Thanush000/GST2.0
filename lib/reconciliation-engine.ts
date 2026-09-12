export interface InvoiceItem {
  id: string;
  invoiceNo: string;
  supplierGstin: string;
  supplierName?: string;
  date: string;
  booksTax: number;
  gstr2bTax: number;
  difference: number;
  status: 'Matched' | 'Tax Mismatch' | 'Missing in GSTR-2B' | 'Unclaimed in Books';
  itcEligible: string;
}

export function parseGstr2bJson(jsonContent: any): Array<{ inum: string; ctin: string; tax: number; date: string }> {
  const result: Array<{ inum: string; ctin: string; tax: number; date: string }> = [];

  try {
    const rawData = jsonContent.data || jsonContent;
    const b2bList = rawData.b2b || [];

    for (const supplier of b2bList) {
      const ctin = supplier.ctin || 'UNKNOWN_GSTIN';
      const invList = supplier.inv || [];

      for (const inv of invList) {
        const inum = String(inv.inum || inv.invoice_no || '').trim();
        const dt = inv.dt || inv.date || new Date().toISOString().split('T')[0];
        
        let taxAmount = 0;
        if (inv.itc_details) {
          taxAmount = Number(inv.itc_details.iamt || inv.itc_details.txval || 0);
        } else if (inv.itms && inv.itms.length > 0) {
          taxAmount = inv.itms.reduce((acc: number, item: any) => {
            const det = item.itm_det || {};
            return acc + Number(det.iamt || det.txval || 0);
          }, 0);
        } else if (inv.val !== undefined) {
          taxAmount = Number(inv.val);
        }

        if (inum) {
          result.push({ inum, ctin, tax: taxAmount, date: dt });
        }
      }
    }
  } catch (err) {
    console.error('GSTR-2B parsing error:', err);
  }

  return result;
}

export function parseBooksJson(jsonContent: any): Array<{ inum: string; supplier: string; tax: number; date: string }> {
  const result: Array<{ inum: string; supplier: string; tax: number; date: string }> = [];

  try {
    const list = Array.isArray(jsonContent) ? jsonContent : [jsonContent];

    for (const item of list) {
      const inum = String(item.invoice_no || item.inum || item["Invoice No"] || '').trim();
      const supplier = String(item.supplier_name || item.supplier || item.ctin || item["Party Name"] || 'Supplier').trim();
      const tax = Number(item.tax_amount ?? item.tax ?? item["Books Amount"] ?? 0);
      const date = item.date || new Date().toISOString().split('T')[0];

      if (inum) {
        result.push({ inum, supplier, tax, date });
      }
    }
  } catch (err) {
    console.error('Books JSON parsing error:', err);
  }

  return result;
}

export function reconcileData(booksItems: ReturnType<typeof parseBooksJson>, gstr2bItems: ReturnType<typeof parseGstr2bJson>): InvoiceItem[] {
  const matchedList: InvoiceItem[] = [];
  const gstr2bMap = new Map<string, { ctin: string; tax: number; date: string; matched: boolean }>();

  // Map GSTR-2B by normalized invoice number
  for (const g2b of gstr2bItems) {
    const key = g2b.inum.toUpperCase();
    gstr2bMap.set(key, { ctin: g2b.ctin, tax: g2b.tax, date: g2b.date, matched: false });
  }

  // Process Books Items
  for (let i = 0; i < booksItems.length; i++) {
    const book = booksItems[i];
    const key = book.inum.toUpperCase();
    const g2b = gstr2bMap.get(key);

    if (g2b) {
      g2b.matched = true;
      const diff = book.tax - g2b.tax;
      const isMatch = Math.abs(diff) <= 1;

      matchedList.push({
        id: `reconcile-${i}`,
        invoiceNo: book.inum,
        supplierGstin: g2b.ctin !== 'UNKNOWN_GSTIN' ? g2b.ctin : book.supplier,
        supplierName: book.supplier,
        date: book.date || g2b.date,
        booksTax: book.tax,
        gstr2bTax: g2b.tax,
        difference: diff,
        status: isMatch ? 'Matched' : 'Tax Mismatch',
        itcEligible: isMatch ? '100% Eligible' : 'Requires Notice / Revision',
      });
    } else {
      matchedList.push({
        id: `reconcile-missing-${i}`,
        invoiceNo: book.inum,
        supplierGstin: book.supplier,
        supplierName: book.supplier,
        date: book.date,
        booksTax: book.tax,
        gstr2bTax: 0,
        difference: book.tax,
        status: 'Missing in GSTR-2B',
        itcEligible: 'Ineligible (Supplier Not Filed)',
      });
    }
  }

  // Process leftover GSTR-2B items not in books
  let index = booksItems.length;
  for (const [key, g2b] of Array.from(gstr2bMap.entries())) {
    if (!g2b.matched) {
      matchedList.push({
        id: `reconcile-unclaimed-${index++}`,
        invoiceNo: key,
        supplierGstin: g2b.ctin,
        supplierName: g2b.ctin,
        date: g2b.date,
        booksTax: 0,
        gstr2bTax: g2b.tax,
        difference: -g2b.tax,
        status: 'Unclaimed in Books',
        itcEligible: 'Eligible (Not Entered in Books)',
      });
    }
  }

  return matchedList;
}
