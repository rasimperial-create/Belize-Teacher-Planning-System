import React, { useState, useEffect } from 'react';
import { GraduationCap, Plus, Sparkles, Loader2, ChevronRight, Printer, Download, Trash2, Edit2, CheckCircle2, X, Package, FileText, AlertCircle, History, RefreshCw, Calendar } from 'lucide-react';
import { LessonPlan, WeeklyPlan, Grade, Cycle, AcademicCalendar, PacingMap, CurriculumEntry, NextLessonRecommendation, ResourceStatus, ResourcePack } from '../types';
import { GRADES, CYCLES, SUBJECTS } from '../constants';
import { geminiService, GenerationDepth } from '../services/geminiService';
import { resourceService } from '../services/resourceService';
import { getNextLessonRecommendation, getTeachingPosition } from '../services/teachingEngine';
import { cn, formatDate } from '../lib/utils';
import ReactMarkdown from 'react-markdown';
import { rescheduleLesson } from '../services/teachingEngine';
import { ResourcePackView } from './ResourcePackView';
import { LessonPlanDocument } from './LessonPlanDocument';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

interface DailyLessonPlannerProps {
  curriculum: CurriculumEntry[];
  calendar: AcademicCalendar;
  pacingMaps: PacingMap[];
  weeklyPlans: WeeklyPlan[];
  lessonPlans: LessonPlan[];
  addLessonPlan: (plan: Omit<LessonPlan, 'id'>) => Promise<string | undefined>;
  updateLessonPlan: (id: string, plan: Partial<LessonPlan>) => Promise<void>;
  setActiveView: (view: string) => void;
  initialLessonId?: string | null;
  selectedClass: Grade;
}

