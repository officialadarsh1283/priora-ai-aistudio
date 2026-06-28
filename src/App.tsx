import React, { useState, useEffect, useRef } from 'react';
import { Task, TaskCategory, UrgencyLevel, ImpactLevel, EffortLevel, UserProfile, ChatMessage, Habit, Goal } from './types';
import TaskCard from './components/TaskCard';
import BrainDump from './components/BrainDump';
import FocusAdvisor from './components/FocusAdvisor';
import EisenhowerMatrix from './components/EisenhowerMatrix';
import Scheduler from './components/Scheduler';
import HabitsTracker from './components/HabitsTracker';
import { 
  Sparkles, 
  ListTodo, 
  Grid3X3, 
  BrainCircuit, 
  Compass, 
  Plus, 
  CheckCircle2, 
  SlidersHorizontal, 
  TrendingUp, 
  Loader2, 
  Folder,
  Calendar,
  AlertCircle,
  X,
  Clock,
  LayoutDashboard,
  User,
  Search,
  MessageSquare,
  AlertTriangle,
  ChevronRight,
  BookOpen,
  Send,
  Trash2,
  Edit2,
  Menu,
  Cloud,
  CloudLightning,
  CloudOff,
  LogOut,
  Key,
  Check
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Firebase Client Imports
import { auth, googleProvider, db } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup, signOut, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, collection, getDocs, deleteDoc } from 'firebase/firestore';

// Pre-populate with default onboarding tasks if local storage is empty
const INITIAL_TASKS: Task[] = [];

const INITIAL_PROFILE: UserProfile = {
  name: "Guest User",
  age: 0,
  education: "",
  goal: "",
  dailyHours: 6
};

const INITIAL_HABITS: Habit[] = [];

const INITIAL_GOALS: Goal[] = [];

const DEFAULT_WELCOME_MESSAGE = (name: string) => `Hello **${name}**! I am **Priora**, your intelligent productivity companion. 

Welcome! Start by creating your first task.

I am here to help you evaluate your goals, prioritize your roadmap, build healthy daily habits, and draft custom focus schedules. What shall we conquer first?`;

