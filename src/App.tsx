/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Download, 
  Truck, 
  Calendar, 
  Clock, 
  User, 
  Hash, 
  DollarSign, 
  FileText,
  LayoutDashboard,
  Table as TableIcon,
  ChevronRight,
  Search,
  Phone,
  Camera,
  CreditCard,
  ExternalLink,
  Save,
  Upload
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { TripEntry, TripSummary, DriverProfile } from './types';

export default function App() {
  const [entries, setEntries] = useState<TripEntry[]>(() => {
    const saved = localStorage.getItem('trip_entries');
    return saved ? JSON.parse(saved) : [];
  });

  const [profiles, setProfiles] = useState<Record<string, DriverProfile>>(() => {
    const saved = localStorage.getItem('driver_profiles');
    return saved ? JSON.parse(saved) : {};
  });

  const [isAdding, setIsAdding] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<string | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [tempPhotoUrl, setTempPhotoUrl] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [shiftFilter, setShiftFilter] = useState<'All' | 'Day' | 'Night'>('All');
  const [view, setView] = useState<'table' | 'summary' | 'reports'>('summary');

  // Report state
  const [reportRange, setReportRange] = useState({
    start: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });

  // Form state
  const [formData, setFormData] = useState<Omit<TripEntry, 'id'>>({
    date: new Date().toISOString().split('T')[0],
    shift: 'Day',
    driverName: '',
    truckNumber: '',
    tripsCount: 1,
    perTripAmount: 20, // Default amount updated to 20 Taka
    remarks: ''
  });

  useEffect(() => {
    localStorage.setItem('trip_entries', JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    localStorage.setItem('driver_profiles', JSON.stringify(profiles));
  }, [profiles]);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const newEntry: TripEntry = {
      ...formData,
      id: crypto.randomUUID()
    };
    setEntries([newEntry, ...entries]);
    setIsAdding(false);
    // Keep some fields for convenience
    setFormData(prev => ({
      ...prev,
      remarks: ''
    }));
  };

  const deleteEntry = (id: string) => {
    setEntries(entries.filter(e => e.id !== id));
  };

  const updateProfile = (profile: DriverProfile) => {
    setProfiles(prev => ({
      ...prev,
      [profile.name]: profile
    }));
    setIsEditingProfile(false);
    setTempPhotoUrl('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setTempPhotoUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const filteredEntries = useMemo(() => {
    return entries.filter(e => {
      const matchesSearch = e.driverName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          e.truckNumber.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesShift = shiftFilter === 'All' || e.shift === shiftFilter;
      return matchesSearch && matchesShift;
    });
  }, [entries, searchTerm, shiftFilter]);

  const summaries = useMemo(() => {
    const map = new Map<string, TripSummary>();
    
    entries.forEach(e => {
      const key = `${e.driverName}-${e.truckNumber}`;
      const existing = map.get(key);
      const count = e.tripsCount ?? 1;
      if (existing) {
        existing.numberOfTrips += count;
        existing.totalAmount += (e.perTripAmount * count);
      } else {
        map.set(key, {
          driverName: e.driverName,
          truckNumber: e.truckNumber,
          numberOfTrips: count,
          totalAmount: (e.perTripAmount * count)
        });
      }
    });
    
    return Array.from(map.values());
  }, [entries]);

  const dailyStats = useMemo(() => {
    const map = new Map<string, number>();
    entries.forEach(e => {
      const count = e.tripsCount ?? 1;
      map.set(e.date, (map.get(e.date) || 0) + count);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [entries]);

  const reportSummaries = useMemo(() => {
    const map = new Map<string, { driverName: string; trips: number; amount: number }>();
    
    entries.forEach(e => {
      if (e.date >= reportRange.start && e.date <= reportRange.end) {
        const existing = map.get(e.driverName);
        const count = e.tripsCount ?? 1;
        if (existing) {
          existing.trips += count;
          existing.amount += (e.perTripAmount * count);
        } else {
          map.set(e.driverName, {
            driverName: e.driverName,
            trips: count,
            amount: (e.perTripAmount * count)
          });
        }
      }
    });
    
    return Array.from(map.values()).sort((a, b) => b.amount - a.amount);
  }, [entries, reportRange]);

  const totalTrips = entries.reduce((sum, e) => sum + (e.tripsCount ?? 1), 0);
  const totalAmount = entries.reduce((sum, e) => sum + (e.perTripAmount * (e.tripsCount ?? 1)), 0);
  const dayTrips = entries.filter(e => e.shift === 'Day').reduce((sum, e) => sum + (e.tripsCount ?? 1), 0);
  const nightTrips = entries.filter(e => e.shift === 'Night').reduce((sum, e) => sum + (e.tripsCount ?? 1), 0);

  const exportToCSV = () => {
    if (entries.length === 0) return;

    const headers = ['S.L', 'Date', 'Shift', 'Driver Name', 'Truck Number', 'Trips', 'Amount', 'Total', 'Remarks'];
    const csvRows = entries.map((e, idx) => [
      String(entries.length - idx).padStart(2, '0'),
      e.date,
      e.shift,
      `"${e.driverName.replace(/"/g, '""')}"`,
      `"${e.truckNumber.replace(/"/g, '""')}"`,
      e.tripsCount ?? 1,
      e.perTripAmount,
      (e.tripsCount ?? 1) * e.perTripAmount,
      `"${(e.remarks || '').replace(/"/g, '""')}"`
    ]);

    const csvContent = [
      headers.join(','),
      ...csvRows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `trip_log_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 lg:p-8">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-8 h-8 bg-[#141414] flex items-center justify-center rounded-sm">
                <Truck className="text-[#E4E3E0] w-5 h-5" />
              </div>
              <span className="text-[11px] font-mono uppercase tracking-widest opacity-50">Logistics Management System</span>
            </div>
            <h1 className="text-4xl lg:text-5xl font-serif italic tracking-tight">
              Haji Saber Ahmed Timber Co.
            </h1>
            <p className="mt-2 text-sm opacity-70 font-medium">
              CONTAINER YARD — Trip Summary for Empty Placement — <span className="underline decoration-1 underline-offset-4">January 2026</span>
            </p>
          </div>
          
          <div className="flex items-center gap-4">
            <button 
              onClick={exportToCSV}
              disabled={entries.length === 0}
              className="flex items-center gap-2 border border-[#141414] text-[#141414] px-6 py-3 rounded-sm hover:bg-[#141414] hover:text-[#E4E3E0] transition-all active:scale-95 font-medium disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <Download size={18} />
              Export CSV
            </button>
            <button 
              onClick={() => setIsAdding(true)}
              className="flex items-center gap-2 bg-[#141414] text-[#E4E3E0] px-6 py-3 rounded-sm hover:opacity-90 transition-all active:scale-95 font-medium"
            >
              <Plus size={18} />
              New Entry
            </button>
          </div>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="border-b border-[#141414] bg-white/30 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 divide-x divide-[#141414]">
          <div className="p-4 flex flex-col">
            <span className="text-[10px] font-mono uppercase opacity-50 mb-1">Total Trip</span>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-mono tabular-nums">{totalTrips}</span>
              <span className="text-[10px] opacity-50 font-mono">({dayTrips}D / {nightTrips}N)</span>
            </div>
          </div>
          <div className="p-4 flex flex-col">
            <span className="text-[10px] font-mono uppercase opacity-50 mb-1">Total Amount</span>
            <span className="text-2xl font-mono tabular-nums">৳ {totalAmount.toLocaleString()}</span>
          </div>
          <div className="p-4 flex flex-col">
            <span className="text-[10px] font-mono uppercase opacity-50 mb-1">Active Drivers</span>
            <span className="text-2xl font-mono tabular-nums">{new Set(entries.map(e => e.driverName)).size}</span>
          </div>
          <div className="p-4 flex flex-col">
            <span className="text-[10px] font-mono uppercase opacity-50 mb-1">System Status</span>
            <span className="text-sm font-medium flex items-center gap-2 text-emerald-700">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Automatic Counting Active
            </span>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto p-6 lg:p-8">
        {/* Controls */}
        <div className="flex flex-col md:flex-row gap-4 mb-8 items-center justify-between">
          <div className="flex bg-white/50 p-1 rounded-sm border border-[#141414]/10 w-full md:w-auto">
            <button 
              onClick={() => setView('table')}
              className={`flex items-center gap-2 px-4 py-2 rounded-sm text-sm font-medium transition-all ${view === 'table' ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-white/50'}`}
            >
              <TableIcon size={16} />
              Trip Log
            </button>
            <button 
              onClick={() => setView('summary')}
              className={`flex items-center gap-2 px-4 py-2 rounded-sm text-sm font-medium transition-all ${view === 'summary' ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-white/50'}`}
            >
              <LayoutDashboard size={16} />
              Driver Summary
            </button>
            <button 
              onClick={() => setView('reports')}
              className={`flex items-center gap-2 px-4 py-2 rounded-sm text-sm font-medium transition-all ${view === 'reports' ? 'bg-[#141414] text-[#E4E3E0]' : 'hover:bg-white/50'}`}
            >
              <FileText size={16} />
              Reports
            </button>
          </div>

          <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
            <div className="relative w-full md:w-48">
              <Clock className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30" size={16} />
              <select 
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value as any)}
                className="w-full bg-white/50 border border-[#141414]/20 rounded-sm py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-[#141414] appearance-none transition-colors"
              >
                <option value="All">All Shifts</option>
                <option value="Day">Day Shift</option>
                <option value="Night">Night Shift</option>
              </select>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30" size={16} />
              <input 
                type="text" 
                placeholder="Search driver or truck..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white/50 border border-[#141414]/20 rounded-sm py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-[#141414] transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white border border-[#141414] shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
          {view === 'table' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#141414] bg-[#141414]/5">
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60">S.L</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60">Date</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60">Shift</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60">Driver Name</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60">Truck No.</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-center">Trips</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-right">Amount</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-right">Total</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60">Remarks</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/10">
                  <AnimatePresence mode="popLayout">
                    {filteredEntries.map((entry, idx) => (
                      <motion.tr 
                        key={entry.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="hover:bg-[#141414]/5 transition-colors group"
                      >
                        <td className="p-4 font-mono text-sm opacity-40">{String(entries.length - idx).padStart(2, '0')}</td>
                        <td className="p-4 text-sm font-medium">{entry.date}</td>
                        <td className="p-4">
                          <span className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase tracking-tighter ${entry.shift === 'Day' ? 'bg-amber-100 text-amber-800' : 'bg-slate-800 text-slate-100'}`}>
                            {entry.shift}
                          </span>
                        </td>
                        <td className="p-4 text-sm font-medium">{entry.driverName}</td>
                        <td className="p-4 text-sm font-mono">{entry.truckNumber}</td>
                        <td className="p-4 text-center">
                          <span className="bg-[#141414]/5 px-2 py-1 rounded-sm font-mono text-xs">
                            {entry.tripsCount ?? 1}
                          </span>
                        </td>
                        <td className="p-4 text-sm font-mono text-right">৳ {entry.perTripAmount.toLocaleString()}</td>
                        <td className="p-4 text-sm font-mono text-right font-bold">৳ {((entry.tripsCount ?? 1) * entry.perTripAmount).toLocaleString()}</td>
                        <td className="p-4 text-sm opacity-70 italic">{entry.remarks || '—'}</td>
                        <td className="p-4 text-center">
                          <button 
                            onClick={() => deleteEntry(entry.id)}
                            className="p-2 text-red-600 opacity-0 group-hover:opacity-100 hover:bg-red-50 rounded-sm transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                  {filteredEntries.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-12 text-center opacity-30 italic">
                        No trip records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {view === 'summary' && (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#141414] bg-[#141414]/5">
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60">Driver Name</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60">Truck Number</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-center">Number of Trip</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-right">Total Amount</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-center">Profile</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/10">
                  {summaries.map((summary) => (
                    <tr key={`${summary.driverName}-${summary.truckNumber}`} className="hover:bg-[#141414]/5 transition-colors">
                      <td className="p-4 text-sm font-medium">{summary.driverName}</td>
                      <td className="p-4 text-sm font-mono">{summary.truckNumber}</td>
                      <td className="p-4 text-center">
                        <span className="bg-[#141414] text-[#E4E3E0] px-3 py-1 rounded-sm font-mono text-xs">
                          {summary.numberOfTrips}
                        </span>
                      </td>
                      <td className="p-4 text-sm font-mono text-right font-bold">৳ {summary.totalAmount.toLocaleString()}</td>
                      <td className="p-4 text-center">
                        <button 
                          onClick={() => setSelectedDriver(summary.driverName)}
                          className="p-2 hover:bg-[#141414] hover:text-[#E4E3E0] rounded-sm transition-all group"
                        >
                          <User size={16} className="group-hover:scale-110 transition-transform" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {summaries.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-12 text-center opacity-30 italic">
                        No summary data available.
                      </td>
                    </tr>
                  )}
                </tbody>
                {summaries.length > 0 && (
                  <tfoot className="bg-[#141414]/5 font-bold border-t-2 border-[#141414]">
                    <tr>
                      <td className="p-4 text-sm" colSpan={2}>GRAND TOTAL TRIP</td>
                      <td className="p-4 text-center">
                        <span className="bg-[#141414] text-[#E4E3E0] px-3 py-1 rounded-sm font-mono text-xs">
                          {totalTrips}
                        </span>
                      </td>
                      <td className="p-4 text-sm font-mono text-right">৳ {totalAmount.toLocaleString()}</td>
                      <td className="p-4 text-center text-[10px] font-mono opacity-50">100%</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            <div className="p-8 border-t border-[#141414]/10">
              <h3 className="text-lg font-serif italic mb-4 flex items-center gap-2">
                <Calendar size={20} />
                Daily Trip Breakdown
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-4">
                {dailyStats.map(([date, count]) => (
                  <div key={date} className="bg-white border border-[#141414] p-4 shadow-[2px_2px_0px_0px_rgba(20,20,20,1)]">
                    <div className="text-[10px] font-mono uppercase opacity-50 mb-1">{date}</div>
                    <div className="text-xl font-mono">{count} <span className="text-[10px] opacity-50">TRIPS</span></div>
                  </div>
                ))}
                {dailyStats.length === 0 && (
                  <div className="col-span-full p-8 text-center opacity-30 italic border border-dashed border-[#141414]/20">
                    No daily data available.
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {view === 'reports' && (
          <div className="p-8">
            <div className="flex flex-col md:flex-row justify-between items-center gap-6 mb-8">
              <div>
                <h2 className="text-2xl font-serif italic">Earnings Report</h2>
                <p className="text-sm opacity-50 font-mono">Summary of driver performance and payments</p>
              </div>
              <div className="flex items-center gap-4 bg-[#141414]/5 p-2 rounded-sm border border-[#141414]/10">
                <div className="flex items-center gap-2">
                  <Calendar size={14} className="opacity-50" />
                  <input 
                    type="date" 
                    value={reportRange.start}
                    onChange={e => setReportRange(prev => ({ ...prev, start: e.target.value }))}
                    className="bg-transparent text-sm font-mono focus:outline-none"
                  />
                </div>
                <span className="opacity-30">to</span>
                <div className="flex items-center gap-2">
                  <Calendar size={14} className="opacity-50" />
                  <input 
                    type="date" 
                    value={reportRange.end}
                    onChange={e => setReportRange(prev => ({ ...prev, end: e.target.value }))}
                    className="bg-transparent text-sm font-mono focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
              <div className="p-4 border border-[#141414]/10 bg-[#141414]/5 rounded-sm">
                <div className="text-[10px] font-mono uppercase opacity-50 mb-1">Period Total Trips</div>
                <div className="text-3xl font-mono">{reportSummaries.reduce((sum, s) => sum + s.trips, 0)}</div>
              </div>
              <div className="p-4 border border-[#141414]/10 bg-[#141414]/5 rounded-sm">
                <div className="text-[10px] font-mono uppercase opacity-50 mb-1">Period Total Earnings</div>
                <div className="text-3xl font-mono">৳ {reportSummaries.reduce((sum, s) => sum + s.amount, 0).toLocaleString()}</div>
              </div>
              <div className="p-4 border border-[#141414]/10 bg-[#141414]/5 rounded-sm">
                <div className="text-[10px] font-mono uppercase opacity-50 mb-1">Avg. Daily Earnings</div>
                <div className="text-3xl font-mono">
                  ৳ {Math.round(reportSummaries.reduce((sum, s) => sum + s.amount, 0) / Math.max(1, (new Date(reportRange.end).getTime() - new Date(reportRange.start).getTime()) / (1000 * 60 * 60 * 24) + 1)).toLocaleString()}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b-2 border-[#141414]">
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60">Driver Name</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-center">Total Trips</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-right">Total Earnings</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-right">Avg / Trip</th>
                    <th className="p-4 text-[11px] font-serif italic uppercase tracking-wider opacity-60 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#141414]/10">
                  {reportSummaries.length > 0 ? reportSummaries.map((summary) => (
                    <tr key={summary.driverName} className="hover:bg-[#141414]/5 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-[#141414] text-[#E4E3E0] flex items-center justify-center rounded-sm font-serif italic">
                            {summary.driverName.charAt(0)}
                          </div>
                          <span className="font-medium">{summary.driverName}</span>
                        </div>
                      </td>
                      <td className="p-4 text-center font-mono">{summary.trips}</td>
                      <td className="p-4 text-right font-mono font-bold">৳ {summary.amount.toLocaleString()}</td>
                      <td className="p-4 text-right font-mono opacity-60 text-xs">৳ {Math.round(summary.amount / summary.trips)}</td>
                      <td className="p-4 text-center">
                        <button 
                          onClick={() => setSelectedDriver(summary.driverName)}
                          className="text-[10px] font-mono uppercase underline underline-offset-4 hover:opacity-50 transition-opacity"
                        >
                          View Profile
                        </button>
                      </td>
                    </tr>
                  )) : (
                    <tr>
                      <td colSpan={5} className="p-12 text-center opacity-30 italic">
                        No data found for the selected period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto p-8 border-t border-[#141414]/10 mt-12">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 opacity-40 text-[10px] font-mono uppercase tracking-widest">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <span>© 2026 Haji Saber Ahmed Timber Co.</span>
            <span className="hidden md:inline">•</span>
            <span>Developed by NR Nur Afsar Hridoy</span>
            <span className="hidden md:inline">•</span>
            <span className="flex items-center gap-1"><Phone size={10} /> 01775615901</span>
            <span className="hidden md:inline">•</span>
            <span>hridoyconnectplus@gmail.com</span>
          </div>
          <div className="flex flex-col md:flex-row gap-4 items-center">
            <span>Automatic Counting System v1.0.5</span>
            <span className="hidden md:inline">•</span>
            <span>Logistics Division — Chittagong</span>
          </div>
        </div>
      </footer>

      {/* Add Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsAdding(false)}
              className="absolute inset-0 bg-[#141414]/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-[#E4E3E0] border border-[#141414] w-full max-w-xl shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] overflow-hidden"
            >
              <div className="bg-[#141414] p-4 flex justify-between items-center">
                <h2 className="text-[#E4E3E0] font-serif italic text-xl">Log New Trip</h2>
                <button onClick={() => setIsAdding(false)} className="text-[#E4E3E0] hover:opacity-50 transition-opacity">
                  <Plus className="rotate-45" />
                </button>
              </div>
              
              <form onSubmit={handleAddEntry} className="p-6 space-y-6">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                      <Calendar size={10} /> Date
                    </label>
                    <input 
                      required
                      type="date" 
                      value={formData.date}
                      onChange={e => setFormData({...formData, date: e.target.value})}
                      className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                      <Clock size={10} /> Shift
                    </label>
                    <select 
                      value={formData.shift}
                      onChange={e => setFormData({...formData, shift: e.target.value as 'Day' | 'Night'})}
                      className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414]"
                    >
                      <option value="Day">Day</option>
                      <option value="Night">Night</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                    <User size={10} /> Driver Name
                  </label>
                  <input 
                    required
                    type="text" 
                    placeholder="Enter driver name"
                    value={formData.driverName}
                    onChange={e => setFormData({...formData, driverName: e.target.value})}
                    className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414]"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                      <Hash size={10} /> Truck Number
                    </label>
                    <input 
                      required
                      type="text" 
                      placeholder="e.g. CTG-1234"
                      value={formData.truckNumber}
                      onChange={e => setFormData({...formData, truckNumber: e.target.value})}
                      className="w-full bg-white border border-[#141414]/20 p-2 text-sm font-mono focus:outline-none focus:border-[#141414]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                      <Plus size={10} /> Total Trip
                    </label>
                    <input 
                      required
                      type="number" 
                      min="0"
                      value={formData.tripsCount}
                      onChange={e => setFormData({...formData, tripsCount: Math.max(0, Number(e.target.value))})}
                      className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                      <DollarSign size={10} /> Per Trip Amount
                    </label>
                    <input 
                      required
                      type="number" 
                      value={formData.perTripAmount}
                      onChange={e => setFormData({...formData, perTripAmount: Number(e.target.value)})}
                      className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                      <DollarSign size={10} /> Total Amount
                    </label>
                    <div className="w-full bg-[#141414]/5 border border-[#141414]/10 p-2 text-sm font-bold">
                      ৳ {(formData.tripsCount * formData.perTripAmount).toLocaleString()}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                    <FileText size={10} /> Remarks
                  </label>
                  <textarea 
                    placeholder="Optional notes..."
                    value={formData.remarks}
                    onChange={e => setFormData({...formData, remarks: e.target.value})}
                    className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414] h-20 resize-none"
                  />
                </div>

                <button 
                  type="submit"
                  className="w-full bg-[#141414] text-[#E4E3E0] py-4 font-bold uppercase tracking-widest hover:opacity-90 active:scale-[0.98] transition-all"
                >
                  Confirm & Log Trip
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Driver Profile Modal */}
      <AnimatePresence>
        {selectedDriver && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setSelectedDriver(null);
                setIsEditingProfile(false);
              }}
              className="absolute inset-0 bg-[#141414]/80 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-[#E4E3E0] border border-[#141414] w-full max-w-2xl shadow-[8px_8px_0px_0px_rgba(20,20,20,1)] overflow-hidden"
            >
              <div className="bg-[#141414] p-4 flex justify-between items-center">
                <h2 className="text-[#E4E3E0] font-serif italic text-xl">Driver Profile</h2>
                <button 
                  onClick={() => {
                    setSelectedDriver(null);
                    setIsEditingProfile(false);
                  }} 
                  className="text-[#E4E3E0] hover:opacity-50 transition-opacity"
                >
                  <Plus className="rotate-45" />
                </button>
              </div>

              <div className="p-8">
                {isEditingProfile ? (
                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.target as HTMLFormElement;
                      const formData = new FormData(form);
                      updateProfile({
                        name: selectedDriver,
                        contactNumber: formData.get('contactNumber') as string,
                        photoUrl: tempPhotoUrl,
                        idCardNumber: formData.get('idCardNumber') as string,
                        notes: formData.get('notes') as string,
                      });
                    }}
                    className="space-y-6"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                          <Phone size={10} /> Contact Number
                        </label>
                        <input 
                          name="contactNumber"
                          defaultValue={profiles[selectedDriver]?.contactNumber || ''}
                          required
                          type="tel" 
                          placeholder="+880..."
                          className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                          <CreditCard size={10} /> ID Card Number
                        </label>
                        <input 
                          name="idCardNumber"
                          defaultValue={profiles[selectedDriver]?.idCardNumber || ''}
                          type="text" 
                          placeholder="NID / License No."
                          className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414]"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                        <Camera size={10} /> Photo Upload / URL
                      </label>
                      <div className="flex gap-4 items-center">
                        <div className="flex-1">
                          <input 
                            type="file"
                            accept="image/*"
                            onChange={handlePhotoUpload}
                            className="hidden"
                            id="photo-upload"
                          />
                          <label 
                            htmlFor="photo-upload"
                            className="flex items-center justify-center gap-2 w-full bg-white border border-[#141414]/20 p-2 text-xs font-mono cursor-pointer hover:bg-[#141414]/5 transition-colors"
                          >
                            <Upload size={14} /> Choose File
                          </label>
                        </div>
                        <div className="flex-[2]">
                          <input 
                            name="photoUrl"
                            value={tempPhotoUrl}
                            onChange={e => setTempPhotoUrl(e.target.value)}
                            type="url" 
                            placeholder="Or paste image URL here..."
                            className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414]"
                          />
                        </div>
                      </div>
                      {tempPhotoUrl && (
                        <div className="mt-2 w-16 h-16 border border-[#141414]/20 overflow-hidden">
                          <img src={tempPhotoUrl} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                        <FileText size={10} /> Performance Notes
                      </label>
                      <textarea 
                        name="notes"
                        defaultValue={profiles[selectedDriver]?.notes || ''}
                        placeholder="Driver behavior, efficiency notes..."
                        className="w-full bg-white border border-[#141414]/20 p-2 text-sm focus:outline-none focus:border-[#141414] h-24 resize-none"
                      />
                    </div>

                    <div className="flex gap-4">
                      <button 
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="flex-1 border border-[#141414] py-3 font-bold uppercase tracking-widest hover:bg-[#141414] hover:text-[#E4E3E0] transition-all"
                      >
                        Cancel
                      </button>
                      <button 
                        type="submit"
                        className="flex-1 bg-[#141414] text-[#E4E3E0] py-3 font-bold uppercase tracking-widest hover:opacity-90 transition-all"
                      >
                        Save Profile
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="space-y-8">
                    <div className="flex flex-col md:flex-row gap-8 items-start">
                      <div className="w-32 h-32 bg-[#141414]/5 border-2 border-[#141414] flex-shrink-0 overflow-hidden relative group">
                        {profiles[selectedDriver]?.photoUrl ? (
                          <img 
                            src={profiles[selectedDriver].photoUrl} 
                            alt={selectedDriver}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center opacity-20">
                            <User size={48} />
                          </div>
                        )}
                      </div>
                      
                      <div className="flex-1 space-y-4">
                        <div>
                          <h3 className="text-3xl font-serif italic">{selectedDriver}</h3>
                          <p className="text-sm opacity-50 font-mono">Professional Driver — Haji Saber Ahmed Timber Co.</p>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#141414]/5 flex items-center justify-center">
                              <Phone size={14} />
                            </div>
                            <div>
                              <div className="text-[10px] font-mono uppercase opacity-50">Contact</div>
                              <div className="text-sm font-medium">{profiles[selectedDriver]?.contactNumber || 'Not provided'}</div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#141414]/5 flex items-center justify-center">
                              <CreditCard size={14} />
                            </div>
                            <div>
                              <div className="text-[10px] font-mono uppercase opacity-50">ID Card</div>
                              <div className="text-sm font-medium">{profiles[selectedDriver]?.idCardNumber || 'Not provided'}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-4">
                      <div className="bg-white border border-[#141414] p-4 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                        <div className="text-[10px] font-mono uppercase opacity-50 mb-1">Total Trips</div>
                        <div className="text-2xl font-mono">{summaries.find(s => s.driverName === selectedDriver)?.numberOfTrips || 0}</div>
                      </div>
                      <div className="bg-white border border-[#141414] p-4 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                        <div className="text-[10px] font-mono uppercase opacity-50 mb-1">Total Earnings</div>
                        <div className="text-2xl font-mono">৳ {(summaries.find(s => s.driverName === selectedDriver)?.totalAmount || 0).toLocaleString()}</div>
                      </div>
                      <div className="bg-white border border-[#141414] p-4 shadow-[4px_4px_0px_0px_rgba(20,20,20,1)]">
                        <div className="text-[10px] font-mono uppercase opacity-50 mb-1">Avg. Per Trip</div>
                        <div className="text-2xl font-mono">৳ {Math.round((summaries.find(s => s.driverName === selectedDriver)?.totalAmount || 0) / (summaries.find(s => s.driverName === selectedDriver)?.numberOfTrips || 1))}</div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[10px] font-mono uppercase opacity-50 flex items-center gap-1">
                        <FileText size={10} /> Performance Notes
                      </div>
                      <div className="bg-white border border-[#141414]/10 p-4 text-sm italic opacity-70 min-h-[80px]">
                        {profiles[selectedDriver]?.notes || 'No performance notes recorded for this driver.'}
                      </div>
                    </div>

                    <button 
                      onClick={() => {
                        setIsEditingProfile(true);
                        setTempPhotoUrl(profiles[selectedDriver]?.photoUrl || '');
                      }}
                      className="w-full bg-[#141414] text-[#E4E3E0] py-4 font-bold uppercase tracking-widest hover:opacity-90 transition-all flex items-center justify-center gap-2"
                    >
                      <Save size={18} />
                      Update Information
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
