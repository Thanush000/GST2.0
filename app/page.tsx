'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { 
  Bot, 
  FileSpreadsheet, 
  Sparkles, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  FileText,
  Download,
  Building2,
  Users,
  Upload,
  Zap,
  Filter,
  Database,
  FileCode
} from 'lucide-react';
import { generateNoticeReply } from '@/lib/gemini';
import { useAuth } from '@/lib/auth-context';
import { reconcileData, parseGstr2bJson, parseBooksJson, InvoiceItem } from '@/lib/reconciliation-engine';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

// Initial default dataset loaded from project files (govt_portal_data.json + internal_books_data.json)
const defaultGovtGstr2b = {
  "data": {
    "b2b": [
      {
        "ctin": "27GUEST1234",
        "inv": [
          {
            "inum": "LIVE-TEST-001",
            "dt": "01-03-2026",
            "val": 1526,
            "itc_details": { "txval": 1000, "iamt": 1526 }
          }
        ]
      },
      {
        "ctin": "07GLOBEX999",
        "inv": [
          {
            "inum": "LIVE-TEST-002",
            "dt": "05-03-2026",
            "val": 2500,
            "itc_details": { "txval": 2000, "iamt": 2000 }
          }
        ]
      }
    ]
  }
};

const defaultBooksData = [
  { "invoice_no": "LIVE-TEST-001", "supplier": "27GUEST1234 (Acme Corp)", "tax_amount": 1526, "date": "2026-03-01" },
  { "invoice_no": "LIVE-TEST-002", "supplier": "07GLOBEX999 (Globex Inc)", "tax_amount": 2000, "date": "2026-03-05" },
  { "invoice_no": "INF-404", "supplier": "Infotech Systems", "tax_amount": 45000, "date": "2026-03-12" },
  { "invoice_no": "AJ-99", "supplier": "Airtel / Jio", "tax_amount": 2100, "date": "2026-03-15" }
];

