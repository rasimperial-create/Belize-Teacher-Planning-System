import React, { useState } from 'react';
import { CurriculumEntry, Grade, Cycle, CurriculumGuide } from '../types';
import { Check, X, Edit2, Trash2, Plus, Save, AlertCircle, AlertTriangle } from 'lucide-react';
import { cn } from '../lib/utils';
import { GRADES, CYCLES, SUBJECTS } from '../constants';

interface CurriculumReviewProps {
  entries: CurriculumEntry[];
  onSave: (finalEntries: CurriculumEntry[]) => void;
  onCancel: () => void;
  fileName: string;
  detectedGrade: Grade;
  detectedSubject: string;
  duplicateGuide?: CurriculumGuide | null;
  isSaving?: boolean;
}

export default function CurriculumReview({ 
  entries: initialEntries, 
  onSave, 
  onCancel, 
  fileName,
  detectedGrade,
  detectedSubject,
  duplicateGuide,
  isSaving = false
}: CurriculumReviewProps) {
  const [entries, setEntries] = useState<CurriculumEntry[]>(initialEntries);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<CurriculumEntry | null>(null);

  const handleEdit = (entry: CurriculumEntry) => {
    setEditingId(entry.id);
    setEditForm({ ...entry });
  };

  const handleSaveEdit = () => {
    if (editForm) {
      setEntries(entries.map(e => e.id === editForm.id ? editForm : e));
      setEditingId(null);
      setEditForm(null);
    }
  };

  const handleDelete = (id: string) => {
    setEntries(entries.filter(e => e.id !== id));
  };

  const handleAddEntry = () => {
    const newEntry: CurriculumEntry = {
      id: crypto.randomUUID(),
      grade: detectedGrade,
      subject: detectedSubject,
      cycle: 'Cycle 1',
      strand: '',
      topic: '',
      subtopic: '',
      learningOutcomes: [''],
    };
    setEntries([newEntry, ...entries]);
    handleEdit(newEntry);
  };

  return (
    <div className="flex flex-col h-full bg-white rounded-2xl shadow-xl overflow-hidden">
      <div className="p-6 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold text-slate-900">Review Parsed Curriculum</h3>
          <p className="text-sm text-slate-500">Source: <span className="font-medium text-slate-700">{fileName}</span></p>
        </div>
        <div className="flex gap-3">
          <button 
            onClick={onCancel}
            className="px-4 py-2 text-slate-600 font-medium hover:text-slate-900 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={() => onSave(entries)}
            disabled={isSaving}
            className={cn(
              "flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-lg font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all",
              isSaving && "opacity-50 cursor-not-allowed"
            )}
          >
            {isSaving ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save size={18} />
                Save to Library
              </>
            )}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3">
          <AlertCircle className="text-amber-600 shrink-0 mt-0.5" size={18} />
          <div className="text-sm text-amber-800">
            <p className="font-bold">Please review the extracted data.</p>
            <p>AI parsing can sometimes be imperfect. Ensure all topics, subtopics, and learning outcomes are correctly categorized before saving.</p>
          </div>
        </div>

        {duplicateGuide && (
          <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-start gap-3">
            <AlertTriangle className="text-red-600 shrink-0 mt-0.5" size={18} />
            <div className="text-sm text-red-800">
              <p className="font-bold">Duplicate Curriculum Detected</p>
              <p>A curriculum guide already exists for <span className="font-bold">{duplicateGuide.grade} {duplicateGuide.subject}</span>. Saving this will add duplicate entries to your library.</p>
              <p className="mt-1">Consider deleting the existing guide first if you want to replace it.</p>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center">
          <div className="text-sm text-slate-500">
            Showing <span className="font-bold text-slate-900">{entries.length}</span> extracted entries
          </div>
          <button 
            onClick={handleAddEntry}
            className="flex items-center gap-2 text-sm font-bold text-indigo-600 hover:text-indigo-700"
          >
            <Plus size={16} />
            Add Missing Entry
          </button>
        </div>

        <div className="space-y-3">
          {entries.map((entry) => (
            <div 
              key={entry.id} 
              className={cn(
                "group border rounded-xl p-4 transition-all",
                editingId === entry.id ? "border-indigo-500 bg-indigo-50/30 ring-1 ring-indigo-500" : "border-slate-200 hover:border-slate-300 bg-white"
              )}
            >
              {editingId === entry.id ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Strand</label>
                      <input 
                        value={editForm?.strand}
                        onChange={(e) => setEditForm({ ...editForm!, strand: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Cycle</label>
                      <select 
                        value={editForm?.cycle}
                        onChange={(e) => setEditForm({ ...editForm!, cycle: e.target.value as Cycle })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      >
                        {CYCLES.map(c => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Topic</label>
                      <input 
                        value={editForm?.topic}
                        onChange={(e) => setEditForm({ ...editForm!, topic: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Subtopic</label>
                      <input 
                        value={editForm?.subtopic}
                        onChange={(e) => setEditForm({ ...editForm!, subtopic: e.target.value })}
                        className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Learning Outcomes</label>
                    <textarea 
                      value={editForm?.learningOutcomes.join('\n')}
                      onChange={(e) => setEditForm({ ...editForm!, learningOutcomes: e.target.value.split('\n').filter(o => o.trim()) })}
                      rows={4}
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none font-mono"
                    />
                    <p className="text-[10px] text-slate-400 italic">One outcome per line</p>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button 
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
                    >
                      Cancel
                    </button>
                    <button 
                      onClick={handleSaveEdit}
                      className="px-4 py-1.5 bg-indigo-600 text-white rounded-lg text-sm font-bold hover:bg-indigo-700"
                    >
                      Apply Changes
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 rounded text-[10px] font-bold uppercase">{entry.strand}</span>
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-bold uppercase">{entry.cycle}</span>
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">{entry.topic}</h4>
                      <p className="text-xs text-slate-500">{entry.subtopic}</p>
                    </div>
                    <ul className="space-y-1 list-disc list-inside">
                      {entry.learningOutcomes.map((outcome, i) => (
                        <li key={i} className="text-xs text-slate-600 pl-1">{outcome}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={() => handleEdit(entry)}
                      className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={() => handleDelete(entry.id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
