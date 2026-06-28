import React, { useState } from 'react';
import { Habit, Goal, Task, TaskCategory } from '../types';
import { Flame, Target, Sparkles, Loader2, Plus, Check, TrendingUp, Award, Zap, Trash2, Calendar, Folder } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface HabitsTrackerProps {
  tasks: Task[];
  habits: Habit[];
  goals: Goal[];
  onAddHabit: (title: string, frequency: 'daily' | 'weekly') => void;
  onToggleHabit: (id: string) => void;
  onDeleteHabit: (id: string) => void;
  onAddGoal: (title: string, category: TaskCategory, targetDate: string) => void;
  onProgressGoal: (id: string, step?: number) => void;
  onDeleteGoal: (id: string) => void;
}

export default function HabitsTracker({ 
  tasks, 
  habits, 
  goals, 
  onAddHabit, 
  onToggleHabit, 
  onDeleteHabit, 
  onAddGoal, 
  onProgressGoal, 
  onDeleteGoal 
}: HabitsTrackerProps) {
  
  // Custom states for forms
  const [newHabitTitle, setNewHabitTitle] = useState('');
  const [newHabitFreq, setNewHabitFreq] = useState<'daily' | 'weekly'>('daily');
  const [newGoalTitle, setNewGoalTitle] = useState('');
  const [newGoalCat, setNewGoalCat] = useState<TaskCategory>('Work');
  const [newGoalDate, setNewGoalDate] = useState('');

  // Proactive Spark Coaching Tip state
  const [aiTip, setAiTip] = useState<string>('Click "Get Proactive Coaching Spark" to align your tasks to your goals today.');
  const [isLoadingTip, setIsLoadingTip] = useState(false);

  // Add a Habit
  const handleAddHabitSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitTitle.trim()) return;
    onAddHabit(newHabitTitle.trim(), newHabitFreq);
    setNewHabitTitle('');
  };

  // Add a Goal
  const handleAddGoalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    onAddGoal(newGoalTitle.trim(), newGoalCat, newGoalDate);
    setNewGoalTitle('');
    setNewGoalDate('');
  };

  // Fetch the proactive coaching spark via the new backend endpoint!
  const fetchProactiveSpark = async () => {
    setIsLoadingTip(true);
    try {
      const response = await fetch('/api/ai/habit-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          habits: habits.map(h => ({ title: h.title, streak: h.streak })),
          goals: goals.map(g => ({ title: g.title, progress: g.progress })),
          activeTasks: tasks.filter(t => t.status !== 'done')
        })
      });

      if (!response.ok) throw new Error("Coaching unavailable right now.");
      const data = await response.json();
      setAiTip(data.tip || "Look at your goals, look at your habits. Align your smallest tasks with them today.");
    } catch (e) {
      setAiTip("Never lose momentum. Tackle your highest priority Work task first to sustain your daily creative streak!");
    } finally {
      setIsLoadingTip(false);
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];

  return (
    <div id="habits-goals-container" className="space-y-6 text-white">
      
      {/* AI Proactive Spark Section */}
      <div className="bg-gradient-to-r from-indigo-950/60 to-slate-900/40 border border-indigo-500/10 backdrop-blur-md rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-600/20 blur-2xl rounded-full pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-24 h-24 bg-emerald-600/10 blur-xl rounded-full pointer-events-none" />
        
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xs font-black uppercase tracking-widest text-indigo-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-amber-400 fill-amber-400" />
              Proactive Coaching Spark
            </h2>
            <p className="text-base font-semibold leading-relaxed mt-2 italic text-slate-100">
              "{aiTip}"
            </p>
          </div>
          
          <button
            id="btn-trigger-spark"
            onClick={fetchProactiveSpark}
            disabled={isLoadingTip}
            className="shrink-0 flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all disabled:opacity-50 focus:outline-none"
          >
            {isLoadingTip ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Zap className="w-3.5 h-3.5 text-amber-300 fill-amber-300 animate-pulse" />
            )}
            Get Spark
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Habits Module */}
        <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center gap-2">
              <Flame className="w-5 h-5 text-rose-500 fill-rose-500/15" />
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight">Active Habits</h3>
                <p className="text-[10px] text-slate-400 font-semibold">Keep daily streaks alive</p>
              </div>
            </div>
          </div>

          {/* Quick Add Habit */}
          <form onSubmit={handleAddHabitSubmit} className="flex gap-2">
            <input
              id="input-new-habit"
              type="text"
              required
              placeholder="Add a new habit... e.g. Study 30m"
              value={newHabitTitle}
              onChange={(e) => setNewHabitTitle(e.target.value)}
              className="flex-1 text-xs text-white placeholder-slate-500 border border-white/10 rounded-xl px-3 py-2.5 bg-slate-950/60 focus:outline-none focus:border-indigo-500/50"
            />
            <button
              type="submit"
              id="btn-add-habit"
              className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 rounded-xl text-xs font-bold transition-all focus:outline-none"
            >
              Add
            </button>
          </form>

          {/* Habit Items list */}
          <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
            {habits.length === 0 ? (
              <div className="text-center p-6 border border-dashed border-white/5 rounded-xl text-slate-500 text-xs bg-slate-950/20">
                No active habits defined. Define habits to sustain.
              </div>
            ) : (
              habits.map(habit => {
                const isCompletedToday = !!habit.history[todayStr];
                return (
                  <div
                    key={habit.id}
                    id={`habit-card-${habit.id}`}
                    className="p-3 border border-white/5 bg-slate-950/30 rounded-xl flex items-center justify-between gap-3 shadow-inner"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <button
                        id={`btn-complete-habit-${habit.id}`}
                        onClick={() => onToggleHabit(habit.id)}
                        className={`w-5 h-5 rounded-md flex items-center justify-center border transition-all shrink-0 focus:outline-none ${
                          isCompletedToday
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : 'bg-slate-950 border-white/10 hover:border-slate-400'
                        }`}
                      >
                        {isCompletedToday && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </button>

                      <div className="min-w-0">
                        <span className={`text-xs font-semibold text-slate-200 leading-tight block truncate ${isCompletedToday ? 'line-through text-slate-500' : ''}`}>
                          {habit.title}
                        </span>
                        <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block">
                          {habit.frequency}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="flex items-center gap-1 bg-rose-500/10 border border-rose-500/20 text-rose-300 px-2 py-0.5 rounded-lg text-[10px] font-bold">
                        <Flame className="w-3.5 h-3.5 fill-rose-500/10" />
                        {habit.streak} streak
                      </div>
                      <button
                        id={`btn-delete-habit-${habit.id}`}
                        onClick={() => onDeleteHabit(habit.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 transition-colors focus:outline-none"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Goals Module */}
        <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-400 fill-indigo-500/15" />
              <div>
                <h3 className="text-sm font-bold text-white tracking-tight">Focus Goals</h3>
                <p className="text-[10px] text-slate-400 font-semibold">Broad roadmap parameters</p>
              </div>
            </div>
          </div>

          {/* Quick Add Goal */}
          <form onSubmit={handleAddGoalSubmit} className="flex flex-col gap-2 bg-slate-950/20 p-2.5 rounded-xl border border-white/5">
            <input
              id="input-new-goal-title"
              type="text"
              required
              placeholder="Target milestone... e.g. Complete Project Proposal"
              value={newGoalTitle}
              onChange={(e) => setNewGoalTitle(e.target.value)}
              className="text-xs text-white placeholder-slate-500 border border-white/10 rounded-lg px-2.5 py-1.5 bg-slate-950 focus:outline-none focus:border-indigo-500/50"
            />
            <div className="flex gap-2">
              <select
                id="select-new-goal-cat"
                value={newGoalCat}
                onChange={(e) => setNewGoalCat(e.target.value as any)}
                className="flex-1 text-[10px] font-bold text-slate-300 border border-white/10 rounded-lg p-1.5 bg-slate-950 focus:outline-none cursor-pointer"
              >
                <option value="Work">Work</option>
                <option value="Personal">Personal</option>
                <option value="Learning">Learning</option>
                <option value="Health">Health</option>
              </select>
              <input
                id="input-new-goal-date"
                type="date"
                value={newGoalDate}
                onChange={(e) => setNewGoalDate(e.target.value)}
                className="flex-1 text-[10px] font-bold text-slate-300 border border-white/10 rounded-lg p-1.5 bg-slate-950 focus:outline-none cursor-pointer"
              />
              <button
                type="submit"
                id="btn-add-goal"
                className="bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 rounded-lg text-[10px] font-bold transition-all focus:outline-none whitespace-nowrap"
              >
                Add Goal
              </button>
            </div>
          </form>

          {/* Goals list */}
          <div className="space-y-3.5 max-h-[250px] overflow-y-auto pr-1">
            {goals.length === 0 ? (
              <div className="text-center p-6 border border-dashed border-white/5 rounded-xl text-slate-500 text-xs bg-slate-950/20">
                No overarching goals defined yet. Define goals to map daily milestones.
              </div>
            ) : (
              goals.map(goal => (
                <div
                  key={goal.id}
                  id={`goal-card-${goal.id}`}
                  className="p-3 border border-white/5 bg-slate-950/30 rounded-xl space-y-2 relative group shadow-inner"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-slate-200 leading-tight block truncate">
                        {goal.title}
                      </span>
                      <span className="text-[9px] text-slate-500 font-semibold block mt-0.5">
                        Target Date: {goal.targetDate} • Category: {goal.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        id={`btn-prog-goal-${goal.id}`}
                        onClick={() => onProgressGoal(goal.id)}
                        disabled={goal.status === 'achieved'}
                        className="bg-white/5 hover:bg-white/10 border border-white/10 text-indigo-300 font-bold text-[9px] px-2 py-0.5 rounded-md transition-all focus:outline-none"
                        title="Increment progress"
                      >
                        +10%
                      </button>
                      <button
                        id={`btn-delete-goal-${goal.id}`}
                        onClick={() => onDeleteGoal(goal.id)}
                        className="p-1 text-slate-500 hover:text-rose-400 transition-colors focus:outline-none"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Goal Progress Bar */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[9px] font-bold">
                      <span className={goal.status === 'achieved' ? 'text-emerald-400 font-extrabold' : 'text-slate-400'}>
                        {goal.status === 'achieved' ? 'Achieved!' : 'In Progress'}
                      </span>
                      <span className="font-mono text-slate-300">{goal.progress}%</span>
                    </div>
                    <div className="bg-white/5 h-1.5 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          goal.status === 'achieved' ? 'bg-emerald-500' : 'bg-indigo-500'
                        }`}
                        style={{ width: `${goal.progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
