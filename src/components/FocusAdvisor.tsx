import React, { useState } from 'react';
import { Task, AIPlanningAdvice } from '../types';
import { Sparkles, Loader2, Compass, AlertCircle, Zap, Smile, BookOpen, Clock, CheckCircle } from 'lucide-react';
import { motion } from 'motion/react';

interface FocusAdvisorProps {
  tasks: Task[];
  onFocusSelect: (taskId: string) => void;
}

export default function FocusAdvisor({ tasks, onFocusSelect }: FocusAdvisorProps) {
  const [energyPreference, setEnergyPreference] = useState<'balanced' | 'low_energy' | 'hyper_focus' | 'quick_wins'>('balanced');
  const [advice, setAdvice] = useState<AIPlanningAdvice | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getAdvice = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Clean up done tasks so advisor only focuses on active ones
      const activeTasks = tasks.filter(t => t.status !== 'done');
      if (activeTasks.length === 0) {
        throw new Error("No active tasks found in your backlog. Create some tasks first!");
      }

      const response = await fetch('/api/ai/recommend-focus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          tasks: activeTasks, 
          focusPreference: energyPreference 
        })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to generate recommendations');
      }

      const { advice: adviceData } = await response.json();
      setAdvice(adviceData);
    } catch (err: any) {
      setError(err.message || 'Error occurred generating advice');
    } finally {
      setIsLoading(false);
    }
  };

  const getFocusTypeBadge = (type: string) => {
    switch (type) {
      case 'quick_win':
        return { label: 'Quick Win', color: 'bg-emerald-50 text-emerald-700 border-emerald-150' };
      case 'major_project':
        return { label: 'Major Focus', color: 'bg-purple-50 text-purple-700 border-purple-150' };
      case 'critical_path':
        return { label: 'Urgent Target', color: 'bg-rose-50 text-rose-700 border-rose-150' };
      case 'easy_habit':
        return { label: 'Low Friction', color: 'bg-blue-50 text-blue-700 border-blue-150' };
      default:
        return { label: 'Focus Item', color: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
  };

  return (
    <div id="focus-advisor-section" className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
      <div className="flex items-center gap-2.5 mb-4">
        <Compass className="w-5 h-5 text-indigo-600" />
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">AI Daily Focus Advisor</h2>
          <p className="text-xs text-slate-500 mt-0.5">Let Gemini analyze your current task load and recommend an optimized strategy.</p>
        </div>
      </div>

      <div className="space-y-5">
        {/* Preference Selector */}
        <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl">
          <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block mb-2.5">
            What is your productivity energy today?
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'balanced', label: 'Balanced', icon: Compass, desc: 'Mixed priorities' },
              { id: 'low_energy', label: 'Low Energy', icon: Smile, desc: 'Easy tasks first' },
              { id: 'hyper_focus', label: 'Hyper Focus', icon: Zap, desc: 'Big impact items' },
              { id: 'quick_wins', label: 'Quick Wins', icon: Clock, desc: 'Fast turnaround' },
            ].map(pref => {
              const IconComp = pref.icon;
              return (
                <button
                  key={pref.id}
                  id={`btn-pref-${pref.id}`}
                  onClick={() => setEnergyPreference(pref.id as any)}
                  className={`p-2.5 border rounded-lg text-left transition-all focus:outline-none flex flex-col justify-between ${
                    energyPreference === pref.id
                      ? 'border-indigo-600 bg-white ring-2 ring-indigo-500/10'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <IconComp className={`w-3.5 h-3.5 ${energyPreference === pref.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                    <span className={`text-xs font-bold ${energyPreference === pref.id ? 'text-indigo-900' : 'text-slate-700'}`}>
                      {pref.label}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1">{pref.desc}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex justify-end">
            <button
              id="btn-get-advisor-plan"
              onClick={getAdvice}
              disabled={isLoading || tasks.filter(t => t.status !== 'done').length === 0}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-xs font-bold transition-all disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Generating Plan...
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  Create Daily Plan
                </>
              )}
            </button>
          </div>
        </div>

        {error && (
          <div className="text-sm text-rose-600 bg-rose-50 border border-rose-100 rounded-xl p-3.5 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Advice Output */}
        {advice && !isLoading && (
          <motion.div
            id="advisor-advice-container"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Coach Review */}
            <div className="bg-indigo-50/20 border border-indigo-100 rounded-xl p-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-800 mb-1 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-500 fill-indigo-100" />
                Coach's Review
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed italic">
                "{advice.summary}"
              </p>
            </div>

            {/* Recommendations Grid */}
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Recommended Daily Focus Highlights
              </h3>
              <div className="grid sm:grid-cols-2 gap-3">
                {advice.recommendations.map((rec, idx) => {
                  const matchingTask = tasks.find(t => t.id === rec.taskId);
                  if (!matchingTask) return null;
                  const badge = getFocusTypeBadge(rec.focusType);

                  return (
                    <div
                      key={idx}
                      id={`advisor-rec-${idx}`}
                      onClick={() => onFocusSelect(matchingTask.id)}
                      className="p-3.5 border border-slate-100 rounded-xl bg-slate-50/50 hover:bg-slate-50 transition-all cursor-pointer flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <span className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase border tracking-wider ${badge.color}`}>
                            {badge.label}
                          </span>
                          {matchingTask.aiScore && (
                            <span className="text-[10px] text-slate-400 font-mono font-medium">
                              Score: {matchingTask.aiScore}
                            </span>
                          )}
                        </div>
                        <h4 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-1">
                          {matchingTask.title}
                        </h4>
                        <p className="text-xs text-slate-500 mt-1.5 italic">
                          "{rec.reason}"
                        </p>
                      </div>
                      <div className="text-[10px] text-indigo-600 font-semibold mt-2.5 flex items-center gap-1 hover:underline">
                        Focus on this task
                        <span>&rarr;</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Action Plan */}
            <div className="border border-slate-100 rounded-xl p-4 bg-white">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2.5">
                Productivity Master Plan
              </h3>
              <div className="space-y-2">
                {advice.actionPlan.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-600 shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <span className="text-xs text-slate-600 leading-relaxed mt-0.5">{step}</span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
}
