import Link from "next/link";
import { ArrowRight, ShieldCheck, FileText, Lock } from "lucide-react";

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50 relative overflow-hidden">

      {/* Background Decor (Subtle Grid) */}
      <div className="absolute inset-0 z-0 opacity-[0.03]"
        style={{ backgroundImage: 'radial-gradient(#475569 1px, transparent 1px)', backgroundSize: '32px 32px' }}>
      </div>

      <div className="flex-grow flex flex-col items-center justify-center px-4 relative z-10">

        {/* Hero Section */}
        <div className="text-center space-y-6 max-w-3xl mx-auto mt-20">

          <div className="inline-flex items-center px-4 py-1.5 rounded-full bg-blue-50 border border-blue-100 text-blue-700 text-sm font-semibold shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-700">
            <ShieldCheck className="w-4 h-4 mr-2" />
            ASP Accredited System
          </div>

          <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
            E-Invoicing <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Compliance</span> Portal
          </h1>

          <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
            A secure prototype demonstrating the full lifecycle of an Accredited Service Provider (ASP).
            Create, Sign, and Validate financial documents with regulatory integrity.
          </p>

          <div className="pt-4">
            <Link href="/dashboard">
              <button className="group relative inline-flex items-center px-8 py-4 bg-slate-900 text-white rounded-xl font-semibold text-lg hover:bg-slate-800 transition-all shadow-xl hover:shadow-2xl hover:-translate-y-1">
                Enter Dashboard
                <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
            </Link>
          </div>
        </div>

        {/* Features Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-20 max-w-5xl w-full">
          <FeatureCard
            icon={<FileText className="w-6 h-6 text-blue-600" />}
            title="Draft & Edit"
            desc="Create invoices in 'Received' state. Full mutability for corrections before submission."
          />
          <FeatureCard
            icon={<ShieldCheck className="w-6 h-6 text-emerald-600" />}
            title="ASP Validation"
            desc="Simulate ZATCA/PEPPOL clearance with a deterministic validation engine."
          />
          <FeatureCard
            icon={<Lock className="w-6 h-6 text-purple-600" />}
            title="Immutability"
            desc="Strict locking of records post-validation to ensure audit compliance."
          />
        </div>
      </div>

      {/* Footer */}
      <footer className="py-8 text-center text-slate-400 text-sm relative z-10">
        <p>© 2025 ASP Compliance Prototype. Built for Taxstar Technical Review.</p>
      </footer>
    </div>
  );
}

// Sub-component with proper types
function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="p-8 bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-100 transition-all duration-300 group">
      <div className="mb-5 bg-slate-50 w-14 h-14 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform duration-300 border border-slate-100">
        {icon}
      </div>
      <h3 className="text-lg font-bold text-slate-900 mb-3">{title}</h3>
      <p className="text-slate-500 leading-relaxed text-sm">{desc}</p>
    </div>
  );
}