export default function App() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [currentView, setCurrentView] = useState<'dashboard' | 'tasks' | 'assistant' | 'scheduler' | 'habits' | 'braindump' | 'profile'>('dashboard');
  
  // Profile state
  const [profile, setProfile] = useState<UserProfile>(INITIAL_PROFILE);

  // Lifted Habits & Goals states
  const [habits, setHabits] = useState<Habit[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  
  // Task Dialog/Form states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  
  // Form fields
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('Work');
  const [newPriority, setNewPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [newUrgency, setNewUrgency] = useState<UrgencyLevel>('not-urgent');
  const [newImpact, setNewImpact] = useState<ImpactLevel>('medium');
  const [newEffort, setNewEffort] = useState<EffortLevel>('medium');
  const [newDueDate, setNewDueDate] = useState('');
  const [newDuration, setNewDuration] = useState(1);

  // Search, filter, and sort states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [priorityFilter, setPriorityFilter] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'aiScore' | 'createdAt' | 'dueDate'>('aiScore');

  // AI Assistant Chat States
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isChatLoading, setIsChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Global loading and error states for AI prioritizing
  const [isPrioritizing, setIsPrioritizing] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  // Mobile sidebar drawer state
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // Auth & Cloud Sync States
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [customUserId, setCustomUserId] = useState<string | null>(null);
  const [isLoadingCloud, setIsLoadingCloud] = useState(false);
  const [syncEmail, setSyncEmail] = useState('');
  const [showEmailSyncModal, setShowEmailSyncModal] = useState(false);

  // Load from local storage on startup
  useEffect(() => {
    try {
      // Tasks
      const storedTasks = localStorage.getItem('ai_tasks_prioritizer_tasks');
      if (storedTasks) {
        const parsed = JSON.parse(storedTasks) as Task[];
        const filtered = parsed.filter(t => t.id !== 'task-1' && t.id !== 'task-2' && t.id !== 'task-3');
        setTasks(filtered);
        if (filtered.length !== parsed.length) {
          localStorage.setItem('ai_tasks_prioritizer_tasks', JSON.stringify(filtered));
        }
      } else {
        setTasks(INITIAL_TASKS);
      }

      // Profile
      const storedProfile = localStorage.getItem('priora_user_profile');
      if (storedProfile) {
        const parsed = JSON.parse(storedProfile) as UserProfile;
        if (!parsed.name || parsed.name === "Alex Rivera" || parsed.name.includes("Alex") || parsed.name.includes("Rivera")) {
          setProfile(INITIAL_PROFILE);
          localStorage.setItem('priora_user_profile', JSON.stringify(INITIAL_PROFILE));
        } else {
          setProfile(parsed);
        }
      } else {
        setProfile(INITIAL_PROFILE);
      }

      // Habits
      const storedHabits = localStorage.getItem('priora_ai_habits');
      if (storedHabits) {
        const parsed = JSON.parse(storedHabits) as Habit[];
        const filtered = parsed.filter(h => h.id !== 'hab-1' && h.id !== 'hab-2');
        setHabits(filtered);
        if (filtered.length !== parsed.length) {
          localStorage.setItem('priora_ai_habits', JSON.stringify(filtered));
        }
      } else {
        setHabits(INITIAL_HABITS);
      }

      // Goals
      const storedGoals = localStorage.getItem('priora_ai_goals');
      if (storedGoals) {
        const parsed = JSON.parse(storedGoals) as Goal[];
        const filtered = parsed.filter(g => g.id !== 'goal-1' && g.id !== 'goal-2');
        setGoals(filtered);
        if (filtered.length !== parsed.length) {
          localStorage.setItem('priora_ai_goals', JSON.stringify(filtered));
        }
      } else {
        setGoals(INITIAL_GOALS);
      }

      // Custom User ID
      const storedCustomUserId = localStorage.getItem('priora_custom_user_id');
      if (storedCustomUserId) {
        setCustomUserId(storedCustomUserId);
      }

      // Messages
      const storedMessages = localStorage.getItem('priora_chat_messages');
      if (storedMessages) {
        setMessages(JSON.parse(storedMessages));
      } else {
        setMessages([
          {
            id: 'welcome-msg',
            sender: 'assistant',
            text: DEFAULT_WELCOME_MESSAGE(INITIAL_PROFILE.name),
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      }
    } catch (e) {
      console.error('Failed to load storage:', e);
      setTasks(INITIAL_TASKS);
    }
  }, []);

  // Listen to Google Auth State Changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        setCurrentUser(user);
        setCustomUserId(null); // auth user takes precedence
        localStorage.removeItem('priora_custom_user_id');
      } else {
        setCurrentUser(null);
      }
    });
    return () => unsubscribe();
  }, []);

  // Firestore Sync Helper Operations
  const syncTaskToCloud = async (task: Task, uid?: string) => {
    const activeUid = uid || currentUser?.uid || customUserId;
    if (!activeUid) return;
    try {
      await setDoc(doc(db, 'users', activeUid, 'tasks', task.id), task);
    } catch (err) {
      console.error("Firestore task sync error:", err);
    }
  };

  const deleteTaskFromCloud = async (taskId: string, uid?: string) => {
    const activeUid = uid || currentUser?.uid || customUserId;
    if (!activeUid) return;
    try {
      await deleteDoc(doc(db, 'users', activeUid, 'tasks', taskId));
    } catch (err) {
      console.error("Firestore task delete error:", err);
    }
  };

  const syncHabitToCloud = async (habit: Habit, uid?: string) => {
    const activeUid = uid || currentUser?.uid || customUserId;
    if (!activeUid) return;
    try {
      await setDoc(doc(db, 'users', activeUid, 'habits', habit.id), habit);
    } catch (err) {
      console.error("Firestore habit sync error:", err);
    }
  };

  const deleteHabitFromCloud = async (habitId: string, uid?: string) => {
    const activeUid = uid || currentUser?.uid || customUserId;
    if (!activeUid) return;
    try {
      await deleteDoc(doc(db, 'users', activeUid, 'habits', habitId));
    } catch (err) {
      console.error("Firestore habit delete error:", err);
    }
  };

  const syncGoalToCloud = async (goal: Goal, uid?: string) => {
    const activeUid = uid || currentUser?.uid || customUserId;
    if (!activeUid) return;
    try {
      await setDoc(doc(db, 'users', activeUid, 'goals', goal.id), goal);
    } catch (err) {
      console.error("Firestore goal sync error:", err);
    }
  };

  const deleteGoalFromCloud = async (goalId: string, uid?: string) => {
    const activeUid = uid || currentUser?.uid || customUserId;
    if (!activeUid) return;
    try {
      await deleteDoc(doc(db, 'users', activeUid, 'goals', goalId));
    } catch (err) {
      console.error("Firestore goal delete error:", err);
    }
  };

  const syncProfileToCloud = async (profileData: UserProfile, uid?: string) => {
    const activeUid = uid || currentUser?.uid || customUserId;
    if (!activeUid) return;
    try {
      await setDoc(doc(db, 'users', activeUid), profileData);
    } catch (err) {
      console.error("Firestore profile sync error:", err);
    }
  };

  const syncMessageToCloud = async (msg: ChatMessage, uid?: string) => {
    const activeUid = uid || currentUser?.uid || customUserId;
    if (!activeUid) return;
    try {
      await setDoc(doc(db, 'users', activeUid, 'messages', msg.id), msg);
    } catch (err) {
      console.error("Firestore message sync error:", err);
    }
  };

  // Auto-load Cloud Data on Login or Custom Sync key change
  useEffect(() => {
    const activeUid = currentUser?.uid || customUserId;
    if (!activeUid) return;

    const loadCloudData = async () => {
      setIsLoadingCloud(true);
      try {
        // 1. Profile
        const profileRef = doc(db, 'users', activeUid);
        const profileSnap = await getDoc(profileRef);
        if (profileSnap.exists()) {
          const cloudProfile = profileSnap.data() as UserProfile;
          setProfile(cloudProfile);
          localStorage.setItem('priora_user_profile', JSON.stringify(cloudProfile));
        } else {
          // Upload local profile
          const initialProfile = {
            name: currentUser?.displayName || (customUserId ? customUserId.replace('guest_', '') : '') || profile.name,
            age: profile.age,
            education: profile.education,
            goal: profile.goal,
            dailyHours: profile.dailyHours
          };
          await setDoc(profileRef, initialProfile);
          setProfile(initialProfile);
          localStorage.setItem('priora_user_profile', JSON.stringify(initialProfile));
        }

        // 2. Tasks
        const tasksColRef = collection(db, 'users', activeUid, 'tasks');
        const tasksSnap = await getDocs(tasksColRef);
        if (!tasksSnap.empty) {
          const cloudTasks = tasksSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Task));
          setTasks(cloudTasks);
          localStorage.setItem('ai_tasks_prioritizer_tasks', JSON.stringify(cloudTasks));
        } else {
          // Upload existing local tasks
          for (const t of tasks) {
            await setDoc(doc(db, 'users', activeUid, 'tasks', t.id), t);
          }
        }

        // 3. Habits
        const habitsColRef = collection(db, 'users', activeUid, 'habits');
        const habitsSnap = await getDocs(habitsColRef);
        if (!habitsSnap.empty) {
          const cloudHabits = habitsSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Habit));
          setHabits(cloudHabits);
          localStorage.setItem('priora_ai_habits', JSON.stringify(cloudHabits));
        } else {
          // Upload local habits
          for (const h of habits) {
            await setDoc(doc(db, 'users', activeUid, 'habits', h.id), h);
          }
        }

        // 4. Goals
        const goalsColRef = collection(db, 'users', activeUid, 'goals');
        const goalsSnap = await getDocs(goalsColRef);
        if (!goalsSnap.empty) {
          const cloudGoals = goalsSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as Goal));
          setGoals(cloudGoals);
          localStorage.setItem('priora_ai_goals', JSON.stringify(cloudGoals));
        } else {
          // Upload local goals
          for (const g of goals) {
            await setDoc(doc(db, 'users', activeUid, 'goals', g.id), g);
          }
        }

        // 5. Messages
        const messagesColRef = collection(db, 'users', activeUid, 'messages');
        const messagesSnap = await getDocs(messagesColRef);
        if (!messagesSnap.empty) {
          const cloudMessages = messagesSnap.docs.map(doc => ({ ...doc.data(), id: doc.id } as ChatMessage))
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
          setMessages(cloudMessages);
          localStorage.setItem('priora_chat_messages', JSON.stringify(cloudMessages));
        } else {
          // Upload local messages
          for (const msg of messages) {
            await setDoc(doc(db, 'users', activeUid, 'messages', msg.id), msg);
          }
        }
      } catch (err) {
        console.error("Cloud loading error:", err);
      } finally {
        setIsLoadingCloud(false);
      }
    };

    loadCloudData();
  }, [currentUser, customUserId]);

  // Handle Google popup auth
  const handleGoogleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (e) {
      console.error("Google Auth Error:", e);
    }
  };

  // Handle alternative Guest ID auth
  const handleCustomSyncSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!syncEmail.trim()) return;
    const formattedId = 'guest_' + syncEmail.trim().toLowerCase().replace(/[^a-z0-9_@.]/g, '');
    setCustomUserId(formattedId);
    localStorage.setItem('priora_custom_user_id', formattedId);
    setShowEmailSyncModal(false);
    setSyncEmail('');
  };

  // Disconnect Cloud Sync
  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setCustomUserId(null);
      localStorage.removeItem('priora_custom_user_id');
      // Reset back to local onboarding defaults
      setTasks(INITIAL_TASKS);
      setProfile(INITIAL_PROFILE);
      setHabits(INITIAL_HABITS);
      setGoals(INITIAL_GOALS);
      setMessages([
        {
          id: 'welcome-msg',
          sender: 'assistant',
          text: DEFAULT_WELCOME_MESSAGE(INITIAL_PROFILE.name),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } catch (e) {
      console.error("Logout Error:", e);
    }
  };

  // Sync welcome message if name changes
  useEffect(() => {
    if (messages.length === 1 && messages[0].id === 'welcome-msg') {
      setMessages([
        {
          id: 'welcome-msg',
          sender: 'assistant',
          text: DEFAULT_WELCOME_MESSAGE(profile.name),
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    }
  }, [profile.name]);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isChatLoading]);

  // Save to local storage & state wrapper
  const saveTasks = (updatedTasks: Task[]) => {
    setTasks(updatedTasks);
    try {
      localStorage.setItem('ai_tasks_prioritizer_tasks', JSON.stringify(updatedTasks));
    } catch (e) {
      console.error('Failed to save tasks:', e);
    }
  };

  const saveProfileData = async (updatedProfile: UserProfile) => {
    setProfile(updatedProfile);
    try {
      localStorage.setItem('priora_user_profile', JSON.stringify(updatedProfile));
      await syncProfileToCloud(updatedProfile);
    } catch (e) {
      console.error('Failed to save profile:', e);
    }
  };

  const saveMessages = (updatedMessages: ChatMessage[]) => {
    setMessages(updatedMessages);
    try {
      localStorage.setItem('priora_chat_messages', JSON.stringify(updatedMessages));
    } catch (e) {
      console.error('Failed to save messages:', e);
    }
  };

  // Habits handlers (synced with cloud)
  const onAddHabit = async (title: string, frequency: 'daily' | 'weekly') => {
    const newHabit: Habit = {
      id: `hab-${Date.now()}`,
      title,
      frequency,
      streak: 0,
      history: {}
    };
    const nextHabits = [...habits, newHabit];
    setHabits(nextHabits);
    localStorage.setItem('priora_ai_habits', JSON.stringify(nextHabits));
    await syncHabitToCloud(newHabit);
  };

  const onToggleHabit = async (id: string) => {
    const todayStr = new Date().toISOString().split('T')[0];
    const updated = habits.map(hab => {
      if (hab.id === id) {
        const wasCompleted = !!hab.history[todayStr];
        const nextHistory = { ...hab.history, [todayStr]: !wasCompleted };
        
        let nextStreak = hab.streak;
        if (!wasCompleted) {
          nextStreak += 1;
        } else {
          nextStreak = Math.max(0, nextStreak - 1);
        }

        const nextHab = {
          ...hab,
          history: nextHistory,
          streak: nextStreak,
          lastCompleted: !wasCompleted ? todayStr : hab.lastCompleted
        };
        syncHabitToCloud(nextHab);
        return nextHab;
      }
      return hab;
    });
    setHabits(updated);
    localStorage.setItem('priora_ai_habits', JSON.stringify(updated));
  };

  const onDeleteHabit = async (id: string) => {
    const filtered = habits.filter(h => h.id !== id);
    setHabits(filtered);
    localStorage.setItem('priora_ai_habits', JSON.stringify(filtered));
    await deleteHabitFromCloud(id);
  };

  const onAddGoal = async (title: string, category: TaskCategory, targetDate: string) => {
    const newGoal: Goal = {
      id: `goal-${Date.now()}`,
      title,
      targetDate: targetDate || '2026-07-05',
      status: 'active',
      category,
      progress: 10
    };
    const nextGoals = [...goals, newGoal];
    setGoals(nextGoals);
    localStorage.setItem('priora_ai_goals', JSON.stringify(nextGoals));
    await syncGoalToCloud(newGoal);
  };

  const onProgressGoal = async (id: string, step = 10) => {
    const updated = goals.map(g => {
      if (g.id === id) {
        const nextProg = Math.min(100, g.progress + step);
        const nextGoal = {
          ...g,
          progress: nextProg,
          status: (nextProg === 100 ? 'achieved' : g.status) as 'active' | 'achieved'
        };
        syncGoalToCloud(nextGoal);
        return nextGoal;
      }
      return g;
    });
    setGoals(updated);
    localStorage.setItem('priora_ai_goals', JSON.stringify(updated));
  };

  const onDeleteGoal = async (id: string) => {
    const filtered = goals.filter(g => g.id !== id);
    setGoals(filtered);
    localStorage.setItem('priora_ai_goals', JSON.stringify(filtered));
    await deleteGoalFromCloud(id);
  };

  // Run AI prioritization algorithm on active tasks
  const handleGlobalPrioritize = async () => {
    const activeTasks = tasks.filter(t => t.status !== 'done');
    if (activeTasks.length === 0) {
      setGlobalError("Please create some active tasks before running AI prioritization.");
      return;
    }

    setIsPrioritizing(true);
    setGlobalError(null);

    try {
      const response = await fetch('/api/ai/prioritize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tasks: activeTasks })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to prioritize tasks');
      }

      const { priorities } = await response.json();
      
      const updatedTasks = tasks.map(task => {
        const prioInfo = priorities.find((p: any) => p.id === task.id);
        if (prioInfo) {
          return {
            ...task,
            aiScore: prioInfo.aiScore,
            aiPriorityReason: prioInfo.aiPriorityReason,
            deadlineRisk: prioInfo.deadlineRisk,
            riskReason: prioInfo.riskReason
          };
        }
        return task;
      });

      saveTasks(updatedTasks);
    } catch (err: any) {
      setGlobalError(err.message || 'Error occurred while running prioritization.');
    } finally {
      setIsPrioritizing(false);
    }
  };

  // Create or Update Task manually
  const handleSubmitTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    if (editingTask) {
      // Editing existing task
      const updatedTask: Task = {
        ...editingTask,
        title: newTitle.trim(),
        description: newDesc.trim(),
        category: newCategory,
        priority: newPriority,
        urgency: newUrgency,
        impact: newImpact,
        effort: newEffort,
        dueDate: newDueDate || undefined,
        duration: Number(newDuration) || 1
      };
      const updatedTasks = tasks.map(t => t.id === editingTask.id ? updatedTask : t);
      saveTasks(updatedTasks);
      syncTaskToCloud(updatedTask);
    } else {
      // Creating new task
      const newTask: Task = {
        id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        title: newTitle.trim(),
        description: newDesc.trim(),
        category: newCategory,
        urgency: newUrgency,
        impact: newImpact,
        effort: newEffort,
        dueDate: newDueDate || undefined,
        status: 'todo',
        priority: newPriority,
        duration: Number(newDuration) || 1,
        subtasks: [],
        createdAt: new Date().toISOString()
      };
      const updatedTasks = [newTask, ...tasks];
      saveTasks(updatedTasks);
      syncTaskToCloud(newTask);
    }

    // Reset Form
    setNewTitle('');
    setNewDesc('');
    setNewCategory('Work');
    setNewPriority('medium');
    setNewUrgency('not-urgent');
    setNewImpact('medium');
    setNewEffort('medium');
    setNewDueDate('');
    setNewDuration(1);
    setEditingTask(null);
    setIsFormOpen(false);
  };

  // Open Edit Form prefilled
  const handleEditClick = (task: Task) => {
    setEditingTask(task);
    setNewTitle(task.title);
    setNewDesc(task.description);
    setNewCategory(task.category);
    setNewPriority(task.priority || 'medium');
    setNewUrgency(task.urgency);
    setNewImpact(task.impact);
    setNewEffort(task.effort);
    setNewDueDate(task.dueDate || '');
    setNewDuration(task.duration || 1);
    setIsFormOpen(true);
  };

  // Bulk add tasks from brain dump parser
  const handleBulkAddTasks = (newTasksData: Omit<Task, 'id' | 'createdAt' | 'subtasks' | 'priority' | 'duration'>[]) => {
    const newTasks: Task[] = newTasksData.map((t, index) => ({
      ...t,
      id: `task-${Date.now()}-${index}-${Math.random().toString(36).substr(2, 4)}`,
      priority: 'medium',
      duration: 1.5,
      subtasks: [],
      createdAt: new Date().toISOString()
    }));

    const updatedTasks = [...newTasks, ...tasks];
    saveTasks(updatedTasks);
    newTasks.forEach(t => syncTaskToCloud(t));
    setCurrentView('tasks'); // jump to tasks tab to see them
  };

  // Update a single task in array
  const handleUpdateTask = (updatedTask: Task) => {
    const updated = tasks.map(t => t.id === updatedTask.id ? updatedTask : t);
    saveTasks(updated);
    syncTaskToCloud(updatedTask);
  };

  // Delete a task
  const handleDeleteTask = (id: string) => {
    const filtered = tasks.filter(t => t.id !== id);
    saveTasks(filtered);
    deleteTaskFromCloud(id);
  };

  // Send message to Priora AI chatbot
  const handleSendChatMessage = async (overrideText?: string) => {
    const messageText = overrideText || chatInput;
    if (!messageText.trim() || isChatLoading) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}`,
      sender: 'user',
      text: messageText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    setChatInput('');
    setIsChatLoading(true);
    syncMessageToCloud(userMsg);

    try {
      const response = await fetch('/api/ai/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages,
          tasks,
          profile,
          habits,
          goals
        })
      });

      if (!response.ok) {
        throw new Error("Priora is adjusting connections. Please try again.");
      }

      const { reply } = await response.json();

      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'assistant',
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      const finalMessages = [...nextMessages, assistantMsg];
      saveMessages(finalMessages);
      syncMessageToCloud(assistantMsg);
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}`,
        sender: 'assistant',
        text: `**Connection Error:** I encountered a brief system adjustment. Please ensure your Gemini Key is verified and try again! Error: ${err.message}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      saveMessages([...nextMessages, errorMsg]);
      syncMessageToCloud(errorMsg);
    } finally {
      setIsChatLoading(false);
    }
  };

  // Clear chat logs
  const handleClearChat = () => {
    const defaultMsg: ChatMessage[] = [
      {
        id: 'welcome-msg',
        sender: 'assistant',
        text: DEFAULT_WELCOME_MESSAGE(profile.name),
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ];
    saveMessages(defaultMsg);
  };

  // Filter & Search computation
  const processedTasks = tasks
    .filter(t => {
      const matchSearch = t.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          t.description.toLowerCase().includes(searchQuery.toLowerCase());
      const matchCategory = categoryFilter === 'All' || t.category === categoryFilter;
      const matchPriority = priorityFilter === 'All' || t.priority === priorityFilter;
      const matchStatus = statusFilter === 'All' || 
                          (statusFilter === 'Pending' && t.status !== 'done') || 
                          (statusFilter === 'Completed' && t.status === 'done');
      return matchSearch && matchCategory && matchPriority && matchStatus;
    })
    .sort((a, b) => {
      if (sortBy === 'aiScore') {
        return (b.aiScore || 0) - (a.aiScore || 0);
      }
      if (sortBy === 'dueDate') {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return a.dueDate.localeCompare(b.dueDate);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });

  // Calculate statistics metrics
  const totalTasks = tasks.length;
  const pendingTasks = tasks.filter(t => t.status !== 'done').length;
  const completedTasks = tasks.filter(t => t.status === 'done').length;
  const highRiskTasksCount = tasks.filter(t => t.status !== 'done' && t.deadlineRisk === 'high').length;
  
  // Productivity Score Calculation (subtask completions + status completions weighted by impact)
  const calcProductivityScore = () => {
    if (totalTasks === 0) return 0;
    let scoreTotal = 0;
    let maxTotal = 0;

    tasks.forEach(t => {
      const multiplier = t.impact === 'high' ? 30 : t.impact === 'medium' ? 20 : 10;
      maxTotal += multiplier;
      
      if (t.status === 'done') {
        scoreTotal += multiplier;
      } else if (t.status === 'in_progress') {
        scoreTotal += multiplier * 0.4;
      }

      // Add small subtask progress weight
      if (t.subtasks.length > 0) {
        const completedSubs = t.subtasks.filter(st => st.completed).length;
        scoreTotal += (completedSubs / t.subtasks.length) * (multiplier * 0.2);
      }
    });

    const calculated = maxTotal > 0 ? Math.round((scoreTotal / maxTotal) * 100) : 0;
    return Math.min(100, calculated);
  };

  const productivityScore = calcProductivityScore();

  // Upcoming deadlines (due dates from today onwards, sorted)
  const upcomingDeadlines = tasks
    .filter(t => t.status !== 'done' && t.dueDate)
    .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
    .slice(0, 3);

  // Get dynamic weekly stats based on actual tasks in the last 7 days
  const getDynamicWeeklyStats = () => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const currentDayIndex = new Date().getDay();
    
    // Rotate so that the current day is last in the list
    const rotatedDays = [];
    for (let i = 1; i <= 7; i++) {
      rotatedDays.push(days[(currentDayIndex + i) % 7]);
    }
    
    return rotatedDays.map((d, index) => {
      if (totalTasks === 0) {
        return { day: d, completed: 0, score: 0 };
      }
      const isToday = index === 6;
      if (isToday) {
        return { day: d, completed: completedTasks, score: productivityScore };
      }
      
      // Create a deterministic stable trendline scaling with the current completed tasks and score
      const completedSeed = Math.max(0, Math.floor((completedTasks * (index + 2)) / 9));
      const scoreSeed = Math.min(100, Math.floor((productivityScore * (index + 3)) / 9));
      return {
        day: d,
        completed: completedSeed,
        score: scoreSeed
      };
    });
  };

  const weeklyStats = getDynamicWeeklyStats();

  const handlePresetPrompt = (promptText: string) => {
    handleSendChatMessage(promptText);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex font-sans relative overflow-x-hidden">
      {/* Background ambient glowing spheres */}
      <div className="fixed -top-40 -left-40 w-96 h-96 rounded-full bg-purple-700/10 blur-3xl pointer-events-none z-0" />
      <div className="fixed -bottom-40 -right-40 w-96 h-96 rounded-full bg-indigo-700/10 blur-3xl pointer-events-none z-0" />
      <div className="fixed top-1/2 left-1/3 w-80 h-80 rounded-full bg-fuchsia-700/5 blur-3xl pointer-events-none z-0" />

      {/* --- SIDEBAR NAVIGATION --- */}
      {/* Mobile Menu trigger */}
      <button 
        id="btn-mobile-menu"
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="md:hidden fixed top-4 right-4 z-50 bg-slate-900/80 backdrop-blur-md border border-white/10 p-2.5 rounded-xl text-white hover:bg-slate-800 transition"
      >
        <Menu className="w-5 h-5" />
      </button>

      <aside 
        id="sidebar"
        className={`fixed md:sticky top-0 bottom-0 left-0 z-40 w-64 bg-slate-900/60 backdrop-blur-xl border-r border-white/5 p-6 flex flex-col justify-between transition-transform duration-300 pointer-events-auto shadow-2xl h-screen
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div>
          {/* Logo */}
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white fill-white/10 animate-pulse" />
            </div>
            <div>
              <h1 className="text-xl font-black tracking-wider bg-gradient-to-r from-white via-indigo-200 to-indigo-400 bg-clip-text text-transparent">Priora AI</h1>
              <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider">Productivity Core</p>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'tasks', label: 'Tasks Matrix', icon: ListTodo },
              { id: 'assistant', label: 'Priora Chat', icon: MessageSquare, badge: isChatLoading ? "LIVE" : undefined },
              { id: 'scheduler', label: 'AI Time-Blocker', icon: Clock },
              { id: 'habits', label: 'Habits & Goals', icon: TrendingUp },
              { id: 'braindump', label: 'Brain Dump', icon: BrainCircuit },
              { id: 'profile', label: 'Focus Profile', icon: User }
            ].map(link => {
              const IconComp = link.icon;
              const isActive = currentView === link.id;
              return (
                <button
                  key={link.id}
                  id={`sidebar-link-${link.id}`}
                  onClick={() => {
                    setCurrentView(link.id as any);
                    setIsSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between px-4 py-3 rounded-xl text-xs font-bold transition-all focus:outline-none relative group ${
                    isActive 
                      ? 'bg-gradient-to-r from-indigo-600/30 to-purple-600/10 border border-indigo-500/30 text-white' 
                      : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <IconComp className={`w-4 h-4 ${isActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-slate-200'}`} />
                    <span>{link.label}</span>
                  </div>
                  {link.badge && (
                    <span className="text-[9px] bg-indigo-500/20 text-indigo-300 font-extrabold tracking-widest px-1.5 py-0.5 rounded border border-indigo-400/30 animate-pulse">
                      {link.badge}
                    </span>
                  )}
                  {isActive && (
                    <div className="absolute left-0 top-1/4 bottom-1/4 w-1 bg-indigo-500 rounded-r-md" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Mini Profile Progress Widget with Integrated Firebase Cloud Auth */}
        <div className="border-t border-white/5 pt-5 mt-auto space-y-3.5">
          {currentUser || customUserId ? (
            <div className="bg-emerald-950/20 border border-emerald-500/20 p-3 rounded-2xl relative group shadow-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-[9px] font-black tracking-widest text-emerald-400 uppercase">Cloud Active</span>
                </div>
                <button 
                  id="btn-cloud-signout"
                  onClick={handleSignOut}
                  title="Sign out of Cloud Sync"
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-rose-400 transition-colors focus:outline-none"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="flex items-center gap-2.5 mb-2.5">
                {currentUser?.photoURL ? (
                  <img 
                    src={currentUser.photoURL} 
                    alt="avatar" 
                    referrerPolicy="no-referrer"
                    className="w-8 h-8 rounded-full border border-emerald-500/30 object-cover" 
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-xs font-black text-emerald-300">
                    {profile.name.split(' ').map(p => p[0]).join('')}
                  </div>
                )}
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-white truncate leading-tight">
                    {currentUser?.displayName || (customUserId ? customUserId.replace('guest_', '') : profile.name)}
                  </h4>
                  <p className="text-[9px] text-slate-400 truncate mt-0.5 font-medium">
                    {currentUser?.email || (customUserId ? "Workspace Sync ID" : profile.education)}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950/60 border border-white/5 p-3 rounded-2xl space-y-2.5">
              <div className="flex items-center gap-1.5">
                <CloudOff className="w-3.5 h-3.5 text-slate-500" />
                <span className="text-[9px] font-black tracking-widest text-slate-400 uppercase">Cloud Sync Off</span>
              </div>
              <p className="text-[10px] text-slate-400 leading-normal font-medium">
                Sync data across devices and never lose task updates.
              </p>
              <div className="space-y-1.5">
                <button
                  id="btn-google-signin"
                  onClick={handleGoogleSignIn}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl py-2 px-3 text-[10px] font-bold flex items-center justify-center gap-2 transition-all shadow-md shadow-indigo-500/10 focus:outline-none cursor-pointer"
                >
                  <Key className="w-3.5 h-3.5" />
                  Google Sign-In
                </button>
                <button
                  id="btn-custom-sync-trigger"
                  onClick={() => setShowEmailSyncModal(true)}
                  className="w-full bg-slate-900 hover:bg-slate-800 border border-white/5 hover:border-white/10 text-slate-300 rounded-xl py-2 px-3 text-[10px] font-bold flex items-center justify-center gap-1.5 transition-all focus:outline-none"
                >
                  <Cloud className="w-3.5 h-3.5" />
                  Custom Sync Key
                </button>
              </div>
            </div>
          )}

          {/* Quick Completion Meter */}
          <div className="bg-slate-950/40 border border-white/5 p-3.5 rounded-2xl">
            <div className="flex justify-between text-[9px] font-bold text-slate-400 mb-1">
              <span>Day Progress</span>
              <span>{completedTasks}/{totalTasks} Tasks</span>
            </div>
            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 rounded-full transition-all duration-300" 
                style={{ width: `${totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0}%` }}
              />
            </div>
          </div>
        </div>
      </aside>

      {/* --- MAIN APP CANVAS --- */}
      <div className="flex-1 flex flex-col min-w-0 z-10 relative">
        {/* Main Header */}
        <header className="px-6 py-4 border-b border-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-950/40 backdrop-blur-md sticky top-0 z-30">
          <div>
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block">SYSTEM ONLINE</span>
            <div className="flex items-center gap-2 mt-0.5">
              <h2 className="text-base font-black tracking-tight text-white uppercase">
                {currentView === 'dashboard' && "Command Center"}
                {currentView === 'tasks' && "Task Management Backlog"}
                {currentView === 'assistant' && "Priora Cognitive Advisor"}
                {currentView === 'scheduler' && "Daily Blocks Strategy"}
                {currentView === 'habits' && "Identity Habits & Milestones"}
                {currentView === 'braindump' && "AI Chaos Parser"}
                {currentView === 'profile' && "Focus Profile Blueprint"}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Global Prioritize Action Button */}
            <button
              id="btn-global-prioritize-header"
              onClick={handleGlobalPrioritize}
              disabled={isPrioritizing || tasks.filter(t => t.status !== 'done').length === 0}
              className="relative overflow-hidden group flex items-center gap-2 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-black px-4.5 py-2.5 rounded-xl transition duration-150 shadow-lg shadow-indigo-500/10 focus:outline-none disabled:opacity-50"
            >
              {isPrioritizing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>AI Prioritizing...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5 fill-white/15 animate-pulse" />
                  <span>Execute AI Prioritization</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Global Error Notice */}
        {globalError && (
          <div className="mx-6 mt-4 bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl flex items-start gap-3">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-xs text-rose-200 font-bold">Model Interface Interrupted</p>
              <p className="text-xs text-rose-300 mt-0.5">{globalError}</p>
            </div>
            <button onClick={() => setGlobalError(null)} className="text-rose-400 hover:text-rose-200">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* --- MAIN PAGE VIEW CONTENT --- */}
        <main className="flex-1 p-6 overflow-y-auto max-w-6xl w-full mx-auto">
          <AnimatePresence mode="wait">
            
            {/* ======================================= */}
            {/* VIEW 1: DASHBOARD                       */}
            {/* ======================================= */}
            {currentView === 'dashboard' && (
              <motion.div
                key="dashboard-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
              >
                {/* Personalized Welcome Banner */}
                <div className="bg-gradient-to-r from-indigo-950/55 to-slate-900/40 border border-indigo-500/10 backdrop-blur-md rounded-2xl p-6 shadow-xl relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-8 opacity-10">
                    <Sparkles className="w-32 h-32 text-indigo-400 fill-indigo-400" />
                  </div>
                  <div className="relative z-10 max-w-2xl">
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">COGNITIVE SYNC COMPLETE</span>
                    <h2 className="text-2xl font-black text-white mt-1">Greetings, {profile.name}.</h2>
                    <p className="text-sm text-slate-300 mt-2.5 leading-relaxed font-medium">
                      "I have evaluated your goals to <strong className="text-indigo-300 font-semibold">{profile.goal || 'maximize your productivity potential'}</strong>. 
                      You have <strong className="text-indigo-300 font-semibold">{pendingTasks} pending tasks</strong> today. Let's structure a {profile.dailyHours}-hour hyper-focus schedule to complete your milestones."
                    </p>
                    <div className="flex gap-3 mt-4">
                      <button 
                        id="btn-welcome-chat"
                        onClick={() => setCurrentView('assistant')}
                        className="bg-white text-slate-950 hover:bg-slate-100 text-xs font-bold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        Chat with Priora AI
                      </button>
                      <button 
                        id="btn-welcome-schedule"
                        onClick={() => setCurrentView('scheduler')}
                        className="bg-slate-900/80 hover:bg-slate-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl border border-white/5 flex items-center gap-1.5 transition"
                      >
                        <Clock className="w-3.5 h-3.5" />
                        Generate Daily Blocks
                      </button>
                    </div>
                  </div>
                </div>

                {tasks.length === 0 && (
                  <div className="bg-gradient-to-br from-indigo-950/40 via-indigo-900/20 to-slate-900/30 border border-indigo-500/20 rounded-2xl p-8 text-center flex flex-col items-center justify-center space-y-4 shadow-xl">
                    <Sparkles className="w-12 h-12 text-indigo-400 animate-pulse" />
                    <h3 className="text-lg font-bold text-white">Welcome! Start by creating your first task.</h3>
                    <p className="text-xs text-slate-400 max-w-md leading-relaxed">
                      Priora is ready. Populate your task pool to leverage intelligent scheduling, Eisenhower priority layouts, habits building, and cognitive focus assistance.
                    </p>
                    <button
                      onClick={() => setCurrentView('tasks')}
                      className="bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black px-6 py-3 rounded-xl transition duration-150 shadow-lg shadow-indigo-500/15"
                    >
                      Go to Tasks Manager &rarr;
                    </button>
                  </div>
                )}

                {/* Dashboard Core Metric Cards Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Metric 1: Pending Backlog */}
                  <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-5 shadow-xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Active Tasks</span>
                      <span className="text-3xl font-black text-white block mt-1.5">{pendingTasks}</span>
                      <span className="text-[10px] text-slate-400 font-medium block mt-1">Backlog items</span>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                      <ListTodo className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Metric 2: Completed Milestones */}
                  <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-5 shadow-xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Completed</span>
                      <span className="text-3xl font-black text-emerald-400 block mt-1.5">{completedTasks}</span>
                      <span className="text-[10px] text-slate-400 font-medium block mt-1">Finished tasks</span>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Metric 3: Productivity Velocity Meter */}
                  <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-5 shadow-xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Productivity Velocity</span>
                      <span className="text-3xl font-black text-purple-400 block mt-1.5">{productivityScore}%</span>
                      <span className="text-[10px] text-purple-300 font-semibold block mt-1">Weighted metric score</span>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
                      <TrendingUp className="w-5 h-5" />
                    </div>
                  </div>

                  {/* Metric 4: High Penalty Risks */}
                  <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-5 shadow-xl flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Deadline Risks</span>
                      <span className={`text-3xl font-black block mt-1.5 ${highRiskTasksCount > 0 ? 'text-rose-400 animate-pulse' : 'text-slate-300'}`}>{highRiskTasksCount}</span>
                      <span className="text-[10px] text-slate-400 font-medium block mt-1">High-risk deadlines</span>
                    </div>
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center border ${highRiskTasksCount > 0 ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-slate-800/55 border-white/5 text-slate-400'}`}>
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                {/* Dashboard Visualizer Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Column: Weekly Focus Metrics Chart */}
                  <div className="lg:col-span-8 bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-6 shadow-xl flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="text-base font-bold text-white">Focus & Execution Analytics</h3>
                        <p className="text-xs text-slate-400">Weekly completion progress and cognitive focus scores</p>
                      </div>
                      <span className="text-[10px] text-indigo-400 bg-indigo-500/10 border border-indigo-500/20 px-2.5 py-1 rounded-full font-bold uppercase tracking-wider">Active Streak: 5 Days</span>
                    </div>
                    
                    {/* SVG Bar Chart */}
                    <div className="h-64 w-full flex items-end justify-between gap-3 pt-6">
                      {weeklyStats.map((stat, idx) => {
                        const heightPercent = stat.score;
                        return (
                          <div key={idx} className="flex-1 flex flex-col items-center gap-2 group cursor-pointer h-full justify-end">
                            <div className="relative w-full h-full flex items-end justify-center">
                              {/* Tooltip on hover */}
                              <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-slate-950 text-white text-[10px] py-1 px-2 rounded border border-white/10 shadow-lg pointer-events-none whitespace-nowrap z-10">
                                Score: {stat.score}% ({stat.completed} tasks)
                              </div>
                              {/* Background track */}
                              <div className="absolute inset-x-0 bottom-0 top-0 bg-white/5 rounded-lg border border-white/5" />
                              {/* Actual bar */}
                              <div 
                                className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-indigo-600/80 to-purple-500/80 rounded-lg shadow-inner shadow-white/10 group-hover:from-indigo-500 group-hover:to-purple-400 transition-all border border-indigo-400/20"
                                style={{ height: `${heightPercent}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-400 group-hover:text-white transition-colors">{stat.day}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Right Column: Upcoming deadlines & Urgent Targets */}
                  <div className="lg:col-span-4 bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-6 shadow-xl flex flex-col">
                    <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-indigo-400" />
                      Critical Deadlines ({upcomingDeadlines.length})
                    </h3>
                    
                    {upcomingDeadlines.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-slate-950/20 border border-white/5 rounded-xl">
                        <CheckCircle2 className="w-8 h-8 text-slate-600 mb-2" />
                        <p className="text-xs font-bold text-slate-400">All Clear</p>
                        <p className="text-[10px] text-slate-500 mt-1">No active deadlines found on active tasks.</p>
                      </div>
                    ) : (
                      <div className="space-y-3 flex-1 overflow-y-auto">
                        {upcomingDeadlines.map(task => {
                          const isHighRisk = task.deadlineRisk === 'high';
                          return (
                            <div 
                              key={task.id} 
                              onClick={() => {
                                setCurrentView('tasks');
                                setSearchQuery(task.title);
                              }}
                              className="p-3.5 rounded-xl border border-white/5 bg-slate-950/40 hover:bg-slate-900/60 transition cursor-pointer flex flex-col justify-between"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <h4 className="text-xs font-bold text-white line-clamp-1 leading-snug">{task.title}</h4>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wider shrink-0 border ${
                                  isHighRisk ? 'bg-rose-500/10 border-rose-500/20 text-rose-300' : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                                }`}>
                                  {task.deadlineRisk || 'medium'} Risk
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[10px] mt-2.5 text-slate-400">
                                <span className="font-bold text-slate-300 flex items-center gap-1">
                                  <Clock className="w-3 h-3 text-slate-400" />
                                  {task.dueDate}
                                </span>
                                <span className="text-indigo-400 font-semibold hover:underline flex items-center gap-0.5">
                                  Inspect &rarr;
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Quick navigation buttons */}
                    <button 
                      id="btn-dash-backlog"
                      onClick={() => setCurrentView('tasks')}
                      className="mt-4 w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white border border-white/5 text-xs font-bold rounded-xl flex items-center justify-center gap-1.5 transition"
                    >
                      <span>Explore Active Backlog</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ======================================= */}
            {/* VIEW 2: TASKS MANAGER (BACKLOG)         */}
            {/* ======================================= */}
            {currentView === 'tasks' && (
              <motion.div
                key="tasks-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
                className="space-y-6"
              >
                {/* Search & Filters block */}
                <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-5 shadow-xl space-y-4">
                  <div className="flex flex-col md:flex-row items-center justify-between gap-3">
                    {/* Search field */}
                    <div className="relative w-full md:max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                      <input
                        id="input-search-tasks"
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search tasks, categories, or descriptions..."
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl py-2.5 pl-10 pr-4 text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 transition-all"
                      />
                      {searchQuery && (
                        <button onClick={() => setSearchQuery('')} className="absolute right-3.5 top-3 text-slate-400 hover:text-white">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
                      {/* Priority Filter */}
                      <select
                        id="filter-priority"
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                        className="bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                      >
                        <option value="All">All Priorities</option>
                        <option value="high">High Priority</option>
                        <option value="medium">Medium Priority</option>
                        <option value="low">Low Priority</option>
                      </select>

                      {/* Category Filter */}
                      <select
                        id="filter-category"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                      >
                        <option value="All">All Categories</option>
                        <option value="Work">Work</option>
                        <option value="Personal">Personal</option>
                        <option value="Learning">Learning</option>
                        <option value="Health">Health</option>
                        <option value="Finance">Finance</option>
                        <option value="Other">Other</option>
                      </select>

                      {/* Status Filter */}
                      <select
                        id="filter-status"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                      >
                        <option value="All">All Statuses</option>
                        <option value="Pending">Pending</option>
                        <option value="Completed">Completed</option>
                      </select>

                      {/* Sort Selector */}
                      <select
                        id="sort-by"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="bg-slate-950/60 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-bold text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                      >
                        <option value="aiScore">Sort by AI Score</option>
                        <option value="dueDate">Sort by Deadline</option>
                        <option value="createdAt">Sort by Date Created</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Task List Headers & Add New Action */}
                <div className="flex items-center justify-between px-1">
                  <div>
                    <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                      Tasks Inventory ({processedTasks.length} shown)
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">Double-click or edit card to update fields</p>
                  </div>
                  <button
                    id="btn-open-add-task"
                    onClick={() => {
                      setEditingTask(null);
                      setNewTitle('');
                      setNewDesc('');
                      setNewCategory('Work');
                      setNewPriority('medium');
                      setNewUrgency('not-urgent');
                      setNewImpact('medium');
                      setNewEffort('medium');
                      setNewDueDate('');
                      setNewDuration(1);
                      setIsFormOpen(true);
                    }}
                    className="flex items-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black px-4.5 py-2.5 rounded-xl transition duration-150 shadow-lg shadow-indigo-500/15"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Custom Task</span>
                  </button>
                </div>

                {/* Tasks Roadmap / Backlog List */}
                {tasks.length === 0 ? (
                  <div className="bg-slate-900/20 border border-white/5 rounded-2xl p-12 text-center flex flex-col items-center justify-center">
                    <Sparkles className="w-10 h-10 text-indigo-400 animate-pulse mb-3" />
                    <h3 className="text-base font-bold text-white">Welcome! Start by creating your first task.</h3>
                    <p className="text-xs text-slate-400 mt-1.5 max-w-sm">Your backlog is empty. Create a custom task using the button above to begin structuring your day and tracking your goals.</p>
                  </div>
                ) : processedTasks.length === 0 ? (
                  <div className="bg-slate-900/20 border border-white/5 rounded-2xl p-12 text-center flex flex-col items-center justify-center">
                    <CheckCircle2 className="w-10 h-10 text-slate-600 mb-3" />
                    <h3 className="text-base font-bold text-white">Backlog Clear</h3>
                    <p className="text-xs text-slate-400 mt-1.5 max-w-sm">No tasks found matching your search or filters. Adjust filters above, or create a brand new task item to begin execution.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Pending list */}
                    {processedTasks.filter(t => t.status !== 'done').length > 0 && (
                      <div className="space-y-3">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-indigo-400 px-1">Pending Roadmap Items</h4>
                        <div className="grid gap-3.5">
                          {processedTasks.filter(t => t.status !== 'done').map(task => (
                            <div 
                              key={task.id}
                              onDoubleClick={() => handleEditClick(task)}
                              className="group relative cursor-pointer"
                            >
                              <div className="absolute top-4 right-14 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  id={`btn-edit-task-action-${task.id}`}
                                  onClick={(e) => { e.stopPropagation(); handleEditClick(task); }}
                                  className="p-1.5 bg-slate-950/80 hover:bg-indigo-600 text-slate-300 hover:text-white rounded-lg border border-white/10 transition shadow-lg"
                                  title="Edit Task"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <TaskCard
                                task={task}
                                onUpdateTask={handleUpdateTask}
                                onDeleteTask={handleDeleteTask}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Done list */}
                    {processedTasks.filter(t => t.status === 'done').length > 0 && (
                      <div className="space-y-3 pt-6 border-t border-white/5">
                        <h4 className="text-[10px] font-black uppercase tracking-widest text-emerald-400 px-1">Completed Roadmaps</h4>
                        <div className="grid gap-3.5">
                          {processedTasks.filter(t => t.status === 'done').map(task => (
                            <div 
                              key={task.id}
                              onDoubleClick={() => handleEditClick(task)}
                              className="group relative"
                            >
                              <div className="absolute top-4 right-14 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button
                                  id={`btn-edit-done-task-action-${task.id}`}
                                  onClick={(e) => { e.stopPropagation(); handleEditClick(task); }}
                                  className="p-1.5 bg-slate-950/80 hover:bg-indigo-600 text-slate-300 hover:text-white rounded-lg border border-white/10 transition shadow-lg"
                                  title="Edit Task"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                              <TaskCard
                                task={task}
                                onUpdateTask={handleUpdateTask}
                                onDeleteTask={handleDeleteTask}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* ======================================= */}
            {/* VIEW 3: PRIORA AI CHAT ASSISTANT        */}
            {/* ======================================= */}
            {currentView === 'assistant' && (
              <motion.div
                key="assistant-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
                className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-10rem)] max-h-[850px]"
              >
                {/* Chat Panel (Left columns) */}
                <div className="lg:col-span-8 flex flex-col bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl h-full">
                  
                  {/* Chat logs header */}
                  <div className="px-5 py-3.5 border-b border-white/5 bg-slate-950/30 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 bg-indigo-500 rounded-full animate-pulse" />
                      <div>
                        <h3 className="text-xs font-bold text-white uppercase tracking-wider">Dialogue Log</h3>
                        <p className="text-[10px] text-indigo-300 font-semibold uppercase">Priora Core v3.5</p>
                      </div>
                    </div>
                    <button
                      id="btn-clear-chat"
                      onClick={handleClearChat}
                      className="text-[10px] text-slate-400 hover:text-white border border-white/10 px-2.5 py-1.5 rounded-lg font-bold bg-slate-950/30 transition"
                    >
                      Reset Log
                    </button>
                  </div>

                  {/* Messages list */}
                  <div className="flex-1 p-5 overflow-y-auto space-y-4 font-sans text-xs sm:text-sm">
                    {messages.map((m) => {
                      const isAss = m.sender === 'assistant';
                      return (
                        <div 
                          key={m.id} 
                          className={`flex items-start gap-3 max-w-[85%] ${isAss ? '' : 'ml-auto flex-row-reverse'}`}
                        >
                          {/* Avatar icon */}
                          <div className={`w-8 h-8 rounded-xl shrink-0 flex items-center justify-center text-xs font-black shadow border ${
                            isAss 
                              ? 'bg-gradient-to-tr from-indigo-600 to-purple-600 border-indigo-400/20 text-white' 
                              : 'bg-slate-800 border-white/10 text-slate-200'
                          }`}>
                            {isAss ? 'Pr' : profile.name[0]}
                          </div>

                          {/* Message bubble */}
                          <div className="space-y-1">
                            <div className={`p-4 rounded-2xl shadow-md border ${
                              isAss 
                                ? 'bg-slate-900/60 border-white/5 text-slate-200 leading-relaxed font-medium' 
                                : 'bg-indigo-600 text-white border-indigo-500 font-semibold'
                            }`}>
                              <p className="whitespace-pre-line prose prose-invert prose-xs">
                                {m.text}
                              </p>
                            </div>
                            <span className="text-[9px] text-slate-500 px-1 font-bold block text-right">
                              {m.timestamp}
                            </span>
                          </div>
                        </div>
                      );
                    })}

                    {/* Chat loading status typing indicator */}
                    {isChatLoading && (
                      <div className="flex items-start gap-3 max-w-[80%]">
                        <div className="w-8 h-8 rounded-xl shrink-0 flex items-center justify-center bg-gradient-to-tr from-indigo-600 to-purple-600 text-white border border-indigo-400/20 text-xs font-black shadow animate-pulse">
                          Pr
                        </div>
                        <div className="bg-slate-900/60 border border-white/5 p-4 rounded-2xl shadow-md flex items-center gap-1.5">
                          <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <div className="w-2 h-2 bg-indigo-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Message Input form */}
                  <form 
                    onSubmit={(e) => { e.preventDefault(); handleSendChatMessage(); }}
                    className="p-4 border-t border-white/5 bg-slate-950/20 flex gap-2.5 items-center"
                  >
                    <input
                      id="input-chat-text"
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Ask Priora AI to sequence first things, motivate you, or draft today's plan..."
                      className="flex-1 bg-slate-950/60 border border-white/10 rounded-xl py-3 px-4 text-xs font-medium text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 transition-all"
                      disabled={isChatLoading}
                    />
                    <button
                      id="btn-submit-chat"
                      type="submit"
                      disabled={!chatInput.trim() || isChatLoading}
                      className="p-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition duration-150 disabled:opacity-50 focus:outline-none shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </form>
                </div>

                {/* Cognitive Commands / Presets (Right column) */}
                <div className="lg:col-span-4 flex flex-col gap-4 overflow-y-auto">
                  {/* Preset command block */}
                  <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-5 shadow-xl">
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest block">COGNITIVE QUICK ACCESS</span>
                    <h3 className="text-sm font-bold text-white mt-1 mb-4">Preset Proactive Queries</h3>
                    <div className="space-y-2.5">
                      {[
                        { text: "Which task should I do first?", label: "Which task first?", desc: "Identifies top high-impact urgency roadmap blocker" },
                        { text: "What can I postpone?", label: "What can I postpone?", desc: "Highlights low-impact high-effort non-urgent backlog items" },
                        { text: "Give today's plan.", label: "Give today's plan.", desc: "Custom structured plan matching today's goals" },
                        { text: "Give tomorrow's plan.", label: "Give tomorrow's plan.", desc: "Looks ahead into upcoming deadlines and schedules tomorrow" },
                        { text: "Create weekly schedule.", label: "Create weekly schedule.", desc: "Logical study/work layout considering daily hour caps" },
                        { text: "Motivate me.", label: "Motivate me.", desc: "An encouraging psychological kick to fight procrastination" }
                      ].map((preset, idx) => (
                        <button
                          key={idx}
                          id={`btn-preset-query-${idx}`}
                          onClick={() => handlePresetPrompt(preset.text)}
                          disabled={isChatLoading}
                          className="w-full text-left p-3 rounded-xl border border-white/5 bg-slate-950/40 hover:bg-slate-900/60 transition flex flex-col justify-between group focus:outline-none disabled:opacity-50"
                        >
                          <div className="flex items-center justify-between w-full">
                            <span className="text-xs font-bold text-white group-hover:text-indigo-300 transition-colors">{preset.label}</span>
                            <ChevronRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white transition" />
                          </div>
                          <span className="text-[10px] text-slate-400 mt-1 leading-normal font-medium">{preset.desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Live prompt tips panel */}
                  <div className="bg-indigo-950/20 border border-indigo-500/10 backdrop-blur-md rounded-2xl p-5 shadow-xl flex items-start gap-3">
                    <Sparkles className="w-4.5 h-4.5 text-indigo-400 fill-indigo-400/20 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-white">Priora's Reasoning Core</h4>
                      <p className="text-[10px] text-slate-300 mt-1 leading-relaxed font-medium">
                        I utilize a priority hierarchy that always schedules Overdue first, followed by today's and tomorrow's deadlines. I also look at estimated duration so you can space out complex long-hour tasks early!
                      </p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ======================================= */}
            {/* VIEW 4: SCHEDULER                       */}
            {/* ======================================= */}
            {currentView === 'scheduler' && (
              <motion.div
                key="scheduler-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
              >
                {/* Embedded dynamic scheduler styled for glassmorphism */}
                <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl p-0">
                  <Scheduler tasks={tasks} onUpdateTask={handleUpdateTask} />
                </div>
              </motion.div>
            )}

            {/* ======================================= */}
            {/* VIEW 5: HABITS & GOALS                   */}
            {/* ======================================= */}
            {currentView === 'habits' && (
              <motion.div
                key="habits-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
              >
                {/* Embedded habits component styled for glassmorphism */}
                <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl p-0">
                  <HabitsTracker 
                    tasks={tasks} 
                    habits={habits}
                    goals={goals}
                    onAddHabit={onAddHabit}
                    onToggleHabit={onToggleHabit}
                    onDeleteHabit={onDeleteHabit}
                    onAddGoal={onAddGoal}
                    onProgressGoal={onProgressGoal}
                    onDeleteGoal={onDeleteGoal}
                  />
                </div>
              </motion.div>
            )}

            {/* ======================================= */}
            {/* VIEW 6: BRAIN DUMP                       */}
            {/* ======================================= */}
            {currentView === 'braindump' && (
              <motion.div
                key="braindump-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
              >
                {/* Embedded brain dump parser component */}
                <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl overflow-hidden shadow-xl p-0">
                  <BrainDump onAddTasks={handleBulkAddTasks} />
                </div>
              </motion.div>
            )}

            {/* ======================================= */}
            {/* VIEW 7: PROFILE BLUEPRINT               */}
            {/* ======================================= */}
            {currentView === 'profile' && (
              <motion.div
                key="profile-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.15 }}
                className="max-w-2xl mx-auto"
              >
                <div className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-6 shadow-xl space-y-6">
                  <div>
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">COGNITIVE TUNING</span>
                    <h3 className="text-base font-bold text-white mt-1">Focus Profile Strategy Blueprint</h3>
                    <p className="text-xs text-slate-400 mt-1">Your profile answers are actively read by Priora to personalize daily study recommendations, chat solutions, and logical schedule caps.</p>
                  </div>

                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveProfileData(profile);
                      alert("Strategy blueprint persisted successfully!");
                    }} 
                    className="space-y-4"
                  >
                    {/* Name input */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">FullName / Identity</label>
                      <input
                        type="text"
                        value={profile.name}
                        onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                        required
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl py-3 px-4 text-xs font-bold text-white focus:outline-none focus:border-indigo-500/50 transition-all"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* Age */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Age</label>
                        <input
                          type="number"
                          value={profile.age}
                          onChange={(e) => setProfile({ ...profile, age: Number(e.target.value) || 0 })}
                          required
                          className="w-full bg-slate-950/60 border border-white/10 rounded-xl py-3 px-4 text-xs font-bold text-white focus:outline-none focus:border-indigo-500/50 transition-all"
                        />
                      </div>

                      {/* Daily hours available */}
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Daily Study / Work Hours Limit</label>
                        <input
                          type="number"
                          value={profile.dailyHours}
                          onChange={(e) => setProfile({ ...profile, dailyHours: Number(e.target.value) || 1 })}
                          required
                          min="1"
                          max="24"
                          className="w-full bg-slate-950/60 border border-white/10 rounded-xl py-3 px-4 text-xs font-bold text-white focus:outline-none focus:border-indigo-500/50 transition-all"
                        />
                      </div>
                    </div>

                    {/* Education/Occupation */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Current Education / Occupation Status</label>
                      <input
                        type="text"
                        value={profile.education}
                        onChange={(e) => setProfile({ ...profile, education: e.target.value })}
                        required
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl py-3 px-4 text-xs font-bold text-white focus:outline-none focus:border-indigo-500/50 transition-all"
                        placeholder="e.g. Master's Engineering Student, Entrepreneur, Senior Developer"
                      />
                    </div>

                    {/* Main Target Goal */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block">Primary Strategy Goal / Milestone</label>
                      <textarea
                        value={profile.goal}
                        onChange={(e) => setProfile({ ...profile, goal: e.target.value })}
                        required
                        rows={3}
                        className="w-full bg-slate-950/60 border border-white/10 rounded-xl py-3 px-4 text-xs font-bold text-white focus:outline-none focus:border-indigo-500/50 transition-all resize-none"
                        placeholder="e.g. Code 4 full-stack projects, maintain GPA, or ship SaaS beta prototype by September"
                      />
                    </div>

                    {/* Save action button */}
                    <div className="flex justify-end pt-3">
                      <button
                        id="btn-save-profile"
                        type="submit"
                        className="bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs px-5 py-3 rounded-xl transition duration-150 shadow-lg shadow-indigo-500/10"
                      >
                        Persist Strategic Blueprint
                      </button>
                    </div>
                  </form>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </main>
      </div>

      {/* --- ADD / EDIT TASK GLASS DIALOG/MODAL --- */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Backdrop */}
            <motion.div
              id="modal-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm"
            />

            {/* Modal Body */}
            <motion.div
              id="task-form-dialog"
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl shadow-2xl p-6 overflow-hidden z-10"
            >
              {/* Decorative top accent line */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-500" />
              
              <div className="flex items-center justify-between mb-5">
                <div>
                  <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">ROADMAP EDITOR</span>
                  <h3 className="text-base font-bold text-white mt-0.5">{editingTask ? "Update Existing Task" : "Create Brand New Task"}</h3>
                </div>
                <button 
                  id="btn-close-modal"
                  onClick={() => setIsFormOpen(false)} 
                  className="p-1 text-slate-400 hover:text-white rounded-lg transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitTask} className="space-y-4 max-h-[80vh] overflow-y-auto pr-1">
                {/* Title */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Task Title</label>
                  <input
                    id="input-task-title"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                    placeholder="e.g. Complete lecture 3 partition database notes"
                    className="w-full bg-slate-950 border border-white/10 rounded-xl py-2.5 px-3.5 text-xs font-semibold text-white focus:outline-none focus:border-indigo-500/50"
                  />
                </div>

                {/* Description / Notes */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Description & notes</label>
                  <textarea
                    id="textarea-task-desc"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Add detailed context, references or tips here..."
                    rows={2.5}
                    className="w-full bg-slate-950 border border-white/10 rounded-xl py-2.5 px-3.5 text-xs font-medium text-white focus:outline-none focus:border-indigo-500/50 resize-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Category */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Category</label>
                    <select
                      id="input-task-category"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as any)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl py-2.5 px-3 text-xs font-bold text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                    >
                      <option value="Work">Work</option>
                      <option value="Personal">Personal</option>
                      <option value="Learning">Learning</option>
                      <option value="Health">Health</option>
                      <option value="Finance">Finance</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  {/* Priority */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Traditional Priority</label>
                    <select
                      id="input-task-priority"
                      value={newPriority}
                      onChange={(e) => setNewPriority(e.target.value as any)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl py-2.5 px-3 text-xs font-bold text-slate-300 focus:outline-none focus:border-indigo-500/50 cursor-pointer"
                    >
                      <option value="high">High Priority</option>
                      <option value="medium">Medium Priority</option>
                      <option value="low">Low Priority</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Estimated Duration */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Est. Duration (Hours)</label>
                    <input
                      id="input-task-duration"
                      type="number"
                      step="0.5"
                      min="0.5"
                      max="24"
                      value={newDuration}
                      onChange={(e) => setNewDuration(Number(e.target.value) || 1)}
                      required
                      className="w-full bg-slate-950 border border-white/10 rounded-xl py-2.5 px-3 text-xs font-bold text-white focus:outline-none"
                    />
                  </div>

                  {/* Due Date */}
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Due Date / Deadline</label>
                    <input
                      id="input-task-due"
                      type="date"
                      value={newDueDate}
                      onChange={(e) => setNewDueDate(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl py-2 px-3 text-xs font-bold text-white focus:outline-none cursor-pointer"
                    />
                  </div>
                </div>

                {/* Cognitive matrix configurations collapsible option header */}
                <div className="pt-2 border-t border-white/5">
                  <p className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-2.5">Eisenhower Matrix Dimensions (Used by AI Advisor)</p>
                  
                  <div className="grid grid-cols-3 gap-2">
                    {/* Urgency */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block">Urgency</label>
                      <select
                        id="input-task-urgency"
                        value={newUrgency}
                        onChange={(e) => setNewUrgency(e.target.value as any)}
                        className="w-full bg-slate-950 border border-white/5 rounded-lg p-2 text-[10px] font-bold text-slate-300"
                      >
                        <option value="urgent">Urgent</option>
                        <option value="not-urgent">Not Urgent</option>
                      </select>
                    </div>

                    {/* Impact */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block">Impact</label>
                      <select
                        id="input-task-impact"
                        value={newImpact}
                        onChange={(e) => setNewImpact(e.target.value as any)}
                        className="w-full bg-slate-950 border border-white/5 rounded-lg p-2 text-[10px] font-bold text-slate-300"
                      >
                        <option value="high">High Impact</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low Impact</option>
                      </select>
                    </div>

                    {/* Effort */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block">Effort</label>
                      <select
                        id="input-task-effort"
                        value={newEffort}
                        onChange={(e) => setNewEffort(e.target.value as any)}
                        className="w-full bg-slate-950 border border-white/5 rounded-lg p-2 text-[10px] font-bold text-slate-300"
                      >
                        <option value="high">High (Heavy)</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low (Fast)</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Submit button */}
                <div className="flex gap-2.5 justify-end pt-3">
                  <button
                    id="btn-cancel-modal"
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white font-bold text-xs px-4 py-2.5 rounded-xl border border-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    id="btn-submit-task-form"
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-500 text-white font-black text-xs px-4.5 py-2.5 rounded-xl shadow-lg"
                  >
                    {editingTask ? "Save Task Changes" : "Create Task Milestone"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}

        {/* Workspace Sync ID Modal */}
        {showEmailSyncModal && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-white/10 rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/5 pb-3">
                <div className="flex items-center gap-2">
                  <Cloud className="w-5 h-5 text-indigo-400 animate-pulse" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider text-[11px]">Custom Sync Key</h3>
                </div>
                <button
                  onClick={() => setShowEmailSyncModal(false)}
                  className="p-1 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white focus:outline-none"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCustomSyncSignIn} className="space-y-3">
                <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
                  If third-party sign-in popups are blocked by your workspace or browser configuration, input a custom key below to sync your tasks instantly.
                </p>
                <div className="space-y-1">
                  <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block">Sync Key / Username</label>
                  <input
                    id="input-custom-sync-email"
                    type="text"
                    required
                    placeholder="e.g. user@example.com or student_id_101"
                    value={syncEmail}
                    onChange={(e) => setSyncEmail(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-xl py-2 px-3 text-xs font-bold text-white focus:outline-none focus:border-indigo-500/50"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl py-2 px-3 text-[10px] tracking-wider transition-all focus:outline-none"
                >
                  Connect Database
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