export default function HomePage() {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab] = useState<'reconcile' | 'notice' | 'database'>('reconcile');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'MATCHED' | 'MISMATCH'>('ALL');
  
  // Raw Data States
  const [gstr2bRaw, setGstr2bRaw] = useState<unknown>(defaultGovtGstr2b);
  const [booksRaw, setBooksRaw] = useState<unknown>(defaultBooksData);
  
  // Reconciled List
  const [reconciledItems, setReconciledItems] = useState<InvoiceItem[]>(() => {
    return reconcileData(parseBooksJson(defaultBooksData), parseGstr2bJson(defaultGovtGstr2b));
  });

  const [isReconciling, setIsReconciling] = useState(false);
  const [activeScenarioName, setActiveScenarioName] = useState('Standard Portal vs Books');

  // AI Notice State
  const [noticeGstin, setNoticeGstin] = useState('27GUEST1234');
  const [noticeText, setNoticeText] = useState('Discrepancy in GSTR-3B vs GSTR-2B ITC claim for March 2026 under Section 61 of CGST Act');
  const [noticeInv, setNoticeInv] = useState('LIVE-TEST-001 (Tax Amt ₹1,526)');
  const [aiDraft, setAiDraft] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // File Upload Handlers
  const handleGstr2bUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const json = JSON.parse(evt.target?.result as string);
        setGstr2bRaw(json);
        const parsedG2b = parseGstr2bJson(json);
        const parsedBooks = parseBooksJson(booksRaw);
        setReconciledItems(reconcileData(parsedBooks, parsedG2b));
        setActiveScenarioName(`Custom GSTR-2B (${file.name})`);
      } catch {
        alert('Invalid GSTR-2B JSON file format');
      }
    };
    reader.readAsText(file);
  };

  const handleBooksUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const json = JSON.parse(evt.target?.result as string);
        setBooksRaw(json);
        const parsedG2b = parseGstr2bJson(gstr2bRaw);
        const parsedBooks = parseBooksJson(json);
        setReconciledItems(reconcileData(parsedBooks, parsedG2b));
        setActiveScenarioName(`Custom Books (${file.name})`);
      } catch {
        alert('Invalid Books JSON file format');
      }
    };
    reader.readAsText(file);
  };

  // Preset Scenario Loaders
  const loadScenarioMatched = () => {
    setIsReconciling(true);
    const books = [
      { "invoice_no": "LIVE-TEST-001", "supplier_name": "Acme Corp", "tax_amount": 1526.0 },
      { "invoice_no": "LIVE-TEST-002", "supplier_name": "Globex Inc", "tax_amount": 2000.0 }
    ];
    setGstr2bRaw(defaultGovtGstr2b);
    setBooksRaw(books);
    setReconciledItems(reconcileData(parseBooksJson(books), parseGstr2bJson(defaultGovtGstr2b)));
    setActiveScenarioName('Scenario 1: Full Match (test_books.json)');
    setTimeout(() => setIsReconciling(false), 300);
  };

  const loadScenarioMismatch = () => {
    setIsReconciling(true);
    const booksMismatch = [
      { "invoice_no": "LIVE-TEST-001", "supplier_name": "27GUEST1234", "tax_amount": 1000.0 },
      { "invoice_no": "LIVE-TEST-002", "supplier_name": "Globex Inc", "tax_amount": 2500.0 }
    ];
    setGstr2bRaw(defaultGovtGstr2b);
    setBooksRaw(booksMismatch);
    setReconciledItems(reconcileData(parseBooksJson(booksMismatch), parseGstr2bJson(defaultGovtGstr2b)));
    setActiveScenarioName('Scenario 2: Tax Amount Mismatch (test_books_missmatch.json)');
    setTimeout(() => setIsReconciling(false), 300);
  };

  const loadScenarioDemo = () => {
    setIsReconciling(true);
    const demo = [
      { "Party Name": "Logistics Pro", "Books Amount": 45000, "GSTR-2B Amount": 45000, "Invoice No": "LP-101" },
      { "Party Name": "Global Tech", "Books Amount": 12500, "GSTR-2B Amount": 1250, "Invoice No": "GT-55" },
      { "Party Name": "Airtel/Jio", "Books Amount": 2100, "GSTR-2B Amount": 2100, "Invoice No": "AJ-99" }
    ];
    const gstr2bDemo = {
      b2b: [
        { ctin: "27LOGISTIC", inv: [{ inum: "LP-101", val: 45000 }] },
        { ctin: "07GLOBALTECH", inv: [{ inum: "GT-55", val: 1250 }] },
        { ctin: "27AIRTELJIO", inv: [{ inum: "AJ-99", val: 2100 }] }
      ]
    };
    setGstr2bRaw(gstr2bDemo);
    setBooksRaw(demo);
    setReconciledItems(reconcileData(parseBooksJson(demo), parseGstr2bJson(gstr2bDemo)));
    setActiveScenarioName('Scenario 3: Demo Dataset (demo_data.json)');
    setTimeout(() => setIsReconciling(false), 300);
  };

  const sendToAiAssistant = (item: InvoiceItem) => {
    setNoticeGstin(item.supplierGstin);
    setNoticeInv(`${item.invoiceNo} (Books Tax ₹${item.booksTax} vs GSTR-2B ₹${item.gstr2bTax})`);
    setNoticeText(`Notice under Section 61 CGST Act: Tax discrepancy detected for invoice ${item.invoiceNo}. Books claimed ₹${item.booksTax}, whereas GSTR-2B reports ₹${item.gstr2bTax}.`);
    setActiveTab('notice');
  };

  const handleGenerateNoticeReply = async () => {
    setIsGenerating(true);
    try {
      const draft = await generateNoticeReply(noticeText, noticeGstin, noticeInv);
      setAiDraft(draft);
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const exportPDFReport = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('GST 2.0 - GSTR-2B vs Purchase Register Audit Report', 14, 18);
    doc.setFontSize(9);
    doc.text(`Scenario: ${activeScenarioName} | Date: ${new Date().toLocaleDateString()}`, 14, 25);

    const tableColumn = ["Invoice No", "Supplier / GSTIN", "Books Tax (₹)", "GSTR-2B Tax (₹)", "Diff (₹)", "Status"];
    const tableRows = reconciledItems.map(item => [
      item.invoiceNo,
      item.supplierGstin,
      item.booksTax.toLocaleString('en-IN'),
      item.gstr2bTax.toLocaleString('en-IN'),
      item.difference.toLocaleString('en-IN'),
      item.status
    ]);

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 30,
      headStyles: { fillColor: [37, 99, 235] },
    });

    doc.save(`GST_2.0_Reconciliation_${Date.now()}.pdf`);
  };

  const filteredList = reconciledItems.filter(item => {
    if (filterStatus === 'MATCHED') return item.status === 'Matched';
    if (filterStatus === 'MISMATCH') return item.status !== 'Matched';
    return true;
  });

  const totalBooksTax = reconciledItems.reduce((acc, curr) => acc + curr.booksTax, 0);
  const totalGstr2bTax = reconciledItems.reduce((acc, curr) => acc + curr.gstr2bTax, 0);
  const matchedCount = reconciledItems.filter(d => d.status === 'Matched').length;
  const mismatchCount = reconciledItems.filter(d => d.status !== 'Matched').length;

  return (
    <div className="min-h-screen flex flex-col bg-[#090d16] text-slate-100">
      {/* Top Navbar */}
      <header className="border-b border-slate-800 bg-[#0d1322]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-blue-400 via-indigo-300 to-purple-400 bg-clip-text text-transparent">
                GST 2.0 AI
              </span>
              <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                Auditor Workspace
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center space-x-1">
            <button 
              onClick={() => setActiveTab('reconcile')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'reconcile' 
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 inline mr-2" />
              Reconciliation Engine
            </button>
            <button 
              onClick={() => setActiveTab('notice')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'notice' 
                  ? 'bg-purple-600/20 text-purple-400 border border-purple-500/30' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Bot className="w-4 h-4 inline mr-2" />
              AI Notice Assistant
            </button>
            <button 
              onClick={() => setActiveTab('database')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'database' 
                  ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30' 
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/50'
              }`}
            >
              <Building2 className="w-4 h-4 inline mr-2" />
              Client Database
            </button>
          </nav>

          <div className="flex items-center space-x-3">
            {user ? (
              <div className="flex items-center space-x-3">
                <Link
                  href="/dashboard"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-blue-600/20 text-blue-400 border border-blue-500/30 hover:bg-blue-600/30 transition-all flex items-center gap-1.5"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Dashboard ({user.role})</span>
                </Link>
                <button
                  onClick={logout}
                  className="text-xs px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link 
                href="/login"
                className="px-4 py-2 rounded-lg text-sm font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:from-blue-500 hover:to-indigo-500 transition-all shadow-md shadow-blue-500/25 flex items-center"
              >
                <Users className="w-4 h-4 mr-2" />
                Sign In / Portal
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Tab 1: Reconciliation Engine */}
        {activeTab === 'reconcile' && (
          <div className="space-y-6">
            
            {/* Preset Test Datasets & Custom Upload Controls */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Upload GSTR-2B Dropzone */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between space-y-3">
                <div className="flex items-center space-x-2">
                  <FileCode className="w-4 h-4 text-purple-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">1. GSTR-2B JSON Upload</span>
                </div>
                <p className="text-[11px] text-slate-400">Upload official GSTR-2B JSON file from Government Portal</p>
                <label className="cursor-pointer py-2 px-3 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-semibold flex items-center justify-center gap-2 transition-all">
                  <Upload className="w-3.5 h-3.5" />
                  Select GSTR-2B JSON
                  <input type="file" accept=".json" onChange={handleGstr2bUpload} className="hidden" />
                </label>
              </div>

              {/* Upload Books Dropzone */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 flex flex-col justify-between space-y-3">
                <div className="flex items-center space-x-2">
                  <FileSpreadsheet className="w-4 h-4 text-blue-400" />
                  <span className="text-xs font-bold text-white uppercase tracking-wider">2. Purchase Books Upload</span>
                </div>
                <p className="text-[11px] text-slate-400">Upload internal accounting purchase register JSON</p>
                <label className="cursor-pointer py-2 px-3 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-xs font-semibold flex items-center justify-center gap-2 transition-all">
                  <Upload className="w-3.5 h-3.5" />
                  Select Purchase Books JSON
                  <input type="file" accept=".json" onChange={handleBooksUpload} className="hidden" />
                </label>
              </div>

              {/* Quick Scenarios */}
              <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                <span className="text-xs font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" /> Load Test Datasets
                </span>
                <div className="grid grid-cols-1 gap-1.5">
                  <button
                    onClick={loadScenarioMatched}
                    className="text-left px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-[11px] font-semibold text-emerald-400 border border-slate-800 transition-all flex items-center justify-between"
                  >
                    <span>🎯 Scenario 1: Test Match</span>
                    <span className="text-[10px] text-slate-500">test_books.json</span>
                  </button>
                  <button
                    onClick={loadScenarioMismatch}
                    className="text-left px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-[11px] font-semibold text-rose-400 border border-slate-800 transition-all flex items-center justify-between"
                  >
                    <span>⚠️ Scenario 2: Tax Mismatch</span>
                    <span className="text-[10px] text-slate-500">test_books_missmatch.json</span>
                  </button>
                  <button
                    onClick={loadScenarioDemo}
                    className="text-left px-3 py-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-[11px] font-semibold text-blue-400 border border-slate-800 transition-all flex items-center justify-between"
                  >
                    <span>💼 Scenario 3: Demo Data</span>
                    <span className="text-[10px] text-slate-500">demo_data.json</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Current Active Scenario Badge */}
            <div className="flex items-center justify-between bg-slate-950 px-4 py-2 rounded-xl border border-slate-800/80 text-xs">
              <div className="flex items-center space-x-2">
                {isReconciling ? (
                  <RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" />
                ) : (
                  <Database className="w-3.5 h-3.5 text-blue-400" />
                )}
                <span className="text-slate-400">Active Test Scenario:</span>
                <strong className="text-white font-mono">{activeScenarioName}</strong>
              </div>
              <span className="text-slate-400">{reconciledItems.length} Records Analyzed</span>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <p className="text-xs text-slate-400 font-medium">Invoices Reconciled</p>
                <p className="text-2xl font-extrabold text-white">{reconciledItems.length}</p>
                <div className="text-xs text-blue-400 flex items-center">
                  <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Active Audit Engine
                </div>
              </div>
              <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <p className="text-xs text-slate-400 font-medium">Books Purchase Tax</p>
                <p className="text-2xl font-extrabold text-blue-400">₹{totalBooksTax.toLocaleString('en-IN')}</p>
                <p className="text-xs text-slate-500">Internal Books Total</p>
              </div>
              <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <p className="text-xs text-slate-400 font-medium">GSTR-2B Available ITC</p>
                <p className="text-2xl font-extrabold text-purple-400">₹{totalGstr2bTax.toLocaleString('en-IN')}</p>
                <p className="text-xs text-slate-500">Portal Total</p>
              </div>
              <div className="p-5 rounded-xl bg-slate-900/80 border border-slate-800 space-y-1">
                <p className="text-xs text-slate-400 font-medium">Matching Breakdown</p>
                <p className="text-2xl font-extrabold text-amber-400">
                  {matchedCount} Matched / {mismatchCount} Mismatch
                </p>
                <div className="text-xs text-amber-400/80 flex items-center">
                  <AlertTriangle className="w-3.5 h-3.5 mr-1" /> CA Action Required
                </div>
              </div>
            </div>

            {/* Actions & Filters Bar */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/60 p-4 rounded-xl border border-slate-800">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5 mr-2">
                  <Filter className="w-3.5 h-3.5" /> Filter Status:
                </span>
                <button
                  onClick={() => setFilterStatus('ALL')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all border ${
                    filterStatus === 'ALL'
                      ? 'bg-blue-600/20 border-blue-500 text-blue-400'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  All ({reconciledItems.length})
                </button>
                <button
                  onClick={() => setFilterStatus('MATCHED')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all border ${
                    filterStatus === 'MATCHED'
                      ? 'bg-emerald-600/20 border-emerald-500 text-emerald-400'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Matched ({matchedCount})
                </button>
                <button
                  onClick={() => setFilterStatus('MISMATCH')}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all border ${
                    filterStatus === 'MISMATCH'
                      ? 'bg-rose-600/20 border-rose-500 text-rose-400'
                      : 'bg-slate-950 border-slate-800 text-slate-400'
                  }`}
                >
                  Mismatches ({mismatchCount})
                </button>
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={exportPDFReport}
                  className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center transition-all shadow-md shadow-blue-600/20"
                >
                  <Download className="w-3.5 h-3.5 mr-2" />
                  Export Audit PDF
                </button>
              </div>
            </div>

            {/* Reconciliation Table */}
            <div className="rounded-xl border border-slate-800 overflow-hidden bg-slate-900/40">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm text-slate-300">
                  <thead className="bg-slate-950 text-xs uppercase font-semibold text-slate-400 border-b border-slate-800">
                    <tr>
                      <th className="px-6 py-3.5">Invoice #</th>
                      <th className="px-6 py-3.5">Supplier / GSTIN</th>
                      <th className="px-6 py-3.5 text-right">Books Tax (₹)</th>
                      <th className="px-6 py-3.5 text-right">GSTR-2B Tax (₹)</th>
                      <th className="px-6 py-3.5 text-right">Diff (₹)</th>
                      <th className="px-6 py-3.5">Reconciliation Status</th>
                      <th className="px-6 py-3.5 text-right">Notice Defense</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredList.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-800/40 transition-colors">
                        <td className="px-6 py-4 font-mono text-xs font-bold text-blue-300">{row.invoiceNo}</td>
                        <td className="px-6 py-4 font-medium text-white">{row.supplierGstin}</td>
                        <td className="px-6 py-4 text-right font-mono font-semibold text-white">
                          ₹{row.booksTax.toLocaleString('en-IN')}
                        </td>
                        <td className="px-6 py-4 text-right font-mono font-semibold text-slate-200">
                          ₹{row.gstr2bTax.toLocaleString('en-IN')}
                        </td>
                        <td className={`px-6 py-4 text-right font-mono font-bold ${row.difference !== 0 ? 'text-rose-400' : 'text-slate-400'}`}>
                          ₹{row.difference.toLocaleString('en-IN')}
                        </td>
                        <td className="px-6 py-4">
                          {row.status === 'Matched' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Matched
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                              <AlertTriangle className="w-3.5 h-3.5" /> {row.status}
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-right">
                          {row.status !== 'Matched' ? (
                            <button
                              onClick={() => sendToAiAssistant(row)}
                              className="px-3 py-1 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 text-purple-300 border border-purple-500/30 text-xs font-semibold inline-flex items-center transition-all"
                            >
                              <Bot className="w-3 h-3 mr-1" />
                              Draft AI Reply
                            </button>
                          ) : (
                            <span className="text-xs text-slate-500 font-mono">No Action Needed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: AI Notice Assistant */}
        {activeTab === 'notice' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-6">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center border border-purple-500/30">
                  <Bot className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-white">AI Notice Reply Generator</h2>
                  <p className="text-xs text-slate-400">Powered by Gemini AI for GST Legal Compliance</p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    GSTIN Number
                  </label>
                  <input 
                    type="text"
                    value={noticeGstin}
                    onChange={(e) => setNoticeGstin(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-purple-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Notice Description / Scrutiny Details
                  </label>
                  <textarea 
                    rows={3}
                    value={noticeText}
                    onChange={(e) => setNoticeText(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-purple-500 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                    Invoice Details & Mismatch Evidence
                  </label>
                  <input 
                    type="text"
                    value={noticeInv}
                    onChange={(e) => setNoticeInv(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg bg-slate-950 border border-slate-800 text-white text-sm focus:outline-none focus:border-purple-500 transition-all"
                  />
                </div>

                <button
                  onClick={handleGenerateNoticeReply}
                  disabled={isGenerating}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-sm shadow-lg shadow-purple-600/25 flex items-center justify-center transition-all"
                >
                  {isGenerating ? (
                    <>
                      <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      Generating Legal Reply with Gemini AI...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 mr-2" />
                      Generate Professional Legal Reply
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 flex flex-col space-y-4">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-purple-400" />
                  Generated Legal Response Draft
                </h3>
                {aiDraft && (
                  <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-medium">
                    Ready to Export
                  </span>
                )}
              </div>

              <div className="flex-1 bg-slate-950 rounded-xl p-4 border border-slate-800/80 font-mono text-xs text-slate-300 whitespace-pre-wrap overflow-y-auto max-h-[420px]">
                {aiDraft || (
                  <div className="h-64 flex flex-col items-center justify-center text-slate-500 text-center space-y-2">
                    <Bot className="w-8 h-8 text-slate-600 mb-2" />
                    <p>Click &quot;Generate Professional Legal Reply&quot; to draft an AI-assisted defense response.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Database View */}
        {activeTab === 'database' && (
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-slate-900/80 border border-slate-800 space-y-4">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-400" />
                Registered Clients & Notices Database (Supabase Schema)
              </h2>
              <p className="text-xs text-slate-400">
                Connected to Supabase PostgreSQL database tables (<code className="text-indigo-300">clients</code>, <code className="text-indigo-300">invoices</code>, <code className="text-indigo-300">notices</code>).
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-white">Client 1: Acme Logistics</span>
                    <span className="text-xs text-blue-400 font-mono">27GUEST1234</span>
                  </div>
                  <div className="text-xs text-slate-400 space-y-1">
                    <p>Contact: logistics@acme.com</p>
                    <p>Pending Notices: 1 (Section 61 Scrutiny)</p>
                    <p>Status: Active Client</p>
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-bold text-white">Client 2: Globex Enterprises</span>
                    <span className="text-xs text-blue-400 font-mono">07GLOBEX999</span>
                  </div>
                  <div className="text-xs text-slate-400 space-y-1">
                    <p>Contact: accounts@globex.in</p>
                    <p>Pending Notices: 0</p>
                    <p>Status: Active Client</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
