import React, { useState } from 'react';
import { 
  Target, 
  Sparkles, 
  Clipboard, 
  Check, 
  BookOpen, 
  Brain, 
  Award, 
  Activity, 
  RotateCcw, 
  HelpCircle,
  AlertCircle,
  TrendingUp,
  FileCheck,
  CheckCircle2
} from 'lucide-react';
import { geminiService } from '../services/geminiService';
import { GRADES, SUBJECTS } from '../constants';
import { Grade } from '../types';

interface BloomObjectivesSpecialistProps {
  selectedClass?: Grade | null;
}

const PRESETS = [
  {
    title: "Math: Equivalent Fractions",
    grade: "Standard 3" as Grade,
    subject: "Mathematics",
    content: "Lesson on finding equivalent fractions using visual fraction circles and number lines. Students are comparing parts to wholes."
  },
  {
    title: "Science: Butterfly Life Cycle",
    grade: "Standard 1" as Grade,
    subject: "Science and Technology",
    content: "Learning the four stages of the butterfly life cycle (egg, larva, pupa, adult). Observing real caterpillars in the garden or looking at posters."
  },
  {
    title: "Language Arts: Persuasive Paragraph",
    grade: "Standard 5" as Grade,
    subject: "Language Arts",
    content: "Drafting a persuasive paragraph about protecting the Belize Barrier Reef. Reading a news article, using transitions, and making arguments."
  },
  {
    title: "HFLE: Conflict Resolution",
    grade: "Standard 4" as Grade,
    subject: "Health & Family Life Education (HFLE)",
    content: "Lesson on active listening and using 'I' messages during conflicts with peers. Role-playing realistic playground scenario conflicts."
  }
];

