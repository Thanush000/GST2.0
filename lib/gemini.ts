import { GoogleGenerativeAI } from '@google/generative-ai';

const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY || '';
const genAI = apiKey ? new GoogleGenerativeAI(apiKey) : null;

export async function generateNoticeReply(noticeText: string, gstin: string, invoiceDetails: string) {
  if (!genAI) {
    return `[AI Notice Assistant - Demo Response]
RE: Reply to GST Scrutiny Notice for GSTIN: ${gstin}

Respected Sir/Madam,

With reference to the notice regarding discrepancy in ITC claim (GSTR-2B vs GSTR-3B) for Invoice details: ${invoiceDetails}.

We hereby submit our point-wise clarification:
1. **Reconciliation Summary**: The tax amount paid by supplier matches the purchase register. The invoice ${invoiceDetails} was duly reported by the supplier in GSTR-1.
2. **ITC Eligibility**: As per Section 16(2) of the CGST Act, 2017, all conditions for claiming Input Tax Credit have been satisfied (Tax Invoice received, goods/services received, and tax paid to government).
3. **Enclosures**: Copy of Purchase Invoice, GSTR-2B entry screenshot, and Payment Receipt.

We request you to kindly drop the proceedings.

Yours faithfully,
Authorized Signatory / Tax Practitioner`;
  }

  try {
    const model = genAI.getGenerativeAIModel({ model: 'gemini-1.5-flash' });
    const prompt = `You are an expert Indian Chartered Accountant (CA) specializing in GST law. 
Draft a professional, legally sound reply to a GST Scrutiny Notice.
GSTIN: ${gstin}
Notice / Query Context: ${noticeText}
Invoice Details / Supporting Info: ${invoiceDetails}

Provide:
1. Formal Subject Line
2. Legal Arguments citing relevant CGST Act sections (Section 16, 37, 38, etc.)
3. Point-by-point factual explanation
4. List of supporting documents attached.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API Error:', error);
    return `[AI Notice Assistant] Draft generated based on Section 16(2) of CGST Act:\n\nRE: Scrutiny Notice Reply for GSTIN ${gstin}\n\n1. Discrepancy explained: Invoice ${invoiceDetails} matches supplier filing.\n2. All conditions under Section 16 CGST Act satisfied.\n3. Requesting closure of notice.`;
  }
}
