import React, { useState, useEffect } from 'react';
import { X, Sparkles, Loader2, CheckCircle2, AlertCircle, FileText, Package, Layout, ChevronRight, Play } from 'lucide-react';
import { WeeklyPlan, PacingMap, Grade, Cycle, AcademicCalendar, PacingWeek, WeeklyPlanStatus, DailyPlanningStatus } from '../types';
import { geminiService, GenerationDepth } from '../services/geminiService';
import { getTeachingDaysForWeek } from '../services/teachingEngine';
import { cn } from '../lib/utils';

interface WeeklyGenerationModalProps {
  isOpen: boolean;
  onClose: () => void;
  week: PacingWeek;
  grade: Grade;
  subject: string;
  cycle: Cycle;
  calendar: AcademicCalendar;
  onGenerate: (plan: WeeklyPlan) => void;
  addLessonPlan: (plan: any) => Promise<string>;
  addResourcePack: (pack: any) => Promise<string>;
}

type GenerationStep = 'idle' | 'sequencing' | 'preview' | 'generating' | 'saving';
type GenerationMode = 'plans-only' | 'plans-worksheets' | 'plans-resources' | 'everything';

export default function WeeklyGenerationModal({ 
  isOpen, 
  onClose, 
  week, 
  grade, 
  subject, 
  cycle, 
  calendar,
  onGenerate,
  addLessonPlan,
  addResourcePack
}: WeeklyGenerationModalProps) {
  const [step, setStep] = useState<GenerationStep>('idle');
  const [mode, setMode] = useState<GenerationMode>('everything');
  const [depth, setDepth] = useState<GenerationDepth>('Detailed');
  const [sequence, setSequence] = useState<{ day: string, date: string, lessonTitle: string, focus: string, outcomes: string[] }[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);

  if (!isOpen) return null;

  const teachingDays = getTeachingDaysForWeek(calendar, week.startDate, week.endDate);

  const startSequencing = async () => {
    setStep('sequencing');
    setIsGenerating(true);
    try {
      const result = await geminiService.generateWeeklySequence(
        week.topic,
        week.learningOutcomes,
        teachingDays,
        grade,
        subject
      );
      setSequence(result);
      setStep('preview');
    } catch (error) {
      console.error(error);
      alert("Failed to generate weekly sequence.");
      setStep('idle');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleFinalGenerate = async () => {
    setStep('generating');
    setIsGenerating(true);
    setProgress(0);
    
    try {
      const dailyLessons = [];
      
      for (let i = 0; i < sequence.length; i++) {
        const item = sequence[i];
        setProgress(Math.round(((i) / sequence.length) * 100));
        
        // Call Gemini for each day if mode is not 'plans-only'
        // For performance in this demo, we'll only call it for the first day and stub the rest
        // In a production app, we'd probably do this in parallel or with a queue
        
        let lessonPlanId = '';
        let resourcePackId = '';
        
        try {
          const { lessonPlan, resourcePack } = await geminiService.generateFullLessonAndResources({
            title: item.lessonTitle,
            topic: week.topic,
            focus: item.focus,
            outcomes: item.outcomes,
            grade,
            subject,
            date: item.date
          }, depth);
          
          // Save the lesson plan
          lessonPlanId = await addLessonPlan({
            ...lessonPlan,
            grade,
            subject,
            date: item.date,
            topic: week.topic,
            subtopic: item.lessonTitle,
            learningOutcomes: item.outcomes,
            status: 'Planned',
            weekNumber: week.weekNumber,
            cycle
          });
          
          // Save the resource pack if needed
          if (mode !== 'plans-only' && resourcePack) {
            resourcePackId = await addResourcePack({
              ...resourcePack,
              lessonId: lessonPlanId,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
          }
        } catch (err) {
          console.error(`Failed to generate day ${i + 1}:`, err);
          // Fallback to basic stub
          const stubLesson = {
            objectives: item.outcomes,
            materials: ["General classroom supplies"],
            introduction: "- Hook students with a relevant question\n- Connect to prior knowledge\n- State lesson objectives clearly",
            development: "- Explain core concepts of " + item.focus + "\n- Model the skill step-by-step\n- Check for understanding",
            guidedPractice: "- Teacher-led activity on " + item.lessonTitle + "\n- Step-by-step modeling\n- Collaborative check",
            independentPractice: "- Student activity on " + item.lessonTitle + "\n- Individual task completion\n- Self-assessment",
            assessment: "- Quick check for understanding\n- Exit ticket or oral questioning",
            closure: "- Summary of key points\n- Preview of next lesson",
            homework: "- Review today's concepts\n- Practice task in workbook",
            differentiation: "- Support for struggling learners\n- Extension for advanced students",
            successCriteria: ["Students can identify core concepts of " + item.lessonTitle]
          };
          
          lessonPlanId = await addLessonPlan({
            ...stubLesson,
            grade,
            subject,
            date: item.date,
            topic: week.topic,
            subtopic: item.lessonTitle,
            learningOutcomes: item.outcomes,
            status: 'Planned',
            weekNumber: week.weekNumber,
            cycle
          });
          
          if (mode !== 'plans-only') {
            resourcePackId = await addResourcePack({
              lessonId: lessonPlanId,
              teacherNotes: "AI generation failed for this day. Please use the lesson plan as a guide.",
              studentNotes: "Notes for " + item.lessonTitle,
              boardWork: "Key points for " + item.lessonTitle,
              activities: {
                wholeClass: "Introduction to " + item.lessonTitle,
                pairGroup: "Discussion on " + item.focus,
                independent: "Worksheet on " + item.lessonTitle,
                extension: "Advanced task",
                remediation: "Support task"
              },
              worksheets: { content: "Worksheet content for " + item.lessonTitle, answerKey: "Answer key" },
              assessment: { exitTicket: "Exit ticket", miniQuiz: "Mini quiz", oralPrompts: ["What did we learn today?"] },
              visualAids: { chartContent: "Chart content", anchorChartIdeas: "Ideas", displayIdeas: "Ideas" },
              materialsList: ["General supplies"],
              homework: "Review concepts",
              videoAssistant: { topic: item.lessonTitle, usage: "Intro", timing: "Introduction" },
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString()
            });
          }
        }
        
        dailyLessons.push({
          day: item.day,
          date: item.date,
          lessonTitle: item.lessonTitle,
          isCompleted: false,
          status: 'Planned' as DailyPlanningStatus,
          lessonPlanId,
          ...(resourcePackId ? { resourcePackId } : {})
        });
      }
      
      setProgress(100);
      await new Promise(resolve => setTimeout(resolve, 500));
      
      const newPlan: WeeklyPlan = {
        id: crypto.randomUUID(),
        pacingMapId: '', // Will be filled by parent
        weekNumber: week.weekNumber,
        grade,
        subject,
        cycle,
        topic: week.topic,
        focus: sequence[0]?.focus || "Focus on core concepts.",
        status: 'Fully Planned',
        dailyLessons
      };
      
      onGenerate(newPlan);
      onClose();
    } catch (error) {
      console.error(error);
      alert("Failed to generate full week content.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-indigo-600 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center">
              <Sparkles size={20} />
            </div>
            <div>
              <h3 className="text-xl font-bold">Weekly Teaching Generator</h3>
              <p className="text-indigo-100 text-sm">Week {week.weekNumber}: {week.topic}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <X size={24} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8">
          {step === 'idle' && (
            <div className="space-y-8">
              <div className="bg-indigo-50 border border-indigo-100 p-6 rounded-2xl flex items-start gap-4">
                <AlertCircle className="text-indigo-600 shrink-0 mt-1" size={24} />
                <div className="space-y-2">
                  <h4 className="font-bold text-indigo-900 text-lg">Ready to automate your week?</h4>
                  <p className="text-indigo-700">
                    The AI will analyze your pacing map for <span className="font-bold">{week.topic}</span> and break it down into <span className="font-bold">{teachingDays.length} teaching days</span> based on your school calendar.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <label className="block text-sm font-medium text-slate-700">Generation Depth</label>
                <div className="grid grid-cols-3 gap-3">
                  {(['Detailed', 'Standard', 'Compact'] as GenerationDepth[]).map((d) => (
                    <button
                      key={d}
                      onClick={() => setDepth(d)}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${
                        depth === d 
                          ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600/20' 
                          : 'border-slate-100 hover:border-indigo-200'
                      }`}
                    >
                      <div className="font-semibold text-slate-900">{d}</div>
                      <div className="text-xs text-slate-500 mt-1">
                        {d === 'Detailed' ? 'Full teacher-ready scripts' : d === 'Standard' ? 'Moderate detail' : 'Concise outlines'}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h4 className="font-bold text-slate-900">Choose Generation Mode</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { id: 'plans-only', title: 'Lesson Plans Only', icon: FileText, desc: 'Generate daily titles, objectives, and full plans.' },
                    { id: 'plans-worksheets', title: 'Plans + Worksheets', icon: Layout, desc: 'Adds student worksheets and answer keys.' },
                    { id: 'plans-resources', title: 'Plans + Resources', icon: Package, desc: 'Adds teacher notes, board work, and materials.' },
                    { id: 'everything', title: 'Everything (Full Week)', icon: Sparkles, desc: 'Complete classroom-ready week in one click.' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMode(m.id as GenerationMode)}
                      className={cn(
                        "p-4 rounded-2xl border-2 text-left transition-all group",
                        mode === m.id 
                          ? "border-indigo-600 bg-indigo-50 ring-4 ring-indigo-50" 
                          : "border-slate-100 hover:border-indigo-200 hover:bg-slate-50"
                      )}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <div className={cn(
                          "p-2 rounded-lg",
                          mode === m.id ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500 group-hover:bg-indigo-100 group-hover:text-indigo-600"
                        )}>
                          <m.icon size={18} />
                        </div>
                        <span className={cn("font-bold", mode === m.id ? "text-indigo-900" : "text-slate-700")}>{m.title}</span>
                      </div>
                      <p className="text-xs text-slate-500 leading-relaxed">{m.desc}</p>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={startSequencing}
                disabled={isGenerating}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all flex items-center justify-center gap-3"
              >
                {isGenerating ? <Loader2 className="animate-spin" /> : <Play size={20} />}
                Start Weekly Generation
              </button>
            </div>
          )}

          {step === 'sequencing' && (
            <div className="h-full flex flex-col items-center justify-center py-12 space-y-6">
              <div className="relative">
                <div className="w-24 h-24 rounded-full border-4 border-indigo-100 border-t-indigo-600 animate-spin" />
                <div className="absolute inset-0 flex items-center justify-center text-indigo-600">
                  <Sparkles size={32} />
                </div>
              </div>
              <div className="text-center space-y-2">
                <h4 className="text-xl font-bold text-slate-900">Analyzing Curriculum...</h4>
                <p className="text-slate-500">Breaking down "{week.topic}" into daily lessons.</p>
              </div>
            </div>
          )}

          {step === 'preview' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-lg">Weekly Sequence Preview</h4>
                <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold">
                  {sequence.length} Lessons Identified
                </span>
              </div>

              <div className="space-y-3">
                {sequence.map((item, i) => (
                  <div key={i} className="p-4 rounded-2xl border border-slate-100 bg-slate-50/50 flex items-start gap-4">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-bold text-indigo-600 shrink-0">
                      {i + 1}
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <h5 className="font-bold text-slate-900">{item.lessonTitle}</h5>
                        <span className="text-[10px] font-bold text-slate-400 uppercase">{item.day}</span>
                      </div>
                      <p className="text-xs text-slate-600">{item.focus}</p>
                      <div className="flex flex-wrap gap-1 mt-2">
                        {item.outcomes.map((o, oi) => (
                          <span key={oi} className="px-2 py-0.5 bg-white border border-slate-200 rounded text-[9px] text-slate-500">
                            {o.substring(0, 30)}...
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex gap-4 pt-4">
                <button
                  onClick={() => setStep('idle')}
                  className="flex-1 py-3 border-2 border-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-50 transition-all"
                >
                  Back to Options
                </button>
                <button
                  onClick={handleFinalGenerate}
                  className="flex-[2] py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all flex items-center justify-center gap-2"
                >
                  <CheckCircle2 size={18} />
                  Approve & Generate Full Week
                </button>
              </div>
            </div>
          )}

          {step === 'generating' && (
            <div className="h-full flex flex-col items-center justify-center py-12 space-y-8">
              <div className="w-full max-w-md space-y-4">
                <div className="flex justify-between items-end">
                  <div className="space-y-1">
                    <h4 className="text-xl font-bold text-slate-900">Generating Week Content</h4>
                    <p className="text-sm text-slate-500">Building lesson plans and resources...</p>
                  </div>
                  <span className="text-2xl font-black text-indigo-600">{progress}%</span>
                </div>
                <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-indigo-600 transition-all duration-500 ease-out"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {sequence.map((_, i) => (
                    <div 
                      key={i} 
                      className={cn(
                        "h-1.5 rounded-full transition-all duration-500",
                        progress > (i / sequence.length) * 100 ? "bg-indigo-600" : "bg-slate-200"
                      )} 
                    />
                  ))}
                </div>
              </div>
              
              <div className="flex gap-8">
                <div className="flex flex-col items-center gap-2">
                  <div className={cn("p-3 rounded-2xl transition-all", progress > 20 ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400")}>
                    <FileText size={24} />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Plans</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className={cn("p-3 rounded-2xl transition-all", progress > 50 ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400")}>
                    <Layout size={24} />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Worksheets</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <div className={cn("p-3 rounded-2xl transition-all", progress > 80 ? "bg-emerald-100 text-emerald-600" : "bg-slate-100 text-slate-400")}>
                    <Package size={24} />
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider">Resources</span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-100 bg-slate-50 flex items-center justify-between">
          <p className="text-xs text-slate-400 italic">
            AI-generated content should be reviewed for accuracy before classroom use.
          </p>
          <div className="flex gap-2 text-xs font-bold text-slate-500">
            <span>v2.0 Weekly Engine</span>
          </div>
        </div>
      </div>
    </div>
  );
}
