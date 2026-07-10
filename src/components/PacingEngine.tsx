import React, { useState, useMemo } from 'react';
import { Map, Plus, Save, Trash2, ChevronRight, AlertCircle, CheckCircle2, Loader2, Sparkles, Filter, Target } from 'lucide-react';
import { CurriculumEntry, AcademicCalendar, PacingMap, PacingWeek, Grade, Cycle } from '../types';
import { GRADES, CYCLES, SUBJECTS } from '../constants';
import { geminiService } from '../services/geminiService';
import { getTeachingPosition } from '../services/teachingEngine';
import { cn, formatDate } from '../lib/utils';
import { eachWeekOfInterval, format, addDays } from 'date-fns';

interface PacingEngineProps {
  curriculum: CurriculumEntry[];
  calendar: AcademicCalendar;
  pacingMaps: PacingMap[];
  addPacingMap: (item: Omit<PacingMap, "id">) => Promise<string>;
  updatePacingMap: (id: string, item: Partial<PacingMap>) => Promise<void>;
  removePacingMap: (id: string) => Promise<void>;
  selectedClass: Grade;
}

export default function PacingEngine({ curriculum, calendar, pacingMaps, addPacingMap, updatePacingMap, removePacingMap, selectedClass }: PacingEngineProps) {
  const selectedGrade = selectedClass;
  const [selectedSubject, setSelectedSubject] = useState<string>(SUBJECTS[0]);
  const [selectedCycle, setSelectedCycle] = useState<Cycle>(CYCLES[0]);
  const [isGenerating, setIsGenerating] = useState(false);

  const position = useMemo(() => getTeachingPosition(calendar), [calendar]);
  const currentMap = pacingMaps.find(m => m.grade === selectedGrade && m.subject === selectedSubject && m.cycle === selectedCycle);

  const generatePacing = async () => {
    setIsGenerating(true);
    try {
      const cycleDates = calendar.cycles[selectedCycle];
      const weeks = eachWeekOfInterval({
        start: new Date(cycleDates.startDate),
        end: new Date(cycleDates.endDate)
      });

      const relevantCurriculum = curriculum.filter(e => 
        e.grade === selectedGrade && 
        e.subject === selectedSubject && 
        e.cycle === selectedCycle
      );

      if (relevantCurriculum.length === 0) {
        alert("No curriculum entries found for this selection. Please upload curriculum first.");
        return;
      }

      const aiPacing = await geminiService.generatePacingMap(relevantCurriculum, weeks.length);
      
      const newMap: PacingMap = {
        id: crypto.randomUUID(),
        grade: selectedGrade,
        subject: selectedSubject,
        cycle: selectedCycle,
        weeks: weeks.map((weekStart, index) => {
          const targetWeekNum = index + 1;
          const aiWeek = aiPacing.find((w: any) => w && Number(w.weekNumber) === targetWeekNum) || aiPacing[index] || {};
          return {
            weekNumber: targetWeekNum,
            startDate: format(weekStart, 'yyyy-MM-dd'),
            endDate: format(addDays(weekStart, 4), 'yyyy-MM-dd'),
            strand: aiWeek.strand || 'TBD',
            topic: aiWeek.topic || 'TBD',
            subtopics: aiWeek.subtopics || [],
            learningOutcomes: aiWeek.learningOutcomes || [],
            unitNumber: aiWeek.unitNumber,
            studentBookPages: aiWeek.studentBookPages,
            workbookPages: aiWeek.workbookPages,
            isAssessment: aiWeek.isAssessment || false,
            isReview: aiWeek.isReview || false,
            isCompleted: false
          };
        })
      };

      if (currentMap?.id) {
        await updatePacingMap(currentMap.id, newMap);
      } else {
        await addPacingMap(newMap);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleWeekComplete = async (weekNumber: number) => {
    if (!currentMap) return;
    const updatedWeeks = currentMap.weeks.map(w => 
      w.weekNumber === weekNumber ? { ...w, isCompleted: !w.isCompleted } : w
    );
    await updatePacingMap(currentMap.id, { weeks: updatedWeeks });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Cycle Pacing Engine</h2>
          <p className="text-slate-500">Distribute curriculum topics across the academic cycle.</p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={generatePacing}
            disabled={isGenerating}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 shadow-sm transition-all disabled:opacity-50"
          >
            {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
            {currentMap ? 'Regenerate Pacing' : 'Generate Pacing Map'}
          </button>
        </div>
      </div>

      {/* Selection Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-slate-400" />
          <span className="text-sm font-bold text-slate-700">Configure:</span>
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
        <select 
          value={selectedCycle}
          onChange={(e) => setSelectedCycle(e.target.value as Cycle)}
          className="bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm"
        >
          {CYCLES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>

      {/* Pacing Map View */}
      {currentMap ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {currentMap.weeks.map((week) => {
              const isCurrentWeek = position.weekNumber === week.weekNumber && position.cycle === currentMap.cycle;
              
              return (
                <div 
                  key={week.weekNumber}
                  className={cn(
                    "bg-white p-5 rounded-2xl border transition-all relative group",
                    isCurrentWeek ? "border-indigo-600 ring-2 ring-indigo-600 ring-offset-2 shadow-lg" : 
                    week.isCompleted ? "border-emerald-200 bg-emerald-50/30" : "border-slate-200 hover:border-indigo-300 hover:shadow-md"
                  )}
                >
                  {isCurrentWeek && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-indigo-600 text-white text-[10px] font-bold rounded-full flex items-center gap-1 z-10">
                      <Target size={12} />
                      CURRENT TEACHING POSITION
                    </div>
                  )}
                  
                  <div className="flex items-center justify-between mb-3">
                    <span className={cn(
                      "px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider",
                      isCurrentWeek ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"
                    )}>
                      Week {week.weekNumber}
                    </span>
                    <button 
                      onClick={() => toggleWeekComplete(week.weekNumber)}
                      className={cn(
                        "p-1 rounded-full transition-colors",
                        week.isCompleted ? "text-emerald-600 bg-emerald-100" : "text-slate-300 hover:text-indigo-600 hover:bg-indigo-50"
                      )}
                    >
                      <CheckCircle2 size={20} />
                    </button>
                  </div>
                  
                  <div className="mb-4">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="text-[10px] text-indigo-600 font-bold uppercase">{week.strand}</p>
                      {week.unitNumber && (
                        <span className="px-1.5 py-0.5 bg-indigo-50 text-indigo-700 rounded text-[9px] font-bold">
                          Unit {week.unitNumber}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900 leading-tight">{week.topic}</h4>
                    <p className="text-xs text-slate-500 mt-1">{formatDate(week.startDate)} - {formatDate(week.endDate)}</p>
                    
                    {(week.studentBookPages || week.workbookPages) && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {week.studentBookPages && (
                          <span className="text-[9px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            SB: {week.studentBookPages}
                          </span>
                        )}
                        {week.workbookPages && (
                          <span className="text-[9px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            WB: {week.workbookPages}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    {week.subtopics.slice(0, 2).map((sub, i) => (
                      <div key={i} className="flex items-start gap-2">
                        <div className="w-1 h-1 rounded-full bg-slate-300 mt-1.5"></div>
                        <p className="text-[11px] text-slate-600 line-clamp-1">{sub}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div className="flex gap-1">
                      {week.isAssessment && <span className="px-1.5 py-0.5 bg-red-100 text-red-700 rounded text-[9px] font-bold">Assessment</span>}
                      {week.isReview && <span className="px-1.5 py-0.5 bg-amber-100 text-amber-700 rounded text-[9px] font-bold">Review</span>}
                    </div>
                    <button className="text-[10px] font-bold text-indigo-600 hover:underline flex items-center gap-1">
                      Details <ChevronRight size={12} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 shadow-sm text-center">
          <div className="flex flex-col items-center gap-4 max-w-md mx-auto">
            <div className="w-16 h-16 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600">
              <Map size={32} />
            </div>
            <h3 className="text-lg font-bold text-slate-900">No Pacing Map Found</h3>
            <p className="text-slate-500 text-sm">
              You haven't generated a pacing map for {selectedGrade} {selectedSubject} in {selectedCycle} yet.
            </p>
            <button 
              onClick={generatePacing}
              disabled={isGenerating}
              className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
            >
              {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
              Generate Pacing Map Now
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
