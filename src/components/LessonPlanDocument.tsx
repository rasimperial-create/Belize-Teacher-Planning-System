import React from 'react';
import { LessonPlan, AcademicCalendar } from '../types';
import { formatDate } from '../lib/utils';
import ReactMarkdown from 'react-markdown';
import { Calendar, Clock, BookOpen, Target, CheckCircle, Users, Lightbulb, MessageSquare, PenTool, Home, RefreshCw } from 'lucide-react';

interface LessonPlanDocumentProps {
  lesson: LessonPlan;
  calendar?: AcademicCalendar;
  mode?: 'detailed' | 'compact';
  schoolName?: string;
  teacherName?: string;
}

export const LessonPlanDocument: React.FC<LessonPlanDocumentProps> = ({
  lesson,
  calendar,
  mode = 'detailed',
  schoolName = "Belize National Primary School",
  teacherName
}) => {
  const isCompact = mode === 'compact';

  return (
    <div className="lesson-plan-document bg-white text-slate-900 font-sans print:text-black print:bg-white max-w-4xl mx-auto p-4 md:p-8">
      {/* Class Level Selected Header Banner */}
      <div className="bg-slate-900 text-white px-4 py-3 rounded-lg font-black text-xs md:text-sm text-center uppercase tracking-widest mb-6 print:bg-white print:text-black print:border-4 print:border-double print:border-black">
        Class Level Selected: {lesson.grade}
      </div>

      {/* Official University of Belize Header Banner */}
      <div className="border-b-4 border-double border-slate-900 pb-6 mb-8 text-center print:border-black">
        <h1 className="text-xl md:text-2xl font-black uppercase tracking-wider text-slate-900 print:text-black">
          UNIVERSITY OF BELIZE
        </h1>
        <h2 className="text-md md:text-lg font-bold uppercase tracking-widest text-slate-600 mt-1 print:text-slate-800">
          Faculty of Education and Arts — Lesson Plan Format
        </h2>
        <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">
          Practicum & Observation Quality Standard
        </p>
      </div>

      <div className="space-y-12">
        {/* SECTION 1: General Information */}
        <section className="page-break-inside-avoid bg-slate-50 border border-slate-200 rounded-2xl p-6 md:p-8 print:bg-white print:border-slate-300">
          <h3 className="text-lg font-black text-slate-900 uppercase border-b border-slate-300 pb-3 mb-6 flex items-center gap-2 print:text-black print:border-black">
            <span className="text-indigo-600 print:text-black">1.</span> General Information
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-y-6 gap-x-12 text-sm">
            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Subject & Standard</p>
                <p className="font-bold text-slate-850">{lesson.subject} — {lesson.grade}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Topic</p>
                <p className="font-semibold text-slate-850">{lesson.topic}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sub-Topic</p>
                <p className="font-semibold text-slate-805">{lesson.subtopic || "N/A"}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Date</p>
                  <p className="font-medium text-slate-805">{formatDate(lesson.date)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Duration</p>
                  <p className="font-medium text-slate-805">{lesson.duration || "45 Minutes"}</p>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Class Size</p>
                <p className="font-medium text-slate-805">{lesson.classSize || "25-30 Students"}</p>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Previous Knowledge</p>
                <p className="text-slate-705 leading-relaxed italic text-xs">{lesson.priorKnowledge || "None stated."}</p>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Key Vocabulary</p>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {lesson.keyVocabulary && lesson.keyVocabulary.length > 0 ? (
                    lesson.keyVocabulary.map((vocab, index) => (
                      <span key={index} className="px-2 py-0.5 bg-slate-200/60 border border-slate-300 text-slate-705 text-[11px] font-mono rounded">
                        {vocab}
                      </span>
                    ))
                  ) : (
                    <span className="text-slate-400 italic text-xs">Standard academic vocabulary applicable</span>
                  )}
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Teaching Materials & Resources</p>
                <div className="text-xs text-slate-705 mt-1 max-h-24 overflow-y-auto pr-1">
                  <ul className="list-disc list-inside space-y-0.5">
                    {(lesson.materials || []).map((m, idx) => <li key={idx}>{m}</li>)}
                  </ul>
                </div>
              </div>
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">References</p>
                <p className="text-slate-605 text-xs font-serif italic mt-1 font-medium">
                  {lesson.references || "Belize Ministry of Education Primary School Curriculum framework guidelines."}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-200">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Learning Outcomes & Objectives</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div>
                <p className="font-bold text-slate-705 mb-1.5 flex items-center gap-1">
                  <Target size={12} className="text-indigo-600" /> Syllabus Learning Outcomes
                </p>
                <ul className="list-disc list-inside space-y-1 text-slate-605">
                  {(lesson.learningOutcomes || []).map((lo, idx) => <li key={idx}>{lo}</li>)}
                </ul>
              </div>
              <div>
                <p className="font-bold text-slate-705 mb-1.5 flex items-center gap-1">
                  <CheckCircle size={12} className="text-emerald-500" /> Lesson Path Objectives
                </p>
                {lesson.objectives && lesson.objectives.length > 0 && (lesson.objectives[0].toLowerCase().includes("will be able to") || lesson.objectives[0].toLowerCase().includes("activities on")) ? (
                  <div className="space-y-1.5 text-slate-605">
                    <p className="font-medium text-slate-700 italic border-l-2 border-emerald-500 pl-2 py-0.5">{lesson.objectives[0]}</p>
                    <ul className="list-disc list-inside pl-2 space-y-1">
                      {lesson.objectives.slice(1).map((obj, idx) => {
                        const colonIdx = obj.indexOf(':');
                        if (colonIdx !== -1) {
                          const label = obj.substring(0, colonIdx);
                          const content = obj.substring(colonIdx + 1);
                          return (
                            <li key={idx}>
                              <span className="font-bold text-slate-705">{label}:</span>
                              {content}
                            </li>
                          );
                        }
                        return <li key={idx}>{obj}</li>;
                      })}
                    </ul>
                  </div>
                ) : (
                  <ul className="list-disc list-inside space-y-1 text-slate-605">
                    {(lesson.objectives || []).map((obj, idx) => <li key={idx}>{obj}</li>)}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 2: Introduction / Set Induction */}
        <section className="border border-slate-202 rounded-2xl overflow-hidden shadow-sm page-break-inside-avoid print:border-slate-300 print:shadow-none">
          <div className="bg-slate-950 text-white px-6 py-4 flex justify-between items-center print:bg-transparent print:border-b print:border-black print:text-black">
            <h3 className="text-md font-bold uppercase tracking-wide">
              2. Introduction / Set Induction
            </h3>
            <span className="text-[10px] font-bold opacity-75 uppercase">Est. Time: 5-10 Mins</span>
          </div>
          <div className="p-6 md:p-8 prose prose-slate prose-sm max-w-none print:prose-black">
            <ReactMarkdown>{lesson.introduction}</ReactMarkdown>
          </div>
        </section>

        {/* SECTION 3: Lesson Development */}
        <section className="border border-slate-202 rounded-2xl overflow-hidden shadow-sm print:border-slate-350 print:shadow-none">
          <div className="bg-slate-950 text-white px-6 py-4 flex justify-between items-center print:bg-transparent print:border-b print:border-black print:text-black">
            <h3 className="text-md font-bold uppercase tracking-wide">
              3. Lesson Development
            </h3>
            <span className="text-[10px] font-bold opacity-75 uppercase">Est. Time: 15-20 Mins</span>
          </div>
          <div className="p-6 md:p-8 prose prose-slate prose-sm max-w-none print:prose-black">
            <ReactMarkdown>{lesson.development}</ReactMarkdown>
          </div>
        </section>

        {/* SECTION 4: Guided Practice */}
        <section className="border border-slate-202 rounded-2xl overflow-hidden shadow-sm page-break-inside-avoid print:border-slate-300 print:shadow-none">
          <div className="bg-slate-950 text-white px-6 py-4 print:bg-transparent print:border-b print:border-black print:text-black">
            <h3 className="text-md font-bold uppercase tracking-wide">
              4. Guided Practice
            </h3>
          </div>
          <div className="p-6 md:p-8 prose prose-slate prose-sm max-w-none print:prose-black">
            <ReactMarkdown>{lesson.guidedPractice}</ReactMarkdown>
          </div>
        </section>

        {/* SECTION 5: Independent Practice */}
        <section className="border border-slate-202 rounded-2xl overflow-hidden shadow-sm page-break-inside-avoid print:border-slate-300 print:shadow-none">
          <div className="bg-slate-950 text-white px-6 py-4 print:bg-transparent print:border-b print:border-black print:text-black">
            <h3 className="text-md font-bold uppercase tracking-wide">
              5. Independent Practice
            </h3>
          </div>
          <div className="p-6 md:p-8 prose prose-slate prose-sm max-w-none print:prose-black">
            <ReactMarkdown>{lesson.independentPractice}</ReactMarkdown>
          </div>
        </section>

        {/* SECTION 6: Assessment for Learning */}
        <section className="border-2 border-indigo-600 rounded-2xl overflow-hidden shadow-sm page-break-inside-avoid print:border-slate-400 print:shadow-none">
          <div className="bg-indigo-600 text-white px-6 py-4 flex justify-between items-center print:bg-transparent print:border-b print:border-black print:text-black">
            <h3 className="text-md font-bold uppercase tracking-wide flex items-center gap-2">
              <MessageSquare size={16} /> 6. Assessment for Learning
            </h3>
            <span className="text-[10px] font-bold uppercase bg-indigo-700 px-2 py-0.5 rounded print:hidden">Formative Alignment</span>
          </div>
          <div className="p-6 md:p-8 prose prose-slate prose-sm max-w-none print:prose-black">
            <ReactMarkdown>{lesson.assessment}</ReactMarkdown>
          </div>
        </section>

        {/* SECTION 7: Closure / Conclusion */}
        <section className="border border-slate-202 rounded-2xl overflow-hidden shadow-sm page-break-inside-avoid print:border-slate-300 print:shadow-none">
          <div className="bg-slate-950 text-white px-6 py-4 print:bg-transparent print:border-b print:border-black print:text-black">
            <h3 className="text-md font-bold uppercase tracking-wide">
              7. Closure / Conclusion
            </h3>
          </div>
          <div className="p-6 md:p-8 prose prose-slate prose-sm max-w-none print:prose-black">
            <ReactMarkdown>{lesson.closure}</ReactMarkdown>
          </div>
        </section>

        {/* SECTION 8: Differentiation */}
        <section className="bg-amber-50/40 border border-amber-200 rounded-2xl p-6 md:p-8 page-break-inside-avoid print:bg-transparent print:border-slate-300">
          <h3 className="text-md font-bold text-amber-900 border-b border-amber-250 pb-3 mb-4 flex items-center gap-2 uppercase print:text-black print:border-black">
            <Lightbulb size={18} className="text-amber-600 print:hidden" /> 8. Differentiation
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs leading-relaxed text-slate-700">
            <div>
              <p className="font-bold text-amber-805 uppercase tracking-wide mb-2">Accommodations / Struggling Learners</p>
              <div className="prose prose-xs">
                <ReactMarkdown>{lesson.accommodations || "Ensure vocabulary charts and visual support guides are placed within direct sight. Facilitate close strategic group peer-pairing."}</ReactMarkdown>
              </div>
            </div>
            <div>
              <p className="font-bold text-indigo-805 uppercase tracking-wide mb-2 print:text-black">Enrichment / Advanced Learners</p>
              <div className="prose prose-xs">
                <ReactMarkdown>{lesson.differentiation || "Encourage extended analytical/problem-solving tasks, or student-led modeling opportunities during general review."}</ReactMarkdown>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 9: Classroom Management Strategies */}
        <section className="border border-slate-202 rounded-2xl overflow-hidden shadow-sm page-break-inside-avoid print:border-slate-300 print:shadow-none">
          <div className="bg-slate-950 text-white px-6 py-4 print:bg-transparent print:border-b print:border-black print:text-black">
            <h3 className="text-md font-bold uppercase tracking-wide">
              9. Classroom Management Strategies
            </h3>
          </div>
          <div className="p-6 md:p-8 prose prose-slate prose-sm max-w-none print:prose-black">
            <ReactMarkdown>{lesson.classroomManagement || "• **Behavior Expectations:** Establish rules clearly with peer rewards.\n• **Transition Strategy:** Quick visual countdowns.\n• **Engagement Techniques:** Dynamic active-participation strategies."}</ReactMarkdown>
          </div>
        </section>

        {/* SECTION 10: Reflection (Teacher Use) */}
        <section className="border border-slate-202 rounded-2xl p-6 md:p-8 page-break-inside-avoid print:border-slate-300">
          <h3 className="text-md font-black text-slate-900 border-b border-slate-200 pb-3 mb-6 uppercase flex items-center gap-2 print:text-black print:border-black">
            <PenTool size={18} className="text-slate-500 print:hidden" /> 10. Reflection (Teacher Use)
          </h3>
          {lesson.reflection ? (
            <div className="text-sm prose prose-slate max-w-none print:prose-black">
              <ReactMarkdown>{lesson.reflection}</ReactMarkdown>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="border border-dashed border-slate-200 rounded-xl p-4 bg-slate-50/50 h-32 flex flex-col justify-between print:border-slate-400">
                <p className="text-[10px] font-bold text-slate-400 uppercase">What went well?</p>
                <div className="border-b border-slate-200 w-full mb-1"></div>
              </div>
              <div className="border border-dashed border-slate-200 rounded-xl p-4 bg-slate-50/50 h-32 flex flex-col justify-between print:border-slate-400">
                <p className="text-[10px] font-bold text-slate-400 uppercase">What challenges occurred?</p>
                <div className="border-b border-slate-200 w-full mb-1"></div>
              </div>
              <div className="border border-dashed border-slate-200 rounded-xl p-4 bg-slate-50/50 h-32 flex flex-col justify-between print:border-slate-400">
                <p className="text-[10px] font-bold text-slate-400 uppercase">What improvements are needed?</p>
                <div className="border-b border-slate-200 w-full mb-1"></div>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Document Footer */}
      <footer className="mt-16 pt-6 border-t-2 border-slate-900 flex justify-between items-center text-[10px] text-slate-400 uppercase font-bold print:border-black">
        <p>University of Belize Observation Standard</p>
        <p>Practicum Official Document</p>
      </footer>
    </div>
  );
};
