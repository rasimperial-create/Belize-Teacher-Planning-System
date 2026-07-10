import React, { useState, useEffect, useRef } from 'react';
import { 
  GraduationCap, 
  ArrowRight, 
  BookOpen, 
  Sparkles, 
  ChevronRight, 
  Search, 
  Calendar as CalendarIcon, 
  TrendingUp, 
  AlertCircle, 
  Clock, 
  Settings, 
  User, 
  FileText, 
  Download, 
  MessageSquare, 
  X, 
  Send, 
  Check, 
  Copy,
  ChevronDown,
  HelpCircle,
  Sparkle,
  Library,
  Layers,
  Award,
  Globe,
  Bell,
  Sliders,
  CheckCircle,
  FileCheck
} from 'lucide-react';
import { Grade } from '../types';
import { GRADES } from '../constants';
import { geminiService } from '../services/geminiService';
import { motion, AnimatePresence } from 'motion/react';

interface ClassSelectorProps {
  onSelectClass: (grade: Grade) => void;
}

const GRADE_INFO: Record<Grade, { description: string; age: string; color: string; hoverColor: string; focus: string; progress: number; tasks: number; bgGradient: string }> = {
  'Infant 1': {
    description: 'Foundation year focusing on early literacy, fundamental numeracy & sensory-social development.',
    age: 'Ages 5 - 6',
    color: 'emerald',
    hoverColor: 'hover:border-emerald-300',
    focus: 'Early Literacy & Phonics',
    progress: 74,
    tasks: 2,
    bgGradient: 'from-emerald-50 to-teal-50/50'
  },
  'Infant 2': {
    description: 'Transitioning to active reading, elementary operations, and exploration of local neighborhoods.',
    age: 'Ages 6 - 7',
    color: 'teal',
    hoverColor: 'hover:border-teal-300',
    focus: 'Reading Fluency & Addition',
    progress: 68,
    tasks: 4,
    bgGradient: 'from-teal-50 to-cyan-50/50'
  },
  'Standard 1': {
    description: 'Encouraging independent reading comprehension, basic multiplication concepts, and creative arts.',
    age: 'Ages 7 - 8',
    color: 'cyan',
    hoverColor: 'hover:border-cyan-300',
    focus: 'Comprehension & Math Operations',
    progress: 82,
    tasks: 3,
    bgGradient: 'from-cyan-50 to-sky-50/50'
  },
  'Standard 2': {
    description: 'Focusing on intermediate problem solving, Belizean villages/towns, and basic scientific observation.',
    age: 'Ages 8 - 9',
    color: 'blue',
    hoverColor: 'hover:border-blue-300',
    focus: 'Belize Community Studies',
    progress: 70,
    tasks: 2,
    bgGradient: 'from-sky-50 to-blue-50/50'
  },
  'Standard 3': {
    description: 'Understanding regional geography, ecosystem science, formal fractions, and structural grammar.',
    age: 'Ages 9 - 10',
    color: 'indigo',
    hoverColor: 'hover:border-indigo-300',
    focus: 'Ecosystems & Fractions',
    progress: 58,
    tasks: 5,
    bgGradient: 'from-indigo-55 to-purple-50/50'
  },
  'Standard 4': {
    description: 'Deep diving into Belizean history, critical reading, decimals, and physical science experiments.',
    age: 'Ages 10 - 11',
    color: 'purple',
    hoverColor: 'hover:border-purple-300',
    focus: 'National History & Decimals',
    progress: 85,
    tasks: 3,
    bgGradient: 'from-purple-50 to-pink-50/50'
  },
  'Standard 5': {
    description: 'Exploring Central American relations, algebraic basics, civic responsibilities, and typing skills.',
    age: 'Ages 11 - 12',
    color: 'pink',
    hoverColor: 'hover:border-pink-300',
    focus: 'Algebra Basics & Civics',
    progress: 62,
    tasks: 1,
    bgGradient: 'from-pink-50 to-rose-50/50'
  },
  'Standard 6': {
    description: 'Primary School Examinations (PSE) intensive preparation, advanced sciences, and leadership skills.',
    age: 'Ages 12 - 13',
    color: 'amber',
    hoverColor: 'hover:border-amber-300',
    focus: 'PSE Prep & Advanced Sciences',
    progress: 91,
    tasks: 4,
    bgGradient: 'from-amber-50 to-orange-50/50'
  }
};

interface StaticResource {
  id: string;
  title: string;
  subject: string;
  grade: string;
  type: 'Lesson Plan' | 'Worksheet' | 'Quiz' | 'PowerPoint' | 'Rubric';
  dateCreated: string;
}

