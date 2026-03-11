/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Plus, Trash2, CheckCircle2, Circle, Calendar, Clock, 
  Target, Zap, BarChart3, Timer, Settings2, 
  ChevronRight, AlertCircle, Play, Pause, RotateCcw,
  Star, Flag, Filter, Search, History, CheckCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

type TaskType = 'short' | 'long';
type Priority = 'low' | 'medium' | 'high';

interface Task {
  id: string;
  text: string;
  completed: boolean;
  type: TaskType;
  priority: Priority;
  category: string;
  time?: string;
  startDate?: string;
  endDate?: string;
  createdAt: number;
  completedAt?: number;
}

const CATEGORIES = [
  { id: 'work', label: 'Work', color: 'bg-blue-100 text-blue-700', border: 'border-blue-200' },
  { id: 'personal', label: 'Personal', color: 'bg-purple-100 text-purple-700', border: 'border-purple-200' },
  { id: 'health', label: 'Health', color: 'bg-emerald-100 text-emerald-700', border: 'border-emerald-200' },
  { id: 'finance', label: 'Finance', color: 'bg-amber-100 text-amber-700', border: 'border-amber-200' },
] as const;

const PRIORITIES = [
  { id: 'low', label: 'Low', color: 'text-slate-400', icon: Flag },
  { id: 'medium', label: 'Medium', color: 'text-amber-500', icon: Flag },
  { id: 'high', label: 'High', color: 'text-rose-500', icon: Flag },
] as const;

