import React, { useState } from 'react';
import { Package, Sparkles, Loader2, Printer, Download, ChevronRight, FileText, User, Users, Pencil, CheckCircle2, Video, ListChecks, Image as ImageIcon } from 'lucide-react';
import { ResourcePack, LessonPlan, ResourceStatus } from '../types';
import { geminiService } from '../services/geminiService';
import { resourceService } from '../services/resourceService';
import { cn } from '../lib/utils';
import { ResourcePackView } from './ResourcePackView';
import ReactMarkdown from 'react-markdown';

interface ResourcePackGeneratorProps {
  lessonPlans: LessonPlan[];
  setLessonPlans: (plans: LessonPlan[]) => void;
  resourcePacks: ResourcePack[];
  setResourcePacks: (packs: ResourcePack[]) => void;
}

export default function ResourcePackGenerator({ lessonPlans, setLessonPlans, resourcePacks, setResourcePacks }: ResourcePackGeneratorProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isGeneratingIndividual, setIsGeneratingIndividual] = useState(false);
  const [individualResource, setIndividualResource] = useState<{ type: string, content: string } | null>(null);
  const [activePack, setActivePack] = useState<ResourcePack | null>(null);
  const [selectedLesson, setSelectedLesson] = useState<LessonPlan | null>(null);

  const generatePack = async (lesson: LessonPlan) => {
    setIsGenerating(true);
    try {
      const pack = await resourceService.generateAndSaveResourcePack(lesson);
      setResourcePacks([...resourcePacks, pack]);
      setActivePack(pack);
      
      // Update lesson status
      const updatedPlans = lessonPlans.map(lp => 
        lp.id === lesson.id ? { ...lp, resourceStatus: 'Generated' as ResourceStatus } : lp
      );
      setLessonPlans(updatedPlans);
    } catch (error) {
      console.error(error);
    } finally {
      setIsGenerating(false);
    }
  };

  const generateIndividual = async (lesson: LessonPlan, type: string) => {
    setIsGeneratingIndividual(true);
    setIndividualResource(null);
    try {
      const content = await geminiService.generateIndividualResource(lesson, type);
      setIndividualResource({ type, content });
    } catch (error) {
      console.error(error);
    } finally {
      setIsGeneratingIndividual(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Resource Pack Generator</h2>
          <p className="text-slate-500">Generate everything you need to actually teach the lesson.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Lesson List */}
        <div className="space-y-4">
          <h3 className="font-bold text-slate-900 flex items-center gap-2 px-2">
            <Package size={18} className="text-indigo-600" />
            Lesson Resource Packs
          </h3>
          <div className="space-y-3 max-h-[calc(100vh-300px)] overflow-y-auto pr-2">
            {lessonPlans.map((lesson) => {
              const existingPack = resourcePacks.find(p => p.lessonId === lesson.id);
              return (
                <div 
                  key={lesson.id}
                  onClick={() => {
                    setSelectedLesson(lesson);
                    if (existingPack) setActivePack(existingPack);
                    else setActivePack(null);
                    setIndividualResource(null);
                  }}
                  className={cn(
                    "p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between",
                    selectedLesson?.id === lesson.id
                      ? "border-indigo-600 bg-indigo-50 shadow-sm"
                      : "border-slate-200 bg-white hover:border-indigo-300"
                  )}
                >
                  <div className="flex-1">
                    <p className="text-[9px] font-bold text-slate-400 uppercase">{lesson.grade} • {lesson.subject}</p>
                    <h4 className="text-xs font-bold text-slate-900">{lesson.topic}</h4>
                  </div>
                  {existingPack ? (
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[9px] font-bold uppercase">READY</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[9px] font-bold uppercase">MISSING</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Resource View */}
        <div className="lg:col-span-2">
          {selectedLesson ? (
            <div className="space-y-6">
              {/* Generation Controls */}
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <div>
                    <h3 className="font-bold text-slate-900">{selectedLesson.topic}</h3>
                    <p className="text-sm text-slate-500">Select what you want to generate for this lesson.</p>
                  </div>
                  {!activePack && (
                    <button 
                      onClick={() => generatePack(selectedLesson)}
                      disabled={isGenerating}
                      className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      {isGenerating ? <Loader2 size={18} className="animate-spin" /> : <Sparkles size={18} />}
                      Generate Full Pack
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                  {[
                    { id: 'Worksheet', icon: FileText, label: 'Worksheet' },
                    { id: 'Assessment', icon: ListChecks, label: 'Assessment' },
                    { id: 'Activities', icon: Users, label: 'Activities' },
                    { id: 'Board Work', icon: Pencil, label: 'Board Work' },
                    { id: 'PowerPoints', icon: ImageIcon, label: 'PowerPoints' },
                  ].map(item => (
                    <button 
                      key={item.id}
                      onClick={() => generateIndividual(selectedLesson, item.id)}
                      disabled={isGeneratingIndividual}
                      className="p-3 bg-slate-50 hover:bg-indigo-50 rounded-xl border border-slate-100 hover:border-indigo-200 transition-all text-center group disabled:opacity-50"
                    >
                      <item.icon size={20} className="mx-auto mb-2 text-slate-400 group-hover:text-indigo-600" />
                      <p className="text-[10px] font-bold text-slate-600 group-hover:text-indigo-700 uppercase">{item.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Individual Resource Display */}
              {individualResource && (
                <div className="bg-white rounded-2xl border border-indigo-200 shadow-sm overflow-hidden">
                  <div className="p-4 bg-indigo-50 border-b border-indigo-100 flex items-center justify-between">
                    <h4 className="font-bold text-indigo-900 flex items-center gap-2">
                      <Sparkles size={16} />
                      Generated {individualResource.type}
                    </h4>
                    <div className="flex gap-2">
                      <button className="p-1.5 text-indigo-600 hover:bg-white rounded-lg transition-all">
                        <Printer size={16} />
                      </button>
                      <button className="p-1.5 text-indigo-600 hover:bg-white rounded-lg transition-all">
                        <Download size={16} />
                      </button>
                    </div>
                  </div>
                  <div className="p-6 prose prose-sm max-w-none">
                    <ReactMarkdown>{individualResource.content}</ReactMarkdown>
                  </div>
                </div>
              )}

              {/* Full Pack Display */}
              {activePack && (
                <ResourcePackView 
                  resourcePack={activePack} 
                  lesson={selectedLesson}
                  onRegenerate={() => generatePack(selectedLesson)}
                />
              )}

              {isGeneratingIndividual && (
                <div className="p-12 bg-white rounded-2xl border border-slate-200 border-dashed flex flex-col items-center justify-center text-center">
                  <Loader2 size={32} className="text-indigo-600 animate-spin mb-4" />
                  <p className="text-slate-500 font-medium">Generating your custom resource...</p>
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-12 bg-white rounded-2xl border border-slate-200 border-dashed">
              <Package size={48} className="text-slate-200 mb-4" />
              <h3 className="text-lg font-bold text-slate-900">No Lesson Selected</h3>
              <p className="text-slate-500 text-sm max-w-xs">
                Select a lesson from the list to generate or view its resource pack.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
