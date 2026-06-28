export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export type UrgencyLevel = 'urgent' | 'not-urgent';
export type ImpactLevel = 'high' | 'medium' | 'low';
export type EffortLevel = 'high' | 'medium' | 'low';
export type TaskCategory = 'Work' | 'Personal' | 'Health' | 'Finance' | 'Learning' | 'Other';

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  dueDate?: string;
  urgency: UrgencyLevel;   // Eisenhower urgent / not urgent
  impact: ImpactLevel;     // High, Medium, Low
  effort: EffortLevel;     // High, Medium, Low (Time/Complexity)
  status: 'todo' | 'in_progress' | 'done';
  aiScore?: number;        // AI computed priority score (0-100)
  aiPriorityReason?: string; // AI generated reasoning for this rank
  subtasks: SubTask[];
  createdAt: string;
  timeBlock?: string;      // Scheduled time range (e.g., "09:00 - 10:30")
  deadlineRisk?: 'high' | 'medium' | 'low' | 'none'; // AI evaluated danger of missing deadline
  riskReason?: string;     // AI evaluation note for risk
  priority: 'high' | 'medium' | 'low'; // Traditional Priority selector
  duration: number;        // Estimated duration in hours (e.g., 2)
}

export interface UserProfile {
  name: string;
  age: number;
  education: string; // "Computer Science Student", "Entrepreneur", etc.
  goal: string;      // Main vision or milestone
  dailyHours: number; // Study/work hours per day
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface Goal {
  id: string;
  title: string;
  targetDate: string;
  status: 'active' | 'achieved';
  category: TaskCategory;
  progress: number; // percentage completed
}

export interface Habit {
  id: string;
  title: string;
  frequency: 'daily' | 'weekly';
  streak: number;
  lastCompleted?: string; // YYYY-MM-DD format
  history: Record<string, boolean>; // date -> completed flag
}

export interface FocusRecommendation {
  taskId: string;
  reason: string;
  focusType: 'quick_win' | 'major_project' | 'critical_path' | 'easy_habit';
}

export interface AIPlanningAdvice {
  summary: string;
  recommendations: FocusRecommendation[];
  actionPlan: string[];
}
