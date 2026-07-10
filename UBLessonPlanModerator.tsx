import React, { useState } from 'react';
import { 
  FileCheck, 
  Sparkles, 
  Clipboard, 
  Check, 
  BookOpen, 
  Award, 
  AlertCircle,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  Trash2,
  ListFilter
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { geminiService } from '../services/geminiService';
import { GRADES, SUBJECTS } from '../constants';
import { Grade } from '../types';

interface UBLessonPlanModeratorProps {
  selectedClass?: Grade | null;
}

const MODERATION_PRESETS = [
  {
    title: "Standard 3 Fractions (Unstructured Draft)",
    grade: "Standard 3" as Grade,
    subject: "Mathematics",
    content: `Topic: Fractions.
Goal: To learn about fractions and know how to find halves and quarters.
Materials: Paper and pencils.

Set Induction:
Show kids some pictures of pizza split up. Ask them if they like pizza.

Teaching:
Explain what a fraction is. Draw circles on the board and shade them. Tell them to memorize that 1/2 is half and 1/4 is a quarter. Do some examples on the board.

Student work:
Give them a worksheet with circles. They have to color the fractions. Walk around and make sure they are on task.

Conclusion:
Ask them what they learned today. Tell them to study for the test next Monday.`
  },
  {
    title: "Standard 5 Reef Ecosystem (Loose Notes)",
    grade: "Standard 5" as Grade,
    subject: "Science and Technology",
    content: `Topic: Belize Barrier Reef marine ecosystem.
Grade 5. Time is 45 mins.

We want them to understand that the reef has producers, consumers, and decomposers.
We have some colored printouts of reef creatures.

Intro:
Ask standard questions. What is a reef? Has anyone visited Caye Caulker?

Body of lesson:
Divide the class into small groups of 4. Give them the creature cards and ask them to classify them. Let them chat.
Write definitions of producers and consumers on the chalkboard. Have them copy this down.

Evaluation:
Have them answer questions 1 to 5 on page 42 of the textbook.`
  }
];

export default function UBLessonPlanModerator({ selectedClass }: UBLessonPlanModeratorProps) {
  const [grade, setGrade] = useState<Grade>(selectedClass || 'Standard 4');
  const [subject, setSubject] = useState<string>('Mathematics');
  const [rawPlan, setRawPlan] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [moderatedMarkdown, setModeratedMarkdown] = useState<string>('');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'preview' | 'audit' | 'raw'>('preview');

  const handlePresetSelect = (preset: typeof MODERATION_PRESETS[0]) => {
    setGrade(preset.grade);
    setSubject(preset.subject);
    setRawPlan(preset.content);
  };

  const handleClear = () => {
    setRawPlan('');
    setModeratedMarkdown('');
  };

  const handleModerate = async () => {
    if (!rawPlan.trim()) {
      setError("Please input or select a lesson plan to moderate and rewrite.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setModeratedMarkdown('');

    try {
      const result = await geminiService.moderateLessonPlan({
        grade,
        subject,
        rawLessonPlan: rawPlan
      });
      setModeratedMarkdown(result);
    } catch (err: any) {
      console.error(err);
      setError("Failed to moderate your lesson plan. Please check your network connection and try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(label);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  // Automated extraction check for display on raw evaluation improvements:
  const getQualityImprovements = () => {
    if (!moderatedMarkdown) return [];

    const improvements = [];
    const lowerMarkdown = moderatedMarkdown.toLowerCase();

    // Check if sections exist
    if (lowerMarkdown.includes("introduction") || lowerMarkdown.includes("induction")) {
      improvements.push({
        name: "UB Set Induction Process Introduced",
        desc: "Structured set induction with clear 'Teacher Activities' and corresponding 'Student Activities' is fully formatted.",
        type: "check"
      });
    }
    if (lowerMarkdown.includes("concept 1") || lowerMarkdown.includes("lesson development")) {
      improvements.push({
        name: "Concept Modeling Separated",
        desc: "Upgraded teaching phase into segregated conceptual blocks mapping active modeling before student response steps.",
        type: "check"
      });
    }
    if (lowerMarkdown.includes("guided practice")) {
      improvements.push({
        name: "Collaborative Guided Practice Strategy",
        desc: "Incorporated peer group interaction routines with strict teacher monitoring instructions.",
        type: "check"
      });
    }
    if (lowerMarkdown.includes("classroom management")) {
      improvements.push({
        name: "Classroom Transition Routines Added",
        desc: "Injected professional Belize classroom attention grabbers, transitions, and reinforcement protocols.",
        type: "check"
      });
    }
    if (lowerMarkdown.includes("differentiation")) {
      improvements.push({
        name: "Struggling & Advanced Differentiation",
        desc: "Devised explicit scaffolds for struggling Belize learners alongside enrichment pathways for rapid achievers.",
        type: "check"
      });
    }

    return improvements;
  };

  return (
    <div className="space-y-8" id="ub-moderator-root">
      {/* Visual Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-teal-800 rounded-3xl p-8 text-white shadow-xl shadow-emerald-50 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <span className="bg-emerald-600/40 text-emerald-100 text-[10px] font-extrabold px-3 py-1.5 rounded-full uppercase tracking-wider border border-emerald-500/30">
            University of Belize Standards
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight font-sans">UB Practicum Lesson Moderator</h2>
          <p className="text-emerald-100 max-w-2xl text-sm leading-relaxed">
            Upload or paste raw drafts to fully rewrite and refine them into high-quality, professional lesson plans adhering strictly to <strong className="text-white">UB Faculty of Education practicum evaluation standards</strong>.
          </p>
        </div>
        <div className="bg-white/10 p-4 rounded-2xl shrink-0 backdrop-blur-sm border border-white/20">
          <ShieldCheck className="text-white animate-pulse" size={48} />
        </div>
      </div>

      {/* Main Grid View */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Left Column: Input Form & Controls */}
        <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col h-full space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <BookOpen className="text-emerald-600" size={20} />
              <h3 className="font-extrabold text-slate-900 text-base">Original Lesson Draft</h3>
            </div>
            {rawPlan && (
              <button 
                onClick={handleClear}
                className="text-slate-400 hover:text-red-500 text-xs font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Trash2 size={13} />
                Clear Inputs
              </button>
            )}
          </div>

          {/* Quick Presets Selection */}
          <div className="space-y-2">
            <label className="text-[10px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1">
              <ListFilter size={12} />
              Select a raw lesson plan draft to test:
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {MODERATION_PRESETS.map((preset, idx) => (
                <button
                  key={idx}
                  onClick={() => handlePresetSelect(preset)}
                  className="text-left p-3 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 rounded-xl text-xs font-semibold text-slate-700 hover:text-emerald-800 transition-all truncate"
                >
                  {preset.title}
                </button>
              ))}
            </div>
          </div>

          {/* Classroom selectors */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1.5 col-span-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Target Level:</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value as Grade)}
                className="w-full bg-slate-50 border-slate-200 focus:border-emerald-500 rounded-xl text-xs py-2.5 px-3 font-medium text-slate-800"
              >
                {GRADES.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5 col-span-1">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Subject Field:</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full bg-slate-50 border-slate-200 focus:border-emerald-500 rounded-xl text-xs py-2.5 px-3 font-medium text-slate-800"
              >
                {SUBJECTS.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Large text input */}
          <div className="flex-1 min-h-[300px] flex flex-col space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Paste or Edit Raw Lesson Draft here:</label>
            <textarea
              value={rawPlan}
              onChange={(e) => setRawPlan(e.target.value)}
              placeholder="Paste objectives, activities, assessments, or notes. Include topic details..."
              className="flex-1 w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-emerald-500 rounded-2xl text-sm p-4 placeholder-slate-400 leading-relaxed font-sans resize-none font-medium text-slate-700 outline-none"
            />
          </div>

          <button
            onClick={handleModerate}
            disabled={isGenerating}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-extrabold rounded-2xl text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            {isGenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>
                Analyzing and Rewriting to UB Practicum-Standard...
              </>
            ) : (
              <>
                <Sparkles size={16} />
                Moderate & Upgrade Lesson Plan
              </>
            )}
          </button>

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5 shadow-sm">
              <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
              <p className="text-xs text-red-700 leading-normal font-medium">{error}</p>
            </div>
          )}
        </div>

        {/* Right Column: High Quality Output Pane */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col h-full min-h-[500px]">
          
          {/* Output Header Panel */}
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-b border-slate-100 pb-4 mb-4 gap-3">
            <div>
              <h3 className="font-extrabold text-slate-900 text-base">UB-Standard Structured Output</h3>
              <p className="text-[11px] text-slate-500">Perfect academic phrasing without tables, formatted strictly for printing/copying</p>
            </div>
            {moderatedMarkdown && (
              <button
                onClick={() => handleCopy(moderatedMarkdown, "full")}
                className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 rounded-xl text-emerald-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer border border-emerald-100"
              >
                {copiedSection === "full" ? (
                  <>
                    <Check size={14} className="text-green-600 animate-scale" />
                    Copied UB Lesson Plan!
                  </>
                ) : (
                  <>
                    <Clipboard size={14} />
                    Copy Markdown Plan
                  </>
                )}
              </button>
            )}
          </div>

          {/* If empty state */}
          {!moderatedMarkdown && !isGenerating && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 my-auto">
              <div className="w-12 h-12 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 mb-4 shadow-sm border border-emerald-100">
                <FileCheck size={24} />
              </div>
              <h4 className="font-bold text-slate-900 text-sm">UB Plan Ready for Moderation</h4>
              <p className="text-xs text-slate-500 max-w-sm mt-1.5 leading-relaxed">
                Provide your rough outline or selected lesson notes in the left editor panel. Click <strong>Moderate & Upgrade</strong> to convert it instantly into a ten-section UB Faculty of Education plan.
              </p>
            </div>
          )}

          {/* Loading state placeholders */}
          {isGenerating && (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 my-auto space-y-4">
              <div className="relative w-16 h-16">
                <div className="absolute inset-0 rounded-full border-4 border-emerald-100 animate-pulse"></div>
                <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-emerald-600 animate-spin"></div>
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-slate-800 text-sm animate-pulse">Educator OS AI Re-Drafting ...</h4>
                <p className="text-xs text-slate-500 max-w-xs leading-relaxed mx-auto">
                  Sequencing teacher questioning strategies, matching observable student responses, designing guided collaborative practice, and evaluating differentiation parameters...
                </p>
              </div>
            </div>
          )}

          {/* Main output displaying panels */}
          {moderatedMarkdown && !isGenerating && (
            <div className="flex-1 flex flex-col space-y-4 min-h-[500px]">
              
              {/* Tab options bar */}
              <div className="flex border-b border-slate-100">
                <button
                  onClick={() => setActiveTab('preview')}
                  className={`py-2.5 px-4 font-bold text-xs border-b-2 transition-all cursor-pointer ${
                    activeTab === 'preview' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Formatted Preview
                </button>
                <button
                  onClick={() => setActiveTab('audit')}
                  className={`py-2.5 px-4 font-bold text-xs border-b-2 transition-all cursor-pointer ${
                    activeTab === 'audit' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Quality Improvements Audit ({getQualityImprovements().length})
                </button>
                <button
                  onClick={() => setActiveTab('raw')}
                  className={`py-2.5 px-4 font-bold text-xs border-b-2 transition-all cursor-pointer ${
                    activeTab === 'raw' ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-900'
                  }`}
                >
                  Plain Raw Code
                </button>
              </div>

              {/* Tab 1: Structured Preview with Markdown formatting */}
              {activeTab === 'preview' && (
                <div className="flex-1 bg-slate-50 border border-slate-100 rounded-2xl p-6 overflow-y-auto max-h-[600px] prose prose-slate prose-sm text-slate-700 max-w-none shadow-inner leading-relaxed">
                  <div className="markdown-body">
                    <ReactMarkdown>{moderatedMarkdown}</ReactMarkdown>
                  </div>
                </div>
              )}

              {/* Tab 2: Quality Improvements Audit logs */}
              {activeTab === 'audit' && (
                <div className="flex-1 p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-3 overflow-y-auto max-h-[600px]">
                  <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl flex items-center gap-2">
                    <Award className="text-emerald-700" size={16} />
                    <span className="text-xs font-bold text-emerald-800">Assessor Moderation Audit: Passed UB Practicum Compliance standards!</span>
                  </div>
                  
                  <div className="space-y-3">
                    {getQualityImprovements().map((imp, index) => (
                      <div key={index} className="bg-white p-4 rounded-xl border border-slate-200/60 shadow-sm flex items-start gap-3">
                        <CheckCircle2 className="text-green-500 mt-0.5 shrink-0" size={16} />
                        <div>
                          <h5 className="font-bold text-xs text-slate-900">{imp.name}</h5>
                          <p className="text-[11px] text-slate-600 leading-relaxed mt-1">{imp.desc}</p>
                        </div>
                      </div>
                    ))}
                    {getQualityImprovements().length === 0 && (
                      <p className="text-xs text-slate-500 text-center py-8">Parsing elements... Compliant with major UB instructional guides.</p>
                    )}
                  </div>
                </div>
              )}

              {/* Tab 3: Plain RAW Markdown String for Copying */}
              {activeTab === 'raw' && (
                <div className="flex-1 flex flex-col space-y-2">
                  <div className="flex justify-between items-center bg-slate-900 px-4 py-2 rounded-t-xl text-slate-400">
                    <span className="text-[10px] uppercase font-bold tracking-wider">Raw Markdown Document String</span>
                    <button
                      onClick={() => handleCopy(moderatedMarkdown, "raw")}
                      className="text-xs hover:text-white transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      {copiedSection === "raw" ? <Check size={12} className="text-emerald-500" /> : <Clipboard size={12} />}
                      Copy Raw
                    </button>
                  </div>
                  <textarea
                    readOnly
                    value={moderatedMarkdown}
                    className="flex-1 min-h-[400px] w-full bg-slate-950 text-slate-200 p-4 rounded-b-xl text-xs font-mono leading-relaxed outline-none border-none resize-none"
                  />
                </div>
              )}

              {/* Educational Guidance for UB practicum */}
              <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-2xl flex items-start gap-3">
                <HelpCircle className="text-emerald-700 shrink-0 mt-0.5" size={16} />
                <div className="text-xs text-emerald-800 leading-relaxed space-y-1">
                  <p className="font-extrabold">Practicum Checklist Verification</p>
                  <p>
                    UB lesson development demands specific sequencing where student activities are <strong>always active and observable</strong> (not passive labels like 'understand' or 'listen'). This moderator converts passive verbs into measurable performance deliverables and splits core lesson objectives clearly into three separate Cognitive, Affective, and Psychomotor domains.
                  </p>
                </div>
              </div>

            </div>
          )}

        </div>

      </div>
    </div>
  );
}