export default function DailyLessonPlanner({ 
  curriculum, 
  calendar, 
  pacingMaps, 
  weeklyPlans, 
  lessonPlans, 
  addLessonPlan,
  updateLessonPlan,
  setActiveView,
  initialLessonId,
  selectedClass
}: DailyLessonPlannerProps) {
  const selectedGrade = selectedClass;
  const [selectedSubject, setSelectedSubject] = useState<string>(SUBJECTS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState<string>('');
  const [isGeneratingResources, setIsGeneratingResources] = useState(false);
  const [activeLesson, setActiveLesson] = useState<LessonPlan | null>(null);
  const [activeResourcePack, setActiveResourcePack] = useState<ResourcePack | null>(null);
  const [showResourcePack, setShowResourcePack] = useState(false);
  const [recommendation, setRecommendation] = useState<NextLessonRecommendation | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [printMode, setPrintMode] = useState(false);
  const [printStyle, setPrintStyle] = useState<'detailed' | 'compact'>('detailed');
  const [isExporting, setIsExporting] = useState(false);
  const [isExportingWord, setIsExportingWord] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedPlan, setEditedPlan] = useState<Partial<LessonPlan> & { keyVocabularyRaw?: string }>({});

  useEffect(() => {
    const fetchResources = async () => {
      if (activeLesson?.id) {
        const pack = await resourceService.getResourcePackForLesson(activeLesson.id);
        setActiveResourcePack(pack);
      } else {
        setActiveResourcePack(null);
      }
    };
    fetchResources();
    setShowResourcePack(false);
  }, [activeLesson]);

  useEffect(() => {
    if (initialLessonId) {
      const lesson = lessonPlans.find(lp => lp.id === initialLessonId);
      if (lesson) {
        setActiveLesson(lesson);
        setSelectedSubject(lesson.subject);
      }
    }
  }, [initialLessonId, lessonPlans]);

  useEffect(() => {
    if (!selectedGrade) {
      setRecommendation(null);
      return;
    }
    const rec = getNextLessonRecommendation(
      selectedGrade as Grade,
      selectedSubject,
      curriculum,
      calendar,
      pacingMaps,
      lessonPlans
    );
    setRecommendation(rec);
  }, [selectedGrade, selectedSubject, curriculum, calendar, pacingMaps, lessonPlans]);

  const unfinishedDrafts = lessonPlans.filter(l => 
    l.grade === selectedGrade && 
    l.subject === selectedSubject && 
    l.status === 'Draft'
  );

  const validateRecommendation = (rec: NextLessonRecommendation) => {
    const missingFields = [];
    if (!rec.grade) missingFields.push('Grade');
    if (!rec.subject) missingFields.push('Subject');
    if (!rec.topic) missingFields.push('Topic');
    if (!rec.learningOutcomes || rec.learningOutcomes.length === 0) missingFields.push('Learning Outcomes');
    
    if (missingFields.length > 0) {
      throw new Error(`Missing required information: ${missingFields.join(', ')}. Please ensure your curriculum and pacing maps are complete.`);
    }
  };

  const validateLessonOutput = (plan: Partial<LessonPlan>) => {
    const criticalSections = [
      'introduction', 'development', 'guidedPractice', 'independentPractice', 
      'assessment', 'closure', 'objectives'
    ];
    
    const missingSections = criticalSections.filter(section => {
      const value = (plan as any)[section];
      if (Array.isArray(value)) return value.length === 0;
      return !value || value.length < 50; // Ensure at least some content
    });

    if (missingSections.length > 0) {
      throw new Error(`The generated lesson plan was incomplete. Missing or thin sections: ${missingSections.join(', ')}. Please try regenerating.`);
    }
  };

  const generateLesson = async (rec: NextLessonRecommendation | null, depth: GenerationDepth = 'Detailed') => {
    if (!rec) return;
    
    setIsGenerating(true);
    setError(null);
    setGenerationStep('Preparing lesson context...');
    
    try {
      validateRecommendation(rec);
      
      setGenerationStep('Generating full lesson content...');
      const planData = await geminiService.generateLessonPlan({
        grade: rec.grade,
        subject: rec.subject,
        topic: rec.topic,
        subtopic: rec.subtopic || "",
        outcomes: rec.learningOutcomes,
        date: new Date().toISOString(),
        depth
      });

      setGenerationStep('Validating lesson quality...');
      validateLessonOutput(planData);

      setGenerationStep('Saving lesson plan...');
      const lessonData: Omit<LessonPlan, 'id'> = {
        date: activeLesson?.date || new Date().toISOString(),
        grade: rec.grade,
        subject: rec.subject,
        duration: "45 Minutes",
        topic: rec.topic,
        subtopic: rec.subtopic || planData.subtopic || "",
        objectives: planData.objectives || [],
        learningOutcomes: rec.learningOutcomes.length > 0 ? rec.learningOutcomes : (planData.learningOutcomes || []),
        successCriteria: planData.successCriteria || [],
        materials: planData.materials || [],
        priorKnowledge: planData.priorKnowledge || "",
        introduction: planData.introduction || "",
        development: planData.development || "",
        guidedPractice: planData.guidedPractice || "",
        independentPractice: planData.independentPractice || "",
        assessment: planData.assessment || "",
        closure: planData.closure || "",
        homework: planData.homework || "",
        reflection: "",
        differentiation: planData.differentiation || "",
        accommodations: planData.accommodations || "",
        isCompleted: false,
        status: 'Planned',
        resourceStatus: activeLesson?.resourceStatus || 'Not Generated',
        weekNumber: rec.weekNumber,
        cycle: rec.cycle,
        keyVocabulary: planData.keyVocabulary || [],
        classSize: planData.classSize || "25-30 Students",
        references: planData.references || "Belize Primary School Curriculum Guide",
        classroomManagement: planData.classroomManagement || ""
      };

      let finalId = activeLesson?.id;
      if (finalId) {
        await updateLessonPlan(finalId, lessonData);
      } else {
        finalId = await addLessonPlan(lessonData);
      }

      setGenerationStep('Lesson ready!');
      setActiveLesson({ ...lessonData, id: finalId } as LessonPlan);
      
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Failed to generate lesson plan. Please try again.');
    } finally {
      setIsGenerating(false);
      setTimeout(() => setGenerationStep(''), 3000);
    }
  };

  const markAsTaught = async (lesson: LessonPlan) => {
    if (!lesson.id) return;
    const updates = { 
      status: 'Taught' as const, 
      isCompleted: true, 
      completedDate: new Date().toISOString() 
    };
    await updateLessonPlan(lesson.id, updates);
    if (activeLesson?.id === lesson.id) {
      setActiveLesson({ ...activeLesson, ...updates });
    }
  };

  const handleReschedule = async (lesson: LessonPlan) => {
    if (!lesson.id) return;
    const newDate = rescheduleLesson(lesson, calendar, lessonPlans);
    const updates = { 
      date: newDate,
      status: 'Rescheduled' as const,
      carriedForward: true
    };
    await updateLessonPlan(lesson.id, updates);
    if (activeLesson?.id === lesson.id) {
      setActiveLesson({ ...activeLesson, ...updates });
    }
    alert(`Lesson rescheduled to ${formatDate(newDate)}`);
  };

  const exportToPDF = async (lesson: LessonPlan) => {
    if (!lesson.id) return;
    setIsExporting(true);
    
    const element = document.getElementById('lesson-plan-print-area');
    if (!element) {
      // If not in print mode, we need to briefly render it
      setPrintMode(true);
      // Wait for render
      setTimeout(async () => {
        const el = document.getElementById('lesson-plan-print-area');
        if (el) {
          try {
            await generatePDF(el, lesson.topic);
          } catch (e) {
            console.error('PDF generation error:', e);
          }
        }
        setPrintMode(false);
        setIsExporting(false);
      }, 500);
      return;
    }

    try {
      await generatePDF(element, lesson.topic);
    } catch (e) {
      console.error('PDF generation error:', e);
    }
    setIsExporting(false);
  };

  const handleEditToggle = () => {
    if (isEditing && activeLesson) {
      // Save changes
      const vocabRaw = (editedPlan as any).keyVocabularyRaw;
      const finalEdited = { ...editedPlan };
      if (vocabRaw !== undefined) {
        finalEdited.keyVocabulary = vocabRaw.split(',').map((v: string) => v.trim()).filter((v: string) => v.length > 0);
        delete (finalEdited as any).keyVocabularyRaw;
      }
      updateLessonPlan(activeLesson.id, finalEdited);
      setActiveLesson({ ...activeLesson, ...finalEdited } as LessonPlan);
    } else if (activeLesson) {
      // Start editing
      setEditedPlan({
        introduction: activeLesson.introduction,
        development: activeLesson.development,
        guidedPractice: activeLesson.guidedPractice,
        independentPractice: activeLesson.independentPractice,
        assessment: activeLesson.assessment,
        closure: activeLesson.closure,
        homework: activeLesson.homework,
        classroomManagement: activeLesson.classroomManagement || "",
        references: activeLesson.references || "",
        classSize: activeLesson.classSize || "",
        keyVocabularyRaw: (activeLesson.keyVocabulary || []).join(', ')
      });
    }
    setIsEditing(!isEditing);
  };

  const exportToWord = (lesson: LessonPlan) => {
    if (!lesson.id) return;
    setIsExportingWord(true);
    
    try {
      const header = `
        <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
        <head><meta charset='utf-8'><title>Lesson Plan</title></head><body>
      `;
      const footer = "</body></html>";
      
      const element = document.getElementById('lesson-plan-print-area');
      if (!element) {
        alert('Please select or open the detailed lesson view first.');
        setIsExportingWord(false);
        return;
      }

      const sourceHTML = header + element.innerHTML + footer;
      
      const blob = new Blob([sourceHTML], { type: 'application/msword;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const fileDownload = document.createElement("a");
      document.body.appendChild(fileDownload);
      fileDownload.href = url;
      fileDownload.download = `LessonPlan_${lesson.topic.replace(/\s+/g, '_')}.doc`;
      fileDownload.click();
      document.body.removeChild(fileDownload);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Word Export Error:', error);
      alert('Failed to export as Word document.');
    } finally {
      setIsExportingWord(false);
    }
  };

  const oklchToRgb = (oklchStr: string): string => {
    try {
      const startIdx = oklchStr.indexOf('(');
      const endIdx = oklchStr.lastIndexOf(')');
      if (startIdx === -1 || endIdx === -1) return 'rgb(120, 120, 120)';
      const content = oklchStr.slice(startIdx + 1, endIdx).trim();
      
      const parts = content.split(/[\s,/\\]+/).filter(Boolean);
      if (parts.length < 3) return 'rgb(120, 120, 120)';
      
      let L = parseFloat(parts[0]);
      if (parts[0].endsWith('%')) L = L / 100;
      
      let C = parseFloat(parts[1]);
      if (parts[1].endsWith('%')) C = C / 100;
      
      let H_deg = parseFloat(parts[2]);
      if (parts[2].endsWith('rad')) {
        H_deg = parseFloat(parts[2]) * (180 / Math.PI);
      } else if (parts[2].endsWith('grad')) {
        H_deg = parseFloat(parts[2]) * 0.9;
      } else if (parts[2].endsWith('turn')) {
        H_deg = parseFloat(parts[2]) * 360;
      }
      
      let alpha = 1;
      if (parts[3]) {
        alpha = parseFloat(parts[3]);
        if (parts[3].endsWith('%')) alpha = alpha / 100;
      }
      
      const H = (H_deg * Math.PI) / 180;
      const a = C * Math.cos(H);
      const b_coord = C * Math.sin(H);
      
      const l_ = L + 0.3963377774 * a + 0.2158037573 * b_coord;
      const m_ = L - 0.1055613458 * a - 0.0638541728 * b_coord;
      const s_ = L - 0.0894841775 * a - 1.2914855480 * b_coord;
      
      const l = Math.pow(Math.max(0, l_), 3);
      const m = Math.pow(Math.max(0, m_), 3);
      const s = Math.pow(Math.max(0, s_), 3);
      
      const r_lin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
      const g_lin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
      const b_lin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
      
      const f = (c: number) => {
        const clamped = Math.max(0, Math.min(1, c));
        return clamped > 0.0031308 ? 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055 : 12.92 * clamped;
      };
      
      const r = Math.round(f(r_lin) * 255);
      const g = Math.round(f(g_lin) * 255);
      const b = Math.round(f(b_lin) * 255);
      
      return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
    } catch (e) {
      return 'rgb(120, 120, 120)';
    }
  };

  const oklabToRgb = (oklabStr: string): string => {
    try {
      const startIdx = oklabStr.indexOf('(');
      const endIdx = oklabStr.lastIndexOf(')');
      if (startIdx === -1 || endIdx === -1) return 'rgb(120, 120, 120)';
      const content = oklabStr.slice(startIdx + 1, endIdx).trim();
      
      const parts = content.split(/[\s,/\\]+/).filter(Boolean);
      if (parts.length < 3) return 'rgb(120, 120, 120)';
      
      let L = parseFloat(parts[0]);
      if (parts[0].endsWith('%')) L = L / 100;
      
      let a = parseFloat(parts[1]);
      if (parts[1].endsWith('%')) a = a / 100;
      
      let b_coord = parseFloat(parts[2]);
      if (parts[2].endsWith('%')) b_coord = b_coord / 100;
      
      let alpha = 1;
      if (parts[3]) {
        alpha = parseFloat(parts[3]);
        if (parts[3].endsWith('%')) alpha = alpha / 100;
      }
      
      const l_ = L + 0.3963377774 * a + 0.2158037573 * b_coord;
      const m_ = L - 0.1055613458 * a - 0.0638541728 * b_coord;
      const s_ = L - 0.0894841775 * a - 1.2914855480 * b_coord;
      
      const l = Math.pow(Math.max(0, l_), 3);
      const m = Math.pow(Math.max(0, m_), 3);
      const s = Math.pow(Math.max(0, s_), 3);
      
      const r_lin = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
      const g_lin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
      const b_lin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
      
      const f = (c: number) => {
        const clamped = Math.max(0, Math.min(1, c));
        return clamped > 0.0031308 ? 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055 : 12.92 * clamped;
      };
      
      const r = Math.round(f(r_lin) * 255);
      const g = Math.round(f(g_lin) * 255);
      const b = Math.round(f(b_lin) * 255);
      
      return alpha === 1 ? `rgb(${r}, ${g}, ${b})` : `rgba(${r}, ${g}, ${b}, ${alpha})`;
    } catch (e) {
      return 'rgb(120, 120, 120)';
    }
  };

  const replaceOklchInString = (cssText: string): string => {
    let clean = cssText.replace(/oklch\([^)]+\)/gi, (match) => {
      return oklchToRgb(match);
    });
    clean = clean.replace(/oklab\([^)]+\)/gi, (match) => {
      return oklabToRgb(match);
    });
    return clean;
  };

  const generatePDF = async (element: HTMLElement, filename: string) => {
    try {
      // Find all stylesheet links in the document to fetch and inline during cloned doc render
      const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]')) as HTMLLinkElement[];
      const inlineStyles: string[] = [];
      
      for (const link of links) {
        try {
          const href = link.href;
          if (href) {
            const resp = await fetch(href);
            const cssText = await resp.text();
            const cleanCss = replaceOklchInString(cssText);
            inlineStyles.push(cleanCss);
          }
        } catch (e) {
          console.warn('Could not fetch external stylesheet:', e);
        }
      }

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
        onclone: (clonedDoc) => {
          // Monkeypatch getComputedStyle in the cloned document's window so html2canvas intercepts oklch/oklab styles dynamically
          const win = clonedDoc.defaultView;
          if (win) {
            const originalGetComputedStyle = win.getComputedStyle;
            win.getComputedStyle = function(el, pseudo) {
              const style = originalGetComputedStyle.call(this, el, pseudo);
              return new Proxy(style, {
                get(target, prop) {
                  if (prop === 'getPropertyValue') {
                    return function(name: string) {
                      const val = target.getPropertyValue(name);
                      if (typeof val === 'string' && (val.toLowerCase().includes('oklch') || val.toLowerCase().includes('oklab'))) {
                        return replaceOklchInString(val);
                      }
                      return val;
                    };
                  }
                  const val = Reflect.get(target, prop);
                  if (typeof val === 'string' && (val.toLowerCase().includes('oklch') || val.toLowerCase().includes('oklab'))) {
                    return replaceOklchInString(val);
                  }
                  if (typeof val === 'function') {
                    return val.bind(target);
                  }
                  return val;
                }
              });
            };
          }

          // Process all existing <style> tags
          const styleTags = Array.from(clonedDoc.getElementsByTagName('style'));
          for (const style of styleTags) {
            if (style.innerHTML) {
              style.innerHTML = replaceOklchInString(style.innerHTML);
            }
          }
          
          // Disable/remove existing link tags so html2canvas doesn't try to parse raw links containing oklch
          const linkTags = Array.from(clonedDoc.getElementsByTagName('link'));
          for (const link of linkTags) {
            if (link.rel === 'stylesheet') {
              link.parentNode?.removeChild(link);
            }
          }
          
          // Inject our processed styles containing safe RGB colors
          for (const cssText of inlineStyles) {
            const styleTag = clonedDoc.createElement('style');
            styleTag.appendChild(clonedDoc.createTextNode(cssText));
            clonedDoc.head.appendChild(styleTag);
          }
          
          // Clean style attributes on all cloned elements
          const allElements = clonedDoc.getElementsByTagName('*');
          for (let i = 0; i < allElements.length; i++) {
            const el = allElements[i] as HTMLElement;
            if (el.style) {
              const styleAttr = el.getAttribute('style');
              if (styleAttr && (styleAttr.toLowerCase().includes('oklch') || styleAttr.toLowerCase().includes('oklab'))) {
                el.setAttribute('style', replaceOklchInString(styleAttr));
              }
            }
          }
        }
      });
      
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgProps = pdf.getImageProperties(imgData);
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`LessonPlan_${filename.replace(/\s+/g, '_')}.pdf`);
    } catch (error) {
      console.error('PDF Generation Error:', error);
      alert('Failed to export PDF. Please try printing to PDF instead.');
    }
  };

  const generateFullResourcePack = async (lesson: LessonPlan) => {
    if (!lesson.id) return;
    setIsGeneratingResources(true);
    try {
      const pack = await resourceService.generateAndSaveResourcePack(lesson);
      setActiveResourcePack(pack);
      setShowResourcePack(true);
      
      // Update lesson status in DB
      await updateLessonPlan(lesson.id, { resourceStatus: 'Generated' });
      
      if (activeLesson?.id === lesson.id) {
        setActiveLesson({ ...activeLesson, resourceStatus: 'Generated' });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingResources(false);
    }
  };

  if (printMode && activeLesson) {
    return (
      <div className="fixed inset-0 z-[100] bg-white overflow-y-auto p-8 print:p-0">
        <div className="max-w-4xl mx-auto no-print mb-8 flex justify-between items-center bg-slate-100 p-4 rounded-xl border border-slate-200">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setPrintMode(false)}
              className="px-4 py-2 bg-white text-slate-700 rounded-lg text-sm font-bold hover:bg-slate-50 border border-slate-200 flex items-center gap-2"
            >
              <X size={18} /> Exit Print Mode
            </button>
            <div className="flex bg-white rounded-lg p-1 border border-slate-200">
              <button 
                onClick={() => setPrintStyle('detailed')}
                className={cn(
                  "px-3 py-1.5 text-xs font-bold rounded-md transition-all",
                  printStyle === 'detailed' ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50"
                )}
              >
                Detailed
              </button>
              <button 
                onClick={() => setPrintStyle('compact')}
                className={cn(
                  "px-3 py-1.5 text-xs font-bold rounded-md transition-all",
                  printStyle === 'compact' ? "bg-indigo-600 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50"
                )}
              >
                Compact
              </button>
            </div>
          </div>
          <button 
            onClick={() => window.print()}
            className="px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700 shadow-lg flex items-center gap-2"
          >
            <Printer size={18} /> Print Now
          </button>
        </div>
        <div className="max-w-4xl mx-auto shadow-2xl border border-slate-200 p-12 print:shadow-none print:border-none print:p-0" id="lesson-plan-print-area">
          <LessonPlanDocument 
            lesson={activeLesson} 
            mode={printStyle}
            schoolName="Belize National Primary School"
            teacherName="Hassan Palacio"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Daily Lesson Planner</h2>
          <p className="text-slate-500">Smart teaching engine powered by the Belize National Curriculum.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Smart Sidebar */}
        <div className="space-y-6">
          {/* Context Selectors */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="w-full text-center py-2 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center justify-center">
                Class: {selectedGrade}
              </div>
              <select 
                value={selectedSubject}
                onChange={(e) => setSelectedSubject(e.target.value)}
                className="w-full bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm"
              >
                {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          {/* Smart Recommendation */}
          {recommendation && (
            <div className="bg-indigo-600 rounded-2xl p-5 text-white shadow-lg shadow-indigo-200 relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 opacity-10">
                <Sparkles size={64} />
              </div>
              <div className="relative z-10">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-0.5 bg-white/20 rounded text-[10px] font-bold uppercase tracking-wider">
                    {recommendation.source}
                  </span>
                  {recommendation.status === 'Overdue' && (
                    <span className="px-2 py-0.5 bg-red-500 rounded text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                      <AlertCircle size={10} /> Overdue
                    </span>
                  )}
                </div>
                <p className="text-indigo-100 text-xs font-medium mb-1">Next Recommended Lesson:</p>
                <h3 className="text-lg font-bold mb-4 leading-tight">{recommendation.lessonTitle}</h3>
                <button 
                  onClick={() => generateLesson(recommendation)}
                  disabled={isGenerating}
                  className="w-full py-2.5 bg-white text-indigo-600 rounded-xl font-bold text-sm hover:bg-indigo-50 transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      {generationStep || 'Generating Plan...'}
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      Plan This Lesson
                    </>
                  )}
                </button>
                {error && (
                  <div className="mt-3 p-3 bg-red-500/20 border border-red-500/30 rounded-xl flex items-start gap-2">
                    <AlertCircle size={14} className="text-white mt-0.5 shrink-0" />
                    <p className="text-[11px] text-white leading-tight font-medium">{error}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Resume Drafts */}
          {unfinishedDrafts.length > 0 && (
            <div className="space-y-3">
              <h3 className="font-bold text-slate-900 flex items-center gap-2 px-2 text-sm">
                <History size={16} className="text-amber-500" />
                Resume Drafts
              </h3>
              <div className="space-y-2">
                {unfinishedDrafts.map(draft => (
                  <div 
                    key={draft.id}
                    onClick={() => setActiveLesson(draft)}
                    className="p-3 bg-amber-50 border border-amber-100 rounded-xl cursor-pointer hover:bg-amber-100 transition-colors group"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[10px] font-bold text-amber-600 uppercase">Week {draft.weekNumber}</p>
                        <h4 className="text-xs font-bold text-slate-900">{draft.topic}</h4>
                      </div>
                      <ChevronRight size={14} className="text-amber-400 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Teaching History / Lesson Queue */}
          <div className="space-y-4">
            <h3 className="font-bold text-slate-900 flex items-center gap-2 px-2 text-sm">
              <GraduationCap size={18} className="text-indigo-600" />
              Teaching History
            </h3>
            <div className="space-y-3 max-h-[calc(100vh-600px)] overflow-y-auto pr-2">
              {!selectedGrade ? (
                <p className="text-xs text-slate-400 italic px-2">Select a Class level to view teaching history.</p>
              ) : lessonPlans.filter(lp => lp.grade === selectedGrade && lp.subject === selectedSubject).length === 0 ? (
                <p className="text-xs text-slate-400 italic px-2">No planned lessons for {selectedGrade} yet.</p>
              ) : (
                lessonPlans
                  .filter(lp => lp.grade === selectedGrade && lp.subject === selectedSubject)
                  .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
                  .map(lp => (
                    <div 
                      key={lp.id}
                      onClick={() => setActiveLesson(lp)}
                      className={cn(
                        "p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between",
                        activeLesson?.id === lp.id
                          ? "border-indigo-600 bg-indigo-50 shadow-sm"
                          : "border-slate-200 bg-white hover:border-indigo-300"
                      )}
                    >
                      <div className="flex-1">
                        <p className="text-[9px] font-bold text-slate-400 uppercase">Week {lp.weekNumber} • {formatDate(lp.date)}</p>
                        <h4 className="text-xs font-bold text-slate-900">{lp.topic}</h4>
                      </div>
                      <div className="flex items-center gap-2">
                        {lp.status === 'Taught' || lp.isCompleted ? (
                          <CheckCircle2 size={14} className="text-emerald-500" />
                        ) : (
                          <div className="w-2 h-2 rounded-full bg-amber-400" />
                        )}
                        <ChevronRight size={14} className="text-slate-300" />
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>

        {/* Lesson Detail View */}
        <div className="lg:col-span-2">
          {activeLesson ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden flex flex-col h-[calc(100vh-200px)]">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-2">
                  <button 
                    onClick={() => setPrintMode(true)}
                    className="flex items-center gap-2 px-3 py-1.5 bg-white text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 border border-slate-200 transition-all shadow-sm"
                  >
                    <Printer size={14} />
                    Print Lesson
                  </button>
                  <button 
                    onClick={() => exportToPDF(activeLesson)}
                    disabled={isExporting}
                    className="flex items-center gap-2 px-3 py-1.5 bg-white text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 border border-slate-200 transition-all shadow-sm disabled:opacity-50"
                  >
                    {isExporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                    PDF
                  </button>
                  <button 
                    onClick={() => exportToWord(activeLesson)}
                    disabled={isExportingWord}
                    className="flex items-center gap-2 px-3 py-1.5 bg-white text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 border border-slate-200 transition-all shadow-sm disabled:opacity-50"
                  >
                    {isExportingWord ? <Loader2 size={14} className="animate-spin" /> : <FileText size={14} />}
                    Word
                  </button>
                  <button 
                    onClick={handleEditToggle}
                    className={cn(
                      "flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-sm border",
                      isEditing 
                        ? "bg-emerald-600 text-white border-emerald-500 hover:bg-emerald-700" 
                        : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                    )}
                  >
                    {isEditing ? <CheckCircle2 size={14} /> : <Edit2 size={14} />}
                    {isEditing ? 'Save Changes' : 'Edit Plan'}
                  </button>
                </div>
                
                <div className="flex items-center gap-2">
                  {activeLesson.status !== 'Taught' && (
                    <>
                      <button 
                        onClick={() => markAsTaught(activeLesson)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-emerald-700 transition-all shadow-sm"
                      >
                        <CheckCircle2 size={14} />
                        Mark Taught
                      </button>
                      <button 
                        onClick={() => handleReschedule(activeLesson)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-white text-amber-600 border border-amber-200 rounded-lg text-xs font-bold hover:bg-amber-50 transition-all shadow-sm"
                      >
                        <Calendar size={14} />
                        Reschedule
                      </button>
                    </>
                  )}
                  {activeResourcePack ? (
                    <button 
                      onClick={() => setShowResourcePack(true)}
                      className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-all border border-indigo-200"
                    >
                      <Package size={14} />
                      Resources
                    </button>
                  ) : (
                    <button 
                      onClick={() => generateFullResourcePack(activeLesson)}
                      disabled={isGeneratingResources}
                      className="flex items-center gap-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 transition-all disabled:opacity-50"
                    >
                      {isGeneratingResources ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                      Gen Resources
                    </button>
                  )}
                  <button 
                    onClick={() => generateLesson({
                      grade: activeLesson.grade,
                      subject: activeLesson.subject,
                      topic: activeLesson.topic,
                      subtopic: activeLesson.subtopic || "",
                      learningOutcomes: activeLesson.learningOutcomes,
                      lessonTitle: activeLesson.subtopic || activeLesson.topic,
                      cycle: activeLesson.cycle,
                      weekNumber: activeLesson.weekNumber,
                      source: 'Manual',
                      status: 'Planned'
                    }, 'Detailed')}
                    disabled={isGenerating}
                    className="p-1.5 text-amber-600 hover:bg-amber-50 rounded-lg transition-all border border-transparent hover:border-amber-100"
                    title="Regenerate Content"
                  >
                    <RefreshCw size={16} className={cn(isGenerating && "animate-spin")} />
                  </button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 bg-slate-50/30">
                {/* Error Alert */}
                {error && (
                  <div className="mb-6 bg-red-50 border border-red-200 p-4 rounded-xl flex items-start gap-3">
                    <AlertCircle className="text-red-600 mt-0.5 shrink-0" size={18} />
                    <div>
                      <p className="text-sm font-bold text-red-900">Generation Failed</p>
                      <p className="text-xs text-red-600">{error}</p>
                    </div>
                  </div>
                )}

                {showResourcePack && activeResourcePack ? (
                  <div className="relative bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                    <button 
                      onClick={() => setShowResourcePack(false)}
                      className="absolute top-4 right-4 p-2 text-slate-400 hover:text-slate-600 z-10"
                    >
                      <X size={20} />
                    </button>
                    <ResourcePackView 
                      resourcePack={activeResourcePack} 
                      lesson={activeLesson}
                      onRegenerate={() => generateFullResourcePack(activeLesson)}
                    />
                  </div>
                ) : isEditing ? (
                  <div className="max-w-4xl mx-auto bg-white shadow-sm border border-slate-200 rounded-xl p-8 space-y-6">
                    <div className="flex items-center justify-between border-b pb-4">
                      <h3 className="text-lg font-bold text-slate-900">Editing: {activeLesson.topic}</h3>
                      <p className="text-xs text-slate-500">Changes will be saved to the cloud.</p>
                    </div>
                                       {[
                      { label: 'Introduction / Set Induction', key: 'introduction' },
                      { label: 'Lesson Development', key: 'development' },
                      { label: 'Guided Practice', key: 'guidedPractice' },
                      { label: 'Independent Practice', key: 'independentPractice' },
                      { label: 'Assessment for Learning', key: 'assessment' },
                      { label: 'Closure / Conclusion', key: 'closure' },
                      { label: 'Homework', key: 'homework' },
                      { label: 'Classroom Management Strategies', key: 'classroomManagement' },
                      { label: 'References', key: 'references' },
                      { label: 'Class Size', key: 'classSize' },
                      { label: 'Key Vocabulary (comma separated)', key: 'keyVocabularyRaw' }
                    ].map(section => (
                      <div key={section.key} className="space-y-2">
                        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">{section.label}</label>
                        <textarea 
                          value={(editedPlan as any)[section.key] || ''}
                          onChange={(e) => setEditedPlan({ ...editedPlan, [section.key]: e.target.value })}
                          className="w-full h-32 bg-slate-50 border-slate-200 rounded-xl text-sm focus:ring-indigo-500 focus:border-indigo-500"
                          placeholder={`Enter ${section.label.toLowerCase()}...`}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="max-w-4xl mx-auto bg-white shadow-sm border border-slate-200 rounded-xl p-12" id="lesson-plan-print-area">
                    <LessonPlanDocument 
                      lesson={activeLesson} 
                      schoolName="Belize National Primary School"
                      teacherName="Hassan Palacio"
                    />
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-2xl border border-slate-200 border-dashed">
              <GraduationCap size={48} className="text-indigo-200 mb-4" />
              {!selectedGrade ? (
                <>
                  <h3 className="text-lg font-bold text-slate-900">Please Select your Class Level</h3>
                  <p className="text-slate-500 text-sm max-w-xs mt-2">
                    To start planning lessons, view class recommendations, and prepare worksheets, please select your exact Class level from the dropdown selector on the sidebar.
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-lg font-bold text-slate-900">Teaching Engine Ready</h3>
                  <p className="text-slate-500 text-sm max-w-xs mt-2">
                    Select a recommendation or resume a draft to start planning your next lesson for {selectedGrade}.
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
