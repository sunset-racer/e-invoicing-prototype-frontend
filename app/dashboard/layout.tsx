import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "Dashboard | ASP Portal",
    description: "Manage your e-invoices",
};

export default function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-slate-50">
            {/* You could add a <Sidebar /> or <TopNav /> here in the future.
         For now, it provides the consistent central container.
      */}
            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                {children}
            </main>
        </div>
    );
}