import React from 'react';
import { Task } from '../types';
import { Zap, Calendar, ArrowRight, Trash2, CheckCircle2, Circle } from 'lucide-react';
import { motion } from 'motion/react';

interface EisenhowerMatrixProps {
  tasks: Task[];
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onSelectTask: (task: Task) => void;
}

export default function EisenhowerMatrix({ tasks, onUpdateTask, onDeleteTask, onSelectTask }: EisenhowerMatrixProps) {
  // Filter active tasks
  const activeTasks = tasks.filter(t => t.status !== 'done');

  // Categorize tasks into the 4 quadrants
  // Q1: Urgent & Important (Urgent + High/Medium impact)
  // Q2: Not Urgent & Important (Not Urgent + High/Medium impact)
  // Q3: Urgent & Not Important (Urgent + Low impact)
  // Q4: Not Urgent & Not Important (Not Not Urgent + Low impact)
  const q1Tasks = activeTasks.filter(t => t.urgency === 'urgent' && (t.impact === 'high' || t.impact === 'medium'));
  const q2Tasks = activeTasks.filter(t => t.urgency === 'not-urgent' && (t.impact === 'high' || t.impact === 'medium'));
  const q3Tasks = activeTasks.filter(t => t.urgency === 'urgent' && t.impact === 'low');
  const q4Tasks = activeTasks.filter(t => t.urgency === 'not-urgent' && t.impact === 'low');

  const toggleUrgency = (task: Task) => {
    onUpdateTask({
      ...task,
      urgency: task.urgency === 'urgent' ? 'not-urgent' : 'urgent'
    });
  };

  const toggleImpact = (task: Task) => {
    // Cycles High -> Low -> Medium -> High
    const nextImpactMap: Record<Task['impact'], Task['impact']> = {
      'high': 'low',
      'low': 'medium',
      'medium': 'high'
    };
    onUpdateTask({
      ...task,
      impact: nextImpactMap[task.impact]
    });
  };

  const completeTask = (task: Task) => {
    onUpdateTask({
      ...task,
      status: 'done'
    });
  };

  const renderQuadrantTasks = (quadrantTasks: Task[], title: string, subtitle: string, colorClass: string, badgeText: string) => {
    return (
      <div className="bg-white border border-slate-200/85 rounded-xl p-4.5 flex flex-col h-full min-h-[300px] shadow-sm hover:border-slate-300 transition-all">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-sm font-bold text-slate-800 tracking-tight flex items-center gap-1.5">
            <span className={`w-2.5 h-2.5 rounded-full ${colorClass}`} />
            {title}
          </h3>
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-200/50">
            {badgeText}
          </span>
        </div>
        <p className="text-[11px] text-slate-400 font-medium mb-4">{subtitle}</p>

        <div className="flex-1 overflow-y-auto space-y-2 max-h-[350px] pr-1">
          {quadrantTasks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-slate-100 rounded-lg">
              <span className="text-xs text-slate-400">No tasks here</span>
            </div>
          ) : (
            quadrantTasks.map(task => (
              <div
                key={task.id}
                id={`matrix-task-${task.id}`}
                onClick={() => onSelectTask(task)}
                className="group p-3 border border-slate-100 bg-slate-50/50 hover:bg-slate-50 rounded-lg transition-all cursor-pointer flex items-start gap-2.5 relative"
              >
                {/* Checkbox */}
                <button
                  id={`matrix-btn-done-${task.id}`}
                  onClick={(e) => { e.stopPropagation(); completeTask(task); }}
                  className="mt-0.5 text-slate-300 hover:text-emerald-600 transition-colors shrink-0 focus:outline-none"
                >
                  <Circle className="w-3.5 h-3.5" />
                </button>

                <div className="flex-1 min-w-0">
                  <h4 className="text-xs font-semibold text-slate-900 leading-tight block truncate">
                    {task.title}
                  </h4>
                  {task.aiScore !== undefined && (
                    <span className="text-[9px] font-mono font-medium text-slate-500 bg-slate-100 border px-1 rounded-md mt-1 inline-block">
                      Score: {task.aiScore}
                    </span>
                  )}
                </div>

                {/* Switch actions on hover/button */}
                <div className="flex gap-1 shrink-0">
                  <button
                    id={`matrix-btn-urgency-${task.id}`}
                    onClick={(e) => { e.stopPropagation(); toggleUrgency(task); }}
                    className="p-1 text-slate-400 hover:text-slate-800 bg-white hover:bg-slate-100 rounded border border-slate-200/50 text-[9px] font-medium transition-colors"
                    title="Toggle Urgency"
                  >
                    {task.urgency === 'urgent' ? '⚡ Urg' : '📅 Plan'}
                  </button>
                  <button
                    id={`matrix-btn-impact-${task.id}`}
                    onClick={(e) => { e.stopPropagation(); toggleImpact(task); }}
                    className="p-1 text-slate-400 hover:text-slate-800 bg-white hover:bg-slate-100 rounded border border-slate-200/50 text-[9px] font-medium transition-colors"
                    title="Change Impact"
                  >
                    ✨ {task.impact === 'high' ? 'High' : task.impact === 'medium' ? 'Med' : 'Low'}
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    );
  };

  return (
    <div id="eisenhower-matrix-container" className="space-y-4">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <h2 className="text-base font-bold tracking-tight text-slate-900">
          Eisenhower Matrix View
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Prioritize your active tasks by grouping them into actionable quadrants based on Urgency and Impact.
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {/* Q1: Do First */}
        {renderQuadrantTasks(
          q1Tasks, 
          "Do First (Q1)", 
          "Urgent & Important tasks that need immediate execution today.", 
          "bg-rose-500", 
          "Urgent / High-Impact"
        )}

        {/* Q2: Plan / Schedule */}
        {renderQuadrantTasks(
          q2Tasks, 
          "Plan (Q2)", 
          "Important but not urgent tasks that should be scheduled and fully detailed.", 
          "bg-amber-500", 
          "Long-Term / Strategy"
        )}

        {/* Q3: Delegate / Quick */}
        {renderQuadrantTasks(
          q3Tasks, 
          "Delegate / Quick (Q3)", 
          "Urgent but lower-impact items. Handle quickly or automate.", 
          "bg-blue-500", 
          "Urgent / Low-Impact"
        )}

        {/* Q4: Eliminate / Backlog */}
        {renderQuadrantTasks(
          q4Tasks, 
          "Eliminate (Q4)", 
          "Low urgency, low impact items. Safe to postpone or archive.", 
          "bg-slate-400", 
          "Low Priority"
        )}
      </div>
    </div>
  );
}