export default function ClassSelector({ onSelectClass }: ClassSelectorProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedActionAlert, setSelectedActionAlert] = useState<string | null>(null);
  
  // Curriculum drill-depth tracker
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  // Chatbot Assistant state
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [chatMessage, setChatMessage] = useState('');
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'user' | 'ai'; text: string; date: string }>>([
    { sender: 'ai', text: "Hello! I am your Belize National Curriculum AI Teacher Assistant. Ask me to quickly scaffold a lesson structure, suggest warm-ups, write quiz questions, or build lesson templates conforming to national guidelines.", date: 'Just now' }
  ]);
  const [isAiResponding, setIsAiResponding] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  
  const bottomOfChatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bottomOfChatRef.current) {
      bottomOfChatRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory, aiAssistantOpen]);

  const handleSendChatMessage = async (presetPrompt?: string) => {
    const promptToSend = presetPrompt || chatMessage;
    if (!promptToSend.trim() || isAiResponding) return;

    // Append user message
    const userMsg = { sender: 'user' as const, text: promptToSend, date: 'Just now' };
    setChatHistory(prev => [...prev, userMsg]);
    if (!presetPrompt) setChatMessage('');
    setIsAiResponding(true);

    try {
      const response = await geminiService.askAIAssistant(promptToSend, "Global Board Teacher Dashboard level context - Grade-neutral queries");
      const aiMsg = { sender: 'ai' as const, text: response, date: 'Just now' };
      setChatHistory(prev => [...prev, aiMsg]);
    } catch (error) {
      const errorMsg = { sender: 'ai' as const, text: "I apologize, there was an issue processing that curriculum request. Please try again in a few moments.", date: 'Just now' };
      setChatHistory(prev => [...prev, errorMsg]);
    } finally {
      setIsAiResponding(false);
    }
  };

  const handleCopyText = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleQuickAction = (actionTitle: string) => {
    setSelectedActionAlert(`To ${actionTitle}, please select your target Classroom below first. This locks direct curriculum outputs to your grade guidelines!`);
    setTimeout(() => {
      // Find matching DOM grid
      const gridElement = document.getElementById('classroom-grid');
      if (gridElement) {
        gridElement.scrollIntoView({ behavior: 'smooth' });
      }
    }, 450);
  };

  const filteredGrades = GRADES.filter(grade => 
    grade.toLowerCase().includes(searchQuery.toLowerCase()) || 
    GRADE_INFO[grade].description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    GRADE_INFO[grade].focus.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Hardcoded premium static data for dashboard authenticity
  const curriculumSummary = [
    { subject: 'Language Arts', completed: 42, remaining: 8, color: 'bg-[#0057B8]', percent: 84 },
    { subject: 'Mathematics', completed: 35, remaining: 10, color: 'bg-emerald-500', percent: 77 },
    { subject: 'Science & Technology', completed: 28, remaining: 12, color: 'bg-sky-400', percent: 70 },
    { subject: 'Social Studies', completed: 33, remaining: 9, color: 'bg-indigo-500', percent: 78 },
    { subject: 'Spanish', completed: 18, remaining: 14, color: 'bg-pink-500', percent: 56 },
    { subject: 'HFLE', completed: 24, remaining: 6, color: 'bg-amber-500', percent: 80 }
  ];

  // Outcome details for drill-down visualization
  const curriculumDetails: Record<string, string[]> = {
    'Language Arts': [
      'Narrative & Descriptive Writing Hooks (Completed)',
      'Sentence structures, passive voice & direct quotes (Completed)',
      'Belizean folklore reading comprehension (Completed)',
      'Research methods, source citing & oral presentations (8 Outcomes Remaining)'
    ],
    'Mathematics': [
      'Visualizing Fractions using pie diagrams (Completed)',
      'Adding & Subtracting unlike denominators (Completed)',
      'Decimals place values to the thousandths (Completed)',
      'Algebraic variables, scaling, and inequalities (10 Outcomes Remaining)'
    ],
    'Science & Technology': [
      'Primary ecosystem components in Belize barrier reefs (Completed)',
      'Photosynthesis cycle energy conversions (Completed)',
      'Simple electric circuits, voltage & series setups (Completed)',
      'Weather cycles, coastal erosion, and conservation (12 Outcomes Remaining)'
    ],
    'Social Studies': [
      'Belize national independence movement (Completed)',
      'Local municipality boards and civic structures (Completed)',
      'Mayan civilization archeological ruins breakdown (Completed)',
      'Regional Central American neighbors trading agreements (9 Outcomes Remaining)'
    ],
    'Spanish': [
      'Introductions & simple conversational dialogues (Completed)',
      'Classroom objects, standard command verbs (Completed)',
      'Counting objects metrics 1 to 100 (Completed)',
      'Family relationship nouns and direct adjectives (14 Outcomes Remaining)'
    ],
    'HFLE': [
      'Conflict resolution mechanics, peer-mediation (Completed)',
      'Decision-making strategies under social influences (Completed)',
      'Healthy eating plate allocations, local agriculture (Completed)',
      'Growth values, physical hygiene and mental wellness (6 Outcomes Remaining)'
    ]
  };

  const scheduleLessons = [
    { subject: 'Language Arts', time: '08:00 AM - 09:15 AM', topic: 'Adjective Clauses in Narrative Hook Paragraphs', status: 'Ready', statusBg: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
    { subject: 'Mathematics', time: '09:30 AM - 10:45 AM', topic: 'Decimals Operations: Double Multiplying decimal variables', status: 'In Progress', statusBg: 'bg-amber-50 text-amber-700 border-amber-100' },
    { subject: 'Science & Tech', time: '11:00 AM - 12:15 PM', topic: 'Belize Reef Ecosystem food chain mapping & energy pyramid', status: 'Needs Planning', statusBg: 'bg-rose-50 text-rose-700 border-rose-100' },
    { subject: 'Social Studies', time: '01:15 PM - 02:30 PM', topic: 'Belize Constitution structure, general rights and duties', status: 'Ready', statusBg: 'bg-emerald-50 text-emerald-700 border-emerald-100' }
  ];

  const recentResources: StaticResource[] = [
    { id: '1', title: 'Belize Barrier Reef Ecosystem Lab Map', subject: 'Science', grade: 'Standard 4', type: 'Worksheet', dateCreated: '2026-06-12' },
    { id: '2', title: 'Fractions Adding Diagnostic Assessment Grid', subject: 'Mathematics', grade: 'Standard 3', type: 'Quiz', dateCreated: '2026-06-11' },
    { id: '3', title: 'Personal Hygene & Civic Group Rubrics', subject: 'HFLE', grade: 'Standard 2', type: 'Rubric', dateCreated: '2026-06-10' },
    { id: '4', title: 'Belize National Heroes Presentation Outline', subject: 'Social Studies', grade: 'Standard 5', type: 'PowerPoint', dateCreated: '2026-06-08' }
  ];

  const handleDuplicateResource = (title: string) => {
    setSelectedActionAlert(`Duplicate triggered for "${title}". Please enter your targeted Grade Level classroom from the Classroom Grid first so the duplication perfectly aligns to that grade's syllabus!`);
  };

  return (
    <div className="min-h-screen bg-[#FDFEFE] text-slate-800 flex flex-col justify-between font-sans">
      
      {/* 1. TOP NAVIGATION BAR */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/60 px-6 lg:px-12 h-16 flex items-center justify-between shadow-sm">
        {/* Left Side: Logo & Workspace Title */}
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-tr from-[#0057B8] to-[#00A86B] rounded-xl flex items-center justify-center text-white shadow-md shadow-[#0057B8]/10 animate-pulse">
            <GraduationCap size={20} className="stroke-2" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-sm tracking-tight text-slate-900 uppercase">National Curriculum Board</span>
              <span className="bg-[#0057B8]/10 text-[#0057B8] text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md">Belize</span>
            </div>
            <h1 className="text-xs font-bold text-slate-500 -mt-0.5 tracking-wide">Teacher Operating System v2.4</h1>
          </div>
        </div>

        {/* Center: Search bar */}
        <div className="hidden md:flex items-center max-w-sm w-full mx-8 relative">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search curricula, plans, or outcomes..."
            className="w-full bg-slate-100/75 border border-transparent focus:border-[#0057B8]/30 focus:bg-white pl-9 pr-4 py-2 rounded-xl text-xs transition-all shadow-inner"
          />
        </div>

        {/* Right Side: Profile settings widgets */}
        <div className="flex items-center gap-2 lg:gap-4 shrink-0">
          <button 
            onClick={() => setAiAssistantOpen(true)}
            className="flex items-center gap-1 px-3 py-1.5 bg-[#0057B8]/15 hover:bg-[#0057B8]/25 text-[#0057B8] text-xs font-bold rounded-lg transition-colors border border-[#0057B8]/10"
          >
            <Sparkles size={14} className="animate-bounce" />
            <span className="hidden sm:inline">AI Assistant</span>
          </button>

          <div className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer">
            <Bell size={18} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full border border-white"></span>
          </div>

          <div className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer">
            <Settings size={18} />
          </div>

          <div className="h-6 w-px bg-slate-200" />

          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0057B8] font-bold text-xs shadow-sm">
              <User size={15} />
            </div>
            <div className="hidden xl:block text-left">
              <p className="text-xs font-bold leading-none text-slate-900">Dr. Eduardo Mendez</p>
              <p className="text-[9px] font-bold text-slate-400 mt-0.5">M.o.E Representative</p>
            </div>
          </div>
        </div>
      </header>

      {/* 2. HERO SECTION */}
      <section className="bg-gradient-to-b from-slate-50 to-white pt-8 pb-12 px-6 lg:px-12 border-b border-slate-100">
        <div className="max-w-7xl mx-auto">
          {/* Alert Toast from quick actions */}
          <AnimatePresence>
            {selectedActionAlert && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="mb-6 p-4 bg-[#0057B8]/10 border-l-4 border-[#0057B8] text-slate-800 text-xs rounded-r-xl flex justify-between items-center shadow-sm"
              >
                <div className="flex items-center gap-2">
                  <AlertCircle size={16} className="text-[#0057B8] shrink-0" />
                  <p className="font-semibold">{selectedActionAlert}</p>
                </div>
                <button onClick={() => setSelectedActionAlert(null)} className="p-1 hover:bg-slate-200/50 rounded text-slate-500 shrink-0">
                  <X size={14} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Hero text content */}
            <div className="lg:col-span-8 space-y-4">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-100 text-xs text-semibold text-[#00A86B]">
                <Sparkle size={12} className="fill-emerald-400 stroke-none" />
                <span>Term 3 • Curriculum Loop active</span>
              </div>
              
              <p className="text-slate-400 font-bold text-xs uppercase tracking-widest leading-none">Welcome Back, Primary Educator</p>
              
              <h2 className="text-3xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
                Belize Teacher <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0057B8] to-[#00A86B]">Planning System</span>
              </h2>
              
              <p className="text-slate-500 text-sm max-w-xl leading-relaxed">
                Plan Lessons • Track Curriculum • Generate Resources • Monitor Student Progress. Access your fully mapped class levels compliant with national standards.
              </p>

              {/* Metric Row in Hero */}
              <div className="flex flex-wrap gap-4 pt-1 text-slate-500 text-xs font-semibold">
                <span className="flex items-center gap-1 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/50">
                  <CalendarIcon size={14} className="text-slate-400" />
                  Cycle: <strong className="text-slate-900 block ml-0.5">Term 3 Week 18</strong>
                </span>
                <span className="flex items-center gap-1 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200/50">
                  <GraduationCap size={14} className="text-slate-400" />
                  Active Class: <strong className="text-slate-900 block ml-0.5">Portal Level (Multi)</strong>
                </span>
              </div>

              {/* Call To Action */}
              <div className="pt-2 flex flex-wrap gap-3">
                <a 
                  href="#classroom-grid"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById('classroom-grid')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="px-6 py-3 bg-[#0057B8] text-white font-bold leading-none rounded-xl text-xs hover:bg-[#004bb0] shadow-md hover:shadow-lg hover:shadow-[#0057B8]/20 transition-all flex items-center gap-1.5 group"
                >
                  Create Lesson Plan
                  <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                </a>

                <button 
                  onClick={() => setAiAssistantOpen(true)}
                  className="px-6 py-3 bg-white outline-none border border-slate-200 text-slate-700 font-bold leading-none rounded-xl text-xs hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center gap-1.5"
                >
                  <MessageSquare size={14} className="text-slate-400" />
                  Ask AI Assistant
                </button>
              </div>
            </div>

            {/* Right side background visual - Teacher dashboard banner mock */}
            <div className="lg:col-span-4 bg-gradient-to-tr from-[#0057B8]/5 via-[#00A86B]/5 to-transparent border border-slate-200 p-6 rounded-2xl relative overflow-hidden shadow-sm shadow-slate-100/30">
              <div className="absolute top-0 right-0 p-8 opacity-5">
                <GraduationCap size={200} />
              </div>
              <h4 className="font-extrabold text-sm text-slate-900 mb-1">M.O.E Quality Compliance</h4>
              <p className="text-slate-500 text-[11px] leading-relaxed mb-4">
                This environment adheres fully strictly to the University of Belize (UB) lesson plan evaluation structure, featuring multi-domain Bloom taxonomy targets and clear, observable student activity sequences.
              </p>
              
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden mb-3">
                <div className="h-full bg-gradient-to-r from-[#0057B8] to-[#00A86B] rounded-full" style={{ width: '84%' }} />
              </div>
              
              <div className="flex justify-between items-center text-[10px] font-bold text-slate-400">
                <span>SYSTEM SYLLABI INTEGRITY</span>
                <span className="text-[#00A86B]">84% COMPLIANT</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Workspace Body Content */}
      <div className="max-w-7xl mx-auto w-full px-6 lg:px-12 py-10 space-y-12">

        {/* 3. QUICK ACTIONS SECTION */}
        <section className="space-y-4">
          <div className="border-l-4 border-[#0057B8] pl-3">
            <h3 className="font-extrabold text-base text-slate-900 tracking-tight">AI Planning Launchpad</h3>
            <p className="text-slate-400 text-xs">Direct generation triggers. Select a widget to start crafting resource files.</p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { label: 'Create Lesson Plan', emoji: '📄', color: 'hover:bg-blue-50/70 hover:border-blue-200 text-blue-700 bg-blue-50/10' },
              { label: 'Generate Quiz', emoji: '📝', color: 'hover:bg-emerald-50/70 hover:border-emerald-200 text-emerald-700 bg-emerald-50/10' },
              { label: 'Build Assessment', emoji: '📊', color: 'hover:bg-amber-50/70 hover:border-amber-200 text-amber-700 bg-amber-50/10' },
              { label: 'Generate Worksheet', emoji: '📚', color: 'hover:bg-purple-50/70 hover:border-purple-200 text-purple-700 bg-purple-50/10' },
              { label: 'Create Rubric', emoji: '🎯', color: 'hover:bg-pink-50/70 hover:border-pink-200 text-pink-700 bg-pink-50/10' },
              { label: 'Generate PowerPoint', emoji: '📽', color: 'hover:bg-cyan-50/70 hover:border-cyan-200 text-cyan-700 bg-cyan-50/10' },
              { label: 'Ask AI Assistant', emoji: '🤖', color: 'hover:bg-teal-50/100 hover:border-teal-200 text-teal-700 bg-teal-50/10' },
            ].map((action, i) => (
              <button
                key={i}
                onClick={() => {
                  if (action.label === 'Ask AI Assistant') {
                    setAiAssistantOpen(true);
                  } else {
                    handleQuickAction(action.label);
                  }
                }}
                className={`p-4 rounded-xl border border-slate-200/70 flex flex-col items-center justify-center text-center transition-all duration-300 transform hover:-translate-y-1 hover:shadow-md cursor-pointer ${action.color}`}
              >
                <span className="text-2xl mb-2">{action.emoji}</span>
                <span className="font-bold text-[11px] leading-tight text-slate-800">{action.label}</span>
              </button>
            ))}
          </div>
        </section>

        {/* 4. CLASSROOM GRID */}
        <section id="classroom-grid" className="space-y-4">
          <div className="flex justify-between items-end border-l-4 border-[#00A86B] pl-3">
            <div>
              <h3 className="font-extrabold text-base text-slate-900 tracking-tight">Active Classroom Portal</h3>
              <p className="text-slate-400 text-xs">Choose your active grade level to open the specific curriculum syllabus and resource trackers.</p>
            </div>
            
            {/* Dynamic Search Box */}
            <div className="max-w-xs w-full relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search classroom level..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 bg-slate-100 border border-slate-200 focus:bg-white rounded-lg text-xs transition-all shadow-inner"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredGrades.map((grade) => {
              const info = GRADE_INFO[grade];
              
              // Simple native SVG Progress ring parameters
              const radius = 16;
              const strokeWidth = 3.5;
              const normalizedRadius = radius - strokeWidth / 2;
              const circumference = normalizedRadius * 2 * Math.PI;
              const strokeDashoffset = circumference - (info.progress / 100) * circumference;

              return (
                <div 
                  key={grade}
                  className={`bg-white rounded-2xl border border-slate-200 hover:shadow-xl hover:border-slate-300 transition-all duration-300 flex flex-col justify-between group overflow-hidden ${info.bgGradient}`}
                >
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-5">
                    <div>
                      {/* Card Header */}
                      <div className="flex items-center justify-between">
                        <span className="text-[#0057B8] text-xs font-black uppercase tracking-wide">
                          {grade}
                        </span>
                        <span className="text-[10px] text-slate-400 font-bold bg-white/70 border border-slate-100 px-2.5 py-0.5 rounded-full shadow-sm whitespace-nowrap">
                          {info.age}
                        </span>
                      </div>
                      
                      {/* Progress Metrics & Circular Ring */}
                      <div className="flex items-center justify-between mt-3 mb-1 bg-white/65 p-2 rounded-xl border border-slate-100/50">
                        <div className="flex items-center gap-2">
                          <svg className="w-9 h-9 transform -rotate-90">
                            <circle
                              className="text-slate-100"
                              strokeWidth={strokeWidth}
                              stroke="currentColor"
                              fill="transparent"
                              r={normalizedRadius}
                              cx={radius}
                              cy={radius}
                            />
                            <circle
                              className={`text-[#00A86B]`}
                              strokeWidth={strokeWidth}
                              strokeDasharray={circumference + ' ' + circumference}
                              style={{ strokeDashoffset }}
                              strokeLinecap="round"
                              stroke="currentColor"
                              fill="transparent"
                              r={normalizedRadius}
                              cx={radius}
                              cy={radius}
                            />
                          </svg>
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 leading-none">COVERAGE</p>
                            <p className="text-xs font-extrabold text-slate-800 mt-0.5">{info.progress}% Completed</p>
                          </div>
                        </div>

                        <div className="text-right">
                          <p className="text-[10px] font-bold text-slate-400 leading-none">TASKS</p>
                          <span className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 bg-rose-50 text-rose-600 rounded text-[9px] font-bold border border-rose-100">
                            {info.tasks} Pending
                          </span>
                        </div>
                      </div>

                      <p className="text-slate-500 text-xs leading-relaxed mt-3">
                        {info.description}
                      </p>
                    </div>

                    <div className="space-y-4">
                      {/* Subjects listed cleanly on card margins */}
                      <div className="bg-white/90 border border-slate-150 p-2.5 rounded-xl text-[10px] text-slate-600 font-medium">
                        <div className="flex items-center gap-1 text-[#0057B8] font-bold mb-1 border-b border-slate-100 pb-1">
                          <BookOpen size={11} />
                          <span>Included Syllabi subjects:</span>
                        </div>
                        <p className="line-clamp-2 leading-relaxed">
                          Language Arts • Math • Science & Tech • Social Studies • Spanish • HFLE
                        </p>
                      </div>

                      <button
                        onClick={() => onSelectClass(grade)}
                        className="w-full py-2.5 bg-slate-900 border border-transparent hover:bg-[#0057B8] hover:shadow-lg hover:shadow-[#0057B8]/20 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1 group/btn cursor-pointer"
                      >
                        Enter Classroom Workspace
                        <ArrowRight size={13} className="group-hover/btn:translate-x-1 transition-transform" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredGrades.length === 0 && (
            <div className="text-center py-12 bg-slate-50 rounded-2xl border border-slate-200 max-w-md mx-auto space-y-2">
              <p className="text-sm font-bold text-slate-700">No matching classrooms found</p>
              <p className="text-xs text-slate-400">Try refining the search query from above.</p>
            </div>
          )}
        </section>

        {/* 5. TODAY'S TEACHING SCHEDULE & RESOURCE CENTER GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Schedule Section (L: 7 cols) */}
          <div className="lg:col-span-7 space-y-4 bg-white border border-slate-200 p-6 rounded-2xl shadow-sm">
            <h3 className="font-extrabold text-base text-slate-950 flex items-center gap-2">
              <CalendarIcon size={18} className="text-[#0057B8]" />
              Today's Teaching Schedule
            </h3>
            <p className="text-xs text-slate-400 -mt-1.5">Direct overview of scheduled pacing slots. Adjust items using grade classrooms.</p>
            
            <div className="space-y-3 pt-2">
              {scheduleLessons.map((lesson, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row sm:items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100 gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 bg-slate-200 text-slate-700 text-[9px] font-bold uppercase rounded tracking-wide">
                        {lesson.time}
                      </span>
                      <span className="text-[10px] font-bold text-[#0057B8] leading-none">
                        {lesson.subject}
                      </span>
                    </div>
                    <p className="font-bold text-xs text-slate-800 line-clamp-1">{lesson.topic}</p>
                  </div>
                  
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase border ${lesson.statusBg}`}>
                      {lesson.status}
                    </span>
                    {lesson.status === 'Needs Planning' && (
                      <button 
                        onClick={() => handleQuickAction('Plan Lesson')}
                        className="p-1 text-xs font-bold text-[#0057B8] hover:underline"
                      >
                        Quick Plan
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* AI Teacher Insights Section (R: 5 cols) */}
          <div className="lg:col-span-5 space-y-4 bg-gradient-to-br from-slate-900 to-slate-950 text-white p-6 rounded-2xl shadow-md flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-extrabold text-base text-white flex items-center gap-2">
                  <Sparkles size={16} className="text-emerald-400" />
                  Educator Insights Panel
                </h3>
                <span className="text-[8px] font-black uppercase tracking-wider text-[#FFB703] bg-amber-500/10 border border-[#FFB703]/20 px-2 py-0.5 rounded-full">AI Recommendation</span>
              </div>
              
              <div className="space-y-3 text-xs leading-relaxed text-slate-300">
                <div className="flex gap-2.5 items-start p-2.5 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-[#00A86B] font-bold">✔</span>
                  <p><strong>Science curriculum</strong> coverage is currently 78% complete for standard primary levels nationally.</p>
                </div>
                <div className="flex gap-2.5 items-start p-2.5 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-[#FFB703] font-bold">⚠</span>
                  <p><strong>4 core outcomes</strong> remain untouched in Mathematics for Standard 4. Needs immediate pacing attention.</p>
                </div>
                <div className="flex gap-2.5 items-start p-2.5 bg-white/5 rounded-xl border border-white/5">
                  <span className="text-[#FFB703] font-bold">⚠</span>
                  <p><strong>Formative assessment</strong> submissions due this Friday conforming with current academic loops.</p>
                </div>
              </div>
            </div>

            <button 
              onClick={() => setAiAssistantOpen(true)}
              className="mt-6 w-full py-2 bg-[#00A86B] hover:bg-[#00945e] text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 shadow-[#00A86B]/10 cursor-pointer"
            >
              Analyze Pacing Priorities
              <ArrowRight size={12} />
            </button>
          </div>

        </div>

        {/* 6. CURRICULUM COVERAGE TRACKER */}
        <section className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm space-y-6">
          <div className="flex items-center justify-between">
            <div className="border-l-4 border-[#0057B8] pl-3">
              <h3 className="font-extrabold text-base text-slate-900 tracking-tight">Curriculum Coverage Tracker</h3>
              <p className="text-slate-400 text-xs">A comprehensive breakdown of syllabus alignment goals. Drill down to view outcomes.</p>
            </div>
            <span className="text-[10px] bg-slate-100 font-extrabold uppercase px-2.5 py-0.5 rounded text-slate-500 tracking-wider">
              National Summary
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {curriculumSummary.map((sub, idx) => {
              const isExpanded = expandedSubject === sub.subject;
              return (
                <div key={idx} className="space-y-2 p-4 bg-slate-50 rounded-xl border border-slate-100 transition-all">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-slate-900 text-sm">{sub.subject}</span>
                    <span className="font-black text-[#0057B8]">{sub.percent}%</span>
                  </div>

                  <div className="w-full h-2 bg-slate-200/50 rounded-full overflow-hidden">
                    <div className={`h-full ${sub.color} rounded-full`} style={{ width: `${sub.percent}%` }}></div>
                  </div>

                  <div className="flex justify-between items-center text-[10px] text-slate-400 pt-1">
                    <span>{sub.completed} Outcomes Completed</span>
                    <span>{sub.remaining} Remaining</span>
                  </div>

                  <button
                    onClick={() => setExpandedSubject(isExpanded ? null : sub.subject)}
                    className="w-full mt-2 py-1 bg-white hover:bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-bold rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer"
                  >
                    {isExpanded ? 'Hide Outcomes' : 'Drill-Down View'}
                    <ChevronDown size={11} className={`transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden mt-3 pt-3 border-t border-slate-200/50 space-y-2"
                      >
                        <p className="text-[10px] font-black text-[#0057B8] tracking-wider uppercase">OUTCOMES COMPLIANCE SLOTS</p>
                        <ul className="space-y-1.5 text-[10px] text-slate-600 font-medium">
                          {curriculumDetails[sub.subject].map((item, itemIdx) => (
                            <li key={itemIdx} className="flex items-start gap-1.5">
                              <span className={item.includes('Completed') ? 'text-emerald-500' : 'text-slate-400'}>•</span>
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </section>

        {/* 7. RESOURCE CENTER */}
        <section className="space-y-4">
          <div className="border-l-4 border-amber-500 pl-3">
            <h3 className="font-extrabold text-base text-slate-900 tracking-tight">Resource Repository</h3>
            <p className="text-slate-400 text-xs">Recently generated lesson aids, diagnostic sheets and rubrics.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {recentResources.map((res) => (
              <div key={res.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col justify-between space-y-4">
                <span className="absolute top-0 right-0 w-12 h-12 bg-slate-100/40 rounded-bl-full flex items-center justify-end pr-3 pb-3 text-slate-300 font-black text-xs">
                  {res.id}
                </span>

                <div className="space-y-2">
                  <div className="flex gap-2 items-center">
                    <span className="px-2 py-0.5 bg-[#0057B8]/10 text-[#0057B8] rounded text-[9px] font-extrabold uppercase">
                      {res.type}
                    </span>
                    <span className="text-[10px] font-bold text-slate-400">{res.grade}</span>
                  </div>
                  <h4 className="font-semibold text-xs leading-tight text-slate-800 line-clamp-2">{res.title}</h4>
                  <p className="text-[10px] text-slate-400 font-medium">{res.subject} • Created {res.dateCreated}</p>
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button 
                    onClick={() => handleDuplicateResource(res.title)}
                    className="flex-1 py-1.5 bg-[#0057B8]/10 hover:bg-[#0057B8]/20 text-[#0057B8] text-[10px] font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Open Resource
                  </button>
                  <button 
                    onClick={() => handleDuplicateResource(res.title)}
                    className="p-1 px-2.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-lg text-[10px] font-bold transition-all cursor-pointer"
                  >
                    Duplicate
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 8. STATISTICS SECTION */}
        <section className="space-y-4">
          <div className="border-l-4 border-[#0057B8] pl-3">
            <h3 className="font-extrabold text-base text-slate-900 tracking-tight">Planning Metrics Overview</h3>
            <p className="text-slate-400 text-xs">Platform engagement and structural output indicators across administrative loops.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { metric: '148 Plans', label: 'Total Lesson Plans', icon: FileCheck, color: 'text-[#0057B8] bg-[#0057B8]/10 border-[#0057B8]/15' },
              { metric: '47 Sheets', label: 'Worksheets Generated', icon: FileText, color: 'text-emerald-500 bg-emerald-50 border-emerald-100' },
              { metric: '32 Rubrics', label: 'Assessments Created', icon: Award, color: 'text-[#FFB703] bg-amber-50 border-amber-100' },
              { metric: '74.5%', label: 'Average Coverage', icon: TrendingUp, color: 'text-sky-500 bg-sky-50 border-sky-100' },
              { metric: '8 Active', label: 'Active Classrooms', icon: Globe, color: 'text-indigo-500 bg-indigo-50 border-indigo-100' }
            ].map((stat, i) => (
              <div key={i} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${stat.color}`}>
                  <stat.icon size={20} />
                </div>
                <div>
                  <h4 className="text-xl font-extrabold text-slate-900 tracking-tight leading-none">{stat.metric}</h4>
                  <p className="text-[10px] font-bold text-slate-400 uppercase mt-1 leading-none">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

      </div>

      {/* 9. FLOATING AI ASSISTANT SECTION */}
      <AnimatePresence>
        {aiAssistantOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex items-center justify-end p-0 sm:p-4"
          >
            <motion.div 
              initial={{ x: 100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: '100%', opacity: 0 }}
              className="bg-white w-full sm:max-w-md h-full sm:h-[600px] flex flex-col justify-between sm:rounded-2xl shadow-2xl relative border border-slate-200 overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="p-4 bg-slate-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-tr from-[#0057B8] to-[#00A86B] rounded-lg flex items-center justify-center">
                    <Sparkles size={16} />
                  </div>
                  <div>
                    <h4 className="font-extrabold text-xs">AI Teacher Assistant</h4>
                    <p className="text-[9px] text-[#00A86B] font-bold">Belize National Curricula Helper</p>
                  </div>
                </div>
                
                <button 
                  onClick={() => setAiAssistantOpen(false)}
                  className="p-1 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Chatbox messages panel */}
              <div className="flex-1 p-4 overflow-y-auto bg-slate-50 space-y-4 text-xs font-medium">
                {chatHistory.map((item, index) => (
                  <div key={index} className={`flex ${item.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-3 max-w-[85%] rounded-2xl shadow-sm ${item.sender === 'user' ? 'bg-[#0057B8] text-white rounded-br-none' : 'bg-white border border-slate-100 text-slate-800 rounded-bl-none'}`}>
                      {/* Formatted body text */}
                      <p className="whitespace-pre-wrap leading-relaxed select-text">{item.text}</p>
                      
                      <div className="flex justify-between items-center mt-2 pt-1 border-t border-slate-200/20 text-[9px] text-slate-400">
                        <span>{item.date}</span>
                        {item.sender === 'ai' && (
                          <button
                            onClick={() => handleCopyText(item.text, index)}
                            className="p-1 hover:bg-slate-100 rounded text-slate-500 transition-colors flex items-center gap-1 font-bold"
                          >
                            {copiedIndex === index ? (
                              <>
                                <Check size={10} className="text-emerald-500" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={10} />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                {isAiResponding && (
                  <div className="flex justify-start">
                    <div className="p-3 bg-white border border-slate-100 text-slate-500 rounded-2xl rounded-bl-none flex items-center gap-1.5 font-bold">
                      <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                      <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-100"></div>
                      <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-200"></div>
                      <span>AI generating outcomes compliance...</span>
                    </div>
                  </div>
                )}
                <div ref={bottomOfChatRef} />
              </div>

              {/* Action Prompt Presets */}
              <div className="px-4 py-2 border-t border-slate-150 bg-slate-100/50 flex flex-wrap gap-1.5">
                {[
                  { text: 'Create a Standard 5 Science Lesson structure', prompt: 'Draft a full Standard 5 Science lesson structure for Barrier Reef Food Chains' },
                  { text: 'Generate a Spanish Worksheet plan', prompt: 'Create outline content plan for Spanish Infant 2 conversational commands Worksheet' },
                  { text: 'Build a Math fractions quiz outline', prompt: 'Create 5 comprehensive diagnostic fractions quiz questions for Standard 3 Level' },
                  { text: 'Create a HFLE Rubric format template', prompt: 'Design a draft rubric with 4 domains for Infant 1 conflict resolution discussion task' }
                ].map((preset, idx) => (
                  <button
                    key={idx}
                    disabled={isAiResponding}
                    onClick={() => handleSendChatMessage(preset.prompt)}
                    className="px-2 py-1 bg-white hover:bg-[#0057B8]/5 border border-slate-250 hover:border-[#0057B8]/30 rounded-lg text-[9px] text-slate-600 hover:text-[#0057B8] font-bold text-left transition-colors truncate max-w-full cursor-pointer"
                  >
                    💡 {preset.text}
                  </button>
                ))}
              </div>

              {/* Chat Input */}
              <div className="p-3 border-t border-slate-200/70 bg-white flex items-center gap-2">
                <input
                  type="text"
                  placeholder="Ask curriculum assistant a task..."
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleSendChatMessage();
                  }}
                  disabled={isAiResponding}
                  className="flex-1 bg-slate-100 border border-slate-200 focus:bg-white focus:border-[#0057B8]/30 pl-3.5 pr-2.5 py-2 rounded-xl text-xs transition-all shadow-inner outline-none"
                />
                
                <button
                  onClick={() => handleSendChatMessage()}
                  disabled={!chatMessage.trim() || isAiResponding}
                  className="w-8 h-8 rounded-xl bg-[#0057B8] text-white flex items-center justify-center shrink-0 hover:bg-[#004bb0] disabled:opacity-40 disabled:hover:bg-[#0057B8] transition-colors shadow-md shadow-[#0057B8]/10 cursor-pointer"
                >
                  <Send size={14} className="stroke-2" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floating Sparkles assistant button trigger */}
      <button 
        onClick={() => setAiAssistantOpen(prev => !prev)}
        className="fixed bottom-6 right-6 z-40 w-12 h-12 bg-gradient-to-tr from-[#0057B8] to-[#00A86B] rounded-full flex items-center justify-center text-white hover:scale-105 active:scale-95 shadow-xl transition-all border border-white/25 cursor-pointer"
        aria-label="Open AI Assistant"
      >
        <Sparkles size={20} className="animate-spin" />
      </button>

      {/* 10. FOOTER */}
      <footer className="bg-slate-50 border-t border-slate-200 px-6 lg:px-12 py-8 mt-12 text-xs font-semibold text-slate-500/85">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="space-y-1 text-center md:text-left">
            <p className="text-slate-800 text-sm font-black uppercase tracking-wider">Belize National Education Portal</p>
            <p className="text-slate-400 font-medium text-[10px]">Connected to Ministry of Education cloud database. Fully compliance checked.</p>
          </div>
          
          <div className="flex gap-4 items-center">
            <span className="hover:underline cursor-pointer">Security Settings</span>
            <span>•</span>
            <span className="hover:underline cursor-pointer">Platform Compliance v2.4</span>
            <span>•</span>
            <span className="hover:underline cursor-pointer">Privacy Terms</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
