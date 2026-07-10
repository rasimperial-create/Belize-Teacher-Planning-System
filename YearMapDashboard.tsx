import React, { useState, useMemo } from 'react';
import { 
  Calendar, 
  ChevronRight, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Filter, 
  Search, 
  BookOpen, 
  Target,
  ArrowRight,
  MoreVertical,
  Download,
  Printer,
  Sparkles
} from 'lucide-react';
import { CurriculumEntry, AcademicCalendar, PacingMap, LessonPlan, Grade, Cycle } from '../types';
import { GRADES, CYCLES, SUBJECTS } from '../constants';
import { cn, formatDate } from '../lib/utils';
import { getTeachingPosition } from '../services/teachingEngine';

interface YearMapDashboardProps {
  curriculum: CurriculumEntry[];
  calendar: AcademicCalendar;
  pacingMaps: PacingMap[];
  lessonPlans: LessonPlan[];
  setActiveView: (view: string) => void;
  selectedClass: Grade;
}

export default function YearMapDashboard({ 
  curriculum, 
  calendar, 
  pacingMaps, 
  lessonPlans, 
  setActiveView,
  selectedClass
}: YearMapDashboardProps) {
  const selectedGrade = selectedClass;
  const [selectedSubject, setSelectedSubject] = useState<string>(SUBJECTS[0]);
  const [searchTerm, setSearchTerm] = useState('');

  const position = useMemo(() => getTeachingPosition(calendar), [calendar]);

  const filteredPacingMaps = useMemo(() => {
    return pacingMaps.filter(m => m.grade === selectedGrade && m.subject === selectedSubject);
  }, [pacingMaps, selectedGrade, selectedSubject]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Completed': return 'bg-emerald-500';
      case 'Taught': return 'bg-emerald-400';
      case 'Planned': return 'bg-indigo-500';
      case 'Draft': return 'bg-amber-400';
      case 'Overdue': return 'bg-red-500';
      default: return 'bg-slate-200';
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold text-slate-900">Full-Year Teaching Map</h2>
          <p className="text-slate-500 mt-1">Official sequence and pacing for {selectedGrade} {selectedSubject}.</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg font-medium hover:bg-slate-50 shadow-sm transition-all">
            <Printer size={18} />
            Print Full Map
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg font-medium hover:bg-slate-50 shadow-sm transition-all">
            <Download size={18} />
            Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-slate-400" />
          <span className="text-sm font-bold text-slate-700">Filter View:</span>
        </div>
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
        <div className="relative flex-1 min-w-[200px]">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Search units, topics, or outcomes..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm transition-all"
          />
        </div>
      </div>

      {/* Cycles Grid */}
      <div className="space-y-12">
        {CYCLES.map((cycle) => {
          const map = filteredPacingMaps.find(m => m.cycle === cycle);
          const isCurrentCycle = position.cycle === cycle;
          
          return (
            <div key={cycle} className={cn(
              "space-y-6 p-8 rounded-3xl border transition-all",
              isCurrentCycle ? "bg-indigo-50/30 border-indigo-200" : "bg-white border-slate-200"
            )}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg",
                    isCurrentCycle ? "bg-indigo-600 shadow-indigo-200" : "bg-slate-400 shadow-slate-100"
                  )}>
                    <Calendar size={24} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">{cycle}</h3>
                    <p className="text-slate-500 text-sm">
                      {calendar.cycles[cycle as Cycle] ? (
                        `${formatDate(calendar.cycles[cycle as Cycle].startDate)} - ${formatDate(calendar.cycles[cycle as Cycle].endDate)}`
                      ) : 'Dates TBD'}
                    </p>
                  </div>
                </div>
                {isCurrentCycle && (
                  <div className="px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-full flex items-center gap-2 animate-pulse">
                    <Target size={14} />
                    CURRENT CYCLE
                  </div>
                )}
              </div>

              {map ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
                  {map.weeks.map((week) => {
                    const isCurrentWeek = isCurrentCycle && position.weekNumber === week.weekNumber;
                    const weekLessons = lessonPlans.filter(l => 
                      l.grade === selectedGrade && 
                      l.subject === selectedSubject && 
                      l.cycle === cycle && 
                      l.weekNumber === week.weekNumber
                    );
                    const completionRate = weekLessons.length > 0 
                      ? (weekLessons.filter(l => l.isCompleted).length / 5) * 100 
                      : 0;

                    return (
                      <div 
                        key={week.weekNumber}
                        className={cn(
                          "bg-white p-4 rounded-2xl border transition-all hover:shadow-md group relative",
                          isCurrentWeek ? "border-indigo-600 ring-2 ring-indigo-600 ring-offset-2" : "border-slate-100"
                        )}
                      >
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Week {week.weekNumber}</span>
                          <div className="flex gap-1">
                            {week.isAssessment && <div className="w-2 h-2 rounded-full bg-red-500" title="Assessment"></div>}
                            {week.isReview && <div className="w-2 h-2 rounded-full bg-amber-500" title="Review"></div>}
                            {week.isCompleted && <CheckCircle2 size={14} className="text-emerald-500" />}
                          </div>
                        </div>

                        <div className="space-y-1 mb-4">
                          <p className="text-[10px] font-bold text-indigo-600 uppercase truncate">{week.strand}</p>
                          <h4 className="text-sm font-bold text-slate-900 line-clamp-2 leading-tight group-hover:text-indigo-600 transition-colors">
                            {week.topic}
                          </h4>
                          {week.unitNumber && (
                            <p className="text-[10px] text-slate-400 font-medium">Unit {week.unitNumber}</p>
                          )}
                        </div>

                        <div className="space-y-1.5 mb-4">
                          {week.subtopics.slice(0, 2).map((sub, i) => (
                            <div key={i} className="flex items-start gap-2">
                              <div className="w-1 h-1 rounded-full bg-slate-200 mt-1.5 shrink-0"></div>
                              <p className="text-[10px] text-slate-500 line-clamp-1">{sub}</p>
                            </div>
                          ))}
                        </div>

                        <div className="mt-auto pt-3 border-t border-slate-50 flex items-center justify-between">
                          <div className="flex -space-x-1.5">
                            {[...Array(5)].map((_, i) => {
                              const lesson = weekLessons[i];
                              return (
                                <div 
                                  key={i} 
                                  className={cn(
                                    "w-3 h-3 rounded-full border border-white",
                                    lesson ? getStatusColor(lesson.status) : "bg-slate-100"
                                  )}
                                  title={lesson ? `Day ${i+1}: ${lesson.status}` : `Day ${i+1}: Not Planned`}
                                ></div>
                              );
                            })}
                          </div>
                          <button 
                            onClick={() => setActiveView('weekly')}
                            className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                          >
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-12 bg-white/50 rounded-2xl border border-dashed border-slate-200 flex flex-col items-center justify-center text-center space-y-4">
                  <div className="p-4 bg-slate-100 rounded-full text-slate-300">
                    <Sparkles size={32} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900">No Pacing Map for {cycle}</p>
                    <p className="text-xs text-slate-500 mt-1">Generate a pacing map to see the weekly breakdown.</p>
                  </div>
                  <button 
                    onClick={() => setActiveView('pacing')}
                    className="px-6 py-2 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition-all"
                  >
                    Generate Now
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Lesson Status Legend</h4>
        <div className="flex flex-wrap gap-6">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-emerald-500"></div>
            <span className="text-xs text-slate-600 font-medium">Completed / Taught</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
            <span className="text-xs text-slate-600 font-medium">Planned</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-amber-400"></div>
            <span className="text-xs text-slate-600 font-medium">Draft</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span className="text-xs text-slate-600 font-medium">Overdue / Needs Action</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-slate-200"></div>
            <span className="text-xs text-slate-600 font-medium">Not Planned</span>
          </div>
        </div>
      </div>
    </div>
  );
}