export default function App() {
  // --- State ---
  const [tasks, setTasks] = useState<Task[]>(() => {
    const saved = localStorage.getItem('planner-v3-tasks');
    return saved ? JSON.parse(saved) : [];
  });
  const [activeTab, setActiveTab] = useState<'today' | 'goals' | 'history' | 'focus' | 'stats'>('today');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Form State
  const [newTask, setNewTask] = useState('');
  const [newType, setNewType] = useState<TaskType>('short');
  const [newPriority, setNewPriority] = useState<Priority>('medium');
  const [newCategory, setNewCategory] = useState('work');
  const [newTime, setNewTime] = useState('');
  const [newEndDate, setNewEndDate] = useState('');

  // Timer State
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  // --- Effects ---
  useEffect(() => {
    localStorage.setItem('planner-v3-tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning && timeLeft > 0) {
      interval = setInterval(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0) {
      setIsTimerRunning(false);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  // --- Actions ---
  const addTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTask.trim()) return;

    const task: Task = {
      id: crypto.randomUUID(),
      text: newTask,
      completed: false,
      type: newType,
      priority: newPriority,
      category: newCategory,
      time: newType === 'short' ? newTime : undefined,
      startDate: newType === 'long' ? new Date().toISOString().split('T')[0] : undefined,
      endDate: newType === 'long' ? newEndDate : undefined,
      createdAt: Date.now(),
    };

    setTasks([task, ...tasks]);
    setNewTask('');
    setNewTime('');
    setNewEndDate('');
  };

  const toggleTask = (id: string) => {
    setTasks(tasks.map(t => t.id === id ? { 
      ...t, 
      completed: !t.completed,
      completedAt: !t.completed ? Date.now() : undefined 
    } : t));
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  // --- Computed ---
  const filteredTasks = useMemo(() => {
    const todayStart = new Date().setHours(0, 0, 0, 0);
    
    return tasks.filter(t => {
      const matchesSearch = t.text.toLowerCase().includes(searchQuery.toLowerCase());
      
      if (activeTab === 'today') {
        // Show uncompleted short-term tasks OR tasks completed today
        const isShort = t.type === 'short';
        const isUncompleted = !t.completed;
        const isCompletedToday = t.completed && t.completedAt && t.completedAt >= todayStart;
        return matchesSearch && isShort && (isUncompleted || isCompletedToday);
      }
      
      if (activeTab === 'goals') {
        return matchesSearch && t.type === 'long';
      }

      return false;
    });
  }, [tasks, searchQuery, activeTab]);

  const historyGroups = useMemo(() => {
    const completedTasks = tasks.filter(t => t.completed && t.completedAt);
    const groups: { [date: string]: { tasks: Task[], progress: number } } = {};
    
    completedTasks.forEach(task => {
      const date = new Date(task.completedAt!).toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
      if (!groups[date]) groups[date] = { tasks: [], progress: 0 };
      groups[date].tasks.push(task);
    });

    // Sort dates descending
    return Object.entries(groups).sort((a, b) => {
      const timeA = a[1].tasks[0].completedAt || 0;
      const timeB = b[1].tasks[0].completedAt || 0;
      return timeB - timeA;
    });
  }, [tasks]);

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const shortTerm = tasks.filter(t => t.type === 'short');
    const longTerm = tasks.filter(t => t.type === 'long');
    
    return {
      total,
      completed,
      progress: total > 0 ? (completed / total) * 100 : 0,
      shortProgress: shortTerm.length > 0 ? (shortTerm.filter(t => t.completed).length / shortTerm.length) * 100 : 0,
      longProgress: longTerm.length > 0 ? (longTerm.filter(t => t.completed).length / longTerm.length) * 100 : 0,
    };
  }, [tasks]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-[#F0F2F5] text-slate-900 font-sans selection:bg-indigo-100 pb-24">
      {/* Top Navigation */}
      <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200 px-4 py-3">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <span className="font-bold text-xl tracking-tight">FocusFlow</span>
          </div>
          
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl overflow-x-auto no-scrollbar">
            {[
              { id: 'today', icon: Clock, label: 'Today' },
              { id: 'goals', icon: Target, label: 'Goals' },
              { id: 'history', icon: History, label: 'History' },
              { id: 'focus', icon: Timer, label: 'Focus' },
              { id: 'stats', icon: BarChart3, label: 'Stats' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.id 
                    ? 'bg-white text-indigo-600 shadow-sm' 
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-4 pt-8">
        {/* Dashboard Header */}
        {['today', 'goals', 'history'].includes(activeTab) && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Today's Progress</span>
                <Clock className="w-4 h-4 text-indigo-500" />
              </div>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold">{Math.round(stats.shortProgress)}%</span>
                <span className="text-xs text-slate-400 mb-1.5">completed</span>
              </div>
              <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-indigo-500 transition-all duration-500" style={{ width: `${stats.shortProgress}%` }} />
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-200">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Long-term Goals</span>
                <Target className="w-4 h-4 text-emerald-500" />
              </div>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold">{Math.round(stats.longProgress)}%</span>
                <span className="text-xs text-slate-400 mb-1.5">achieved</span>
              </div>
              <div className="mt-3 h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                <div className="h-full bg-emerald-500 transition-all duration-500" style={{ width: `${stats.longProgress}%` }} />
              </div>
            </div>

            <div className="bg-indigo-600 p-5 rounded-3xl shadow-lg shadow-indigo-100 text-white">
              <div className="flex justify-between items-start mb-2">
                <span className="text-xs font-bold text-indigo-200 uppercase tracking-wider">Focus Streak</span>
                <Star className="w-4 h-4 text-indigo-200 fill-indigo-200" />
              </div>
              <div className="flex items-end gap-2">
                <span className="text-3xl font-bold">12</span>
                <span className="text-xs text-indigo-200 mb-1.5">days in a row</span>
              </div>
              <p className="mt-2 text-[10px] text-indigo-100">You're in the top 5% of users!</p>
            </div>
          </div>
        )}

        {/* --- Today / Goals View --- */}
        {(activeTab === 'today' || activeTab === 'goals') && (
          <div className="space-y-6">
            {/* Search & Filter */}
            <div className="flex gap-3">
              <div className="relative flex-grow">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  placeholder="Search tasks..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all"
                />
              </div>
              <button className="p-3 bg-white border border-slate-200 rounded-2xl text-slate-500 hover:bg-slate-50">
                <Filter className="w-5 h-5" />
              </button>
            </div>

            {/* Add Task Form */}
            <form onSubmit={addTask} className="bg-white rounded-3xl p-6 shadow-sm border border-slate-200">
              <div className="space-y-4">
                <div className="flex items-center gap-4 mb-2">
                  <button 
                    type="button"
                    onClick={() => setNewType('short')}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                      newType === 'short' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    Short-term
                  </button>
                  <button 
                    type="button"
                    onClick={() => setNewType('long')}
                    className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all ${
                      newType === 'long' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    Long-term
                  </button>
                </div>

                <div className="relative">
                  <input
                    type="text"
                    value={newTask}
                    onChange={(e) => setNewTask(e.target.value)}
                    placeholder={newType === 'short' ? "What's on your mind for today?" : "What's your big goal?"}
                    className="w-full pl-4 pr-12 py-3 bg-slate-50 border-none rounded-2xl focus:ring-2 focus:ring-indigo-500 transition-all"
                  />
                  <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 text-white rounded-xl shadow-md">
                    <Plus className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex flex-wrap gap-3">
                  {/* Category */}
                  <select 
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="bg-slate-50 border-none rounded-xl text-xs font-medium px-3 py-2 focus:ring-2 focus:ring-indigo-500"
                  >
                    {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>

                  {/* Priority */}
                  <div className="flex bg-slate-50 p-1 rounded-xl">
                    {PRIORITIES.map(p => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setNewPriority(p.id)}
                        className={`p-1.5 rounded-lg transition-all ${newPriority === p.id ? 'bg-white shadow-sm' : ''}`}
                      >
                        <p.icon className={`w-4 h-4 ${newPriority === p.id ? p.color : 'text-slate-300'}`} />
                      </button>
                    ))}
                  </div>

                  {/* Time/Date */}
                  {newType === 'short' ? (
                    <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-100">
                      <Clock className="w-4 h-4 text-slate-400" />
                      <input type="time" value={newTime} onChange={(e) => setNewTime(e.target.value)} className="bg-transparent border-none p-0 text-xs focus:ring-0" />
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-xl border border-slate-100">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <input type="date" value={newEndDate} onChange={(e) => setNewEndDate(e.target.value)} className="bg-transparent border-none p-0 text-xs focus:ring-0" />
                    </div>
                  )}
                </div>
              </div>
            </form>

            {/* Task List */}
            <div className="space-y-3">
              <AnimatePresence mode="popLayout">
                {filteredTasks.length === 0 ? (
                  <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                    <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                      {activeTab === 'today' ? <Clock className="w-10 h-10 text-slate-200" /> : <Target className="w-10 h-10 text-slate-200" />}
                    </div>
                    <h3 className="text-slate-800 font-bold">Clear for now</h3>
                    <p className="text-slate-400 text-sm">Add a new {activeTab === 'today' ? 'task' : 'goal'} to get started.</p>
                  </motion.div>
                ) : (
                  filteredTasks.map((task) => (
                    <motion.div
                      key={task.id}
                      layout
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className={`group relative flex items-center gap-4 p-5 bg-white rounded-3xl border transition-all ${
                        task.completed ? 'border-slate-100 opacity-60' : 'border-slate-200 hover:border-indigo-300 hover:shadow-md'
                      }`}
                    >
                      <button onClick={() => toggleTask(task.id)} className="flex-shrink-0">
                        {task.completed ? (
                          <CheckCircle2 className="w-7 h-7 text-indigo-600" />
                        ) : (
                          <Circle className="w-7 h-7 text-slate-200 group-hover:text-indigo-400 transition-colors" />
                        )}
                      </button>

                      <div className="flex-grow min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`font-semibold truncate ${task.completed ? 'line-through text-slate-400' : 'text-slate-800'}`}>
                            {task.text}
                          </span>
                          <Flag className={`w-3 h-3 ${PRIORITIES.find(p => p.id === task.priority)?.color}`} />
                        </div>
                        
                        <div className="flex flex-wrap items-center gap-3">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-tight ${
                            CATEGORIES.find(c => c.id === task.category)?.color
                          }`}>
                            {task.category}
                          </span>
                          
                          {task.type === 'short' && task.time && (
                            <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                              <Clock className="w-3 h-3" />
                              {task.time}
                            </div>
                          )}

                          {task.type === 'long' && task.endDate && (
                            <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-500 uppercase">
                              <Calendar className="w-3 h-3" />
                              Until {task.endDate}
                            </div>
                          )}
                        </div>
                      </div>

                      <button 
                        onClick={() => deleteTask(task.id)}
                        className="p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </motion.div>
                  ))
                )}
              </AnimatePresence>
            </div>
          </div>
        )}

        {/* --- History View --- */}
        {activeTab === 'history' && (
          <div className="space-y-8">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold text-slate-800">Completion History</h2>
              <div className="flex items-center gap-2 text-sm text-slate-500 bg-white px-4 py-2 rounded-xl border border-slate-200">
                <CheckCircle className="w-4 h-4 text-emerald-500" />
                <span>{stats.completed} Total Completed</span>
              </div>
            </div>

            {historyGroups.length === 0 ? (
              <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
                <History className="w-12 h-12 text-slate-200 mx-auto mb-4" />
                <p className="text-slate-400">No history yet. Complete some tasks to see them here!</p>
              </div>
            ) : (
              <div className="space-y-10">
                {historyGroups.map(([date, data]) => (
                  <div key={date} className="relative pl-8 border-l-2 border-slate-200 ml-4">
                    <div className="absolute -left-[9px] top-0 w-4 h-4 rounded-full bg-indigo-600 border-4 border-white shadow-sm" />
                    
                    <div className="mb-4">
                      <h3 className="font-bold text-slate-800 text-lg">{date}</h3>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">
                        {data.tasks.length} tasks completed
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {data.tasks.map(task => (
                        <div key={task.id} className="flex items-center gap-4 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm">
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                          <div className="flex-grow min-w-0">
                            <p className="text-sm font-semibold text-slate-700 truncate">{task.text}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${
                                CATEGORIES.find(c => c.id === task.category)?.color
                              }`}>
                                {task.category}
                              </span>
                              <span className="text-[9px] font-bold text-slate-300 uppercase">
                                {task.type === 'short' ? 'Daily' : 'Goal'}
                              </span>
                            </div>
                          </div>
                          {task.completedAt && (
                            <span className="text-[10px] font-bold text-slate-400">
                              {new Date(task.completedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* --- Focus Mode View --- */}
        {activeTab === 'focus' && (
          <div className="flex flex-col items-center justify-center py-12">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white w-full max-w-md p-12 rounded-[3rem] shadow-xl border border-slate-200 text-center"
            >
              <h2 className="text-xl font-bold text-slate-800 mb-8">Focus Session</h2>
              
              <div className="relative mb-12">
                <svg className="w-64 h-64 mx-auto transform -rotate-90">
                  <circle
                    cx="128"
                    cy="128"
                    r="120"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="transparent"
                    className="text-slate-100"
                  />
                  <motion.circle
                    cx="128"
                    cy="128"
                    r="120"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray="754"
                    animate={{ strokeDashoffset: 754 - (754 * (timeLeft / (25 * 60))) }}
                    className="text-indigo-600"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center">
                  <span className="text-6xl font-black tracking-tighter text-slate-800">{formatTime(timeLeft)}</span>
                </div>
              </div>

              <div className="flex items-center justify-center gap-6">
                <button 
                  onClick={() => setTimeLeft(25 * 60)}
                  className="p-4 bg-slate-100 text-slate-600 rounded-2xl hover:bg-slate-200 transition-all"
                >
                  <RotateCcw className="w-6 h-6" />
                </button>
                <button 
                  onClick={() => setIsTimerRunning(!isTimerRunning)}
                  className={`w-20 h-20 flex items-center justify-center rounded-3xl shadow-lg transition-all transform active:scale-95 ${
                    isTimerRunning ? 'bg-rose-500 text-white shadow-rose-200' : 'bg-indigo-600 text-white shadow-indigo-200'
                  }`}
                >
                  {isTimerRunning ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8 ml-1" />}
                </button>
                <button className="p-4 bg-slate-100 text-slate-600 rounded-2xl hover:bg-slate-200 transition-all">
                  <Settings2 className="w-6 h-6" />
                </button>
              </div>
            </motion.div>
            
            <div className="mt-12 text-center max-w-xs">
              <p className="text-slate-500 text-sm leading-relaxed">
                "Focus is a muscle. The more you use it, the stronger it gets."
              </p>
            </div>
          </div>
        )}

        {/* --- Stats View --- */}
        {activeTab === 'stats' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-white p-6 rounded-3xl border border-slate-200">
                <span className="text-xs font-bold text-slate-400 uppercase">Total Tasks</span>
                <p className="text-4xl font-black mt-1">{stats.total}</p>
              </div>
              <div className="bg-white p-6 rounded-3xl border border-slate-200">
                <span className="text-xs font-bold text-slate-400 uppercase">Completed</span>
                <p className="text-4xl font-black mt-1 text-emerald-500">{stats.completed}</p>
              </div>
            </div>

            <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200">
              <h3 className="font-bold text-lg mb-6">Activity Overview</h3>
              <div className="flex items-end justify-between h-48 gap-2">
                {[40, 70, 45, 90, 65, 80, 55].map((height, i) => (
                  <div key={i} className="flex-grow flex flex-col items-center gap-2">
                    <motion.div 
                      initial={{ height: 0 }}
                      animate={{ height: `${height}%` }}
                      className={`w-full rounded-t-xl ${i === 6 ? 'bg-indigo-600' : 'bg-indigo-100'}`}
                    />
                    <span className="text-[10px] font-bold text-slate-400 uppercase">
                      {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][i]}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-3xl border border-slate-200">
              <h3 className="font-bold mb-4">Category Distribution</h3>
              <div className="space-y-4">
                {CATEGORIES.map(cat => {
                  const count = tasks.filter(t => t.category === cat.id).length;
                  const percent = stats.total > 0 ? (count / stats.total) * 100 : 0;
                  return (
                    <div key={cat.id}>
                      <div className="flex justify-between text-xs font-bold mb-1">
                        <span className="text-slate-600">{cat.label}</span>
                        <span className="text-slate-400">{count} tasks</span>
                      </div>
                      <div className="h-2 w-full bg-slate-50 rounded-full overflow-hidden">
                        <div className={`h-full ${cat.color.split(' ')[0]} transition-all`} style={{ width: `${percent}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Quick Action Button (Mobile) */}
      <div className="fixed bottom-8 right-8 sm:hidden">
        <button className="w-14 h-14 bg-indigo-600 text-white rounded-full shadow-xl flex items-center justify-center active:scale-90 transition-transform">
          <Plus className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
}
