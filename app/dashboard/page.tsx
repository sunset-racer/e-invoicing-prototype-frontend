"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getInvoices, validateInvoice, deleteInvoice } from "@/lib/api";
import { Loader2, Plus, Trash2, CheckCircle, RefreshCw, AlertCircle, FileText, Pencil, X, Calendar, Download } from "lucide-react";
import Link from "next/link";
import { useState, useEffect } from "react";

// --- MAIN PAGE COMPONENT ---
export default function DashboardPage() {
    const queryClient = useQueryClient();
    const [validatingId, setValidatingId] = useState<string | null>(null);

    // Notification State
    const [notification, setNotification] = useState<{
        message: string;
        type: 'success' | 'error';
    } | null>(null);

    // Auto-hide toast
    useEffect(() => {
        if (notification) {
            const timer = setTimeout(() => setNotification(null), 4000);
            return () => clearTimeout(timer);
        }
    }, [notification]);

    // 1. Fetch Data
    const { data: invoices, isLoading, isError } = useQuery({
        queryKey: ['invoices'],
        queryFn: getInvoices,
        refetchInterval: 3000,
    });

    // 2. Client-Side Sorting (The Fix)
    // We create a new sorted array to ensure the UI always shows the latest items at the top.
    // Note: To fully support "Updated items move to top", your backend would need to return an 'updated_at' field.
    // This currently enforces "Newest Created First".
    const sortedInvoices = invoices?.slice().sort((a, b) => {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    // 3. Validate Mutation
    const validateMutation = useMutation({
        mutationFn: validateInvoice,
        onMutate: (id) => setValidatingId(id),
        onSettled: () => setValidatingId(null),
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ['invoices'] });

            if (data.status === "FAILED") {
                setNotification({ message: "ASP Validation Failed: Authority Rejected Invoice", type: 'error' });
            } else {
                setNotification({ message: "Invoice Validated & Signed Successfully", type: 'success' });
            }
        },
        onError: (err: any) => {
            setNotification({ message: "Validation Network Error: " + err.message, type: 'error' });
        },
    });

    // 4. Delete Mutation
    const deleteMutation = useMutation({
        mutationFn: deleteInvoice,
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['invoices'] });
            setNotification({ message: "Invoice deleted successfully", type: 'success' });
        },
        onError: (err: any) => {
            setNotification({ message: "Cannot delete: " + (err.response?.data?.error || "Unknown error"), type: 'error' });
        },
    });

    // 5. JSON Download Logic (Two-Tier System)
    const handleDownloadJson = (invoice: any) => {
        const prefix = invoice.status === 'SUCCESS' ? 'signed' : 'draft';
        const filename = `${prefix}-invoice-${invoice._id.slice(-6)}.json`;

        // Construct Clean Payload (Strict Order)
        const cleanPayload: any = {
            sender_id: invoice.sender_id,
            receiver_id: invoice.receiver_id,
            status: invoice.status,
        };

        if (invoice.status === 'SUCCESS' && invoice.clearance_id) {
            cleanPayload.clearance_id = invoice.clearance_id;
        }

        cleanPayload.items = invoice.items.map((item: any) => ({
            description: item.description,
            quantity: Number(item.quantity),
            unit_price: item.unit_price
        }));

        cleanPayload.subtotal = invoice.subtotal;
        cleanPayload.tax_rate = invoice.tax_rate;
        cleanPayload.tax_amount = invoice.tax_amount;
        cleanPayload.total_amount = invoice.total_amount;

        const jsonString = JSON.stringify(cleanPayload, null, 2);
        const blob = new Blob([jsonString], { type: "application/json" });
        const url = URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();

        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        setNotification({
            message: `Downloaded Clean ${prefix === 'signed' ? 'Signed' : 'Draft'} JSON`,
            type: 'success'
        });
    };

    if (isLoading) return <LoadingState />;
    if (isError) return <ErrorState />;

    return (
        <div className="space-y-8 relative">

            {/* Toast Notification */}
            <Toast notification={notification} onClose={() => setNotification(null)} />

            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-200 pb-6">
                <div>
                    <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Invoices</h1>
                    <p className="text-slate-500 mt-2 text-sm">
                        Manage your outgoing financial documents and monitor ASP validation status.
                    </p>
                </div>

                <Link href="/create">
                    <button className="inline-flex items-center justify-center px-5 py-2.5 bg-blue-600 text-white text-sm font-semibold rounded-lg hover:bg-blue-700 focus:ring-4 focus:ring-blue-100 transition-all shadow-sm">
                        <Plus className="w-5 h-5 mr-2" />
                        Create Invoice
                    </button>
                </Link>
            </div>

            {/* Main Table Card */}
            <div className="bg-white rounded-xl shadow-[0_2px_10px_-3px_rgba(6,81,237,0.1)] border border-slate-100 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50/50 text-slate-500 font-semibold border-b border-slate-200">
                            <tr>
                                <th className="px-6 py-4 whitespace-nowrap">Status</th>
                                <th className="px-6 py-4 whitespace-nowrap">Reference / Date</th>
                                <th className="px-6 py-4 whitespace-nowrap">Summary</th>
                                <th className="px-6 py-4 whitespace-nowrap">Parties</th>
                                <th className="px-6 py-4 whitespace-nowrap text-right">Total</th>
                                <th className="px-6 py-4 whitespace-nowrap text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {/* USE SORTED INVOICES HERE */}
                            {sortedInvoices?.map((inv) => (
                                <tr key={inv._id} className="group hover:bg-slate-50/80 transition-colors">

                                    {/* Status */}
                                    <td className="px-6 py-4">
                                        <StatusBadge status={inv.status} />
                                    </td>

                                    {/* ID & Date */}
                                    <td className="px-6 py-4">
                                        <div className="flex flex-col">
                                            <span className="font-mono text-xs text-slate-500">#{inv._id.slice(-6).toUpperCase()}</span>
                                            <div className="flex items-center text-xs text-slate-400 mt-1">
                                                <Calendar className="w-3 h-3 mr-1" />
                                                {new Date(inv.created_at).toLocaleDateString()}
                                            </div>
                                        </div>
                                    </td>

                                    {/* Summary */}
                                    <td className="px-6 py-4">
                                        <div className="flex items-center">
                                            <div className="p-2 bg-slate-100 rounded-lg mr-3">
                                                <FileText className="w-4 h-4 text-slate-500" />
                                            </div>
                                            <div>
                                                <div className="font-medium text-slate-900 truncate max-w-[150px]">
                                                    {inv.items[0]?.description || "No items"}
                                                </div>
                                                {inv.items.length > 1 && (
                                                    <div className="text-xs text-slate-500">
                                                        + {inv.items.length - 1} more items
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </td>

                                    {/* Parties */}
                                    <td className="px-6 py-4">
                                        <div className="text-xs space-y-1">
                                            <div className="flex items-center gap-1">
                                                <span className="text-slate-400 w-12">From:</span>
                                                <span className="font-medium text-slate-700">{inv.sender_id}</span>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <span className="text-slate-400 w-12">To:</span>
                                                <span className="font-medium text-slate-700">{inv.receiver_id}</span>
                                            </div>
                                        </div>
                                    </td>

                                    {/* Total Amount */}
                                    <td className="px-6 py-4 text-right">
                                        <span className="font-bold text-slate-900 font-mono">
                                            {inv.currency} {Number(inv.total_amount).toFixed(2)}
                                        </span>
                                    </td>

                                    {/* Actions */}
                                    <td className="px-6 py-4 text-right">
                                        <div className="flex items-center justify-end gap-2">

                                            {/* --- DOWNLOAD BUTTON --- */}
                                            <button
                                                onClick={() => handleDownloadJson(inv)}
                                                disabled={inv.status === "FAILED"}
                                                className={`p-2 rounded-md transition-colors ${inv.status === "FAILED"
                                                    ? "text-slate-300 cursor-not-allowed"
                                                    : "text-slate-400 hover:text-blue-600 hover:bg-blue-50"
                                                    }`}
                                                title={
                                                    inv.status === "FAILED" ? "Cannot download rejected invoice" :
                                                        inv.status === "SUCCESS" ? "Download Signed JSON" :
                                                            "Download Draft JSON"
                                                }
                                            >
                                                <Download className="w-4 h-4" />
                                            </button>

                                            <div className="w-px h-4 bg-slate-200 mx-1"></div>

                                            {/* EDIT */}
                                            {inv.status === "SUCCESS" ? (
                                                <button
                                                    disabled
                                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-50 rounded-md cursor-not-allowed border border-transparent"
                                                    title="Immutable"
                                                >
                                                    <Pencil className="w-3.5 h-3.5" /> Edit
                                                </button>
                                            ) : (
                                                <Link href={`/dashboard/${inv._id}`}>
                                                    <button
                                                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-600 rounded-md transition-all shadow-sm"
                                                        title="Edit Draft"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" /> Edit
                                                    </button>
                                                </Link>
                                            )}

                                            {/* VALIDATE */}
                                            {inv.status !== "SUCCESS" && (
                                                <button
                                                    onClick={() => validateMutation.mutate(inv._id)}
                                                    disabled={validatingId === inv._id}
                                                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md disabled:opacity-50 transition-colors ml-2"
                                                >
                                                    {validatingId === inv._id ? (
                                                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                                    ) : (
                                                        <CheckCircle className="w-3.5 h-3.5" />
                                                    )}
                                                    {validatingId === inv._id ? "Processing..." : "Validate"}
                                                </button>
                                            )}

                                            {/* DELETE */}
                                            <button
                                                onClick={() => {
                                                    if (confirm('Are you sure you want to delete this draft?')) {
                                                        deleteMutation.mutate(inv._id)
                                                    }
                                                }}
                                                disabled={inv.status === "SUCCESS"}
                                                className={`p-2 rounded-md transition-colors ml-2 ${inv.status === "SUCCESS"
                                                    ? "text-slate-200 cursor-not-allowed"
                                                    : "text-slate-400 hover:text-red-600 hover:bg-red-50"
                                                    }`}
                                                title={inv.status === "SUCCESS" ? "Immutable: Cannot Delete" : "Delete Draft"}
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}

                            {invoices?.length === 0 && (
                                <EmptyState />
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

// --- SUB COMPONENTS (UNCHANGED) ---

function Toast({ notification, onClose }: { notification: any, onClose: () => void }) {
    if (!notification) return null;
    return (
        <div className={`fixed top-4 right-4 z-50 px-6 py-4 rounded-lg shadow-lg border flex items-center gap-3 animate-in slide-in-from-top-5 duration-300 ${notification.type === 'success' ? 'bg-white border-green-200 text-green-800' : 'bg-white border-red-200 text-red-800'
            }`}>
            {notification.type === 'success' ? <CheckCircle className="w-5 h-5 text-green-600" /> : <AlertCircle className="w-5 h-5 text-red-600" />}
            <div>
                <p className="font-semibold text-sm">{notification.type === 'success' ? 'Success' : 'Error'}</p>
                <p className="text-sm opacity-90">{notification.message}</p>
            </div>
            <button onClick={onClose} className="ml-4 opacity-50 hover:opacity-100"><X className="w-4 h-4" /></button>
        </div>
    );
}

function StatusBadge({ status }: { status: string }) {
    const styles: Record<string, string> = {
        RECEIVED: "bg-slate-100 text-slate-600 border-slate-200",
        SUCCESS: "bg-emerald-50 text-emerald-700 border-emerald-200 ring-1 ring-emerald-600/10",
        FAILED: "bg-rose-50 text-rose-700 border-rose-200 ring-1 ring-rose-600/10",
    };

    const icon = {
        RECEIVED: null,
        SUCCESS: <CheckCircle className="w-3 h-3 mr-1.5" />,
        FAILED: <AlertCircle className="w-3 h-3 mr-1.5" />
    };

    const currentStyle = styles[status] || styles.RECEIVED;

    return (
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${currentStyle}`}>
            {icon[status as keyof typeof icon]}
            {status}
        </span>
    );
}

function EmptyState() {
    return (
        <tr>
            <td colSpan={6} className="px-6 py-16 text-center">
                <div className="flex flex-col items-center justify-center max-w-sm mx-auto">
                    <div className="p-4 bg-slate-50 rounded-full mb-4">
                        <FileText className="w-8 h-8 text-slate-300" />
                    </div>
                    <h3 className="text-slate-900 font-medium mb-1">No invoices yet</h3>
                    <p className="text-slate-500 text-sm mb-4">Create your first invoice to verify the ASP connection.</p>
                    <Link href="/create">
                        <button className="text-blue-600 text-sm font-semibold hover:underline">
                            Create Invoice &rarr;
                        </button>
                    </Link>
                </div>
            </td>
        </tr>
    );
}

function LoadingState() {
    return (
        <div className="flex h-[60vh] flex-col items-center justify-center space-y-4">
            <Loader2 className="w-10 h-10 animate-spin text-blue-600" />
            <p className="text-slate-500 text-sm animate-pulse">Syncing with ASP Backend...</p>
        </div>
    );
}

function ErrorState() {
    return (
        <div className="p-6 rounded-xl bg-white border border-rose-100 shadow-sm flex items-start gap-4">
            <div className="p-2 bg-rose-50 rounded-lg">
                <AlertCircle className="w-6 h-6 text-rose-600" />
            </div>
            <div>
                <h3 className="font-semibold text-slate-900">Connection Error</h3>
                <p className="text-sm text-slate-500 mt-1">
                    Could not reach the Flask Backend. Ensure your Python server is running on port 5000.
                </p>
            </div>
        </div>
    );
}