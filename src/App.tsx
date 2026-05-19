/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { 
  Plus, 
  CheckCircle2, 
  Circle, 
  Calendar, 
  AlertCircle, 
  Trash2, 
  BarChart3, 
  Sparkles,
  ChevronRight,
  Filter
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format, startOfMonth, endOfMonth, isSameMonth, parseISO } from 'date-fns';
import { id } from 'date-fns/locale';
import { Agenda, AgendaCategory, MonthlyStats } from './types';
import { cn, CATEGORY_LABELS } from './lib/utils';

export default function App() {
  const [agendas, setAgendas] = useState<Agenda[]>(() => {
    const saved = localStorage.getItem('nadi_agendas');
    return saved ? JSON.parse(saved) : [];
  });
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [summary, setSummary] = useState('');
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [filter, setFilter] = useState<AgendaCategory | 'all'>('all');

  useEffect(() => {
    localStorage.setItem('nadi_agendas', JSON.stringify(agendas));
  }, [agendas]);

  const stats = useMemo((): MonthlyStats => {
    const now = new Date();
    const currentMonthAgendas = agendas.filter(a => isSameMonth(parseISO(a.date), now));
    
    return {
      total: currentMonthAgendas.length,
      completed: currentMonthAgendas.filter(a => a.isCompleted).length,
      urgent: currentMonthAgendas.filter(a => a.isUrgent).length,
      daily: currentMonthAgendas.filter(a => a.category === 'daily').length,
      important: currentMonthAgendas.filter(a => a.category === 'important').length,
    };
  }, [agendas]);

  const filteredAgendas = useMemo(() => {
    let result = [...agendas].sort((a, b) => parseISO(b.date).getTime() - parseISO(a.date).getTime());
    if (filter !== 'all') {
      result = result.filter(a => a.category === filter);
    }
    return result;
  }, [agendas, filter]);

  const addAgenda = (newAgenda: Omit<Agenda, 'id' | 'createdAt' | 'isCompleted'>) => {
    const agenda: Agenda = {
      ...newAgenda,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      isCompleted: false,
    };
    setAgendas([agenda, ...agendas]);
    setIsFormOpen(false);
  };

  const toggleComplete = (id: string) => {
    setAgendas(agendas.map(a => a.id === id ? { ...a, isCompleted: !a.isCompleted } : a));
  };

  const deleteAgenda = (id: string) => {
    setAgendas(agendas.filter(a => a.id !== id));
  };

  const generateSummary = async () => {
    setIsSummarizing(true);
    setIsSummaryOpen(true);
    try {
      const now = new Date();
      const currentMonthAgendas = agendas.filter(a => isSameMonth(parseISO(a.date), now));
      const monthName = format(now, 'MMMM yyyy', { locale: id });

      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agendas: currentMonthAgendas, month: monthName }),
      });
      const data = await response.json();
      setSummary(data.summary);
    } catch (error) {
      setSummary('Gagal mendapatkan ringkasan. Pastikan koneksi internet stabil.');
    } finally {
      setIsSummarizing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      {/* Header */}
      <header className="gradient-bg pt-12 pb-24 px-6 relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
          <div className="absolute top-10 left-10 w-32 h-32 rounded-full bg-white blur-3xl" />
          <div className="absolute bottom-10 right-10 w-48 h-48 rounded-full bg-white blur-3xl" />
        </div>
        
        <div className="max-w-xl mx-auto relative z-10">
          <div className="flex justify-between items-center mb-6">
            <motion.h1 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              className="font-display text-3xl font-bold text-white tracking-tight"
            >
              Nadi Productivity
            </motion.h1>
            <button 
              onClick={() => setIsFormOpen(true)}
              className="p-3 bg-white/20 hover:bg-white/30 backdrop-blur-md rounded-2xl text-white transition-all active:scale-95"
              id="add-agenda-btn"
            >
              <Plus size={24} />
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.1 }}
              className="glass p-5 rounded-3xl"
            >
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">
                <Calendar size={14} className="text-brand-green" />
                <span>Bulan Ini</span>
              </div>
              <div className="text-3xl font-display font-bold text-slate-800">{stats.total}</div>
              <div className="text-[10px] text-slate-400 mt-1">Total Agenda</div>
            </motion.div>
            
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="glass p-5 rounded-3xl"
            >
              <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase tracking-wider mb-1">
                <AlertCircle size={14} className="text-brand-red" />
                <span>Urgent</span>
              </div>
              <div className="text-3xl font-display font-bold text-slate-800">{stats.urgent}</div>
              <div className="text-[10px] text-slate-400 mt-1">Perlu Perhatian</div>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-xl mx-auto px-6 -mt-12 relative z-20">
        {/* Filters */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2 no-scrollbar">
          {(['all', 'daily', 'important'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={cn(
                "px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap",
                filter === cat 
                  ? "bg-slate-900 text-white shadow-lg" 
                  : "bg-white text-slate-500 hover:bg-slate-100"
              )}
            >
              {cat === 'all' ? 'Semua' : CATEGORY_LABELS[cat]}
            </button>
          ))}
        </div>

        {/* Agenda List */}
        <div className="space-y-4">
          <div className="flex justify-between items-center px-2">
            <h2 className="font-display text-lg font-bold text-slate-800">
              {filter === 'all' ? 'Daftar Kegiatan' : CATEGORY_LABELS[filter]}
            </h2>
            <button 
              onClick={generateSummary}
              className="text-xs font-semibold text-brand-green flex items-center gap-1 hover:underline"
            >
              <Sparkles size={12} />
              AI Summary
            </button>
          </div>

          <AnimatePresence mode="popLayout">
            {filteredAgendas.length === 0 ? (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="bg-white rounded-3xl p-12 text-center border-2 border-dashed border-slate-200"
              >
                <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Calendar className="text-slate-400" />
                </div>
                <p className="text-slate-400 text-sm">Belum ada agenda.<br/>Waktunya merencanakan hari!</p>
              </motion.div>
            ) : (
              filteredAgendas.map((agenda) => (
                <motion.div
                  key={agenda.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className={cn(
                    "group relative bg-white p-4 rounded-3xl border border-slate-100 shadow-sm transition-all hover:shadow-md",
                    agenda.isCompleted && "opacity-70"
                  )}
                >
                  <div className="flex items-start gap-4">
                    <button 
                      onClick={() => toggleComplete(agenda.id)}
                      className={cn(
                        "mt-1 transition-colors",
                        agenda.isCompleted ? "text-brand-green" : "text-slate-300 hover:text-slate-400"
                      )}
                    >
                      {agenda.isCompleted ? <CheckCircle2 size={24} /> : <Circle size={24} />}
                    </button>
                    
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                         <span className={cn(
                           "text-[10px] px-2 py-0.5 rounded-full font-bold uppercase",
                           agenda.category === 'important' ? "bg-amber-100 text-amber-600" : "bg-blue-100 text-blue-600"
                         )}>
                           {agenda.category}
                         </span>
                         {agenda.isUrgent && (
                           <span className="bg-red-100 text-red-600 text-[10px] px-2 py-0.5 rounded-full font-bold uppercase flex items-center gap-1">
                             <AlertCircle size={8} /> Urgent
                           </span>
                         )}
                      </div>
                      <h3 className={cn(
                        "font-semibold text-slate-800 leading-snug",
                        agenda.isCompleted && "line-through"
                      )}>
                        {agenda.title}
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        {format(parseISO(agenda.date), 'dd MMM yyyy', { locale: id })}
                      </p>
                    </div>

                    <button 
                      onClick={() => deleteAgenda(agenda.id)}
                      className="opacity-0 group-hover:opacity-100 p-2 text-slate-300 hover:text-red-500 transition-all"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
        </div>
      </main>

      {/* Floating Add Form */}
      <AnimatePresence>
        {isFormOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50"
            />
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              className="fixed bottom-0 left-0 right-0 max-w-xl mx-auto bg-white rounded-t-[40px] z-[60] p-8 shadow-2xl"
            >
              <div className="w-12 h-1 bg-slate-200 rounded-full mx-auto mb-8" />
              <h2 className="font-display text-2xl font-bold text-slate-800 mb-6">Tambah Agenda</h2>
              <form onSubmit={(e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                addAgenda({
                  title: formData.get('title') as string,
                  category: formData.get('category') as AgendaCategory,
                  isUrgent: formData.get('isUrgent') === 'on',
                  date: formData.get('date') as string,
                });
              }} className="space-y-6">
                <div>
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 block">Judul</label>
                  <input 
                    name="title" 
                    required 
                    placeholder="Apa yang ingin dicatat?"
                    className="w-full text-xl font-medium border-b-2 border-slate-100 focus:border-brand-green outline-none pb-2 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 block">Kategori</label>
                    <select name="category" className="w-full p-3 bg-slate-50 rounded-2xl text-sm border-none ring-1 ring-slate-200 outline-none">
                      <option value="daily">Harian</option>
                      <option value="important">Penting</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 block">Tanggal</label>
                    <input 
                      type="date" 
                      name="date" 
                      defaultValue={new Date().toISOString().split('T')[0]}
                      className="w-full p-3 bg-slate-50 rounded-2xl text-sm border-none ring-1 ring-slate-200 outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl cursor-pointer">
                  <input type="checkbox" name="isUrgent" className="w-5 h-5 accent-brand-red" />
                  <div className="flex-1">
                    <span className="text-sm font-semibold text-slate-700">Tandai sebagai Sangat Penting (Urgent)</span>
                    <p className="text-[10px] text-slate-400">Akan diberikan tanda merah spesial</p>
                  </div>
                </label>

                <button 
                  type="submit"
                  className="w-full py-5 bg-slate-900 text-white rounded-3xl font-bold transition-all hover:bg-slate-800 active:scale-[0.98]"
                >
                  Simpan Agenda
                </button>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* AI Summary Modal */}
      <AnimatePresence>
        {isSummaryOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsSummaryOpen(false)}
              className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 px-6 py-12 flex items-center justify-center"
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 relative max-h-[80vh] overflow-y-auto"
              >
                <div className="flex items-center gap-3 mb-6">
                  <div className="p-2 bg-brand-green/10 rounded-xl">
                    <Sparkles className="text-brand-green" size={20} />
                  </div>
                  <h3 className="font-display text-xl font-bold text-slate-800">Analisis Produktivitas</h3>
                </div>

                {isSummarizing ? (
                  <div className="py-12 flex flex-col items-center justify-center space-y-4">
                    <div className="w-12 h-12 border-4 border-slate-100 border-t-brand-green rounded-full animate-spin" />
                    <p className="text-slate-400 text-sm animate-pulse">Menghubungkan ke Gemini AI...</p>
                  </div>
                ) : (
                  <div className="prose prose-sm text-slate-600 leading-relaxed">
                    {summary.split('\n').map((line, i) => (
                      <p key={i} className="mb-2">{line}</p>
                    ))}
                  </div>
                )}

                <button 
                  onClick={() => setIsSummaryOpen(false)}
                  className="w-full mt-8 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                >
                  Tutup
                </button>
              </motion.div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
