import React, { useState, useCallback } from 'react';
import { 
  Upload, Plus, Trash2, Edit2, Filter, Search, Check, X, 
  Loader2, BookOpen, FileText, Calendar, User, ChevronRight, 
  AlertTriangle, FileUp, ClipboardList, ArrowLeft, MoreVertical, FolderUp
} from 'lucide-react';
import { CurriculumEntry, Grade, Cycle, CurriculumGuide, CurriculumFile } from '../types';
import { GRADES, CYCLES, SUBJECTS } from '../constants';
import { geminiService } from '../services/geminiService';
import { curriculumService } from '../services/curriculumService';
import { normalizeSubject, matchSubjectFromFileName } from '../services/subjectService';
import { cn } from '../lib/utils';
import { useDropzone } from 'react-dropzone';
import CurriculumReview from './CurriculumReview';
import FolderUploadManager from './FolderUploadManager';
import FileManualMatcher from './FileManualMatcher';
import { auth } from '../firebase';
import { useFirestore } from '../hooks/useFirestore';
import { where } from 'firebase/firestore';

interface CurriculumManagerProps {
  curriculum: CurriculumEntry[];
  setCurriculum: (curriculum: CurriculumEntry[]) => void;
  curriculumGuides: CurriculumGuide[];
  upsertCurriculumGuide: (id: string, guide: CurriculumGuide) => Promise<void>;
  removeCurriculumGuide: (id: string) => void;
  removeCurriculumEntry: (id: string) => void;
}

type ViewState = 'library' | 'upload' | 'review' | 'entries' | 'folder-upload';

