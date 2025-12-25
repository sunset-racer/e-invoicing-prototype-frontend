"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { api, getInvoices } from "@/lib/api";
import {
    ArrowLeft,
    Save,
    Trash2,
    Loader2,
    CheckCircle,
    AlertCircle,
    Lock,
    Plus,
    Calculator
} from "lucide-react"

// --- API Fetch Function ---
const getInvoiceById = async (id: string) => {
    const { data } = await api.get(`/invoices/${id}`);
    return data;
};

// --- UPDATE FUNCTION ---
const updateInvoice = async ({ id, data }: { id: string; data: any }) => {
    const { data: res } = await api.put(`/invoices/${id}`, data);
    return res;
};

interface InvoiceItem {
    description: string;
    quantity: number;
    unit_price: number;
}

export default function InvoiceDetailPage() {
    const { id } = useParams();
    const router = useRouter();
    const queryClient = useQueryClient();

    // 1. Fetch Invoice
    const { data: invoice, isLoading, error } = useQuery({
        queryKey: ['invoice', id],
        queryFn: () => getInvoiceById(id as string),
        enabled: !!id,
    });

    // 2. Form State
    const [formData, setFormData] = useState({
        sender_id: "",
        receiver_id: "",
        currency: "USD",
        tax_rate: 0.15, // Default
        items: [] as InvoiceItem[]
    });

    // 3. Sync Data (Load from Backend)
    useEffect(() => {
        if (invoice) {
            setFormData({
                sender_id: invoice.sender_id,
                receiver_id: invoice.receiver_id,
                currency: invoice.currency,
                // Backend sends string "0.15", we convert to number
                tax_rate: Number(invoice.tax_rate || 0.15),
                items: invoice.items.map((i: any) => ({
                    ...i,
                    quantity: Number(i.quantity),
                    unit_price: Number(i.unit_price)
                }))
            });
        }
    }, [invoice]);

    // --- CALCULATION ENGINE ---
    const calculateFinancials = () => {
        const subtotal = formData.items.reduce((acc, item) => {
            return acc + (item.quantity * item.unit_price);
        }, 0);

        const taxAmount = subtotal * formData.tax_rate;
        const total = subtotal + taxAmount;

        return { subtotal, taxAmount, total };
    };

    const { subtotal, taxAmount, total } = calculateFinancials();

    // 4. Update Mutation
    const updateMutation = useMutation({
        mutationFn: updateInvoice,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['invoices'] });
            queryClient.invalidateQueries({ queryKey: ['invoice', id] });
            // Optional: Add a toast here if you like
            alert("Invoice Updated Successfully");
        },
        onError: (err: any) => {
            alert("Update Failed: " + (err.response?.data?.error || err.message));
        }
    });

    // --- HANDLERS ---
    const handleSave = (e: React.FormEvent) => {
        e.preventDefault();

        const payload = {
            ...formData,
            tax_rate: String(formData.tax_rate), // Convert back to string for backend
            items: formData.items.map(item => ({
                ...item,
                quantity: Number(item.quantity),
                unit_price: String(item.unit_price)
            }))
        };
        updateMutation.mutate({ id: id as string, data: payload });
    };

    const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
        const newItems = [...formData.items];
        // @ts-ignore
        newItems[index][field] = value;
        setFormData({ ...formData, items: newItems });
    };

    const addItem = () => {
        setFormData({ ...formData, items: [...formData.items, { description: "", quantity: 1, unit_price: 0 }] });
    };

    const removeItem = (index: number) => {
        if (formData.items.length === 1) return;
        const newItems = formData.items.filter((_, i) => i !== index);
        setFormData({ ...formData, items: newItems });
    };

    // --- RENDER STATES ---

    if (isLoading) return (
        <div className="flex h-screen items-center justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
    );

    if (error) return (
        <div className="p-8 text-center text-red-600">
            Invoice not found or deleted.
            <Link href="/dashboard" className="underline ml-2">Go Back</Link>
        </div>
    );

    const isLocked = invoice.status === "SUCCESS";

    return (
        <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 pb-32">
            <div className="max-w-4xl mx-auto">

                {/* Header Navigation */}
                <div className="flex items-center justify-between mb-8">
                    <Link href="/dashboard" className="flex items-center text-slate-500 hover:text-slate-900 transition-colors">
                        <ArrowLeft className="w-4 h-4 mr-2" />
                        Back to Dashboard
                    </Link>

                    {/* Status Indicator */}
                    <div className={`px-4 py-1.5 rounded-full text-sm font-bold flex items-center border ${isLocked
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                        : "bg-blue-50 text-blue-700 border-blue-200"
                        }`}>
                        {isLocked ? <Lock className="w-4 h-4 mr-2" /> : <AlertCircle className="w-4 h-4 mr-2" />}
                        {invoice.status}
                    </div>
                </div>

                {/* --- READ ONLY VIEW (IF SUCCESS) --- */}
                {isLocked ? (
                    <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden relative">
                        {/* Immutability Banner */}
                        <div className="bg-emerald-50/50 p-4 border-b border-emerald-100 flex items-center justify-center text-emerald-800 text-sm font-medium">
                            <CheckCircle className="w-4 h-4 mr-2" />
                            This invoice has been signed by the ASP. It is immutable.
                        </div>

                        <div className="p-8">
                            {/* Receipt Header */}
                            <div className="flex justify-between items-start mb-12">
                                <div>
                                    <h1 className="text-3xl font-bold text-slate-900">INVOICE</h1>
                                    <p className="text-slate-500 font-mono mt-1">#{invoice._id}</p>
                                </div>
                                <div className="text-right">
                                    <p className="text-slate-500 text-sm">Total Amount Due</p>
                                    <p className="text-3xl font-bold text-slate-900 font-mono mt-1">
                                        {invoice.currency} {invoice.total_amount}
                                    </p>
                                </div>
                            </div>

                            {/* Parties */}
                            <div className="grid grid-cols-2 gap-12 mb-12 p-6 bg-slate-50 rounded-lg border border-slate-100">
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">From (Sender)</h3>
                                    <p className="text-lg font-medium text-slate-900">{invoice.sender_id}</p>
                                </div>
                                <div>
                                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Bill To (Receiver)</h3>
                                    <p className="text-lg font-medium text-slate-900">{invoice.receiver_id}</p>
                                </div>
                            </div>

                            {/* Line Items */}
                            <table className="w-full text-left mb-8">
                                <thead>
                                    <tr className="border-b border-slate-200">
                                        <th className="py-3 text-sm font-semibold text-slate-500">Description</th>
                                        <th className="py-3 text-sm font-semibold text-slate-500 text-right">Qty</th>
                                        <th className="py-3 text-sm font-semibold text-slate-500 text-right">Price</th>
                                        <th className="py-3 text-sm font-semibold text-slate-500 text-right">Total</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {invoice.items.map((item: any, i: number) => (
                                        <tr key={i}>
                                            <td className="py-4 text-slate-900">{item.description}</td>
                                            <td className="py-4 text-right text-slate-600">{item.quantity}</td>
                                            <td className="py-4 text-right text-slate-600">{Number(item.unit_price).toFixed(2)}</td>
                                            <td className="py-4 text-right text-slate-900 font-medium">
                                                {(Number(item.quantity) * Number(item.unit_price)).toFixed(2)}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            {/* Financial Summary */}
                            <div className="flex justify-end pt-6 border-t border-slate-200">
                                <div className="w-64 space-y-3">
                                    <div className="flex justify-between text-slate-500 text-sm">
                                        <span>Subtotal</span>
                                        <span>{invoice.currency} {invoice.subtotal}</span>
                                    </div>
                                    <div className="flex justify-between text-slate-500 text-sm">
                                        <span>Tax ({(Number(invoice.tax_rate) * 100).toFixed(0)}%)</span>
                                        <span>{invoice.currency} {invoice.tax_amount}</span>
                                    </div>
                                    <div className="border-t border-slate-200 my-2"></div>
                                    <div className="flex justify-between text-slate-900 font-bold text-lg">
                                        <span>Total</span>
                                        <span>{invoice.currency} {invoice.total_amount}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (

                    /* --- EDIT FORM VIEW (IF DRAFT) --- */
                    <form onSubmit={handleSave} className="space-y-6">

                        {/* Header Card */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                                <h2 className="font-semibold text-slate-900 flex items-center gap-2">
                                    <Calculator className="w-4 h-4 text-blue-600" />
                                    Invoice Details
                                </h2>
                                <span className="text-xs text-slate-500 font-mono bg-white border px-2 py-1 rounded">ID: {invoice._id}</span>
                            </div>

                            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Sender ID</label>
                                    <input
                                        value={formData.sender_id}
                                        onChange={(e) => setFormData({ ...formData, sender_id: e.target.value.toUpperCase() })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono text-sm uppercase"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Receiver ID</label>
                                    <input
                                        value={formData.receiver_id}
                                        onChange={(e) => setFormData({ ...formData, receiver_id: e.target.value.toUpperCase() })}
                                        className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all font-mono text-sm uppercase"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Currency</label>
                                        <select
                                            value={formData.currency}
                                            onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 bg-white text-sm"
                                        >
                                            <option value="USD">USD ($)</option>
                                            <option value="EUR">EUR (€)</option>
                                            <option value="GBP">GBP (£)</option>
                                        </select>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Tax Rate (%)</label>
                                        <input
                                            type="number"
                                            min="0" max="100" step="1"
                                            value={formData.tax_rate * 100}
                                            onChange={(e) => setFormData({ ...formData, tax_rate: Number(e.target.value) / 100 })}
                                            className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-sm"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Items Card */}
                        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                            <div className="bg-slate-50/50 px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                                <h3 className="font-semibold text-slate-900">Line Items</h3>
                                <button type="button" onClick={addItem} className="text-xs text-blue-600 hover:text-blue-800 font-medium flex items-center bg-white border border-slate-200 px-3 py-1 rounded-md hover:border-blue-300 transition-all">
                                    <Plus className="w-3 h-3 mr-1" /> Add Row
                                </button>
                            </div>

                            <div className="p-6 space-y-4">
                                {formData.items.map((item, i) => (
                                    <div key={i} className="flex gap-3 items-start">
                                        <input
                                            className="grow px-3 py-2 border border-slate-200 rounded-md text-sm outline-none focus:border-blue-500"
                                            value={item.description}
                                            onChange={(e) => updateItem(i, 'description', e.target.value)}
                                            placeholder="Description"
                                        />
                                        <input
                                            className="w-20 px-3 py-2 border border-slate-200 rounded-md text-sm outline-none focus:border-blue-500 text-right"
                                            type="number"
                                            value={item.quantity}
                                            onChange={(e) => updateItem(i, 'quantity', Number(e.target.value))}
                                        />
                                        <input
                                            className="w-32 px-3 py-2 border border-slate-200 rounded-md text-sm outline-none focus:border-blue-500 text-right font-mono"
                                            type="number"
                                            value={item.unit_price}
                                            onChange={(e) => updateItem(i, 'unit_price', Number(e.target.value))}
                                        />
                                        <button type="button" onClick={() => removeItem(i)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors">
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                ))}
                            </div>

                            {/* Footer Totals */}
                            <div className="bg-slate-50/50 p-6 border-t border-slate-100 flex justify-end">
                                <div className="w-64 space-y-2 text-sm">
                                    <div className="flex justify-between text-slate-500">
                                        <span>Subtotal</span>
                                        <span>{formData.currency} {subtotal.toFixed(2)}</span>
                                    </div>
                                    <div className="flex justify-between text-slate-500">
                                        <span>Tax ({(formData.tax_rate * 100).toFixed(0)}%)</span>
                                        <span>{formData.currency} {taxAmount.toFixed(2)}</span>
                                    </div>
                                    <div className="border-t border-slate-200 my-2"></div>
                                    <div className="flex justify-between font-bold text-lg text-slate-900">
                                        <span>Total</span>
                                        <span>{formData.currency} {total.toFixed(2)}</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex justify-end gap-3 pt-4">
                            <button
                                type="submit"
                                disabled={updateMutation.isPending}
                                className="px-8 py-3 bg-slate-900 text-white font-medium rounded-xl hover:bg-slate-800 transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5 flex items-center"
                            >
                                {updateMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                                Save Changes
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}