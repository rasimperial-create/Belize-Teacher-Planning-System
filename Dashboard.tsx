import React, { useState, useEffect } from 'react';
import { 
  Calendar as CalendarIcon, 
  Map, 
  BookOpen, 
  Plus, 
  Upload, 
  FileText, 
  GraduationCap, 
  Printer, 
  ChevronRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  Package,
  Sparkles,
  History,
  TrendingUp
} from 'lucide-react';
import { CurriculumEntry, AcademicCalendar, PacingMap, LessonPlan, NextLessonRecommendation, Grade, CurriculumGuide } from '../types';
import { getNextLessonRecommendation, getTeachingPosition } from '../services/teachingEngine';
import { cn, formatDate } from '../lib/utils';
import { format } from 'date-fns';
import { SUBJECTS } from '../constants';

interface DashboardProps {
  curriculum: CurriculumEntry[];
  calendar: AcademicCalendar;
  pacingMaps: PacingMap[];
  lessonPlans: LessonPlan[];
  setActiveView: (view: string) => void;
  selectedClass: Grade;
  curriculumGuides: CurriculumGuide[];
}

export default function Dashboard({ 
  curriculum, 
  calendar, 
  pacingMaps, 
  lessonPlans, 
  setActiveView,
  selectedClass,
  curriculumGuides
}: DashboardProps) {
  const today = new Date();
  const position = getTeachingPosition(calendar);
  
  // Calculate stats
  const totalOutcomes = curriculum.reduce((acc, curr) => acc + curr.learningOutcomes.length, 0);
  const completedLessons = lessonPlans.filter(l => l.isCompleted).length;
  const coveragePercent = totalOutcomes > 0 ? Math.round((completedLessons / totalOutcomes) * 100) : 0;

  // Get recommendations for primary grade/subject (usually the first ones)
  const [recommendation, setRecommendation] = useState<NextLessonRecommendation | null>(null);
  
  useEffect(() => {
    if (curriculum.length > 0) {
      const rec = getNextLessonRecommendation(
        selectedClass,
        curriculum[0].subject,
        curriculum,
        calendar,
        pacingMaps,
        lessonPlans
      );
      setRecommendation(rec);
    }
  }, [curriculum, calendar, pacingMaps, lessonPlans, selectedClass]);

  const unfinishedDrafts = lessonPlans.filter(l => l.status === 'Draft');

  return (
    <div className="space-y-8">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">{selectedClass} Curriculum Dashboard</h2>
          <p className="text-slate-500 mt-1">
            {format(today, 'EEEE, MMMM do, yyyy')} • Week {position.weekNumber} • {position.cycle}
          </p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={() => setActiveView('lessons')}
            className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all flex items-center gap-2"
          >
            <Plus size={18} />
            Plan Next Lesson
          </button>
        </div>
      </div>

      {/* Dynamic Class-based Dashboard Core */}
      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen size={20} className="text-indigo-600" />
            Class Subjects & Syllabi
          </h3>
          <p className="text-slate-500 text-xs mt-0.5">Automatically compiled lists of units and curriculum files matching {selectedClass}.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {SUBJECTS.map((subject) => {
            const guide = curriculumGuides.find(g => g.subject === subject && g.grade === selectedClass);
            const subjectEntries = curriculum.filter(c => c.subject === subject);
            const units = Array.from(new Set(subjectEntries.map(e => e.topic))).filter(Boolean);
            const hasGuide = !!guide;

            return (
              <div key={subject} className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition-all">
                <div className="space-y-4">
                  <div className="flex justify-between items-start">
                    <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400">Subject</span>
                    <span className={cn(
                      "text-[9px] font-extrabold tracking-wide uppercase px-2 py-0.5 rounded-full shrink-0",
                      hasGuide ? "bg-emerald-50 text-emerald-700 border border-emerald-100" : "bg-amber-50 text-amber-600 border border-amber-100"
                    )}>
                      {hasGuide ? "Active" : "No Guide"}
                    </span>
                  </div>

                  <div>
                    <h4 className="font-bold text-slate-950 text-base leading-tight">{subject}</h4>
                    {hasGuide ? (
                      <p className="text-[10px] text-slate-400 mt-1 truncate">File: {guide.fileName}</p>
                    ) : (
                      <p className="text-[10px] text-amber-500/85 font-medium mt-1">Pending guide upload</p>
                    )}
                  </div>

                  <div className="h-px bg-slate-100" />

                  <div className="space-y-2">
                    <div className="flex justify-between text-[11px] text-slate-500 font-semibold mb-1">
                      <span>Units Extracted:</span>
                      <span className="text-slate-950 font-bold">{units.length}</span>
                    </div>

                    {units.length > 0 ? (
                      <div className="space-y-1.5 max-h-24 overflow-y-auto pr-1">
                        {units.map((unitTitle, idx) => (
                          <div key={idx} className="text-[10px] font-medium text-slate-600 flex gap-1 items-start">
                            <span className="text-indigo-400 font-bold">•</span>
                            <span className="line-clamp-1">{unitTitle}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-[10px] text-slate-400 italic">No units loaded yet.</p>
                    )}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-50">
                  <button
                    onClick={() => {
                      if (hasGuide) {
                        setActiveView('pacing');
                      } else {
                        setActiveView('curriculum');
                      }
                    }}
                    className={cn(
                      "w-full py-2 rounded-xl text-[10px] font-bold tracking-wider uppercase transition-all flex items-center justify-center gap-1",
                      hasGuide 
                        ? "bg-indigo-50 text-indigo-700 hover:bg-indigo-100" 
                        : "bg-slate-50 text-slate-600 hover:bg-slate-100 border border-slate-200/50"
                    )}
                  >
                    {hasGuide ? "Open Curriculum" : "Upload Guide"}
                    <Plus size={11} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-8">
          {/* Next Lesson Engine Card */}
          {recommendation && (
            <div className="bg-white rounded-2xl border-2 border-indigo-600 shadow-xl shadow-indigo-100 overflow-hidden relative">
              <div className="absolute top-0 right-0 p-6 opacity-5">
                <Sparkles size={120} />
              </div>
              <div className="p-8">
                <div className="flex items-center gap-3 mb-6">
                  <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900">Next Lesson to Plan</h3>
                    <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">Smart Recommendation</p>
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      recommendation.status === 'Overdue' ? "bg-red-100 text-red-600" : "bg-indigo-100 text-indigo-600"
                    )}>
                      {recommendation.status}
                    </span>
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-full text-[10px] font-bold uppercase tracking-wider">
                      Week {recommendation.weekNumber}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div>
                    <p className="text-xs font-bold text-slate-400 uppercase mb-1">{recommendation.subject}</p>
                    <h4 className="text-2xl font-bold text-slate-900 mb-2">{recommendation.lessonTitle}</h4>
                    <p className="text-sm text-slate-600 line-clamp-2">{recommendation.focus || 'Focusing on core curriculum objectives for this week.'}</p>
                  </div>
                  <div className="bg-slate-50 rounded-xl p-4 border border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase mb-2">Key Outcomes</p>
                    <ul className="space-y-1.5">
                      {recommendation.learningOutcomes.slice(0, 2).map((outcome, i) => (
                        <li key={i} className="text-xs text-slate-700 flex gap-2">
                          <span className="text-indigo-400 font-bold">•</span>
                          <span className="truncate">{outcome}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="flex -space-x-2">
                      {[1, 2, 3].map(i => (
                        <div key={i} className="w-8 h-8 rounded-full border-2 border-white bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500">
                          {i}
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 font-medium">3 resources ready to generate</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex flex-col items-end mr-4">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Readiness</p>
                      <div className="flex gap-2 mt-1">
                        <div className="flex items-center gap-1 px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded text-[9px] font-bold border border-emerald-100">
                          <CheckCircle2 size={10} /> PLAN
                        </div>
                        <div className="flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-600 rounded text-[9px] font-bold border border-amber-100">
                          <Package size={10} /> RESOURCES
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => setActiveView('lessons')}
                      className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all flex items-center gap-2"
                    >
                      Plan This Lesson <ChevronRight size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Resume Drafts */}
          {unfinishedDrafts.length > 0 && (
            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-amber-900 flex items-center gap-2">
                  <History size={18} className="text-amber-600" />
                  Resume Where You Left Off
                </h3>
                <span className="text-xs font-bold text-amber-600">{unfinishedDrafts.length} drafts pending</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {unfinishedDrafts.slice(0, 2).map(draft => (
                  <div 
                    key={draft.id}
                    onClick={() => setActiveView('lessons')}
                    className="bg-white p-4 rounded-xl border border-amber-100 shadow-sm cursor-pointer hover:shadow-md transition-all flex items-center justify-between group"
                  >
                    <div>
                      <p className="text-[10px] font-bold text-amber-500 uppercase">{draft.subject} • Week {draft.weekNumber}</p>
                      <h4 className="font-bold text-slate-900">{draft.topic}</h4>
                    </div>
                    <ChevronRight size={18} className="text-amber-300 group-hover:translate-x-1 transition-transform" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600">
                  <TrendingUp size={20} />
                </div>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded">On Track</span>
              </div>
              <p className="text-sm font-medium text-slate-500">Curriculum Coverage</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{coveragePercent}%</h3>
              <div className="w-full h-1.5 bg-slate-100 rounded-full mt-4 overflow-hidden">
                <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${coveragePercent}%` }}></div>
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                  <GraduationCap size={20} />
                </div>
                <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded">Today</span>
              </div>
              <p className="text-sm font-medium text-slate-500">Lessons Taught</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{completedLessons}</h3>
              <p className="text-xs text-slate-400 mt-4">Total lessons completed</p>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center text-red-600">
                  <AlertCircle size={20} />
                </div>
                <span className="text-xs font-bold text-red-600 bg-red-50 px-2 py-1 rounded">Action</span>
              </div>
              <p className="text-sm font-medium text-slate-500">Pending Resources</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">4 Packs</h3>
              <p className="text-xs text-slate-400 mt-4">Next: Science Resources</p>
            </div>
          </div>

          {/* Today's Focus */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                <Clock size={18} className="text-indigo-600" />
                Today's Lesson Queue
              </h3>
              <button className="text-xs font-bold text-indigo-600 hover:underline">View Full Schedule</button>
            </div>
            <div className="divide-y divide-slate-100">
              {lessonPlans.length > 0 ? (
                lessonPlans.slice(0, 3).map((lesson, i) => (
                  <div key={lesson.id} className="p-6 flex items-start gap-4 hover:bg-slate-50 transition-colors">
                    <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-700 font-bold shrink-0">
                      {i === 0 ? '08:30' : i === 1 ? '10:15' : '13:00'}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h4 className="font-bold text-slate-900">{lesson.subject}: {lesson.topic}</h4>
                        <div className="flex items-center gap-2">
                          <div className={cn(
                            "flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-bold uppercase",
                            lesson.resourceStatus === 'Generated' ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                          )}>
                            <Package size={10} /> {lesson.resourceStatus === 'Generated' ? 'RESOURCES READY' : 'RESOURCES MISSING'}
                          </div>
                          <span className={cn(
                            "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                            lesson.isCompleted ? "bg-emerald-100 text-emerald-700" : "bg-indigo-100 text-indigo-700"
                          )}>
                            {lesson.isCompleted ? 'TAUGHT' : 'READY'}
                          </span>
                        </div>
                      </div>
                      <p className="text-sm text-slate-500 mt-1">{lesson.subtopic || 'No subtopic defined.'}</p>
                      <div className="flex gap-4 mt-3">
                        <button 
                          onClick={() => setActiveView('lessons')}
                          className="text-xs font-bold text-indigo-600 flex items-center gap-1"
                        >
                          <FileText size={14} /> Open Plan
                        </button>
                        <button 
                          onClick={() => setActiveView('resources')}
                          className="text-xs font-bold text-indigo-600 flex items-center gap-1"
                        >
                          <Package size={14} /> Resources
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="p-12 text-center text-slate-500">
                  <p className="text-sm">No lessons planned for today yet.</p>
                  <button 
                    onClick={() => setActiveView('lessons')}
                    className="mt-4 text-indigo-600 font-bold hover:underline"
                  >
                    Start Planning
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          <div className="bg-indigo-600 rounded-2xl p-6 text-white shadow-lg shadow-indigo-200">
            <h3 className="font-bold text-lg mb-2">Weekly Pacing</h3>
            <p className="text-indigo-100 text-sm mb-6">You are currently in Week {position.weekNumber}. Cycle {position.cycle}.</p>
            <div className="flex items-center justify-between text-xs font-bold mb-2">
              <span>Progress</span>
              <span>{completedLessons} Lessons</span>
            </div>
            <div className="w-full h-2 bg-indigo-400/30 rounded-full overflow-hidden">
              <div className="h-full bg-white rounded-full" style={{ width: `${coveragePercent}%` }}></div>
            </div>
            <button 
              onClick={() => setActiveView('pacing')}
              className="mt-6 w-full py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-2"
            >
              Open Pacing Engine <ChevronRight size={16} />
            </button>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4">Quick Actions</h3>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={() => setActiveView('year-map')}
                className="p-4 bg-slate-50 hover:bg-indigo-50 rounded-xl border border-slate-100 hover:border-indigo-200 transition-all text-center group"
              >
                <Map size={20} className="mx-auto mb-2 text-slate-400 group-hover:text-indigo-600" />
                <p className="text-xs font-bold text-slate-600 group-hover:text-indigo-700">Year Map</p>
              </button>
              <button 
                onClick={() => setActiveView('curriculum')}
                className="p-4 bg-slate-50 hover:bg-indigo-50 rounded-xl border border-slate-100 hover:border-indigo-200 transition-all text-center group"
              >
                <Upload size={20} className="mx-auto mb-2 text-slate-400 group-hover:text-indigo-600" />
                <p className="text-xs font-bold text-slate-600 group-hover:text-indigo-700">Curriculum</p>
              </button>
              <button 
                onClick={() => setActiveView('calendar')}
                className="p-4 bg-slate-50 hover:bg-indigo-50 rounded-xl border border-slate-100 hover:border-indigo-200 transition-all text-center group"
              >
                <CalendarIcon size={20} className="mx-auto mb-2 text-slate-400 group-hover:text-indigo-600" />
                <p className="text-xs font-bold text-slate-600 group-hover:text-indigo-700">Calendar</p>
              </button>
              <button 
                onClick={() => setActiveView('print')}
                className="p-4 bg-slate-50 hover:bg-indigo-50 rounded-xl border border-slate-100 hover:border-indigo-200 transition-all text-center group"
              >
                <Printer size={20} className="mx-auto mb-2 text-slate-400 group-hover:text-indigo-600" />
                <p className="text-xs font-bold text-slate-600 group-hover:text-indigo-700">Print</p>
              </button>
              <button 
                onClick={() => setActiveView('units')}
                className="p-4 bg-slate-50 hover:bg-indigo-50 rounded-xl border border-slate-100 hover:border-indigo-200 transition-all text-center group"
              >
                <FileText size={20} className="mx-auto mb-2 text-slate-400 group-hover:text-indigo-600" />
                <p className="text-xs font-bold text-slate-600 group-hover:text-indigo-700">Units</p>
              </button>
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl p-6 text-white">
            <h3 className="font-bold text-lg mb-4">Curriculum Coverage</h3>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Number & Operations</span>
                  <span className="text-white font-bold">85%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-indigo-500 rounded-full" style={{ width: '85%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-400">Geometry</span>
                  <span className="text-white font-bold">40%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: '40%' }}></div>
                </div>
              </div>
            </div>
            <button 
              onClick={() => setActiveView('analytics')}
              className="mt-6 w-full py-2 bg-white/5 hover:bg-white/10 rounded-lg text-xs font-bold transition-all"
            >
              View Detailed Analytics
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
