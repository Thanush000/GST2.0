'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { useAuth } from '@/lib/auth-context';
import { Sparkles, LayoutDashboard, FileSpreadsheet, Bot, LogOut, User } from 'lucide-react';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen flex bg-[#090d16] text-slate-100">
        {/* Sidebar */}
        <aside className="w-64 border-r border-slate-800 bg-[#0d1322] flex flex-col justify-between p-4 hidden md:flex">
          <div className="space-y-6">
            <div className="flex items-center space-x-3 px-2">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <span className="text-lg font-bold bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                GST 2.0 CA Hub
              </span>
            </div>

            <nav className="space-y-1">
              <Link
                href="/dashboard"
                className="flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium bg-blue-600/20 text-blue-400 border border-blue-500/30"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>CA Dashboard</span>
              </Link>
              <Link
                href="/"
                className="flex items-center space-x-3 px-3 py-2.5 rounded-lg text-sm font-medium text-slate-400 hover:text-white hover:bg-slate-800/50"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span>Reconciliation Workspace</span>
              </Link>
            </nav>
          </div>

          <div className="border-t border-slate-800 pt-4 space-y-3">
            <div className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-800/80">
              <div className="flex items-center space-x-2">
                <User className="w-4 h-4 text-blue-400" />
                <div className="overflow-hidden">
                  <p className="text-xs font-semibold text-white truncate">{user?.email}</p>
                  <p className="text-[10px] text-slate-400 uppercase tracking-wider font-bold">
                    Role: {user?.role}
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 px-3 py-2 rounded-lg text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-all"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col">
          <header className="h-16 border-b border-slate-800 bg-[#0d1322]/80 backdrop-blur-md px-6 flex items-center justify-between">
            <h1 className="text-sm font-bold text-white flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4 text-blue-400" />
              Authenticated Portal Dashboard
            </h1>
            <div className="flex items-center space-x-3">
              <span className="text-xs text-slate-400">Logged in as: <strong className="text-blue-300">{user?.email}</strong></span>
              <button
                onClick={handleLogout}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
              >
                Sign Out
              </button>
            </div>
          </header>
          <main className="flex-1 p-6 overflow-y-auto">{children}</main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
