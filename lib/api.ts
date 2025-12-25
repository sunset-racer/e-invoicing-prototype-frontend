import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json'
    }
});

// --- TYPE DEFINITIONS ---
// Matches your Pydantic Schema exactly
export type InvoiceStatus = 'RECEIVED' | 'SUCCESS' | 'FAILED';

export interface InvoiceItem {
    description: string;
    quantity: number;
    unit_price: string; // Backend sends Decimal as string to preserve precision
}

export interface Invoice {
    _id: string;
    sender_id: string;
    receiver_id: string;

    // Financials (New Schema Fields)
    currency: string;
    tax_rate?: string;     // e.g., "0.15"
    subtotal?: string;     // e.g., "100.00"
    tax_amount?: string;   // e.g., "15.00"
    total_amount: string;  // e.g., "115.00" (Replaces old 'amount')

    status: InvoiceStatus;
    created_at: string;    // ISO Date String
    items: InvoiceItem[];
}

// --- API CALLS ---

// 1. Get All
export const getInvoices = async (): Promise<Invoice[]> => {
    const { data } = await api.get('/invoices');
    return data;
};

// 2. Get Single (Detail View)
export const getInvoice = async (id: string): Promise<Invoice> => {
    const { data } = await api.get(`/invoices/${id}`);
    return data;
};

// 3. Create
export const createInvoice = async (invoiceData: Partial<Invoice>) => {
    const { data } = await api.post('/invoices', invoiceData);
    return data;
};

// 4. Validate (ASP Signature)
export const validateInvoice = async (id: string) => {
    const { data } = await api.post(`/invoices/${id}/validate`);
    return data;
};

// 5. Delete (Blocked if SUCCESS)
export const deleteInvoice = async (id: string) => {
    await api.delete(`/invoices/${id}`);
};

// 6. Update (Blocked if SUCCESS)
export const updateInvoice = async (id: string, updates: Partial<Invoice>) => {
    await api.put(`/invoices/${id}`, updates);
};