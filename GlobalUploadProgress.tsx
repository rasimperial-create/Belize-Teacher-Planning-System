import React from 'react';
import { useUpload } from '../context/UploadContext';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, CheckCircle2, X, FolderUp } from 'lucide-react';
import { cn } from '../lib/utils';

export default function GlobalUploadProgress() {
  const { uploadState, clearResults } = useUpload();
  const { isUploading, isProcessing, progress, processingProgress, results } = uploadState;

  if (!isUploading && !isProcessing && !results) return null;

  const processingPercent = processingProgress.total > 0 
    ? Math.round((processingProgress.processed / processingProgress.total) * 100) 
    : 0;

  return (
    <div className="fixed bottom-6 right-6 z-[100] w-80">
      <AnimatePresence mode="wait">
        {isUploading ? (
          <motion.div
            key="uploading"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 flex items-center justify-center text-indigo-600">
                  <Loader2 className="animate-spin" size={16} />
                </div>
                <span className="text-sm font-bold text-slate-700">Uploading Folders...</span>
              </div>
              <span className="text-sm font-black text-indigo-600">{progress}%</span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-indigo-600"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <p className="text-[10px] text-slate-400 italic">
              Phase 1: Fast Uploading files to storage...
            </p>
          </motion.div>
        ) : isProcessing ? (
          <motion.div
            key="processing"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-50 flex items-center justify-center text-amber-600">
                  <Loader2 className="animate-spin" size={16} />
                </div>
                <span className="text-sm font-bold text-slate-700">Processing Curriculum...</span>
              </div>
              <span className="text-sm font-black text-amber-600">{processingPercent}%</span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-amber-500"
                initial={{ width: 0 }}
                animate={{ width: `${processingPercent}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <div className="flex justify-between items-center">
              <p className="text-[10px] text-slate-400 italic">
                Phase 2: AI analyzing curriculum content...
              </p>
              <span className="text-[10px] font-bold text-slate-500">
                {processingProgress.processed}/{processingProgress.total}
              </span>
            </div>
          </motion.div>
        ) : results ? (
          <motion.div
            key="results"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="bg-white rounded-2xl shadow-2xl border border-slate-100 p-4 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 size={16} />
                </div>
                <span className="text-sm font-bold text-slate-700">Upload Complete</span>
              </div>
              <button 
                onClick={clearResults}
                className="p-1 hover:bg-slate-100 rounded-full transition-colors"
              >
                <X size={14} className="text-slate-400" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-slate-50 p-2 rounded-lg text-center">
                <p className="text-[8px] font-bold text-slate-400 uppercase">Total</p>
                <p className="text-sm font-bold text-slate-900">{results.total}</p>
              </div>
              <div className="bg-emerald-50 p-2 rounded-lg text-center">
                <p className="text-[8px] font-bold text-emerald-600 uppercase">Uploaded</p>
                <p className="text-sm font-bold text-emerald-700">{results.uploaded}</p>
              </div>
            </div>
            <button 
              onClick={clearResults}
              className="w-full py-2 bg-slate-900 text-white rounded-xl text-[10px] font-bold hover:bg-slate-800 transition-all"
            >
              Dismiss
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
