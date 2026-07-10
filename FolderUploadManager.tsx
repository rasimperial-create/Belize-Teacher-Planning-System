import React, { useState, useRef } from 'react';
import { FolderUp, Loader2, CheckCircle2, AlertCircle, FileText, Folder, ChevronRight, ChevronDown, Search, Info } from 'lucide-react';
import { useUpload } from '../context/UploadContext';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface FolderUploadManagerProps {
  onUploadComplete: () => void;
}

export default function FolderUploadManager({ onUploadComplete }: FolderUploadManagerProps) {
  const { uploadState, startUpload } = useUpload();
  const { isUploading, isProcessing, progress, processingProgress, results: uploadResults } = uploadState;
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFolderSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    try {
      await startUpload(files);
      onUploadComplete();
    } catch (error) {
      console.error("Upload failed:", error);
      alert("Folder upload failed. Please try again.");
    }
  };

  const toggleFolder = (folderId: string) => {
    const newExpanded = new Set(expandedFolders);
    if (newExpanded.has(folderId)) {
      newExpanded.delete(folderId);
    } else {
      newExpanded.add(folderId);
    }
    setExpandedFolders(newExpanded);
  };

  const processingPercent = processingProgress.total > 0 
    ? Math.round((processingProgress.processed / processingProgress.total) * 100) 
    : 0;

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-indigo-600">
              <FolderUp size={24} />
            </div>
            <div>
              <h3 className="text-lg font-bold text-slate-900">Curriculum Folder Upload</h3>
              <p className="text-sm text-slate-500">Fast parallel upload with background AI processing.</p>
            </div>
          </div>
          
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFolderSelect}
            className="hidden"
            // @ts-ignore
            webkitdirectory=""
            directory=""
            multiple
          />
          
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading || isProcessing}
            className={cn(
              "px-6 py-3 bg-indigo-600 text-white rounded-2xl font-bold flex items-center gap-2 hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100",
              (isUploading || isProcessing) && "opacity-50 cursor-not-allowed"
            )}
          >
            {isUploading || isProcessing ? <Loader2 className="animate-spin" size={20} /> : <FolderUp size={20} />}
            Upload Folders
          </button>
        </div>

        {isUploading && (
          <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className="flex justify-between items-end">
              <span className="text-sm font-bold text-slate-700">Phase 1: Uploading Files...</span>
              <span className="text-2xl font-black text-indigo-600">{progress}%</span>
            </div>
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-indigo-600"
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
          </div>
        )}

        {isProcessing && (
          <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500 mt-4">
            <div className="flex justify-between items-end">
              <div className="flex items-center gap-2">
                <Loader2 className="animate-spin text-amber-500" size={16} />
                <span className="text-sm font-bold text-slate-700">Phase 2: AI Processing...</span>
              </div>
              <span className="text-2xl font-black text-amber-600">{processingPercent}%</span>
            </div>
            <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-amber-500"
                initial={{ width: 0 }}
                animate={{ width: `${processingPercent}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <p className="text-xs text-slate-400 italic">
              AI is analyzing curriculum content in the background. You can continue using the app.
            </p>
          </div>
        )}

        {uploadResults && (
          <div className="space-y-6 animate-in fade-in duration-700">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Total Files</p>
                <p className="text-2xl font-black text-slate-900">{uploadResults.total}</p>
              </div>
              <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100">
                <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-wider mb-1">Uploaded</p>
                <p className="text-2xl font-black text-emerald-700">{uploadResults.uploaded}</p>
              </div>
              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100">
                <p className="text-[10px] font-bold text-amber-600 uppercase tracking-wider mb-1">Skipped</p>
                <p className="text-2xl font-black text-amber-700">{uploadResults.skipped}</p>
              </div>
              <div className="p-4 bg-rose-50 rounded-2xl border border-rose-100">
                <p className="text-[10px] font-bold text-rose-600 uppercase tracking-wider mb-1">Failed</p>
                <p className="text-2xl font-black text-rose-700">{uploadResults.failed}</p>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-bold text-slate-900 flex items-center gap-2">
                <Folder size={18} className="text-indigo-600" />
                Folder Structure
              </h4>
              <div className="border border-slate-100 rounded-2xl overflow-hidden">
                {uploadResults.folders.map((folder) => (
                  <div key={folder.id} className="border-b border-slate-50 last:border-0">
                    <button
                      onClick={() => toggleFolder(folder.id)}
                      className="w-full flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors text-left"
                    >
                      {expandedFolders.has(folder.id) ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                      <Folder size={18} className="text-amber-500" />
                      <span className="font-semibold text-slate-700">{folder.path}</span>
                      <span className="ml-auto text-[10px] font-bold bg-slate-100 px-2 py-0.5 rounded-full text-slate-500">
                        {folder.fileIds.length} Files
                      </span>
                    </button>
                    
                    <AnimatePresence>
                      {expandedFolders.has(folder.id) && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden bg-slate-50/50"
                        >
                          <div className="pl-12 pr-4 py-2 space-y-1">
                            {folder.fileIds.length > 0 ? (
                              <p className="text-xs text-slate-500 italic py-2">
                                Files in this folder have been indexed and processed.
                              </p>
                            ) : (
                              <p className="text-xs text-slate-400 py-2">No supported files found in this directory.</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                ))}
              </div>
            </div>

            {processingProgress.processed > 0 && (
              <div className="bg-emerald-50 border border-emerald-100 p-4 rounded-2xl flex items-start gap-3">
                <CheckCircle2 className="text-emerald-600 shrink-0 mt-0.5" size={18} />
                <div>
                  <p className="text-sm font-bold text-emerald-900">Curriculum Data Extracted</p>
                  <p className="text-xs text-emerald-700 mt-1">
                    Successfully extracted grade and subject data from {processingProgress.processed} files. You can now review these in the Curriculum Manager.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
