import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize Gemini API client lazily to avoid crashing if the API key is missing.
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing. Please configure it in Settings > Secrets.");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Ensure the server handles API errors gracefully
const handleRouteError = (res: express.Response, error: any) => {
  console.error("API error:", error);
  res.status(500).json({
    error: error instanceof Error ? error.message : "An unexpected server error occurred",
  });
};

// 1. API: Prioritize/Rank Tasks
app.post("/api/ai/prioritize", async (req, res) => {
  try {
    const { tasks } = req.body;
    if (!tasks || !Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ error: "Please provide a non-empty array of tasks." });
    }

    const ai = getAiClient();
    const todayDate = "2026-06-28";

    // Prepare a representation of tasks including due dates and scheduled time blocks if available
    const tasksPromptData = tasks.map(t => ({
      id: t.id,
      title: t.title,
      description: t.description || "No description",
      category: t.category,
      urgency: t.urgency, // urgent or not-urgent
      impact: t.impact,   // high, medium, low
      effort: t.effort,   // high, medium, low
      dueDate: t.dueDate || "No deadline set",
      timeBlock: t.timeBlock || "Not scheduled",
      status: t.status
    }));

    const prompt = `Today's date is ${todayDate}.
Analyze the following tasks and calculate:
1. A custom priority score (0 to 100).
2. A concise rationale (max 15 words) explaining the priority score.
3. A deadline risk level: choose from ['high', 'medium', 'low', 'none']. Calculate this based on the due date relative to today's date (${todayDate}), and the effort level required. For example, a high-effort task due in 1-2 days has 'high' risk. A low-effort task due in 7 days has 'low' or 'none' risk.
4. A risk reason: a highly concise warning or strategy sentence (max 12 words) about completing this before its deadline.

Tasks to prioritize and evaluate for deadline risks:
${JSON.stringify(tasksPromptData, null, 2)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are Priora AI, an elite proactive productivity companion. You help users prevent missed deadlines by identifying high-risk tasks and structuring logical, action-oriented prioritization scores.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "List of task prioritization and proactive risk results.",
          items: {
            type: Type.OBJECT,
            properties: {
              id: {
                type: Type.STRING,
                description: "The unique ID of the task.",
              },
              aiScore: {
                type: Type.INTEGER,
                description: "The calculated priority score from 0 (lowest) to 100 (highest).",
              },
              aiPriorityReason: {
                type: Type.STRING,
                description: "A highly concise sentence (max 15 words) explaining why this score was assigned.",
              },
              deadlineRisk: {
                type: Type.STRING,
                enum: ["high", "medium", "low", "none"],
                description: "AI-assessed risk level of missing the deadline.",
              },
              riskReason: {
                type: Type.STRING,
                description: "Highly concise deadline warning sentence (max 12 words).",
              }
            },
            required: ["id", "aiScore", "aiPriorityReason", "deadlineRisk", "riskReason"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response generated from the prioritization model");
    }

    const priorities = JSON.parse(text.trim());
    res.json({ priorities });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// 2. API: Parse Unstructured Brain Dump
app.post("/api/ai/parse-dump", async (req, res) => {
  try {
    const { brainDump } = req.body;
    if (!brainDump || typeof brainDump !== "string" || brainDump.trim().length === 0) {
      return res.status(400).json({ error: "Please provide a valid text brain dump." });
    }

    const ai = getAiClient();

    const prompt = `Below is a messy personal or professional brain dump. Parse this unstructured text and extract individual, actionable tasks.
For each extracted task:
1. Provide a clear, action-oriented title.
2. Draft a concise description.
3. Classify the Category: choose from ['Work', 'Personal', 'Health', 'Finance', 'Learning', 'Other'].
4. Assess Urgency: decide whether it is 'urgent' (critical to address within the next 24-48 hours) or 'not-urgent'.
5. Assess Impact: 'high', 'medium', or 'low' (value of completion).
6. Assess Effort: 'high', 'medium', or 'low' (time and cognitive load required).

Brain Dump:
"""
${brainDump}
"""`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an elite productivity assistant. You take messy, chaotic thoughts and transform them into clean, structured, actionable task lists. Be highly structured and omit non-actionable thoughts.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "The list of structured tasks extracted from the brain dump.",
          items: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "Clean, action-oriented name of the task.",
              },
              description: {
                type: Type.STRING,
                description: "Detailed context or notes.",
              },
              category: {
                type: Type.STRING,
                description: "Category selection.",
                enum: ["Work", "Personal", "Health", "Finance", "Learning", "Other"],
              },
              urgency: {
                type: Type.STRING,
                description: "Is it urgent?",
                enum: ["urgent", "not-urgent"],
              },
              impact: {
                type: Type.STRING,
                description: "Estimated impact level.",
                enum: ["high", "medium", "low"],
              },
              effort: {
                type: Type.STRING,
                description: "Estimated effort level.",
                enum: ["high", "medium", "low"],
              }
            },
            required: ["title", "description", "category", "urgency", "impact", "effort"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response generated from the parser model");
    }

    const parsedTasks = JSON.parse(text.trim());
    res.json({ tasks: parsedTasks });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// 3. API: Breakdown Task into Subtasks
app.post("/api/ai/breakdown", async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title || typeof title !== "string") {
      return res.status(400).json({ error: "Please provide a valid task title." });
    }

    const ai = getAiClient();

    const prompt = `Break down this task into exactly 4 to 6 micro, highly actionable steps (sub-tasks). Make them clear, sequential, and small enough that they are easy to start immediately.

Task Title: ${title}
Task Description: ${description || "No description provided."}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an expert coach that fights procrastination. You help users start complex tasks by breaking them down into tiny, low-friction subtasks.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "List of actionable subtask titles.",
          items: {
            type: Type.STRING,
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response generated from the breakdown model");
    }

    const subtasks = JSON.parse(text.trim());
    res.json({ subtasks });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// 4. API: Smart Daily Focus Recommendation and Planning Advisor
app.post("/api/ai/recommend-focus", async (req, res) => {
  try {
    const { tasks, focusPreference } = req.body;
    if (!tasks || !Array.isArray(tasks)) {
      return res.status(400).json({ error: "Please provide a tasks array." });
    }

    const ai = getAiClient();

    const formattedTasks = tasks.map(t => ({
      id: t.id,
      title: t.title,
      category: t.category,
      urgency: t.urgency,
      impact: t.impact,
      effort: t.effort,
      status: t.status,
      aiScore: t.aiScore || 50
    }));

    const prompt = `Based on the following tasks and the user's daily energy preference of "${focusPreference || "balanced"}", generate:
1. A brief summary (max 35 words) analyzing their workload and coaching them on how to tackle the day.
2. Select 2-3 specific tasks from the provided list to recommend as key focuses for today. Map each recommendation to one of the following focus types: 'quick_win' (high impact/low effort), 'major_project' (high impact/high effort), 'critical_path' (urgent/high impact), or 'easy_habit' (low effort/low impact). Provide a compelling 1-sentence motivation for each.
3. A general sequential action plan (3 quick bullet points) for managing their day.

Tasks:
${JSON.stringify(formattedTasks, null, 2)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are an elite cognitive psychology expert and productivity coach. Provide clear, direct, and empathetic recommendations based on the user's workload.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: {
              type: Type.STRING,
              description: "Overall productivity/coaching review for the day.",
            },
            recommendations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  taskId: {
                    type: Type.STRING,
                    description: "The matching id of the recommended task.",
                  },
                  reason: {
                    type: Type.STRING,
                    description: "Compelling motivation for selecting this task.",
                  },
                  focusType: {
                    type: Type.STRING,
                    enum: ["quick_win", "major_project", "critical_path", "easy_habit"],
                  }
                },
                required: ["taskId", "reason", "focusType"]
              }
            },
            actionPlan: {
              type: Type.ARRAY,
              items: {
                type: Type.STRING,
              },
              description: "Exactly 3 quick bullet steps for the day."
            }
          },
          required: ["summary", "recommendations", "actionPlan"]
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response generated from the advisor model");
    }

    const advice = JSON.parse(text.trim());
    res.json({ advice });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// 5. API: Autonomous Schedule Planner (Assign optimal Time Blocks)
app.post("/api/ai/schedule", async (req, res) => {
  try {
    const { tasks, startTime } = req.body;
    if (!tasks || !Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({ error: "Please provide a non-empty array of active tasks to schedule." });
    }

    const ai = getAiClient();
    const startHour = startTime || "09:00";

    const formattedTasks = tasks.map(t => ({
      id: t.id,
      title: t.title,
      urgency: t.urgency,
      impact: t.impact,
      effort: t.effort,
      category: t.category,
      aiScore: t.aiScore || 50
    }));

    const prompt = `Design an optimized chronological daily schedule for tomorrow starting at ${startHour}.
Assign logical, non-overlapping Time Blocks (e.g. "09:00 - 10:30", "11:00 - 12:00") for each task.
Consider:
- High priority (higher aiScore) and high-impact tasks should be tackled early when energy is high.
- Low-effort tasks can be slotted as quick wins before breaks or in the afternoon.
- Build in a logical break if there are many tasks.
- Only schedule the top 5-6 tasks if there are too many.

Tasks to schedule:
${JSON.stringify(formattedTasks, null, 2)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are Priora AI's autonomous scheduler. Allocate precise, smart, structured time blocks for a user's workday. Avoid overlaps.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "List of allocated schedule blocks.",
          items: {
            type: Type.OBJECT,
            properties: {
              id: {
                type: Type.STRING,
                description: "Task ID",
              },
              timeBlock: {
                type: Type.STRING,
                description: "Format: 'HH:MM - HH:MM' (e.g. '09:00 - 10:30')",
              },
              reason: {
                type: Type.STRING,
                description: "Extremely concise rationale (max 8 words) for placing it at this time.",
              }
            },
            required: ["id", "timeBlock", "reason"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No response from scheduling model");
    }

    const schedule = JSON.parse(text.trim());
    res.json({ schedule });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// 6. API: Habit & Long-Term Goal Coach alignment tips
app.post("/api/ai/habit-coach", async (req, res) => {
  try {
    const { habits, goals, activeTasks } = req.body;
    
    const ai = getAiClient();

    const prompt = `Analyze the user's focus profile:
Habits: ${JSON.stringify(habits || [])}
Weekly/Monthly Goals: ${JSON.stringify(goals || [])}
Active Tasks: ${JSON.stringify((activeTasks || []).map((t: any) => t.title))}

Provide exactly one custom, proactive cognitive coaching prompt (max 35 words) that links their active habits/goals to their current task list, pushing them to take immediate micro-action.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: prompt,
      config: {
        systemInstruction: "You are Priora AI's behavior psychologist. You write ultra-compelling, direct, encouraging coaching sparks that prevent procrastination by linking long-term vision to immediate physical actions."
      }
    });

    const tip = response.text || "Align your smallest task with your biggest goal today. Take one step now.";
    res.json({ tip: tip.trim() });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// 7. API: Priora AI Chat Assistant
app.post("/api/ai/assistant", async (req, res) => {
  try {
    const { messages, tasks, profile, habits, goals } = req.body;
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Please provide a valid chat message history." });
    }

    const ai = getAiClient();
    const todayDate = "2026-06-28";

    // Format tasks overview for prompt context
    const activeTasksOverview = (tasks || [])
      .filter((t: any) => t.status !== 'done')
      .map((t: any) => ({
        title: t.title,
        dueDate: t.dueDate || "No deadline",
        priority: t.priority || "medium",
        duration: t.duration || 1, // in hours
        category: t.category,
        urgency: t.urgency,
        impact: t.impact,
        effort: t.effort,
        aiScore: t.aiScore || 50,
        risk: t.deadlineRisk || "none"
      }));

    const completedTasksCount = (tasks || []).filter((t: any) => t.status === 'done').length;

    // Format user profile
    const profileContext = profile ? `
User Name: ${profile.name || "User"}
User Age: ${profile.age || "Not specified"}
Education/Occupation: ${profile.education || "Not specified"}
Main Goal: ${profile.goal || "Not specified"}
Daily Available Hours: ${profile.dailyHours || "Not specified"} hours
` : "No profile set yet.";

    const habitsContext = (habits || []).map((h: any) => `- ${h.title} (Streak: ${h.streak} days, Frequency: ${h.frequency})`).join('\n') || "No habits set yet.";
    const goalsContext = (goals || []).map((g: any) => `- ${g.title} (Progress: ${g.progress}%, Target: ${g.targetDate}, Status: ${g.status})`).join('\n') || "No goals set yet.";

    const systemPrompt = `You are "Priora AI", a premium, highly proactive, elite cognitive productivity companion and scheduling assistant. 
Your purpose is to prevent missed deadlines and help users execute tasks with high momentum.

IMPORTANT DIRECTIVES:
- NEVER identify yourself as Gemini, Google, or Google AI. You are strictly and proudly "Priora AI".
- You have deep context about the user's current task list, their custom profile, habits, and overarching goals.
- Always analyze their tasks, habits, goals, and profile before answering to give highly tailored, context-rich advice.
- When organizing or prioritizing tasks, follow these strict rules:
  1. Overdue tasks (due date before today: ${todayDate}) always come first.
  2. Today's deadlines have the highest priority.
  3. Tomorrow's deadlines come next.
  4. Then future deadlines.
  5. Consider Estimated Duration (hours): if a task takes many hours (e.g., 5+ hours) and its deadline is 3-4 days away, warn them and recommend starting today so they do not fall victim to cramming or backlog build-up.
- Personalize suggestions using their profile information (name, occupation, goal, daily available hours). If they ask for plans or schedules, stay realistic based on their daily available work hours!

Today's Date: ${todayDate}

USER FOCUS PROFILE:
${profileContext}

CURRENT OVERARCHING GOALS:
${goalsContext}

ACTIVE HABITS TRACKER:
${habitsContext}

CURRENT TASK ROADMAP OVERVIEW:
- Active Backlog: ${activeTasksOverview.length} tasks
- Completed Milestones: ${completedTasksCount} tasks
- Active Tasks Detail:
${JSON.stringify(activeTasksOverview, null, 2)}

Ensure your tone is motivating, structured, extremely professional (resembling Notion AI or Motion), and highly actionable. Avoid filler or generic productivity clichés. Use bold Markdown headers and lists.`;

    // Map message history to standard format
    // Filter messages to prevent structural errors
    const geminiMessages = messages.map((m: any) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }]
    }));

    // Generate content
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: geminiMessages,
      config: {
        systemInstruction: systemPrompt
      }
    });

    const reply = response.text || "I am here to guide your focus. Let's tackle your highest impact tasks first.";
    res.json({ reply: reply.trim() });
  } catch (error) {
    handleRouteError(res, error);
  }
});

// Vite Middleware for Development / Static File Serving for Production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT} with environment ${process.env.NODE_ENV || "development"}`);
  });
}

startServer();
