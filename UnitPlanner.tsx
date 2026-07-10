import React, { useState } from 'react';
import { FileText, Plus, Sparkles, Loader2, ChevronRight, Printer, Download, Trash2, Edit2 } from 'lucide-react';
import { UnitPlan, PacingMap, Grade, Cycle } from '../types';
import { GRADES, CYCLES, SUBJECTS } from '../constants';
import { geminiService } from '../services/geminiService';
import { cn } from '../lib/utils';
import ReactMarkdown from 'react-markdown';

interface UnitPlannerProps {
  pacingMaps: PacingMap[];
  unitPlans: UnitPlan[];
  addUnitPlan: (item: Omit<UnitPlan, "id">) => Promise<string>;
  updateUnitPlan: (id: string, item: Partial<UnitPlan>) => Promise<void>;
  removeUnitPlan: (id: string) => Promise<void>;
  selectedClass: Grade;
}

export default function UnitPlanner({ pacingMaps, unitPlans, addUnitPlan, updateUnitPlan, removeUnitPlan, selectedClass }: UnitPlannerProps) {
  const selectedGrade = selectedClass;
  const [selectedSubject, setSelectedSubject] = useState<string>(SUBJECTS[0]);
  const [selectedCycle, setSelectedCycle] = useState<Cycle>(CYCLES[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [activePlan, setActivePlan] = useState<UnitPlan | null>(null);

  const currentMap = pacingMaps.find(m => m.grade === selectedGrade && m.subject === selectedSubject && m.cycle === selectedCycle);
  const filteredPlans = unitPlans.filter(p => {
    const map = pacingMaps.find(m => m.id === p.pacingMapId);
    return map?.grade === selectedGrade && map?.subject === selectedSubject && map?.cycle === selectedCycle;
  });

  const generateUnitPlan = async (weekTopic: string, outcomes: string[]) => {
    if (!currentMap) return;
    setIsGenerating(true);
    try {
      const planData = await geminiService.generateUnitPlan(weekTopic, outcomes, selectedGrade, selectedSubject);
      const newPlan: UnitPlan = {
        id: crypto.randomUUID(),
        pacingMapId: currentMap.id,
        title: weekTopic,
        duration: "1 Week",
        bigIdea: planData.bigIdea || "",
        essentialQuestions: planData.essentialQuestions || [],
        priorKnowledge: planData.priorKnowledge || "",
        learningOutcomes: outcomes,
        successCriteria: planData.successCriteria || [],
        activities: planData.activities || [],
        vocabulary: planData.vocabulary || [],
        differentiation: planData.differentiation || "",
        resources: planData.resources || [],
        assessment: planData.assessment || "",
        crossCurricular: planData.crossCurricular || "",
        skills21stCentury: planData.skills21stCentury || [],
      };
      const finalId = await addUnitPlan(newPlan);
      setActivePlan({ ...newPlan, id: finalId });
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Unit Planner</h2>
          <p className="text-slate-500">Create comprehensive unit plans aligned with your pacing map.</p>
        </div>
      </div>

      {/* Selection Bar */}
      <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4">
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Unit List / Pacing Integration */}
        <div className="space-y-4">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <FileText size={18} className="text-indigo-600" />
            Units from Pacing Map
          </h3>
          {currentMap ? (
            <div className="space-y-3">
              {currentMap.weeks.map((week) => {
                const existingPlan = unitPlans.find(p => p.pacingMapId === currentMap.id && p.title === week.topic);
                return (
                  <div 
                    key={week.weekNumber}
                    className={cn(
                      "p-4 rounded-xl border transition-all cursor-pointer",
                      activePlan?.id === existingPlan?.id && existingPlan
                        ? "border-indigo-600 bg-indigo-50 shadow-sm"
                        : "border-slate-200 bg-white hover:border-indigo-300"
                    )}
                    onClick={() => existingPlan && setActivePlan(existingPlan)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Week {week.weekNumber}</span>
                      {existingPlan ? (
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[9px] font-bold">GENERATED</span>
                      ) : (
                        <button 
                          onClick={(e) => {
                            e.stopPropagation();
                            generateUnitPlan(week.topic, week.learningOutcomes);
                          }}
                          disabled={isGenerating}
                          className="flex items-center gap-1 text-[9px] font-bold text-indigo-600 hover:underline"
                        >
                          {isGenerating ? <Loader2 size={10} className="animate-spin" /> : <Sparkles size={10} />}
                          Generate Plan
                        </button>
                      )}
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{week.topic}</h4>
                    <p className="text-xs text-slate-500 mt-1 truncate">{week.strand}</p>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="p-8 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center">
              <p className="text-sm text-slate-500 italic">Generate a pacing map first to see units here.</p>
            </div>
          )}
        </div>

        {/* Plan Detail View */}
        <div className="lg:col-span-2">
          {activePlan ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-280px)]">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{activePlan.title}</h3>
                  <p className="text-sm text-slate-500">{selectedGrade} • {selectedSubject} • {activePlan.duration}</p>
                </div>
                <div className="flex gap-2">
                  <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all border border-transparent hover:border-slate-200">
                    <Printer size={18} />
                  </button>
                  <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all border border-transparent hover:border-slate-200">
                    <Download size={18} />
                  </button>
                  <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-white rounded-lg transition-all border border-transparent hover:border-slate-200">
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              
              <div className="flex-1 overflow-y-auto p-8 space-y-8">
                <section>
                  <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">Big Idea</h4>
                  <p className="text-slate-700 leading-relaxed">{activePlan.bigIdea}</p>
                </section>

                <section>
                  <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">Learning Outcomes</h4>
                  <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2">
                    {activePlan.learningOutcomes.map((outcome, i) => (
                      <li key={i} className="text-sm text-slate-700 flex gap-2">
                        <span className="text-indigo-400 font-bold">•</span> {outcome}
                      </li>
                    ))}
                  </ul>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <section>
                    <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">Essential Questions</h4>
                    <ul className="space-y-2">
                      {activePlan.essentialQuestions.map((q, i) => (
                        <li key={i} className="text-sm text-slate-700 flex gap-2">
                          <span className="text-indigo-400 font-bold">?</span> {q}
                        </li>
                      ))}
                    </ul>
                  </section>
                  <section>
                    <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">Success Criteria</h4>
                    <ul className="space-y-2">
                      {activePlan.successCriteria.map((c, i) => (
                        <li key={i} className="text-sm text-slate-700 flex gap-2">
                          <span className="text-emerald-400 font-bold">✓</span> {c}
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>

                <section>
                  <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">Learning Activities</h4>
                  <div className="space-y-3">
                    {activePlan.activities.map((a, i) => (
                      <div key={i} className="p-3 bg-slate-50 rounded-lg border border-slate-100 text-sm text-slate-700">
                        {a}
                      </div>
                    ))}
                  </div>
                </section>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <section>
                    <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">Vocabulary</h4>
                    <div className="flex flex-wrap gap-2">
                      {activePlan.vocabulary.map((v, i) => (
                        <span key={i} className="px-2 py-1 bg-indigo-50 text-indigo-700 rounded-md text-xs font-medium">
                          {v}
                        </span>
                      ))}
                    </div>
                  </section>
                  <section>
                    <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">Resources</h4>
                    <ul className="space-y-1">
                      {activePlan.resources.map((r, i) => (
                        <li key={i} className="text-sm text-slate-700 flex items-center gap-2">
                          <div className="w-1.5 h-1.5 rounded-full bg-slate-300"></div> {r}
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>

                <section>
                  <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-3">Differentiation</h4>
                  <p className="text-sm text-slate-700 italic">{activePlan.differentiation}</p>
                </section>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-2xl border border-slate-200 border-dashed">
              <FileText size={48} className="text-slate-200 mb-4" />
              <h3 className="text-lg font-bold text-slate-900">No Unit Selected</h3>
              <p className="text-slate-500 text-sm max-w-xs">
                Select a unit from the list or generate a new one to view the full plan details.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
