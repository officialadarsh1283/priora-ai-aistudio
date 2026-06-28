import React, { useState } from 'react';
import { Task, SubTask } from '../types';
import { 
  CheckCircle2, 
  Circle, 
  Calendar, 
  Trash2, 
  Sparkles, 
  ChevronDown, 
  ChevronUp, 
  Loader2, 
  CheckSquare, 
  Square,
  AlertCircle,
  AlertTriangle,
  Clock,
  Edit2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface TaskCardProps {
  key?: string;
  task: Task;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
  onEditTask?: (task: Task) => void;
}

export default function TaskCard({ task, onUpdateTask, onDeleteTask, onEditTask }: TaskCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isBreakingDown, setIsBreakingDown] = useState(false);
  const [breakdownError, setBreakdownError] = useState<string | null>(null);

  const toggleStatus = () => {
    const nextStatusMap: Record<Task['status'], Task['status']> = {
      'todo': 'in_progress',
      'in_progress': 'done',
      'done': 'todo'
    };
    onUpdateTask({ ...task, status: nextStatusMap[task.status] });
  };

  const toggleSubtask = (subTaskId: string) => {
    const updatedSubtasks = task.subtasks.map(st => 
      st.id === subTaskId ? { ...st, completed: !st.completed } : st
    );
    onUpdateTask({ ...task, subtasks: updatedSubtasks });
  };

  const handleBreakdown = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsBreakingDown(true);
    setBreakdownError(null);
    try {
      const response = await fetch('/api/ai/breakdown', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: task.title, description: task.description })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to breakdown task');
      }

      const { subtasks: newSubtaskTitles } = await response.json();
      const newSubtasks: SubTask[] = newSubtaskTitles.map((title: string, index: number) => ({
        id: `${task.id}-sub-${index}-${Date.now()}`,
        title,
        completed: false
      }));

      onUpdateTask({ ...task, subtasks: [...task.subtasks, ...newSubtasks] });
      setIsExpanded(true);
    } catch (err: any) {
      setBreakdownError(err.message || 'Error occurred during AI breakdown');
    } finally {
      setIsBreakingDown(false);
    }
  };

  // Helper colors for urgency
  const urgencyColors = {
    'urgent': 'bg-rose-50 text-rose-700 border-rose-200',
    'not-urgent': 'bg-slate-50 text-slate-600 border-slate-200'
  };

  // Helper colors for impact
  const impactColors = {
    'high': 'bg-amber-50 text-amber-700 border-amber-200',
    'medium': 'bg-blue-50 text-blue-700 border-blue-200',
    'low': 'bg-slate-50 text-slate-500 border-slate-200'
  };

  // Helper colors for effort
  const effortColors = {
    'high': 'text-purple-700 bg-purple-50 border-purple-200',
    'medium': 'text-indigo-700 bg-indigo-50 border-indigo-200',
    'low': 'text-emerald-700 bg-emerald-50 border-emerald-200'
  };

  // Score color gradient
  const getScoreColor = (score?: number) => {
    if (score === undefined) return 'text-slate-400 bg-slate-100';
    if (score >= 80) return 'text-rose-700 bg-rose-50 border-rose-200';
    if (score >= 50) return 'text-amber-700 bg-amber-50 border-amber-200';
    return 'text-emerald-700 bg-emerald-50 border-emerald-200';
  };

  const progressPercentage = task.subtasks.length > 0 
    ? Math.round((task.subtasks.filter(st => st.completed).length / task.subtasks.length) * 100)
    : 0;

  return (
    <div id={`task-card-${task.id}`} className={`bg-white border rounded-xl shadow-sm hover:shadow-md transition-all p-5 relative overflow-hidden ${task.status === 'done' ? 'opacity-70' : ''}`}>
      {/* Top Banner or Priority indicator */}
      {task.aiScore !== undefined && (
        <div className="absolute top-0 left-0 right-0 h-1 bg-slate-100">
          <div 
            className={`h-full transition-all duration-500 ${
              task.aiScore >= 80 ? 'bg-rose-500' : task.aiScore >= 50 ? 'bg-amber-500' : 'bg-emerald-500'
            }`} 
            style={{ width: `${task.aiScore}%` }}
          />
        </div>
      )}

      <div className="flex items-start gap-4">
        {/* Status Checkbox */}
        <button 
          id={`btn-toggle-status-${task.id}`}
          onClick={toggleStatus} 
          className="mt-1 text-slate-400 hover:text-slate-900 transition-colors focus:outline-none"
        >
          {task.status === 'done' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 fill-emerald-50" />
          ) : task.status === 'in_progress' ? (
            <div className="w-5 h-5 rounded-full border-2 border-amber-500 border-t-transparent animate-spin" />
          ) : (
            <Circle className="w-5 h-5 text-slate-300 hover:border-slate-400" />
          )}
        </button>

        {/* Core Content */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className={`text-base font-semibold tracking-tight text-slate-900 leading-tight ${task.status === 'done' ? 'line-through text-slate-400' : ''}`}>
              {task.title}
            </h3>
            {task.aiScore !== undefined && (
              <span className={`text-xs font-mono px-2 py-0.5 rounded border font-medium flex items-center gap-1 ${getScoreColor(task.aiScore)}`}>
                <Sparkles className="w-3 h-3" />
                AI Priority: {task.aiScore}
              </span>
            )}
          </div>

          {task.description && (
            <p className={`text-sm text-slate-600 mt-1.5 line-clamp-2 ${task.status === 'done' ? 'text-slate-400' : ''}`}>
              {task.description}
            </p>
          )}

          {/* Tag Badges */}
          <div className="flex flex-wrap items-center gap-2 mt-3.5">
            <span className="text-xs bg-slate-100 text-slate-700 font-medium px-2 py-0.5 rounded-md border border-slate-200">
              {task.category}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-md border font-medium ${urgencyColors[task.urgency]}`}>
              {task.urgency === 'urgent' ? 'Urgent' : 'Not Urgent'}
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-md border font-medium ${impactColors[task.impact]}`}>
              {task.impact.toUpperCase()} Impact
            </span>
            <span className={`text-xs px-2 py-0.5 rounded-md border font-medium ${effortColors[task.effort]}`}>
              {task.effort.toUpperCase()} Effort
            </span>
            {task.priority && (
              <span className={`text-xs px-2 py-0.5 rounded-md border font-bold uppercase tracking-wider ${
                task.priority === 'high' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                task.priority === 'medium' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                'bg-emerald-50 text-emerald-700 border-emerald-200'
              }`}>
                {task.priority} Priority
              </span>
            )}
            {task.duration !== undefined && (
              <span className="text-xs text-indigo-700 bg-indigo-50 font-bold px-2 py-0.5 rounded-md border border-indigo-100 flex items-center gap-1">
                <Clock className="w-3 h-3 text-indigo-600" />
                {task.duration} hr{task.duration > 1 ? 's' : ''}
              </span>
            )}
            {task.dueDate && (
              <span className="text-xs text-slate-500 font-medium px-2 py-0.5 rounded-md border border-slate-100 flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {task.dueDate}
              </span>
            )}
            {task.timeBlock && (
              <span className="text-xs text-emerald-700 bg-emerald-50 font-bold px-2 py-0.5 rounded-md border border-emerald-100 flex items-center gap-1">
                <Clock className="w-3 h-3 text-emerald-600" />
                {task.timeBlock}
              </span>
            )}
          </div>

          {/* AI Reasoning & Proactive Deadline Risk Warning */}
          {task.status !== 'done' && (
            <div className="mt-3.5 space-y-2">
              {task.aiPriorityReason && (
                <div className="bg-slate-50 border border-slate-100 rounded-lg p-2.5 flex items-start gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
                  <p className="text-xs text-slate-600 italic leading-relaxed">
                    <strong className="text-slate-700 font-semibold not-italic">AI Insight:</strong> {task.aiPriorityReason}
                  </p>
                </div>
              )}

              {task.deadlineRisk && task.deadlineRisk !== 'none' && (
                <div className={`border rounded-lg p-2.5 flex items-start gap-2 ${
                  task.deadlineRisk === 'high' 
                    ? 'bg-rose-50 border-rose-100 text-rose-800' 
                    : 'bg-amber-50/50 border-amber-100 text-amber-800'
                }`}>
                  <AlertTriangle className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                    task.deadlineRisk === 'high' ? 'text-rose-500' : 'text-amber-500'
                  }`} />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wide block">
                      Deadline Warning ({task.deadlineRisk.toUpperCase()} risk)
                    </span>
                    <p className="text-xs mt-0.5 font-medium leading-relaxed">
                      {task.riskReason || "Evaluate scheduling to prevent high penalty workload build-up."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Subtasks Progress */}
          {task.subtasks.length > 0 && (
            <div className="mt-3 flex items-center gap-3">
              <div className="flex-1 bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div 
                  className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                  style={{ width: `${progressPercentage}%` }}
                />
              </div>
              <span className="text-xs text-slate-500 font-mono font-medium whitespace-nowrap">
                {task.subtasks.filter(st => st.completed).length}/{task.subtasks.length} Subtasks
              </span>
            </div>
          )}

          {/* Error Message */}
          {breakdownError && (
            <div className="mt-3 text-xs text-rose-600 bg-rose-50 border border-rose-100 rounded-md p-2 flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              {breakdownError}
            </div>
          )}

          {/* Collapsible Subtasks Checklist */}
          <AnimatePresence>
            {isExpanded && task.subtasks.length > 0 && (
              <motion.div 
                id={`subtasks-list-${task.id}`}
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden mt-4 pt-4 border-t border-slate-100 space-y-2.5"
              >
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Action Plan (Sub-tasks)</h4>
                {task.subtasks.map(st => (
                  <button 
                    key={st.id}
                    id={`btn-toggle-subtask-${st.id}`}
                    onClick={() => toggleSubtask(st.id)}
                    className="flex items-center gap-2.5 w-full text-left py-1 text-sm text-slate-700 hover:text-slate-950 transition-colors group focus:outline-none"
                  >
                    {st.completed ? (
                      <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <Square className="w-4 h-4 text-slate-300 group-hover:text-slate-400 shrink-0" />
                    )}
                    <span className={`line-clamp-1 flex-1 ${st.completed ? 'line-through text-slate-400' : ''}`}>
                      {st.title}
                    </span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Actions panel */}
        <div className="flex flex-col items-center gap-1 self-stretch justify-between shrink-0">
          <div className="flex flex-col gap-1.5 items-center">
            {onEditTask && (
              <button 
                id={`btn-edit-task-${task.id}`}
                onClick={(e) => { e.stopPropagation(); onEditTask(task); }}
                className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-all duration-150 focus:outline-none"
                title="Edit task details"
              >
                <Edit2 className="w-4.5 h-4.5" />
              </button>
            )}
            <button 
              id={`btn-delete-task-${task.id}`}
              onClick={(e) => { e.stopPropagation(); onDeleteTask(task.id); }}
              className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded transition-all duration-150 focus:outline-none"
              title="Delete task"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col gap-1 items-center">
            {task.subtasks.length === 0 && (
              <button 
                id={`btn-ai-breakdown-${task.id}`}
                onClick={handleBreakdown}
                disabled={isBreakingDown}
                className="p-1 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-all duration-150 disabled:opacity-40 focus:outline-none"
                title="Breakdown with Gemini AI"
              >
                {isBreakingDown ? (
                  <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
              </button>
            )}

            {task.subtasks.length > 0 && (
              <button 
                id={`btn-expand-subtasks-${task.id}`}
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-all duration-150 focus:outline-none"
                title={isExpanded ? "Collapse subtasks" : "Expand subtasks"}
              >
                {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
