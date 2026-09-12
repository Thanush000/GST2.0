'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Building2, 
  FileSpreadsheet, 
  AlertTriangle, 
  CheckCircle2, 
  ArrowUpRight, 
  Plus, 
  FileText,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Welcome Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-r from-blue-900/40 via-indigo-900/30 to-purple-900/40 border border-blue-500/20 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold uppercase tracking-wider">
            Role: {user?.role || 'Admin'}
          </span>
          <h1 className="text-2xl font-extrabold text-white mt-1">
            Welcome back, {user?.email?.split('@')[0] || 'CA Practitioner'}!
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            GST 2.0 Audit Workspace • Live Supabase Connected Client Database
          </p>
        </div>
        <Link
          href="/"
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center shadow-lg shadow-blue-600/20 transition-all"
        >
          <FileSpreadsheet className="w-4 h-4 mr-2" />
          Launch Reconciliation Workspace
        </Link>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400 font-medium">Assigned Clients</p>
          <p className="text-2xl font-extrabold text-white">12</p>
          <p className="text-xs text-emerald-400 flex items-center">
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Active CA Accounts
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400 font-medium">Active GST Notices</p>
          <p className="text-2xl font-extrabold text-amber-400">3</p>
          <p className="text-xs text-amber-400 flex items-center">
            <Clock className="w-3.5 h-3.5 mr-1" /> Replies Pending
          </p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400 font-medium">March 2026 ITC Claimed</p>
          <p className="text-2xl font-extrabold text-blue-400">₹3,45,200</p>
          <p className="text-xs text-slate-400">From GSTR-2B</p>
        </div>

        <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
          <p className="text-xs text-slate-400 font-medium">Audit Compliance Score</p>
          <p className="text-2xl font-extrabold text-emerald-400">98.4%</p>
          <p className="text-xs text-emerald-400 flex items-center">
            <ShieldCheck className="w-3.5 h-3.5 mr-1" /> Low Risk Profile
          </p>
        </div>
      </div>

      {/* Client List Table */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Building2 className="w-4 h-4 text-blue-400" />
            Client Directory & GSTIN Tracker
          </h2>
        </div>

        <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-900/40">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950 text-xs uppercase font-semibold text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-6 py-3.5">Business Name</th>
                <th className="px-6 py-3.5">GSTIN</th>
                <th className="px-6 py-3.5">Contact Email</th>
                <th className="px-6 py-3.5">Pending Notices</th>
                <th className="px-6 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              <tr className="hover:bg-slate-800/40">
                <td className="px-6 py-4 font-semibold text-white">Acme Logistics Pvt Ltd</td>
                <td className="px-6 py-4 font-mono text-xs text-blue-400">27GUEST1234</td>
                <td className="px-6 py-4 text-xs text-slate-400">logistics@acme.com</td>
                <td className="px-6 py-4">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    1 Pending
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <Link href="/" className="text-xs text-blue-400 hover:text-blue-300 font-semibold inline-flex items-center">
                    Reconcile <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                  </Link>
                </td>
              </tr>
              <tr className="hover:bg-slate-800/40">
                <td className="px-6 py-4 font-semibold text-white">Globex Enterprises</td>
                <td className="px-6 py-4 font-mono text-xs text-blue-400">07GLOBEX999</td>
                <td className="px-6 py-4 text-xs text-slate-400">accounts@globex.in</td>
                <td className="px-6 py-4">
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    Clear
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <Link href="/" className="text-xs text-blue-400 hover:text-blue-300 font-semibold inline-flex items-center">
                    Reconcile <ArrowUpRight className="w-3.5 h-3.5 ml-1" />
                  </Link>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