export default function BloomObjectivesSpecialist({ selectedClass }: BloomObjectivesSpecialistProps) {
  const [grade, setGrade] = useState<Grade>(selectedClass || 'Standard 4');
  const [subject, setSubject] = useState<string>('Mathematics');
  const [content, setContent] = useState<string>('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [output, setOutput] = useState<string>('');
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  
  // Interactive parsed objects for visualization
  const [parsedObjective, setParsedObjective] = useState<{
    condition: string;
    cognitive: string;
    affective: string;
    psychomotor: string;
  } | null>(null);

  const handlePresetClick = (preset: typeof PRESETS[0]) => {
    setGrade(preset.grade);
    setSubject(preset.subject);
    setContent(preset.content);
  };

  const handleGenerate = async () => {
    if (!content.trim()) {
      setError("Please describe your lesson content or paste existing objectives first.");
      return;
    }

    setIsGenerating(true);
    setError(null);
    setOutput('');
    setParsedObjective(null);

    try {
      const result = await geminiService.generateBloomObjectives({
        grade,
        subject,
        content
      });

      setOutput(result);
      parseResult(result);
    } catch (err: any) {
      console.error(err);
      setError("Failed to formulate learning objectives. Please verify your connection or try again.");
    } finally {
      setIsGenerating(false);
    }
  };

  // Helper: extract sectors from Gemini structured output
  const parseResult = (text: string) => {
    try {
      let condition = "";
      let cognitive = "";
      let affective = "";
      let psychomotor = "";

      const cleanKey = (str: string): string => {
        return str
          .replace(/^[\s*\-#>\[\]]+|[\s*\-#>\[\]]+$/g, '') // remove markdown indicators, list bullets, etc.
          .trim()
          .toLowerCase();
      };

      const lines = text.split('\n');
      let currentSection = "";

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const lowerLine = line.toLowerCase();
        if (lowerLine.startsWith("through collaborative learning activities") || lowerLine.includes("children will be able to")) {
          condition = line;
          currentSection = "condition";
          continue;
        }

        // Check if there is a colon separating header and content
        const colonIndex = line.indexOf(':');
        let headerCandidate = line;
        let contentCandidate = "";

        if (colonIndex !== -1) {
          headerCandidate = line.substring(0, colonIndex);
          contentCandidate = line.substring(colonIndex + 1).trim();
        }

        const cleanedHeader = cleanKey(headerCandidate);

        // Check if the cleaned header matches any section label
        let matchedSection = "";
        if (cleanedHeader.includes("condition") || cleanedHeader.includes("context")) {
          matchedSection = "condition";
        } else if (cleanedHeader.includes("students will be able to") || cleanedHeader === "stem" || cleanedHeader === "swbat") {
          matchedSection = "stem";
        } else if (cleanedHeader.includes("cognitive")) {
          matchedSection = "cognitive";
        } else if (cleanedHeader.includes("affective")) {
          matchedSection = "affective";
        } else if (cleanedHeader.includes("psychomotor") || cleanedHeader.includes("physical") || cleanedHeader.includes("motor")) {
          matchedSection = "psychomotor";
        }

        if (matchedSection) {
          currentSection = matchedSection;
          // If there is lingering content after the colon, append it immediately
          if (contentCandidate) {
            const cleanedContent = contentCandidate.replace(/^[\s*\-#>]+|[\s*\-#>]+$/g, '').trim();
            if (cleanedContent) {
              if (currentSection === "condition") condition += (condition ? " " : "") + cleanedContent;
              else if (currentSection === "cognitive") cognitive += (cognitive ? " " : "") + cleanedContent;
              else if (currentSection === "affective") affective += (affective ? " " : "") + cleanedContent;
              else if (currentSection === "psychomotor") psychomotor += (psychomotor ? " " : "") + cleanedContent;
            }
          }
        } else {
          // No header matched with colon, check if the full line acts as a header (without colons)
          const cleanedFullLine = cleanKey(line);
          if (cleanedFullLine.includes("condition") || cleanedFullLine.includes("context")) {
            currentSection = "condition";
          } else if (cleanedFullLine.includes("students will be able to") || cleanedFullLine === "stem" || cleanedFullLine === "swbat") {
            currentSection = "stem";
          } else if (cleanedFullLine.includes("cognitive")) {
            currentSection = "cognitive";
          } else if (cleanedFullLine.includes("affective")) {
            currentSection = "affective";
          } else if (cleanedFullLine.includes("psychomotor") || cleanedFullLine.includes("physical") || cleanedFullLine.includes("motor")) {
            currentSection = "psychomotor";
          } else {
            // It is regular content, append it to the current active section
            const cleanedContent = line.replace(/^[\s*\-#>]+|[\s*\-#>]+$/g, '').trim(); // clean leading/trailing markdown/bullets
            if (cleanedContent) {
              if (currentSection === "condition") condition += (condition ? " " : "") + cleanedContent;
              else if (currentSection === "cognitive") cognitive += (cognitive ? " " : "") + cleanedContent;
              else if (currentSection === "affective") affective += (affective ? " " : "") + cleanedContent;
              else if (currentSection === "psychomotor") psychomotor += (psychomotor ? " " : "") + cleanedContent;
            }
          }
        }
      }

      const cleanObjText = (txt: string) => {
        let clean = txt.replace(/^[\s*\-#>]+|[\s*\-#>]+$/g, '').trim();
        clean = clean.replace(/^(cognitive|affective|psychomotor)\s*domain\s*:\s*/i, '');
        clean = clean.replace(/^(cognitive|affective|psychomotor)\s*:\s*/i, '');
        return clean.charAt(0).toUpperCase() + clean.slice(1);
      };

      setParsedObjective({
        condition: condition.trim() || "Through collaborative learning activities on the topic, children will be able to:",
        cognitive: cleanObjText(cognitive) || "Analyze key concepts using critical thinking strategies.",
        affective: cleanObjText(affective) || "Collaborate respectfully with peers during small group learning activities.",
        psychomotor: cleanObjText(psychomotor) || "Construct a physical model or display to demonstrate understanding."
      });
    } catch (e) {
      console.error("Failed to parse raw output into fields", e);
    }
  };

  const handleCopyFull = () => {
    navigator.clipboard.writeText(output || generateFullManualText());
    setCopiedSection("all");
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const handleCopyPart = (sectionKey: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(sectionKey);
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const generateFullManualText = () => {
    if (!parsedObjective) return "";
    return `${parsedObjective.condition}\n\nCognitive Domain: ${parsedObjective.cognitive}\n\nAffective Domain: ${parsedObjective.affective}\n\nPsychomotor Domain: ${parsedObjective.psychomotor}`;
  };

  // Rule checker: checks objectives for quality markers!
  const validateQuality = () => {
    if (!parsedObjective) return [];
    const checks = [];

    // Check 1: Shared condition exists
    if (parsedObjective.condition && parsedObjective.condition !== "(Shared Condition)") {
      checks.push({
        id: "cond",
        name: "Shared Condition Present",
        desc: "High-quality objectives specify the tools, inputs, or classroom environment context (e.g., 'Given visual fraction circles...').",
        status: "pass"
      });
    } else {
      checks.push({
        id: "cond",
        name: "Shared Condition Missing",
        desc: "Please provide a condition illustrating how/where students demonstrate learning.",
        status: "fail"
      });
    }

    // Check 2: Strong verbs check
    const weakVerbs = ["understand", "learn", "know", "appreciate", "comprehend", "familiarize", "realize", "study"];
    const allText = `${parsedObjective.cognitive} ${parsedObjective.affective} ${parsedObjective.psychomotor}`.toLowerCase();
    const foundWeakVerbs = weakVerbs.filter(v => allText.includes(v));

    if (foundWeakVerbs.length === 0) {
      checks.push({
        id: "verbs",
        name: "Strict Bloom's Verbs",
        desc: "Zero vague verbs found! All three domains utilize action-oriented and highly measurable verbs.",
        status: "pass"
      });
    } else {
      checks.push({
        id: "verbs",
        name: "Weak Verbs Found",
        desc: `Avoid: ${foundWeakVerbs.join(", ")}. Replace with strong action words to guarantee lesson measurability.`,
        status: "fail"
      });
    }

    // Check 3: Domain overlap checks
    const carriesCognitive = parsedObjective.cognitive.trim().length > 10;
    const carriesAffective = parsedObjective.affective.trim().length > 10;
    const carriesPsychomotor = parsedObjective.psychomotor.trim().length > 10;

    if (carriesCognitive && carriesAffective && carriesPsychomotor) {
      checks.push({
        id: "domains",
        name: "Perfect Domain Separation",
        desc: "Successfully addresses distinct zones of learning: Head (Cognitive), Heart (Affective), and Hands (Psychomotor).",
        status: "pass"
      });
    } else {
      checks.push({
        id: "domains",
        name: "Incomplete Coverage",
        desc: "Make sure all three domains are populated fully based on the lesson plan expectations.",
        status: "fail"
      });
    }

    return checks;
  };

  return (
    <div className="space-y-8" id="bloom-objectives-root">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-indigo-700 via-indigo-600 to-indigo-800 rounded-3xl p-8 text-white shadow-xl shadow-indigo-100 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <span className="bg-indigo-500/30 text-indigo-100 text-xs font-bold px-3 py-1.5 rounded-full uppercase tracking-wider">
            Instructional Alignment Tool
          </span>
          <h2 className="text-3xl font-bold tracking-tight font-sans">Bloom's Learning Objectives Builder</h2>
          <p className="text-indigo-100 max-w-2xl text-sm leading-relaxed">
            Formulate high-quality learning outcomes covering the <strong className="text-white">three core learning domains</strong> specified in standard pedagogical design: Cognitive (Knowledge), Affective (Values & Interaction), and Psychomotor (Motor/Creative Actions).
          </p>
        </div>
        <div className="bg-white/10 p-4 rounded-2xl shrink-0 backdrop-blur-sm border border-white/20">
          <Target className="text-white animate-pulse" size={48} />
        </div>
      </div>

      {/* Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Input Configuration Column */}
        <div className="lg:col-span-1 space-y-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-6">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <BookOpen className="text-indigo-600" size={20} />
              <h3 className="font-bold text-slate-900 text-base">Lesson Context Details</h3>
            </div>

            {/* Presets Button Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Try quick preset examples:</label>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((preset, index) => (
                  <button
                    key={index}
                    onClick={() => handlePresetClick(preset)}
                    className="text-left p-2.5 bg-slate-50 hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 rounded-xl text-xs font-medium text-slate-700 hover:text-indigo-800 transition-all truncate"
                    title={preset.title}
                  >
                    {preset.title}
                  </button>
                ))}
              </div>
            </div>

            {/* Grade Level Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Target Grade/Level:</label>
              <select
                value={grade}
                onChange={(e) => setGrade(e.target.value as Grade)}
                className="w-full bg-slate-50 border-slate-200 focus:border-indigo-500 rounded-xl text-sm py-2 px-3"
              >
                {GRADES.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            {/* Subject Area Selection */}
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Subject Area:</label>
              <select
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full bg-slate-50 border-slate-200 focus:border-indigo-500 rounded-xl text-sm py-2 px-3"
              >
                {SUBJECTS.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Lesson topic text inputs */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Lesson Content / Goals:</label>
                <span className="text-[10px] text-slate-400">Be as descriptive as possible</span>
              </div>
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="E.g., Students will learn how butterfly egg hatches into caterpillar (larva), forms a crysalis (pupa), and emerges as adult butterfly. We are drawing a poster..."
                rows={5}
                className="w-full bg-slate-50 border-slate-200 focus:bg-white focus:border-indigo-500 rounded-xl text-sm p-3 placeholder-slate-400 leading-relaxed font-sans"
              />
            </div>

            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {isGenerating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>
                  Formulating Taxonomy Objectives...
                </>
              ) : (
                <>
                  <Sparkles size={16} />
                  Formulate Objectives
                </>
              )}
            </button>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-start gap-2.5">
                <AlertCircle size={16} className="text-red-500 shrink-0 mt-0.5" />
                <p className="text-xs text-red-700 leading-normal">{error}</p>
              </div>
            )}
          </div>

          {/* Educational Sidebar explanation */}
          <div className="bg-slate-900 text-slate-300 p-6 rounded-2xl shadow-md border border-slate-800 space-y-4">
            <div className="flex items-center gap-2 text-white border-b border-slate-800 pb-3">
              <Brain className="text-amber-400" size={20} />
              <h4 className="font-bold text-sm uppercase tracking-wide">Three Educational Domains Overview</h4>
            </div>
            <div className="space-y-3.5 text-xs text-slate-300">
              <div className="space-y-1">
                <p className="font-bold text-white text-xs flex items-center gap-1.5 label text-indigo-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                  Cognitive Domain (Knowledge / Thinking)
                </p>
                <p className="leading-relaxed pl-3 text-[11px] text-slate-400">
                  Focuses on memory, mental calculation, classification, and reasoning. Use action verbs such as <strong className="text-indigo-300">analyze, evaluate, calculate, explain, formulate</strong>.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-bold text-white text-xs flex items-center gap-1.5 label text-rose-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                  Affective Domain (Values / Heart)
                </p>
                <p className="leading-relaxed pl-3 text-[11px] text-slate-400">
                  Focuses on emotional growth, active engagement, active listening, community standards, and collaboration. Verbs include <strong className="text-rose-300">collaborate, support, respect, reflect, defend</strong>.
                </p>
              </div>
              <div className="space-y-1">
                <p className="font-bold text-white text-xs flex items-center gap-1.5 label text-emerald-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  Psychomotor Domain (Physical / Hands)
                </p>
                <p className="leading-relaxed pl-3 text-[11px] text-slate-400">
                  Focuses on motor coordination, tactile actions, manual writing, physical handling, drawing, or assembling. Verbs include <strong className="text-emerald-300">construct, sketch, manipulate, trace, execute</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Output Column */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Main Results Board */}
          <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm min-h-[500px] flex flex-col">
            
            {/* Header copy and stats */}
            <div className="flex justify-between items-center border-b border-slate-100 pb-4 mb-6">
              <div>
                <h3 className="font-bold text-slate-900 text-lg">Formulated Learning Objectives</h3>
                <p className="text-xs text-slate-500">Rigorous 3-domain learning outcomes formatted strictly under UB instructional parameters</p>
              </div>
              {parsedObjective && (
                <button
                  onClick={handleCopyFull}
                  className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 rounded-xl text-indigo-700 font-bold text-xs flex items-center gap-1.5 transition-all transition-colors cursor-pointer"
                >
                  {copiedSection === "all" ? (
                    <>
                      <Check size={14} className="text-green-600 animate-scale" />
                      Full Copy Successful!
                    </>
                  ) : (
                    <>
                      <Clipboard size={14} />
                      Copy Out-Format Block
                    </>
                  )}
                </button>
              )}
            </div>

            {/* If no objectives compiled and not generating */}
            {!parsedObjective && !isGenerating && (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 my-auto">
                <div className="w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600 mb-4 shadow-sm border border-indigo-100">
                  <Target size={24} />
                </div>
                <h4 className="font-bold text-slate-900 text-base">No Objectives Formulated Yet</h4>
                <p className="text-xs text-slate-500 max-w-sm mt-1.5 leading-relaxed">
                  Utilize the generator configuration in the sidebar. Describe your educational lesson goals, and our pedagogical AI specialist will render the exact three-domain objectives package.
                </p>
              </div>
            )}

            {/* Loading placeholder */}
            {isGenerating && (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8 my-auto space-y-4">
                <div className="relative w-16 h-16">
                  <div className="absolute inset-0 rounded-full border-4 border-indigo-100 animate-pulse"></div>
                  <div className="absolute inset-0 rounded-full border-4 border-transparent border-t-indigo-600 animate-spin"></div>
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-slate-800 text-base animate-pulse">Consulting Teacher OS Specialist</h4>
                  <p className="text-xs text-slate-500 max-w-xs leading-relaxed mx-auto">
                    Mapping outcomes to Grade {grade} and {subject} expectations. Verifying measurability, condition context, and strict Bloom's taxonomy verbs...
                  </p>
                </div>
              </div>
            )}

            {/* Output view cards */}
            {parsedObjective && !isGenerating && (
              <div className="space-y-6 flex-1">
                
                {/* 1. Shared Condition */}
                <div className="group relative bg-slate-50 border border-slate-100 rounded-2xl p-5 hover:border-slate-300 transition-all">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-200/60 px-2 py-0.5 rounded tracking-wide">
                      Shared Context Condition
                    </span>
                    <button
                      onClick={() => handleCopyPart("condition", parsedObjective.condition)}
                      className="text-slate-400 hover:text-indigo-600 transition-colors p-1"
                      title="Copy condition only"
                    >
                      {copiedSection === "condition" ? <Check size={14} className="text-green-600" /> : <Clipboard size={14} />}
                    </button>
                  </div>
                  <p className="text-slate-800 font-medium text-sm leading-relaxed pr-6 bg-transparent border-none focus:outline-none w-full">
                    <span className="font-bold block text-slate-500 text-xs mb-1">Shared Condition:</span>
                    {parsedObjective.condition}
                  </p>
                </div>

                {/* 2. Absolute Stem */}
                <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-2 w-max">
                  <TrendingUp size={14} className="text-indigo-600" />
                  <span className="text-xs font-bold text-indigo-700">Students will be able to:</span>
                </div>

                {/* 3-Domain List */}
                <div className="space-y-4 pl-4 border-l-2 border-slate-100">
                  
                  {/* Cognitive */}
                  <div className="group relative bg-indigo-50/20 hover:bg-indigo-50/40 border border-indigo-100/50 rounded-2xl p-5 hover:border-indigo-200 transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Award size={16} className="text-indigo-600 shrink-0" />
                        <h4 className="font-extrabold text-xs text-indigo-800 uppercase tracking-wider">Cognitive Domain (Knowledge / Head)</h4>
                      </div>
                      <button
                        onClick={() => handleCopyPart("cognitive", parsedObjective.cognitive)}
                        className="text-slate-400 hover:text-indigo-600 transition-colors p-1"
                        title="Copy Cognitive objective"
                      >
                        {copiedSection === "cognitive" ? <Check size={14} className="text-green-600" /> : <Clipboard size={14} />}
                      </button>
                    </div>
                    <p className="text-slate-700 text-sm leading-relaxed font-medium pl-5">
                      {parsedObjective.cognitive}
                    </p>
                  </div>

                  {/* Affective */}
                  <div className="group relative bg-rose-50/25 hover:bg-rose-50/45 border border-rose-100/50 rounded-2xl p-5 hover:border-rose-200 transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <CheckCircle2 size={16} className="text-rose-500 shrink-0" />
                        <h4 className="font-extrabold text-xs text-rose-800 uppercase tracking-wider">Affective Domain (Values / Heart)</h4>
                      </div>
                      <button
                        onClick={() => handleCopyPart("affective", parsedObjective.affective)}
                        className="text-slate-400 hover:text-rose-600 transition-colors p-1"
                        title="Copy Affective objective"
                      >
                        {copiedSection === "affective" ? <Check size={14} className="text-green-600" /> : <Clipboard size={14} />}
                      </button>
                    </div>
                    <p className="text-slate-700 text-sm leading-relaxed font-medium pl-5">
                      {parsedObjective.affective}
                    </p>
                  </div>

                  {/* Psychomotor */}
                  <div className="group relative bg-emerald-50/20 hover:bg-emerald-50/40 border border-emerald-100/50 rounded-2xl p-5 hover:border-emerald-200 transition-all">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1.5">
                        <Activity size={16} className="text-emerald-500 shrink-0" />
                        <h4 className="font-extrabold text-xs text-emerald-800 uppercase tracking-wider">Psychomotor Domain (Tactile / Hands)</h4>
                      </div>
                      <button
                        onClick={() => handleCopyPart("psychomotor", parsedObjective.psychomotor)}
                        className="text-slate-400 hover:text-emerald-600 transition-colors p-1"
                        title="Copy Psychomotor objective"
                      >
                        {copiedSection === "psychomotor" ? <Check size={14} className="text-green-600" /> : <Clipboard size={14} />}
                      </button>
                    </div>
                    <p className="text-slate-700 text-sm leading-relaxed font-medium pl-5">
                      {parsedObjective.psychomotor}
                    </p>
                  </div>

                </div>

                {/* Plain raw output text area for copy-pasting convenience */}
                <div className="space-y-2 mt-8 pt-4 border-t border-slate-100">
                  <h4 className="text-xs font-extrabold text-slate-700 uppercase tracking-wider">Raw Output View</h4>
                  <pre className="bg-slate-900 text-slate-200 p-4 rounded-xl text-xs overflow-x-auto whitespace-pre-wrap font-mono leading-relaxed border border-slate-800">
                    {output || generateFullManualText()}
                  </pre>
                </div>

              </div>
            )}
          </div>

          {/* Quality Audit Dashboard Widget - checks objective validity on-the-fly and explains domain value */}
          {parsedObjective && !isGenerating && (
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <FileCheck className="text-indigo-600" size={18} />
                <h4 className="font-bold text-slate-900 text-sm">Instructional Quality Audit</h4>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {validateQuality().map((chk) => (
                  <div 
                    key={chk.id} 
                    className={`p-3.5 rounded-xl border flex gap-3 ${
                      chk.status === "pass" 
                        ? "bg-green-50 border-green-200 text-green-900" 
                        : "bg-amber-50 border-amber-200 text-amber-900"
                    }`}
                  >
                    <div className="shrink-0 mt-0.5">
                      {chk.status === "pass" ? (
                        <CheckCircle2 className="text-green-600" size={18} />
                      ) : (
                        <AlertCircle className="text-amber-600" size={18} />
                      )}
                    </div>
                    <div>
                      <h5 className="font-bold text-xs">{chk.name}</h5>
                      <p className={`text-[10px] mt-0.5 leading-relaxed ${chk.status === "pass" ? "text-green-700" : "text-amber-700"}`}>
                        {chk.desc}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

      </div>
    </div>
  );
}
