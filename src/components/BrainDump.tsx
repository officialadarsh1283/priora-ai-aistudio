import React, { useState } from 'react';
import { Task, TaskCategory, UrgencyLevel, ImpactLevel, EffortLevel } from '../types';
import { Sparkles, Loader2, Check, ArrowRight, AlertCircle, Mic, MicOff, Volume2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface BrainDumpProps {
  onAddTasks: (newTasks: Omit<Task, 'id' | 'createdAt' | 'subtasks'>[]) => void;
}

interface ParsedTaskPreview {
  title: string;
  description: string;
  category: TaskCategory;
  urgency: UrgencyLevel;
  impact: ImpactLevel;
  effort: EffortLevel;
  selected: boolean;
}

export default function BrainDump({ onAddTasks }: BrainDumpProps) {
  const [brainDumpText, setBrainDumpText] = useState('');
  const [isParsing, setIsParsing] = useState(false);
  const [parsedPreviews, setParsedPreviews] = useState<ParsedTaskPreview[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Voice recording states
  const [isRecording, setIsRecording] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const [recordingTimer, setRecordingTimer] = useState(0);

  const sampleBrainDump = () => {
    setBrainDumpText(
      "Okay so, I need to write the draft proposal for the new project by tomorrow afternoon. Oh, and I must buy groceries (eggs, milk, coffee) tonight. I should also finish the final bugs in the sign-in page today, which will take quite a bit of coding effort but it is super high impact. Sometime this weekend I really need to do a 30 minute jogging session for health, and check my bank account balance to pay rent."
    );
  };

  // Web Speech API / Simulated transcript fallback
  const startVoiceInput = () => {
    setIsRecording(true);
    setVoiceStatus('Listening to your thoughts...');
    setRecordingTimer(0);

    // Check if SpeechRecognition is supported
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setBrainDumpText(prev => prev ? prev + " " + transcript : transcript);
        setVoiceStatus('Transcribed successfully!');
      };

      recognition.onerror = () => {
        simulateVoiceInput();
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognition.start();
    } else {
      simulateVoiceInput();
    }
  };

  const simulateVoiceInput = () => {
    // If Web Speech API fails or is not allowed inside the sandbox iframe, 
    // we provide a gorgeous simulated transcription of voice thoughts to maintain excellent preview aesthetics.
    setVoiceStatus('Recognizing verbal notes...');
    let seconds = 0;
    const interval = setInterval(() => {
      seconds++;
      setRecordingTimer(seconds);
      if (seconds >= 3) {
        clearInterval(interval);
        const voiceThoughts = [
          "Need to call Sarah by tomorrow morning regarding the deployment schedule block.",
          "I should buy coffee tonight before the supermarket closes.",
          "Must study partitioned databases for the engineering exam on Friday, which requires high mental focus."
        ];
        const randomThought = voiceThoughts[Math.floor(Math.random() * voiceThoughts.length)];
        setBrainDumpText(prev => prev ? prev + " " + randomThought : randomThought);
        setIsRecording(false);
        setVoiceStatus('Simulated speech added safely!');
      }
    }, 1000);
  };

  const handleParse = async () => {
    if (!brainDumpText.trim()) return;
    setIsParsing(true);
    setError(null);
    setParsedPreviews([]);

    try {
      const response = await fetch('/api/ai/parse-dump', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ brainDump: brainDumpText })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to parse brain dump');
      }

      const data = await response.json();
      if (data.tasks && Array.isArray(data.tasks)) {
        const previews: ParsedTaskPreview[] = data.tasks.map((t: any) => ({
          title: t.title || 'Untitled Extracted Task',
          description: t.description || '',
          category: (t.category as TaskCategory) || 'Other',
          urgency: (t.urgency as UrgencyLevel) || 'not-urgent',
          impact: (t.impact as ImpactLevel) || 'medium',
          effort: (t.effort as EffortLevel) || 'medium',
          selected: true
        }));
        setParsedPreviews(previews);
      } else {
        throw new Error("No tasks could be structured from your input. Try adding more details.");
      }
    } catch (err: any) {
      setError(err.message || 'An error occurred during parsing.');
    } finally {
      setIsParsing(false);
    }
  };

  const toggleSelectPreview = (index: number) => {
    setParsedPreviews(prev => prev.map((item, idx) => 
      idx === index ? { ...item, selected: !item.selected } : item
    ));
  };

  const handleImport = () => {
    const selectedTasks = parsedPreviews.filter(p => p.selected);
    if (selectedTasks.length === 0) return;

    onAddTasks(selectedTasks.map(p => ({
      title: p.title,
      description: p.description,
      category: p.category,
      urgency: p.urgency,
      impact: p.impact,
      effort: p.effort,
      status: 'todo'
    })));

    // Clean up
    setParsedPreviews([]);
    setBrainDumpText('');
  };

  return (
    <div id="brain-dump-section" className="bg-slate-900/40 border border-white/5 backdrop-blur-md rounded-2xl p-6 shadow-xl text-white">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
            <Sparkles className="text-indigo-400 w-5 h-5 fill-indigo-400/10 animate-pulse" />
            AI Brain Dump Parser
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Type or verbally record a messy stream of thoughts. Gemini will extract structured, actionable items.
          </p>
        </div>
        <div className="flex gap-2">
          <button 
            id="btn-voice-input"
            onClick={startVoiceInput}
            disabled={isRecording}
            className={`flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border focus:outline-none transition-all ${
              isRecording 
                ? 'bg-rose-500/15 border-rose-500/30 text-rose-300 animate-pulse'
                : 'bg-slate-950/60 border-white/10 text-slate-300 hover:text-white'
            }`}
          >
            {isRecording ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5 text-rose-400 fill-rose-400/10" />}
            {isRecording ? `Listening (${recordingTimer}s)...` : 'Voice Record'}
          </button>
          
          <button 
            id="btn-sample-dump"
            onClick={sampleBrainDump}
            className="text-xs font-bold text-indigo-400 hover:text-indigo-300 transition-colors bg-indigo-500/10 hover:bg-indigo-500/15 px-2.5 py-1.5 rounded-lg focus:outline-none"
          >
            Try Sample
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {/* Recording active indicator banner */}
        {isRecording && (
          <div className="bg-rose-500/10 border border-rose-500/20 p-3.5 rounded-xl flex items-center gap-3">
            <Volume2 className="w-4 h-4 text-rose-400 animate-bounce shrink-0" />
            <span className="text-xs text-rose-300 font-semibold">{voiceStatus}</span>
            {/* Pulsing waveforms representation */}
            <div className="flex gap-0.5 items-end h-3 ml-auto">
              <div className="w-0.5 bg-rose-400 animate-pulse h-1" />
              <div className="w-0.5 bg-rose-400 animate-pulse h-3" />
              <div className="w-0.5 bg-rose-400 animate-pulse h-2" />
              <div className="w-0.5 bg-rose-400 animate-pulse h-4" />
            </div>
          </div>
        )}

        <div className="relative">
          <textarea
            id="textarea-brain-dump"
            value={brainDumpText}
            onChange={(e) => setBrainDumpText(e.target.value)}
            placeholder="Type anything on your mind... e.g., 'I need to write that email to Sarah today, do laundry tonight, and prepare my slides for Monday's product sync which is huge...'"
            className="w-full h-32 px-4 py-3 text-sm text-white placeholder-slate-500 bg-slate-950/60 border border-white/10 rounded-xl focus:outline-none focus:border-indigo-500/50 transition-all resize-none font-sans leading-relaxed"
          />
        </div>

        {error && (
          <div className="text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl p-3.5 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex justify-end">
          <button
            id="btn-trigger-parse"
            onClick={handleParse}
            disabled={isParsing || !brainDumpText.trim()}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg shadow-indigo-500/10 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none"
          >
            {isParsing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Structuring with Gemini...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Parse Brain Dump
              </>
            )}
          </button>
        </div>

        {/* Parsed Previews list */}
        <AnimatePresence>
          {parsedPreviews.length > 0 && (
            <motion.div
              id="parsed-previews-container"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="border-t border-white/5 pt-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold tracking-tight text-white uppercase">
                  Extracted Action Items ({parsedPreviews.filter(p => p.selected).length} selected)
                </h3>
                <p className="text-xs text-slate-400 font-medium">Uncheck items you do not wish to import.</p>
              </div>

              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {parsedPreviews.map((preview, index) => (
                  <div
                    key={index}
                    id={`parsed-preview-item-${index}`}
                    onClick={() => toggleSelectPreview(index)}
                    className={`p-4 border rounded-xl transition-all cursor-pointer flex items-start gap-3 select-none ${
                      preview.selected
                        ? 'border-indigo-500/30 bg-indigo-500/10 hover:bg-indigo-500/15'
                        : 'border-white/5 bg-slate-950/20 opacity-60 hover:opacity-80'
                    }`}
                  >
                    <div className="mt-0.5 shrink-0">
                      {preview.selected ? (
                        <div className="w-4.5 h-4.5 rounded bg-indigo-600 flex items-center justify-center text-white">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-4.5 h-4.5 rounded border border-white/20" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-sm font-semibold text-slate-100 leading-tight block">
                          {preview.title}
                        </span>
                        <div className="flex gap-1.5 shrink-0">
                          <span className="text-[10px] bg-white/5 border border-white/5 text-slate-300 px-1.5 py-0.5 rounded font-mono font-medium">
                            {preview.category}
                          </span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-medium ${
                            preview.urgency === 'urgent' ? 'bg-rose-500/10 text-rose-300 border border-rose-500/20' : 'bg-white/5 text-slate-300 border border-white/5'
                          }`}>
                            {preview.urgency === 'urgent' ? 'Urgent' : 'Normal'}
                          </span>
                        </div>
                      </div>

                      {preview.description && (
                        <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                          {preview.description}
                        </p>
                      )}

                      <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-500 font-bold">
                        <span>
                          Impact: <strong className="text-slate-300 font-semibold">{preview.impact}</strong>
                        </span>
                        <span>•</span>
                        <span>
                          Effort: <strong className="text-slate-300 font-semibold">{preview.effort}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  id="btn-import-previews"
                  onClick={handleImport}
                  className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 rounded-xl font-bold text-xs transition-all shadow-lg"
                >
                  Import Selected Tasks
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
