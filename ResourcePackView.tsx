import React from 'react';
import { ResourcePack, LessonPlan } from '../types';
import { 
  FileText, 
  BookOpen, 
  Layout, 
  Users, 
  ClipboardList, 
  CheckSquare, 
  Image as ImageIcon, 
  Package, 
  Home, 
  Video, 
  Monitor,
  Printer,
  Download,
  RefreshCw
} from 'lucide-react';
import Markdown from 'react-markdown';

interface ResourcePackViewProps {
  resourcePack: ResourcePack;
  lesson: LessonPlan;
  onRegenerate?: () => void;
}

export const ResourcePackView: React.FC<ResourcePackViewProps> = ({ 
  resourcePack, 
  lesson,
  onRegenerate 
}) => {
  const handlePrint = () => {
    window.print();
  };

  const Section: React.FC<{ 
    title: string; 
    icon: React.ReactNode; 
    children: React.ReactNode;
    id: string;
  }> = ({ title, icon, children, id }) => (
    <section id={id} className="mb-12 break-inside-avoid bg-white p-8 rounded-xl border border-gray-100 shadow-sm print:shadow-none print:border-none print:p-0 print:mb-8">
      <div className="flex items-center gap-3 mb-6 border-b border-gray-100 pb-4 print:border-gray-300">
        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg print:hidden">
          {icon}
        </div>
        <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
      </div>
      <div className="prose prose-blue max-w-none text-gray-700">
        {children}
      </div>
    </section>
  );

  return (
    <div className="max-w-5xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
      {/* Header - Hidden on print */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 print:hidden">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Resource Pack</h1>
          <p className="text-gray-500 mt-1">Generated for: {lesson.topic} ({lesson.grade})</p>
        </div>
        <div className="flex items-center gap-3">
          {onRegenerate && (
            <button 
              onClick={onRegenerate}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Regenerate
            </button>
          )}
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Printer className="w-4 h-4" />
            Print Pack
          </button>
        </div>
      </div>

      {/* Print-only Header */}
      <div className="hidden print:block mb-8 border-b-2 border-gray-900 pb-4">
        <h1 className="text-4xl font-black uppercase tracking-tight">Resource Pack</h1>
        <div className="mt-4 grid grid-cols-2 gap-4 text-sm font-bold uppercase">
          <div>Subject: {lesson.subject}</div>
          <div>Grade: {lesson.grade}</div>
          <div>Topic: {lesson.topic}</div>
          <div>Date: {new Date(lesson.date).toLocaleDateString()}</div>
        </div>
      </div>

      {/* Table of Contents - Hidden on print */}
      <div className="bg-gray-50 rounded-xl p-6 mb-12 print:hidden">
        <h3 className="text-sm font-semibold text-gray-900 uppercase tracking-wider mb-4">Quick Navigation</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {[
            { id: 'teacher-notes', label: 'Teacher Notes' },
            { id: 'student-notes', label: 'Student Notes' },
            { id: 'board-work', label: 'Board Work' },
            { id: 'activities', label: 'Activities' },
            { id: 'worksheets', label: 'Worksheets' },
            { id: 'assessment', label: 'Assessment' },
            { id: 'visual-aids', label: 'Visual Aids' },
            { id: 'materials', label: 'Materials' },
            { id: 'homework', label: 'Homework' },
            { id: 'video', label: 'Video Assistant' },
          ].map(item => (
            <a 
              key={item.id}
              href={`#${item.id}`}
              className="px-3 py-2 text-sm text-gray-600 bg-white border border-gray-200 rounded-lg hover:border-blue-300 hover:text-blue-600 transition-all"
            >
              {item.label}
            </a>
          ))}
        </div>
      </div>

      {/* Content Sections */}
      <Section id="teacher-notes" title="Teacher Teaching Notes" icon={<FileText className="w-6 h-6" />}>
        <Markdown>{resourcePack.teacherNotes}</Markdown>
      </Section>

      <Section id="student-notes" title="Student Notes" icon={<BookOpen className="w-6 h-6" />}>
        <div className="bg-gray-50 p-6 rounded-lg border-l-4 border-blue-500 print:bg-white print:border-gray-300">
          <Markdown>{resourcePack.studentNotes}</Markdown>
        </div>
      </Section>

      <Section id="board-work" title="Board Work / Board Notes" icon={<Layout className="w-6 h-6" />}>
        <div className="bg-slate-800 text-white p-8 rounded-lg font-mono text-sm print:bg-white print:text-black print:border print:border-gray-300">
          <Markdown>{resourcePack.boardWork}</Markdown>
        </div>
      </Section>

      <Section id="activities" title="Classroom Activities" icon={<Users className="w-6 h-6" />}>
        <div className="space-y-6">
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-100 print:bg-white print:border-gray-200">
            <h4 className="font-bold text-blue-900 mb-2">Whole Class Activity</h4>
            <Markdown>{resourcePack.activities.wholeClass}</Markdown>
          </div>
          <div className="p-4 bg-green-50 rounded-lg border border-green-100 print:bg-white print:border-gray-200">
            <h4 className="font-bold text-green-900 mb-2">Pair / Group Activity</h4>
            <Markdown>{resourcePack.activities.pairGroup}</Markdown>
          </div>
          <div className="p-4 bg-purple-50 rounded-lg border border-purple-100 print:bg-white print:border-gray-200">
            <h4 className="font-bold text-purple-900 mb-2">Independent Practice</h4>
            <Markdown>{resourcePack.activities.independent}</Markdown>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-amber-50 rounded-lg border border-amber-100 print:bg-white print:border-gray-200">
              <h4 className="font-bold text-amber-900 mb-2">Extension Activity</h4>
              <Markdown>{resourcePack.activities.extension}</Markdown>
            </div>
            <div className="p-4 bg-rose-50 rounded-lg border border-rose-100 print:bg-white print:border-gray-200">
              <h4 className="font-bold text-rose-900 mb-2">Remediation Activity</h4>
              <Markdown>{resourcePack.activities.remediation}</Markdown>
            </div>
          </div>
        </div>
      </Section>

      <Section id="worksheets" title="Worksheets & Answer Key" icon={<ClipboardList className="w-6 h-6" />}>
        <div className="space-y-8">
          <div className="border-2 border-dashed border-gray-200 p-8 rounded-xl print:border-gray-300">
            <h4 className="text-xl font-bold mb-4">Student Worksheet</h4>
            <Markdown>{resourcePack.worksheets.content}</Markdown>
          </div>
          <div className="bg-gray-100 p-6 rounded-lg print:bg-white print:border print:border-gray-300">
            <h4 className="font-bold text-gray-900 mb-2">Answer Key</h4>
            <Markdown>{resourcePack.worksheets.answerKey}</Markdown>
          </div>
        </div>
      </Section>

      <Section id="assessment" title="Mini Assessment / Exit Ticket" icon={<CheckSquare className="w-6 h-6" />}>
        <div className="space-y-6">
          <div className="p-6 bg-indigo-50 rounded-lg border border-indigo-100 print:bg-white print:border-gray-200">
            <h4 className="font-bold text-indigo-900 mb-2">Exit Ticket</h4>
            <Markdown>{resourcePack.assessment.exitTicket}</Markdown>
          </div>
          <div className="p-6 bg-indigo-50 rounded-lg border border-indigo-100 print:bg-white print:border-gray-200">
            <h4 className="font-bold text-indigo-900 mb-2">Mini Quiz</h4>
            <Markdown>{resourcePack.assessment.miniQuiz}</Markdown>
          </div>
          <div>
            <h4 className="font-bold text-gray-900 mb-2">Oral Questioning Prompts</h4>
            <ul className="list-disc pl-5 space-y-2">
              {resourcePack.assessment.oralPrompts.map((prompt, i) => (
                <li key={i}>{prompt}</li>
              ))}
            </ul>
          </div>
        </div>
      </Section>

      <Section id="visual-aids" title="Visual Teaching Aids" icon={<ImageIcon className="w-6 h-6" />}>
        <div className="space-y-6">
          <div className="p-6 border border-gray-200 rounded-lg">
            <h4 className="font-bold mb-2">Chart / Poster Content</h4>
            <Markdown>{resourcePack.visualAids.chartContent}</Markdown>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <h4 className="font-bold mb-2">Anchor Chart Ideas</h4>
              <Markdown>{resourcePack.visualAids.anchorChartIdeas}</Markdown>
            </div>
            <div className="p-4 bg-gray-50 rounded-lg">
              <h4 className="font-bold mb-2">Display Ideas</h4>
              <Markdown>{resourcePack.visualAids.displayIdeas}</Markdown>
            </div>
          </div>
          {resourcePack.visualAids.diagrams && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <h4 className="font-bold mb-2">Visual Layout Suggestions</h4>
              <Markdown>{resourcePack.visualAids.diagrams}</Markdown>
            </div>
          )}
        </div>
      </Section>

      <Section id="materials" title="Exact Materials List" icon={<Package className="w-6 h-6" />}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {resourcePack.materialsList.map((item, i) => (
            <div key={i} className="flex items-center gap-3 p-3 bg-white border border-gray-100 rounded-lg shadow-sm print:shadow-none print:border-gray-200">
              <div className="w-5 h-5 rounded border border-gray-300 flex-shrink-0" />
              <span className="text-gray-700">{item}</span>
            </div>
          ))}
        </div>
      </Section>

      <Section id="homework" title="Homework / Take-Home Task" icon={<Home className="w-6 h-6" />}>
        <div className="p-6 bg-amber-50 rounded-lg border border-amber-100 print:bg-white print:border-gray-200">
          <Markdown>{resourcePack.homework}</Markdown>
        </div>
      </Section>

      <Section id="video" title="Video Teaching Assistant" icon={<Video className="w-6 h-6" />}>
        <div className="bg-slate-50 p-6 rounded-lg border border-slate-200 print:bg-white print:border-gray-200">
          <div className="flex items-center gap-2 mb-4">
            <span className="px-3 py-1 bg-slate-200 text-slate-700 text-xs font-bold rounded-full uppercase">
              Use during: {resourcePack.videoAssistant.timing}
            </span>
          </div>
          <h4 className="font-bold text-slate-900 mb-2">Suggested Video Topic</h4>
          <p className="text-slate-700 mb-4">{resourcePack.videoAssistant.topic}</p>
          <h4 className="font-bold text-slate-900 mb-2">How to use it</h4>
          <Markdown>{resourcePack.videoAssistant.usage}</Markdown>
        </div>
      </Section>

      <Section id="display-support" title="In-Depth Visuals / Teacher Display Support" icon={<Monitor className="w-6 h-6" />}>
        <Markdown>{resourcePack.teacherDisplaySupport}</Markdown>
      </Section>

      {/* Footer - Print only */}
      <div className="hidden print:block mt-12 pt-8 border-t border-gray-300 text-center text-xs text-gray-500">
        Generated by Belize Teacher Planning System • {new Date().toLocaleDateString()}
      </div>
    </div>
  );
};