export default function CurriculumManager({ 
  curriculum, 
  setCurriculum, 
  curriculumGuides,
  upsertCurriculumGuide,
  removeCurriculumGuide,
  removeCurriculumEntry
}: CurriculumManagerProps) {
  const { data: rawFiles, update: updateRawFile } = useFirestore<CurriculumFile>('curriculumFiles', [
    where('authorUid', '==', auth.currentUser?.uid || '')
  ]);
  const needsReviewFiles = rawFiles.filter(f => f.status === 'Needs Review');

  const [viewState, setViewState] = useState<ViewState>('library');
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [uploadText, setUploadText] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [processedText, setProcessedText] = useState('');
  const [parsedEntries, setParsedEntries] = useState<CurriculumEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterGrade, setFilterGrade] = useState<string>('All');
  const [filterSubject, setFilterSubject] = useState<string>('All');
  const [duplicateGuide, setDuplicateGuide] = useState<CurriculumGuide | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    if (acceptedFiles.length > 0) {
      setUploadedFiles(prev => [...prev, ...acceptedFiles]);
    }
  }, []);

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'text/plain': ['.txt']
    },
    multiple: true
  });

  const handleProcessFiles = async () => {
    if (uploadedFiles.length === 0) return;
    
    setIsProcessing(true);
    setParsedEntries([]);
    let allEntries: CurriculumEntry[] = [];
    
    try {
      for (let i = 0; i < uploadedFiles.length; i++) {
        const file = uploadedFiles[i];
        setProcessingStep(`Reading document ${i + 1} of ${uploadedFiles.length}: ${file.name}...`);
        
        const text = await curriculumService.extractTextFromFile(file);
        if (!text || text.trim().length < 50) {
          console.warn(`File ${file.name} seems to have very little text. Skipping.`);
          continue;
        }

        // Standardize file name alignment with subjects
        const matchedSubject = matchSubjectFromFileName(file.name);

        setProcessingStep(`Extracting data from ${file.name}...`);
        let entries = await geminiService.parseCurriculum(text);
        
        if (entries.length > 0) {
          // Align entries with standardized matched subject, falling back to parsed subject if unassigned
          entries = entries.map(ent => ({
            ...ent,
            subject: matchedSubject !== 'Unassigned Curriculum'
              ? matchedSubject
              : normalizeSubject(ent.subject)
          }));
          allEntries = [...allEntries, ...entries];
        }
      }
      
      if (allEntries.length > 0) {
        const firstGrade = allEntries[0]?.grade || 'Standard 1';
        const firstSubject = allEntries[0]?.subject || 'Unassigned Curriculum';

        setProcessingStep('Checking for duplicates...');
        const existing = await curriculumService.checkForDuplicate(firstGrade, firstSubject);
        if (existing) {
          setDuplicateGuide(existing);
        }

        setParsedEntries(allEntries);
        setViewState('review');
      } else {
        alert("Could not extract curriculum data from any of the files. Please try different files or paste text manually.");
      }
    } catch (error) {
      console.error(error);
      alert("Error processing files: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
    }
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleProcessText = async () => {
    if (!uploadText.trim()) return;
    
    console.log('Processing pasted text, length:', uploadText.length);
    setIsProcessing(true);
    try {
      setProcessingStep('Parsing curriculum text...');
      setProcessedText(uploadText);
      let entries = await geminiService.parseCurriculum(uploadText);
      console.log('Parsed entries count:', entries.length);
      
      if (entries.length > 0) {
        // Normalize manually pasted text's subject
        entries = entries.map(ent => ({
          ...ent,
          subject: normalizeSubject(ent.subject)
        }));

        const grade = entries[0].grade;
        const subject = entries[0].subject;
        
        setProcessingStep('Checking for duplicates...');
        const existing = await curriculumService.checkForDuplicate(grade, subject);
        if (existing) {
          setDuplicateGuide(existing);
        }
        
        setParsedEntries(entries);
        setViewState('review');
      } else {
        alert("Could not parse curriculum text. Please check the content and try again.");
      }
    } catch (error) {
      console.error('Error parsing text:', error);
      alert("Error parsing text: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
    }
  };

  const handleSaveParsed = async (finalEntries: CurriculumEntry[]) => {
    setIsProcessing(true);
    try {
      setProcessingStep('Saving to library...');
      
      const grade = finalEntries[0]?.grade || 'Standard 1';
      const subject = finalEntries[0]?.subject || 'Unknown';
      const cycles = Array.from(new Set(finalEntries.map(e => e.cycle)));
      
      const guideData: CurriculumGuide = {
        id: crypto.randomUUID(),
        fileName: uploadedFiles.length > 0 ? uploadedFiles.map(f => f.name).join(', ') : 'Manual Entry',
        fileType: uploadedFiles.length > 0 ? 'Multiple' : 'text/plain',
        uploadDate: new Date().toISOString(),
        uploadedBy: auth.currentUser?.email || 'Unknown',
        grade,
        subject,
        cycles,
        topicCount: new Set(finalEntries.map(e => e.topic)).size,
        outcomeCount: finalEntries.reduce((acc, e) => acc + e.learningOutcomes.length, 0),
        status: 'Completed',
        rawText: processedText
      };

      // Add guide reference to entries
      const entriesWithGuide = finalEntries.map(e => ({ ...e, guideId: guideData.id }));
      
      console.log('Saving guide and entries...');
      await upsertCurriculumGuide(guideData.id, guideData);
      
      // Save entries individually or in batches
      // For now, we'll use the provided setCurriculum which App.tsx handles
      setCurriculum(entriesWithGuide);
      
      console.log('Save successful');
      setViewState('library');
      setUploadedFiles([]);
      setUploadText('');
      setParsedEntries([]);
    } catch (error) {
      console.error('Error saving curriculum:', error);
      alert("Error saving curriculum: " + (error instanceof Error ? error.message : "Unknown error"));
    } finally {
      setIsProcessing(false);
      setProcessingStep('');
    }
  };

  const handleDeleteGuide = async (guideId: string) => {
    if (window.confirm("Are you sure you want to delete this curriculum guide and all its associated entries?")) {
      setIsProcessing(true);
      setProcessingStep('Deleting curriculum guide and all associated entries...');
      try {
        await curriculumService.deleteCurriculumGuide(guideId);
      } catch (error) {
        console.error('Error deleting curriculum guide:', error);
        alert('Failed to delete curriculum guide and its entries: ' + (error instanceof Error ? error.message : "Unknown error"));
      } finally {
        setIsProcessing(false);
        setProcessingStep('');
      }
    }
  };

  const filteredCurriculum = curriculum.filter(entry => {
    const matchesGrade = filterGrade === 'All' || entry.grade === filterGrade;
    const matchesSubject = filterSubject === 'All' || entry.subject === filterSubject;
    const matchesSearch = entry.topic.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          entry.subtopic.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          entry.strand.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesGrade && matchesSubject && matchesSearch;
  });

  if (viewState === 'review') {
    return (
      <CurriculumReview 
        entries={parsedEntries}
        fileName={uploadedFiles.length > 0 ? uploadedFiles[0].name : 'Pasted Text'}
        detectedGrade={parsedEntries[0]?.grade || 'Standard 1'}
        detectedSubject={parsedEntries[0]?.subject || 'Unknown'}
        duplicateGuide={duplicateGuide}
        isSaving={isProcessing}
        onSave={handleSaveParsed}
        onCancel={() => setViewState('upload')}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Curriculum Manager</h2>
          <p className="text-slate-500">Upload and manage your school's curriculum guides.</p>
        </div>
        <div className="flex gap-3">
          {viewState === 'entries' ? (
            <button 
              onClick={() => setViewState('library')}
              className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg font-medium hover:bg-slate-50 transition-all"
            >
              <ArrowLeft size={18} />
              Back to Library
            </button>
          ) : viewState === 'upload' || viewState === 'folder-upload' ? (
            <button 
              onClick={() => setViewState('library')}
              className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg font-medium hover:bg-slate-50 transition-all"
            >
              <ArrowLeft size={18} />
              Cancel Upload
            </button>
          ) : (
            <>
              <button 
                onClick={() => setViewState('entries')}
                className="flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-200 rounded-lg font-medium hover:bg-slate-50 transition-all"
              >
                <ClipboardList size={18} />
                View All Entries
              </button>
              <button 
                onClick={() => setViewState('folder-upload')}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-lg font-medium hover:bg-indigo-100 transition-all"
              >
                <FolderUp size={18} />
                Upload Folders
              </button>
              <button 
                onClick={() => setViewState('upload')}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg font-medium hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
              >
                <Upload size={18} />
                Upload New Guide
              </button>
            </>
          )}
        </div>
      </div>

      {viewState === 'folder-upload' && (
        <FolderUploadManager onUploadComplete={() => {
          // We might want to refresh data here, but useFirestore handles it
        }} />
      )}

      {viewState === 'library' && (
        <div className="space-y-8">
          {/* Review Manual Matches Queue */}
          {needsReviewFiles.length > 0 && (
            <div className="bg-amber-50 rounded-2xl border border-amber-200 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="text-amber-600 shrink-0 mt-0.5" size={24} />
                <div>
                  <h3 className="font-extrabold text-amber-900 text-lg leading-tight">Unassigned Curriculum Review Queue</h3>
                  <p className="text-amber-700 text-xs mt-0.5">The system could not automatically detect class and subject mapping for these uploads. Select and match them manually to integrate them into the curriculum.</p>
                </div>
                <span className="ml-auto bg-amber-100 text-amber-850 border border-amber-250 text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">{needsReviewFiles.length} Pending</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {needsReviewFiles.map((file) => (
                  <FileManualMatcher 
                    key={file.id} 
                    file={file} 
                    onMatchConfirmed={async (grade, subject) => {
                      try {
                        await updateRawFile(file.id, { status: 'Processing' });
                        const entries = await geminiService.parseCurriculum(file.content || '');
                        if (entries && entries.length > 0) {
                          const standardizedEntries = entries.map(ent => ({
                            ...ent,
                            grade,
                            subject,
                            authorUid: auth.currentUser?.uid || ''
                          }));
                          const guideId = crypto.randomUUID();
                          const cycles = Array.from(new Set(standardizedEntries.map(e => e.cycle || 'Cycle 1')));
                          const guideData = {
                            id: guideId,
                            fileName: file.name,
                            fileType: file.type,
                            uploadDate: new Date().toISOString(),
                            uploadedBy: auth.currentUser?.email || 'Admin Editor',
                            grade,
                            subject,
                            cycles,
                            topicCount: new Set(standardizedEntries.map(e => e.topic)).size,
                            outcomeCount: standardizedEntries.reduce((acc, e) => acc + (e.learningOutcomes?.length || 0), 0),
                            status: 'Completed' as const,
                            rawText: file.content,
                            authorUid: auth.currentUser?.uid || ''
                          };
                          const entriesWithGuide = standardizedEntries.map(e => ({ ...e, guideId }));
                          await curriculumService.saveCurriculumGuide(guideData);
                          setCurriculum(entriesWithGuide);
                        }
                        await updateRawFile(file.id, {
                          extractedData: { grade, subject, units: [] },
                          status: 'Completed'
                        });
                        alert(`Successfully processed and matched ${file.name} to ${grade} ${subject}!`);
                      } catch (err) {
                        console.error("Match error:", err);
                        await updateRawFile(file.id, { status: 'Needs Review' });
                        alert("Failure occurred during manual match parsing. Please try again.");
                      }
                    }} 
                  />
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {curriculumGuides.length > 0 ? (
            curriculumGuides.map((guide) => (
              <div key={guide.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden group">
                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between">
                    <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl">
                      <FileText size={24} />
                    </div>
                    <div className="flex items-center gap-1">
                      <button 
                        onClick={() => handleDeleteGuide(guide.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-bold text-slate-900 truncate" title={guide.fileName}>{guide.fileName}</h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">{guide.subject}</span>
                      <span className="text-slate-300">•</span>
                      <span className="text-xs font-medium text-slate-500">{guide.grade}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 py-4 border-y border-slate-50">
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Topics</p>
                      <p className="text-lg font-bold text-slate-900">{guide.topicCount}</p>
                    </div>
                    <div>
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Outcomes</p>
                      <p className="text-lg font-bold text-slate-900">{guide.outcomeCount}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <div className="flex items-center gap-1">
                      <Calendar size={12} />
                      {new Date(guide.uploadDate).toLocaleDateString()}
                    </div>
                    <div className="flex items-center gap-1">
                      <User size={12} />
                      {guide.uploadedBy.split('@')[0]}
                    </div>
                  </div>
                </div>
                
                <button 
                  onClick={() => {
                    setFilterGrade(guide.grade);
                    setFilterSubject(guide.subject);
                    setViewState('entries');
                  }}
                  className="w-full py-3 bg-slate-50 text-slate-600 text-sm font-bold hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center gap-2"
                >
                  View Entries
                  <ChevronRight size={16} />
                </button>
              </div>
            ))
          ) : (
            <div className="col-span-full py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center space-y-4">
              <div className="p-6 bg-slate-50 rounded-full text-slate-300">
                <BookOpen size={64} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-slate-900">Your Curriculum Library is Empty</h3>
                <p className="text-slate-500 max-w-md mx-auto mt-2">
                  Upload your school's curriculum guides to automatically populate the planning system with topics and learning outcomes.
                </p>
              </div>
              <button 
                onClick={() => setViewState('upload')}
                className="px-8 py-3 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 transition-all"
              >
                Upload First Guide
              </button>
            </div>
          )}
        </div>
      </div>
      )}

      {viewState === 'upload' && (
        <div className="max-w-3xl mx-auto space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
            <div className="p-8 border-b border-slate-100 bg-slate-50/50">
              <h3 className="text-xl font-bold text-slate-900">Upload Curriculum Guides</h3>
              <p className="text-slate-500 mt-1">Upload PDF, Word, or text files containing your curriculum. Multiple files allowed.</p>
            </div>
            
            <div className="p-8 space-y-8">
              {/* Dropzone */}
              <div 
                {...getRootProps()} 
                className={cn(
                  "border-2 border-dashed rounded-2xl p-12 text-center transition-all cursor-pointer",
                  isDragActive ? "border-indigo-500 bg-indigo-50" : "border-slate-200 hover:border-indigo-400 hover:bg-slate-50"
                )}
              >
                <input {...getInputProps()} />
                <div className="flex flex-col items-center gap-4">
                  <div className="p-4 bg-indigo-50 text-indigo-600 rounded-full">
                    <FileUp size={48} />
                  </div>
                  <div>
                    <p className="text-lg font-bold text-slate-900">
                      {isDragActive ? "Drop the files here" : "Drag & drop curriculum guides"}
                    </p>
                    <p className="text-slate-500 mt-1">or click to browse from your computer</p>
                  </div>
                  <div className="flex gap-4 mt-2">
                    <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-xs font-bold uppercase tracking-wider">PDF</span>
                    <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-xs font-bold uppercase tracking-wider">DOCX</span>
                    <span className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-xs font-bold uppercase tracking-wider">TXT</span>
                  </div>
                </div>
              </div>

              {uploadedFiles.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Selected Files ({uploadedFiles.length})</h4>
                    <button 
                      onClick={() => setUploadedFiles([])}
                      className="text-xs text-red-500 font-bold hover:underline"
                    >
                      Clear All
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {uploadedFiles.map((file, i) => (
                      <div key={i} className="bg-slate-50 rounded-2xl p-4 border border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="p-2 bg-indigo-600 text-white rounded-lg">
                            <FileText size={18} />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900 truncate max-w-[200px]">{file.name}</p>
                            <p className="text-[10px] text-slate-500">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                          </div>
                        </div>
                        <button 
                          onClick={() => removeFile(i)}
                          className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Paste Fallback */}
              <div className="space-y-4">
                <div className="flex items-center gap-4">
                  <div className="h-px flex-1 bg-slate-100"></div>
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">OR PASTE TEXT</span>
                  <div className="h-px flex-1 bg-slate-100"></div>
                </div>
                
                <textarea 
                  value={uploadText}
                  onChange={(e) => setUploadText(e.target.value)}
                  placeholder="Paste curriculum content here if you don't have a file..."
                  className="w-full h-40 p-4 bg-slate-50 border-slate-200 rounded-2xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm font-mono"
                />
              </div>
            </div>

            <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button 
                onClick={uploadedFiles.length > 0 ? handleProcessFiles : handleProcessText}
                disabled={isProcessing || (uploadedFiles.length === 0 && !uploadText.trim())}
                className="flex items-center gap-3 px-8 py-4 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl shadow-indigo-200 transition-all"
              >
                {isProcessing ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    {processingStep || 'Processing...'}
                  </>
                ) : (
                  <>
                    <Check size={20} />
                    Process & Parse Curriculum
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Tips */}
          <div className="bg-indigo-50 rounded-2xl p-6 border border-indigo-100 flex gap-4">
            <AlertTriangle className="text-indigo-600 shrink-0" size={24} />
            <div className="text-sm text-indigo-900">
              <p className="font-bold">Pro Tip for Best Results</p>
              <p className="mt-1">
                For the most accurate parsing, ensure your curriculum guide includes clear headings for Grade, Subject, Strand, and Learning Outcomes. Our AI works best with structured tables or lists.
              </p>
            </div>
          </div>
        </div>
      )}

      {viewState === 'entries' && (
        <>
          {/* Filters */}
          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-wrap items-center gap-4">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input 
                type="text" 
                placeholder="Search topics, strands..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm transition-all"
              />
            </div>
            <select 
              value={filterGrade}
              onChange={(e) => setFilterGrade(e.target.value)}
              className="bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm"
            >
              <option value="All">All Grades</option>
              {GRADES.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
            <select 
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="bg-slate-50 border-transparent focus:bg-white focus:border-indigo-500 focus:ring-0 rounded-lg text-sm"
            >
              <option value="All">All Subjects</option>
              {SUBJECTS.map(s => <option key={s} value={s}>{s}</option>)}
              <option value="Unassigned Curriculum">Unassigned Curriculum</option>
            </select>
          </div>

          {/* Curriculum List */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Grade/Subject</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Cycle/Strand</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Topic/Subtopic</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Outcomes</th>
                  <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCurriculum.length > 0 ? (
                  filteredCurriculum.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-slate-900">{entry.grade}</span>
                          <span className="text-xs text-indigo-600 font-medium">{entry.subject}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-slate-700">{entry.cycle}</span>
                          <span className="text-xs text-slate-500">{entry.strand}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-slate-900">{entry.topic}</span>
                          <span className="text-xs text-slate-500">{entry.subtopic}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {entry.learningOutcomes.slice(0, 2).map((outcome, i) => (
                            <span key={i} className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded text-[10px] font-medium truncate max-w-[150px]">
                              {outcome}
                            </span>
                          ))}
                          {entry.learningOutcomes.length > 2 && (
                            <span className="text-[10px] text-slate-400 font-medium">+{entry.learningOutcomes.length - 2} more</span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors">
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => {
                              if (window.confirm("Are you sure you want to delete this curriculum entry?")) {
                                removeCurriculumEntry(entry.id);
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                      <div className="flex flex-col items-center gap-3">
                        <BookOpen size={48} className="text-slate-200" />
                        <p>No curriculum entries found for the selected filters.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
