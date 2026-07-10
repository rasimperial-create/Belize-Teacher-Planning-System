import React from 'react';
import { Printer, Download, FileText, Calendar, Map, ListTodo, GraduationCap, Package, BarChart3, HelpCircle } from 'lucide-react';
import { CurriculumEntry, AcademicCalendar, PacingMap, UnitPlan, WeeklyPlan, LessonPlan, ResourcePack } from '../types';

interface PrintCenterProps {
  curriculum: CurriculumEntry[];
  calendar: AcademicCalendar;
  pacingMaps: PacingMap[];
  unitPlans: UnitPlan[];
  weeklyPlans: WeeklyPlan[];
  lessonPlans: LessonPlan[];
  resourcePacks: ResourcePack[];
}

export default function PrintCenter({ curriculum, calendar, pacingMaps, unitPlans, weeklyPlans, lessonPlans, resourcePacks }: PrintCenterProps) {
  const printItems = [
    { id: 'calendar', label: 'Academic Calendar', icon: Calendar, count: 1 },
    { id: 'pacing', label: 'Cycle Pacing Maps', icon: Map, count: pacingMaps.length },
    { id: 'units', label: 'Unit Plans', icon: FileText, count: unitPlans.length },
    { id: 'weekly', label: 'Weekly Schedules', icon: ListTodo, count: weeklyPlans.length },
    { id: 'lessons', label: 'Lesson Plans', icon: GraduationCap, count: lessonPlans.length },
    { id: 'resources', label: 'Resource Packs', icon: Package, count: resourcePacks.length },
    { id: 'analytics', label: 'Coverage Reports', icon: BarChart3, count: 1 },
    { id: 'assessments', label: 'Quizzes & Tests', icon: HelpCircle, count: 0 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Print & Export Center</h2>
          <p className="text-slate-500">Generate high-quality, classroom-ready PDF and print layouts.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {printItems.map((item) => (
          <div key={item.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:border-indigo-300 transition-all group">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                <item.icon size={24} />
              </div>
              <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded">{item.count} Items</span>
            </div>
            <h3 className="font-bold text-slate-900 mb-1">{item.label}</h3>
            <p className="text-xs text-slate-500 mb-6">Print-ready PDF layouts for classroom use.</p>
            <div className="flex gap-2">
              <button 
                onClick={() => window.print()}
                className="flex-1 flex items-center justify-center gap-2 py-2 bg-indigo-600 text-white rounded-lg text-xs font-bold hover:bg-indigo-700 transition-all"
              >
                <Printer size={14} /> Print
              </button>
              <button 
                onClick={() => window.print()}
                className="p-2 bg-slate-50 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all border border-slate-100"
              >
                <Download size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-indigo-600 rounded-2xl p-8 text-white flex flex-col md:flex-row items-center justify-between gap-8 shadow-lg shadow-indigo-200">
        <div className="max-w-md">
          <h3 className="text-2xl font-bold mb-2">Bulk Export Pack</h3>
          <p className="text-indigo-100 text-sm">
            Export all materials for the current cycle in one go. Includes pacing maps, unit plans, and all lesson resources.
          </p>
        </div>
        <button className="px-8 py-3 bg-white text-indigo-600 rounded-xl font-bold hover:bg-indigo-50 shadow-sm transition-all flex items-center gap-2">
          <Download size={20} />
          Export Cycle 3 Pack
        </button>
      </div>
    </div>
  );
}
