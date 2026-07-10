import React, { useState } from 'react';
import { FileUp, Check, Loader2 } from 'lucide-react';
import { Grade, CurriculumFile } from '../types';
import { GRADES, SUBJECTS } from '../constants';

interface FileManualMatcherProps {
  file: CurriculumFile;
  onMatchConfirmed: (grade: Grade, subject: string) => Promise<void>;
}

export default function FileManualMatcher({ file, onMatchConfirmed }: FileManualMatcherProps) {
  const [selectedGrade, setSelectedGrade] = useState<Grade | ''>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleMatch = async () => {
    if (!selectedGrade || !selectedSubject) return;
    setIsSubmitting(true);
    try {
      await onMatchConfirmed(selectedGrade as Grade, selectedSubject);
    } catch (e) {
      console.error(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="bg-white p-5 rounded-xl border border-amber-200/60 shadow-sm space-y-4">
      <div className="flex items-center gap-2.5">
        <div className="p-2 bg-amber-50 text-amber-600 rounded-lg shrink-0">
          <FileUp size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-xs font-bold text-slate-800 truncate" title={file.name}>{file.name}</h4>
          <p className="text-[10px] text-slate-400 mt-0.5">Size: {(file.size / 1024).toFixed(1)} KB</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-left">
        <div>
          <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Target Class</label>
          <select
            value={selectedGrade}
            onChange={(e) => setSelectedGrade(e.target.value as Grade)}
            className="w-full text-[11px] font-medium border border-slate-200 rounded-lg p-2 bg-slate-50 focus:bg-white"
          >
            <option value="">Select...</option>
            {GRADES.map(g => (
              <option key={g} value={g}>{g}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[9px] font-bold text-slate-500 uppercase tracking-wider mb-1">Subject</label>
          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
            className="w-full text-[11px] font-medium border border-slate-200 rounded-lg p-2 bg-slate-50 focus:bg-white"
          >
            <option value="">Select...</option>
            {SUBJECTS.map(s => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      <button
        onClick={handleMatch}
        disabled={!selectedGrade || !selectedSubject || isSubmitting}
        className="w-full py-2 bg-slate-950 hover:bg-amber-600 text-white rounded-lg text-[10px] font-bold tracking-wider uppercase disabled:opacity-50 disabled:hover:bg-slate-950 transition-all flex items-center justify-center gap-1.5"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="animate-spin" size={12} />
            Onboarding...
          </>
        ) : (
          <>
            <Check size={12} />
            Onboard To Syllabus
          </>
        )}
      </button>
    </div>
  );
}
