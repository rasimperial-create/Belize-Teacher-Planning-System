import React, { useState } from 'react';
import { BarChart3, CheckCircle2, AlertCircle, Clock, BookOpen, Map, GraduationCap, ChevronRight } from 'lucide-react';
import { CurriculumEntry, PacingMap, LessonPlan } from '../types';
import { cn } from '../lib/utils';
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from 'recharts';

interface ProgressTrackerProps {
  curriculum: CurriculumEntry[];
  pacingMaps: PacingMap[];
  lessonPlans: LessonPlan[];
}

export default function ProgressTracker({ curriculum, pacingMaps, lessonPlans }: ProgressTrackerProps) {
  // Calculate stats
  const totalOutcomes = curriculum.reduce((acc, curr) => acc + curr.learningOutcomes.length, 0);
  const completedLessons = lessonPlans.filter(l => l.isCompleted).length;
  const totalLessons = lessonPlans.length;
  
  const strands = Array.from(new Set(curriculum.map(c => c.strand)));
  const strandProgress = strands.map(strand => {
    const strandOutcomes = curriculum.filter(c => c.strand === strand).reduce((acc, curr) => acc + curr.learningOutcomes.length, 0);
    const strandCompleted = lessonPlans.filter(l => l.isCompleted && curriculum.find(c => c.topic === l.topic)?.strand === strand).length;
    return {
      name: strand,
      completed: strandCompleted,
      total: strandOutcomes,
      percent: strandOutcomes > 0 ? Math.round((strandCompleted / strandOutcomes) * 100) : 0
    };
  });

  const data = [
    { name: 'Completed', value: completedLessons },
    { name: 'Remaining', value: Math.max(0, totalOutcomes - completedLessons) },
  ];

  const COLORS = ['#4f46e5', '#f1f5f9'];

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Curriculum Coverage Analytics</h2>
          <p className="text-slate-500">Track your teaching progress and curriculum alignment.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Overview Stats */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase mb-1">Total Outcomes</p>
              <h3 className="text-2xl font-bold text-slate-900">{totalOutcomes}</h3>
              <p className="text-xs text-slate-500 mt-2">Across all subjects</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase mb-1">Lessons Taught</p>
              <h3 className="text-2xl font-bold text-slate-900">{completedLessons}</h3>
              <p className="text-xs text-slate-500 mt-2">{Math.round((completedLessons / totalLessons) * 100 || 0)}% completion rate</p>
            </div>
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
              <p className="text-xs font-bold text-slate-400 uppercase mb-1">Cycle Progress</p>
              <h3 className="text-2xl font-bold text-slate-900">Cycle 3</h3>
              <p className="text-xs text-slate-500 mt-2">Week 24 of 36</p>
            </div>
          </div>

          <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
            <h3 className="font-bold text-slate-900 mb-8">Strand Coverage Breakdown</h3>
            <div className="space-y-6">
              {strandProgress.map((strand, i) => (
                <div key={i}>
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-bold text-slate-700">{strand.name}</span>
                    <span className="text-xs font-bold text-slate-500">{strand.completed} / {strand.total} Outcomes</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex-1 h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-indigo-600 rounded-full transition-all duration-1000" 
                        style={{ width: `${strand.percent}%` }}
                      ></div>
                    </div>
                    <span className="text-sm font-bold text-indigo-600 w-10">{strand.percent}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Charts & Alerts */}
        <div className="space-y-6">
          <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col items-center">
            <h3 className="font-bold text-slate-900 mb-6 w-full">Overall Completion</h3>
            <div className="w-full h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {data.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="text-center -mt-32 mb-20">
              <p className="text-3xl font-bold text-slate-900">{Math.round((completedLessons / totalOutcomes) * 100 || 0)}%</p>
              <p className="text-xs text-slate-400 font-bold uppercase">Total Coverage</p>
            </div>
          </div>

          <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100">
            <h3 className="font-bold text-amber-900 mb-4 flex items-center gap-2">
              <AlertCircle size={18} />
              Pacing Alerts
            </h3>
            <div className="space-y-4">
              <div className="flex gap-3">
                <div className="w-1 h-10 bg-amber-400 rounded-full"></div>
                <div>
                  <p className="text-sm font-bold text-amber-900">Geometry Behind Schedule</p>
                  <p className="text-xs text-amber-700">3 outcomes pending from Cycle 2.</p>
                </div>
              </div>
              <div className="flex gap-3">
                <div className="w-1 h-10 bg-amber-400 rounded-full"></div>
                <div>
                  <p className="text-sm font-bold text-amber-900">Assessment Overdue</p>
                  <p className="text-xs text-amber-700">Standard 3 Math Quiz not recorded.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
