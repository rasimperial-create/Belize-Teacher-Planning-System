import React, { useState, useMemo } from 'react';
import { ListTodo, Plus, ChevronRight, CheckCircle2, Calendar, MapPin, Clock, Trash2, Edit2, Sparkles, Loader2, Target, Layout, FileText, Package, CheckCircle, AlertCircle, Printer, Download, Copy } from 'lucide-react';
import { WeeklyPlan, PacingMap, Grade, Cycle, AcademicCalendar, PacingWeek, DailyPlanningStatus } from '../types';
import { GRADES, CYCLES, SUBJECTS } from '../constants';
import { getTeachingPosition } from '../services/teachingEngine';
import { cn, formatDate } from '../lib/utils';
import WeeklyGenerationModal from './WeeklyGenerationModal';

interface WeeklyPlannerProps {
  calendar: AcademicCalendar;
  pacingMaps: PacingMap[];
  weeklyPlans: WeeklyPlan[];
  addWeeklyPlan: (plan: Omit<WeeklyPlan, 'id'>) => Promise<string | undefined>;
  updateWeeklyPlan: (id: string, plan: Partial<WeeklyPlan>) => Promise<void>;
  addLessonPlan: (plan: any) => Promise<string>;
  addResourcePack: (pack: any) => Promise<string>;
  setActiveView: (view: string) => void;
  setSelectedLessonId: (id: string | null) => void;
  selectedClass: Grade;
}

