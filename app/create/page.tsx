'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createInvoice } from "@/lib/api";
import {
    ArrowLeft,
    Plus,
    Trash2,
    Save,
    Loader2,
    AlertCircle,
    Calculator
} from "lucide-react"

// --- TYPES ---
interface InvoiceItem {
    description: string;
    quantity: number;
    unit_price: number;
}

interface InvoiceForm {
    sender_id: string;
    receiver_id: string;
    currency: string;
    tax_rate: number; // New Field: User can edit tax rate (e.g., 0.15)
    items: InvoiceItem[];
}

export default function CreateInvoicePage() {
    const router = useRouter();
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);

    // Initial State
    const [formData, setFormData] = useState<InvoiceForm>({
        sender_id: "US-TAX-",
        receiver_id: "EU-VAT-",
        currency: "USD",
        tax_rate: 0.15, // Default 15% Tax
        items: [
            { description: "", quantity: 1, unit_price: 0 }
        ]
    });

    // --- REAL-TIME CALCULATIONS ---
    const calculateFinancials = () => {
        const subtotal = formData.items.reduce((acc, item) => {
            return acc + (item.quantity * item.unit_price);
        }, 0);

        const taxAmount = subtotal * formData.tax_rate;
        const total = subtotal + taxAmount;

        return { subtotal, taxAmount, total };
    };

    const { subtotal, taxAmount, total } = calculateFinancials();

    // --- MUTATION ---
    const createMutation = useMutation({
        mutationFn: createInvoice,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['invoices'] });
            router.push("/dashboard");
        },
        onError: (err: any) => {
            // Extract nice error message from Pydantic response if possible
            const details = err.response?.data?.details;
            const msg = Array.isArray(details)
                ? `${details[0].loc[0]}: ${details[0].msg}`
                : err.message || "Failed to create invoice";
            setError(msg);
        }
    });

    // --- HANDLERS ---
    const handleItemChange = (index: number, field: keyof InvoiceItem, value: any) => {
        const newItems = [...formData.items];
        // @ts-ignore
        newItems[index][field] = value;
        setFormData({ ...formData, items: newItems });
    };

    const addItem = () => {
        setFormData({
            ...formData,
            items: [...formData.items, { description: "", quantity: 1, unit_price: 0 }]
        });
    };

    const removeItem = (index: number) => {
        if (formData.items.length === 1) return;
        const newItems = formData.items.filter((_, i) => i !== index);
        setFormData({ ...formData, items: newItems });
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        // Basic Validation
        if (!formData.sender_id || !formData.receiver_id) {
            setError("Sender and Receiver IDs are required.");
            return;
        }

        // Payload Preparation
        const payload = {
            ...formData,
            // Send tax_rate as string to backend Decimal
            tax_rate: String(formData.tax_rate),
            items: formData.items.map(item => ({
                ...item,
                quantity: Number(item.quantity),
                unit_price: String(item.unit_price)
            }))
        };

        createMutation.mutate(payload);
    };

    return (
        <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 pb-32">
            <div className="max-w-4xl mx-auto">

                {/* Header */}
                <div className="flex items-center gap-4 mb-8">
                    <Link href="/dashboard" className="p-2.5 bg-white border border-slate-200 rounded-full hover:bg-slate-50 transition-colors shadow-sm">
                        <ArrowLeft className="w-5 h-5 text-slate-600" />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">New Invoice Draft</h1>
                        <p className="text-sm text-slate-500">Create a document for ASP validation.</p>
                    </div>
                </div>

                {/* Error Banner */}
                {error && (
                    <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-100 flex items-start gap-3 text-rose-700 shadow-sm animate-in fade-in slide-in-from-top-2">
                        <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                        <div>
                            <h3 className="font-semibold text-sm">Submission Failed</h3>
                            <p className="text-sm opacity-90">{error}</p>
                        </div>
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-8">

                    {/* 1. HEADER CARD (Parties & Settings) */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                                <Calculator className="w-4 h-4 text-blue-600" />
                                Invoice Header
                            </h2>
                        </div>

                        <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Sender ID</label>
                                <input
                                    type="text"
                                    value={formData.sender_id}
                                    onChange={(e) => setFormData({ ...formData, sender_id: e.target.value.toUpperCase() })}
                                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono text-sm uppercase placeholder:normal-case"
                                    placeholder="e.g. US-TAX-101"
                                />
                            </div>

                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Receiver ID</label>
                                <input
                                    type="text"
                                    value={formData.receiver_id}
                                    onChange={(e) => setFormData({ ...formData, receiver_id: e.target.value.toUpperCase() })}
                                    className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono text-sm uppercase placeholder:normal-case"
                                    placeholder="e.g. EU-VAT-202"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Currency</label>
                                    <select
                                        value={formData.currency}
                                        onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none bg-white text-sm"
                                    >
                                        <option value="USD">USD ($)</option>
                                        <option value="EUR">EUR (€)</option>
                                        <option value="GBP">GBP (£)</option>
                                    </select>
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tax Rate (%)</label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        step="1"
                                        value={formData.tax_rate * 100} // Display as percentage
                                        onChange={(e) => setFormData({ ...formData, tax_rate: Number(e.target.value) / 100 })}
                                        className="w-full px-4 py-2.5 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none text-sm"
                                    />
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* 2. ITEMS CARD */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <h2 className="font-semibold text-slate-900">Line Items</h2>
                            <button
                                type="button"
                                onClick={addItem}
                                className="text-xs font-medium bg-white border border-slate-200 text-blue-600 hover:border-blue-200 hover:bg-blue-50 px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all"
                            >
                                <Plus className="w-3.5 h-3.5" /> Add Row
                            </button>
                        </div>

                        <div className="p-6 space-y-4">
                            {/* Header Row (Desktop) */}
                            <div className="hidden md:flex gap-4 px-2 pb-2 text-xs font-semibold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                                <div className="grow">Description</div>
                                <div className="w-24 text-right">Qty</div>
                                <div className="w-32 text-right">Unit Price</div>
                                <div className="w-32 text-right">Total</div>
                                <div className="w-10"></div>
                            </div>

                            {formData.items.map((item, index) => (
                                <div key={index} className="flex flex-col md:flex-row gap-4 items-start md:items-center bg-slate-50/50 md:bg-white p-4 md:p-0 rounded-lg md:rounded-none border md:border-0 border-slate-100">

                                    <div className="grow w-full md:w-auto">
                                        <input
                                            type="text"
                                            placeholder="Item description"
                                            value={item.description}
                                            onChange={(e) => handleItemChange(index, "description", e.target.value)}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-blue-500 outline-none text-sm transition-colors"
                                            required
                                        />
                                    </div>

                                    <div className="flex gap-4 w-full md:w-auto">
                                        <div className="w-full md:w-24">
                                            <input
                                                type="number"
                                                placeholder="Qty"
                                                min="1"
                                                value={item.quantity}
                                                onChange={(e) => handleItemChange(index, "quantity", parseInt(e.target.value) || 0)}
                                                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-blue-500 outline-none text-sm text-right transition-colors"
                                            />
                                        </div>
                                        <div className="w-full md:w-32">
                                            <input
                                                type="number"
                                                placeholder="0.00"
                                                min="0"
                                                step="0.01"
                                                value={item.unit_price}
                                                onChange={(e) => handleItemChange(index, "unit_price", parseFloat(e.target.value) || 0)}
                                                className="w-full px-3 py-2 border border-slate-200 rounded-md focus:border-blue-500 outline-none text-sm font-mono text-right transition-colors"
                                            />
                                        </div>
                                    </div>

                                    {/* Row Total (Visual Only) */}
                                    <div className="hidden md:block w-32 text-right font-mono text-sm text-slate-600">
                                        {(item.quantity * item.unit_price).toFixed(2)}
                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => removeItem(index)}
                                        className="self-end md:self-center p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                        disabled={formData.items.length === 1}
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* 3. TOTALS & FOOTER */}
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                        <div className="flex flex-col items-end space-y-3 text-sm">
                            <div className="flex justify-between w-full max-w-xs text-slate-500">
                                <span>Subtotal</span>
                                <span className="font-mono">{formData.currency} {subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-between w-full max-w-xs text-slate-500">
                                <span>Tax ({(formData.tax_rate * 100).toFixed(0)}%)</span>
                                <span className="font-mono">{formData.currency} {taxAmount.toFixed(2)}</span>
                            </div>
                            <div className="w-full max-w-xs border-t border-slate-200 my-2"></div>
                            <div className="flex justify-between w-full max-w-xs text-lg font-bold text-slate-900">
                                <span>Total Due</span>
                                <span className="font-mono">{formData.currency} {total.toFixed(2)}</span>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-end gap-4">
                        <Link href="/dashboard">
                            <button type="button" className="px-6 py-2.5 text-slate-600 font-medium hover:bg-slate-100 rounded-lg transition-colors">
                                Cancel
                            </button>
                        </Link>
                        <button
                            type="submit"
                            disabled={createMutation.isPending}
                            className="flex items-center px-8 py-3 bg-slate-900 text-white font-semibold rounded-xl hover:bg-slate-800 shadow-lg hover:shadow-xl hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed transition-all"
                        >
                            {createMutation.isPending ? (
                                <>
                                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                    Processing...
                                </>
                            ) : (
                                <>
                                    <Save className="w-4 h-4 mr-2" />
                                    Save Invoice Draft
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}