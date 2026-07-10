import React, { useState } from 'react';
import { FileText, Plus, Sparkles, Loader2, Printer, Download, Trash2, Edit2, CheckCircle2, ListChecks, HelpCircle } from 'lucide-react';
import { LessonPlan, CurriculumEntry, Grade } from '../types';
import { GRADES, SUBJECTS } from '../constants';
import { geminiService } from '../services/geminiService';
import { cn } from '../lib/utils';
import ReactMarkdown from 'react-markdown';

interface AssessmentBuilderProps {
  curriculum: CurriculumEntry[];
  lessonPlans: LessonPlan[];
  selectedClass: Grade;
}

export default function AssessmentBuilder({ curriculum, lessonPlans, selectedClass }: AssessmentBuilderProps) {
  const selectedGrade = selectedClass;
  const [selectedSubject, setSelectedSubject] = useState<string>(SUBJECTS[0]);
  const [isGenerating, setIsGenerating] = useState<string | null>(null);
  const [activeAssessment, setActiveAssessment] = useState<any | null>(null);

  const generateAssessment = async (type: string) => {
    if (!selectedGrade) {
      alert("Please select a Class level before generating content.");
      return;
    }
    setIsGenerating(type);
    try {
      // Fetch relevant outcomes for this grade and subject
      const relevantOutcomes = curriculum
        .filter(c => c.grade === selectedGrade && c.subject === selectedSubject)
        .flatMap(c => c.learningOutcomes || [c.topic]);

      const outcomesToUse = relevantOutcomes.length > 0 
        ? relevantOutcomes.slice(0, 5) 
        : ["General Belize National Curriculum Grade-Level Standards"];

      const result = await geminiService.generateAssessment({
        grade: selectedGrade,
        subject: selectedSubject,
        type,
        outcomes: outcomesToUse,
      });

      const newAssessment = {
        id: crypto.randomUUID(),
        title: `${selectedGrade} • ${selectedSubject} • ${type}`,
        type,
        content: result.content,
        answerKey: result.answerKey,
        outcomes: outcomesToUse
      };
      setActiveAssessment(newAssessment);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Assessment Builder</h2>
          <p className="text-slate-500">Generate quizzes, tests, and rubrics linked to your curriculum.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Configuration */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              <HelpCircle size={18} className="text-indigo-600" />
              Configure Assessment
            </h3>
            <div className="space-y-3">
              <div className="w-full text-center py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold uppercase tracking-wider">
                Class: {selectedGrade}
              </div>
              <select 
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm text-slate-800"
              >
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            
            <div className="pt-4 space-y-2">
              <button 
                onClick={() => generateAssessment('Quiz')}
                disabled={!!isGenerating}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-sm transition-all disabled:opacity-50"
              >
                {isGenerating === 'Quiz' ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                Generate Quiz
              </button>
              <button 
                onClick={() => generateAssessment('Unit Test')}
                disabled={!!isGenerating}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-indigo-600 border border-indigo-200 rounded-xl font-bold hover:bg-indigo-50 transition-all disabled:opacity-50"
              >
                {isGenerating === 'Unit Test' ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                Generate Unit Test
              </button>
              <button 
                onClick={() => generateAssessment('Exit Ticket')}
                disabled={!!isGenerating}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-white text-slate-600 border border-slate-200 rounded-xl font-bold hover:bg-slate-50 transition-all disabled:opacity-50"
              >
                {isGenerating === 'Exit Ticket' ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                Generate Exit Ticket
              </button>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
              <ListChecks size={18} className="text-indigo-600" />
              Linked Outcomes
            </h3>
            <div className="space-y-2">
              {!selectedGrade ? (
                <p className="text-xs text-slate-400 italic">Select a Class level to view curriculum outcomes.</p>
              ) : curriculum.filter(c => c.grade === selectedGrade && c.subject === selectedSubject).length === 0 ? (
                <p className="text-xs text-slate-400 italic">No exact curriculum entries uploaded for {selectedGrade}.</p>
              ) : (
                curriculum.filter(c => c.grade === selectedGrade && c.subject === selectedSubject).slice(0, 5).map((entry, i) => (
                  <div key={i} className="flex items-start gap-2 p-2 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 mt-1.5"></div>
                    <p className="text-xs text-slate-600">{entry.topic}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Preview */}
        <div className="lg:col-span-2">
          {activeAssessment ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-200px)]">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="text-xl font-bold text-slate-900">{activeAssessment.title}</h3>
                  <p className="text-sm text-slate-500">{activeAssessment.type} • {activeAssessment.outcomes.length} Outcomes Covered</p>
                </div>
                <div className="flex gap-2">
                  <button className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 shadow-sm transition-all">
                    <Printer size={18} />
                    Print
                  </button>
                  <button className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-white rounded-lg transition-all border border-transparent hover:border-slate-200">
                    <Download size={18} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-10">
                <section>
                  <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-6">Assessment Content</h4>
                  <div className="prose prose-sm max-w-none text-slate-700 bg-slate-50 p-8 rounded-2xl border border-slate-100 font-serif">
                    <ReactMarkdown>{activeAssessment.content}</ReactMarkdown>
                  </div>
                </section>

                <section>
                  <h4 className="text-xs font-bold text-indigo-600 uppercase tracking-widest mb-4">Answer Key</h4>
                  <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-100 text-sm text-emerald-900 italic">
                    <ReactMarkdown>{activeAssessment.answerKey}</ReactMarkdown>
                  </div>
                </section>
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-2xl border border-slate-200 border-dashed">
              <FileText size={48} className="text-slate-200 mb-4" />
              {!selectedGrade ? (
                <>
                  <h3 className="text-lg font-bold text-slate-900">Please Select your Class Level</h3>
                  <p className="text-slate-500 text-sm max-w-xs mt-2">
                    To start building assessments and quizzes, please select your Class Level from the dropdown configuration on the left.
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-lg font-bold text-slate-900">No Assessment Generated</h3>
                  <p className="text-slate-500 text-sm max-w-xs mt-2">
                    Click any element button on the left to generate customized Quizzes, Unit Tests, or Exit Tickets strictly aligned to curriculum expectations for <strong>{selectedGrade}</strong>.
                  </p>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