export default function WeeklyPlanner({ 
  calendar, 
  pacingMaps, 
  weeklyPlans, 
  addWeeklyPlan,
  updateWeeklyPlan,
  addLessonPlan,
  addResourcePack,
  setActiveView,
  setSelectedLessonId,
  selectedClass
}: WeeklyPlannerProps) {
  const selectedGrade = selectedClass;
  const [selectedSubject, setSelectedSubject] = useState<string>(SUBJECTS[0]);
  const [selectedCycle, setSelectedCycle] = useState<Cycle>(CYCLES[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationModal, setGenerationModal] = useState<{ isOpen: boolean, week?: PacingWeek }>({ isOpen: false });

  const position = useMemo(() => getTeachingPosition(calendar), [calendar]);
  const currentMap = pacingMaps.find(m => m.grade === selectedGrade && m.subject === selectedSubject && m.cycle === selectedCycle);
  
  const handleGenerateFullWeek = async (plan: WeeklyPlan) => {
    if (currentMap) {
      const finalPlan = { ...plan, pacingMapId: currentMap.id };
      const existing = weeklyPlans.find(p => p.pacingMapId === currentMap.id && p.weekNumber === plan.weekNumber);
      
      if (existing?.id) {
        await updateWeeklyPlan(existing.id, finalPlan);
      } else {
        await addWeeklyPlan(finalPlan);
      }
    }
  };

  const toggleLessonComplete = async (planId: string, date: string) => {
    const plan = weeklyPlans.find(p => p.id === planId);
    if (plan) {
      const updatedLessons = plan.dailyLessons.map(l => 
        l.date === date ? { ...l, isCompleted: !l.isCompleted, status: (!l.isCompleted ? 'Completed' : 'Planned') as DailyPlanningStatus } : l
      );
      await updateWeeklyPlan(planId, { dailyLessons: updatedLessons });
    }
  };

  const getReadinessStats = (plan?: WeeklyPlan) => {
    if (!plan) return { lessons: 0, worksheets: 0, resources: 0, total: 5 };
    return {
      lessons: plan.dailyLessons.filter(l => l.lessonPlanId).length,
      worksheets: plan.dailyLessons.filter(l => l.resourcePackId).length, // Simplified check
      resources: plan.dailyLessons.filter(l => l.resourcePackId).length,
      total: plan.dailyLessons.length
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Weekly Planner</h2>
          <p className="text-slate-500">Break down your cycle pacing into daily teachable lessons.</p>
        </div>
      </div>

      {/* Selection Bar */}
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4 flex-1">
          <div className="bg-indigo-50 text-indigo-700 text-xs font-extrabold px-3 py-1.5 rounded-lg uppercase tracking-wider">
            Class: {selectedGrade}
          </div>
          <select 
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm"
          >
            {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <select 
            value={selectedCycle}
            onChange={(e) => setSelectedCycle(e.target.value as Cycle)}
            className="bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm"
          >
            {CYCLES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        {/* Readiness Dashboard */}
        {currentMap && (
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center gap-6 px-6">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Cycle Readiness</span>
              <div className="flex items-center gap-2">
                <div className="h-2 w-32 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 w-[65%]" />
                </div>
                <span className="text-sm font-bold text-slate-700">65%</span>
              </div>
            </div>
            <div className="h-8 w-px bg-slate-100" />
            <div className="flex gap-4">
              <div className="flex flex-col items-center">
                <span className="text-lg font-bold text-indigo-600 leading-none">12</span>
                <span className="text-[8px] font-bold text-slate-400 uppercase">Lessons</span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-lg font-bold text-emerald-600 leading-none">8</span>
                <span className="text-[8px] font-bold text-slate-400 uppercase">Resources</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {currentMap ? (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {currentMap.weeks.map((week) => {
            const plan = weeklyPlans.find(p => p.pacingMapId === currentMap.id && p.weekNumber === week.weekNumber);
            const isCurrentWeek = position.weekNumber === week.weekNumber && position.cycle === currentMap.cycle;
            
            return (
              <div 
                key={week.weekNumber} 
                className={cn(
                  "bg-white rounded-2xl border transition-all overflow-hidden flex flex-col",
                  isCurrentWeek ? "border-indigo-600 ring-2 ring-indigo-600 ring-offset-2 shadow-lg" : "border-slate-200 shadow-sm"
                )}
              >
                <div className={cn(
                  "p-5 border-b flex items-center justify-between",
                  isCurrentWeek ? "bg-indigo-50 border-indigo-100" : "bg-slate-50/50 border-slate-100"
                )}>
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-10 h-10 rounded-xl flex items-center justify-center font-bold shadow-sm border",
                      isCurrentWeek ? "bg-indigo-600 text-white border-indigo-500" : "bg-white text-indigo-600 border-slate-100"
                    )}>
                      {week.weekNumber}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-bold text-slate-900">{week.topic}</h3>
                        {isCurrentWeek && (
                          <span className="px-2 py-0.5 bg-indigo-600 text-white text-[9px] font-bold rounded-full flex items-center gap-1">
                            <Target size={10} /> CURRENT
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">{formatDate(week.startDate)} - {formatDate(week.endDate)}</p>
                    </div>
                  </div>
                  {!plan ? (
                    <button 
                      onClick={() => setGenerationModal({ isOpen: true, week })}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
                    >
                      <Sparkles size={14} />
                      Generate Full Teaching Week
                    </button>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className={cn(
                        "px-3 py-1 rounded-full text-[10px] font-bold uppercase",
                        plan.status === 'Fully Planned' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                      )}>
                        {plan.status}
                      </span>
                      <div className="flex gap-1">
                        <button 
                          onClick={() => window.print()}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all"
                        >
                          <Printer size={14} />
                        </button>
                        <button 
                          onClick={() => window.print()}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all"
                        >
                          <Download size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {plan && (
                  <div className="px-5 py-3 bg-white border-b border-slate-50 flex items-center gap-6">
                    <div className="flex items-center gap-2">
                      <div className={cn("w-2 h-2 rounded-full", plan.dailyLessons.every(l => l.lessonPlanId) ? "bg-emerald-500" : "bg-amber-500")} />
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Plans: {plan.dailyLessons.filter(l => l.lessonPlanId).length}/{plan.dailyLessons.length}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={cn("w-2 h-2 rounded-full", plan.dailyLessons.every(l => l.resourcePackId) ? "bg-emerald-500" : "bg-amber-500")} />
                      <span className="text-[10px] font-bold text-slate-500 uppercase">Resources: {plan.dailyLessons.filter(l => l.resourcePackId).length}/{plan.dailyLessons.length}</span>
                    </div>
                  </div>
                )}

                <div className="p-5 flex-1">
                  {plan ? (
                    <div className="space-y-3">
                      {plan.dailyLessons.map((lesson, i) => (
                        <div 
                          key={i} 
                          className={cn(
                            "flex items-center gap-4 p-3 rounded-xl border transition-all",
                            lesson.isCompleted ? "bg-emerald-50 border-emerald-100" : "bg-white border-slate-100 hover:border-indigo-200"
                          )}
                        >
                          <div className="w-20 text-[10px] font-bold text-slate-400 uppercase shrink-0">
                            {lesson.day}
                          </div>
                          <div className="flex-1">
                            <p className={cn("text-sm font-semibold", lesson.isCompleted ? "text-emerald-700 line-through" : "text-slate-900")}>
                              {lesson.lessonTitle}
                            </p>
                            <div className="flex items-center gap-3 mt-1">
                              <span className={cn(
                                "text-[9px] font-bold px-1.5 py-0.5 rounded",
                                lesson.status === 'Completed' ? "bg-emerald-100 text-emerald-700" : 
                                lesson.status === 'Planned' ? "bg-indigo-100 text-indigo-700" : "bg-slate-100 text-slate-500"
                              )}>
                                {lesson.status}
                              </span>
                              {lesson.resourcePackId && (
                                <span className="flex items-center gap-1 text-[9px] font-bold text-emerald-600">
                                  <Package size={10} /> RESOURCES READY
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1">
                            {lesson.lessonPlanId && (
                              <button 
                                onClick={() => {
                                  setSelectedLessonId(lesson.lessonPlanId!);
                                  setActiveView('lessons');
                                }}
                                className="p-1.5 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                title="View Lesson Plan"
                              >
                                <FileText size={14} />
                              </button>
                            )}
                            <button className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all">
                              <Edit2 size={14} />
                            </button>
                            <button 
                              onClick={() => toggleLessonComplete(plan.id, lesson.date)}
                              className={cn(
                                "p-1.5 rounded-lg transition-colors",
                                lesson.isCompleted ? "text-emerald-600 bg-emerald-100" : "text-slate-300 hover:text-indigo-600 hover:bg-indigo-50"
                              )}
                            >
                              <CheckCircle2 size={18} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center py-8">
                      <ListTodo size={32} className="text-slate-200 mb-2" />
                      <p className="text-xs text-slate-400 max-w-[200px]">No daily schedule generated for this week yet.</p>
                    </div>
                  )}
                </div>

                {plan && (
                  <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center">
                    <div className="flex gap-4">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle size={14} className="text-emerald-500" />
                        <span className="text-[10px] font-bold text-slate-600 uppercase">
                          {plan.dailyLessons.filter(l => l.isCompleted).length}/{plan.dailyLessons.length} TAUGHT
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Package size={14} className="text-indigo-500" />
                        <span className="text-[10px] font-bold text-slate-600 uppercase">
                          {plan.dailyLessons.filter(l => l.resourcePackId).length}/{plan.dailyLessons.length} RESOURCES
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <button className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-[10px] font-bold text-slate-600 hover:bg-slate-50 transition-all">
                        Bulk Actions
                      </button>
                      <button 
                        onClick={() => setActiveView('lessons')}
                        className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-1"
                      >
                        View Daily Plans <ChevronRight size={12} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 shadow-sm text-center">
          <div className="flex flex-col items-center gap-4 max-w-md mx-auto">
            <ListTodo size={48} className="text-slate-200" />
            <h3 className="text-lg font-bold text-slate-900">No Pacing Map Found</h3>
            <p className="text-slate-500 text-sm">
              You need a pacing map to generate your weekly schedules.
            </p>
          </div>
        </div>
      )}

      {generationModal.isOpen && generationModal.week && (
        <WeeklyGenerationModal
          isOpen={generationModal.isOpen}
          onClose={() => setGenerationModal({ isOpen: false })}
          week={generationModal.week}
          grade={selectedGrade}
          subject={selectedSubject}
          cycle={selectedCycle}
          calendar={calendar}
          onGenerate={handleGenerateFullWeek}
          addLessonPlan={addLessonPlan}
          addResourcePack={addResourcePack}
        />
      )}
    </div>
  );
}
