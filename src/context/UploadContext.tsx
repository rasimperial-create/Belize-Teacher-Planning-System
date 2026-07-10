import React, { createContext, useContext, useState, useCallback } from 'react';
import { folderUploadService } from '../services/folderUploadService';
import { CurriculumFolder } from '../types';

interface UploadState {
  isUploading: boolean;
  isProcessing: boolean;
  progress: number;
  processingProgress: {
    processed: number;
    total: number;
  };
  results: {
    total: number;
    uploaded: number;
    skipped: number;
    failed: number;
    folders: CurriculumFolder[];
  } | null;
}

interface UploadContextType {
  uploadState: UploadState;
  startUpload: (files: FileList) => Promise<void>;
  clearResults: () => void;
}

const UploadContext = createContext<UploadContextType | undefined>(undefined);

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const [uploadState, setUploadState] = useState<UploadState>({
    isUploading: false,
    isProcessing: false,
    progress: 0,
    processingProgress: { processed: 0, total: 0 },
    results: null,
  });

  const startUpload = useCallback(async (files: FileList) => {
    setUploadState(prev => ({ 
      ...prev, 
      isUploading: true, 
      isProcessing: false,
      progress: 0, 
      processingProgress: { processed: 0, total: 0 },
      results: null 
    }));
    
    try {
      // Phase 1: Fast Upload
      const uploadResults = await folderUploadService.uploadFiles(files, (p) => {
        setUploadState(prev => ({ ...prev, progress: p }));
      });
      
      const { fileData, ...summary } = uploadResults;
      
      setUploadState(prev => ({ 
        ...prev, 
        isUploading: false, 
        isProcessing: true,
        results: summary,
        processingProgress: { processed: 0, total: fileData.length }
      }));

      // Phase 2: Background Processing (Asynchronous)
      folderUploadService.processFiles(fileData, (processed, total) => {
        setUploadState(prev => ({ 
          ...prev, 
          processingProgress: { processed, total }
        }));
      }).then(() => {
        setUploadState(prev => ({ ...prev, isProcessing: false }));
      }).catch(err => {
        console.error("Background processing error:", err);
        setUploadState(prev => ({ ...prev, isProcessing: false }));
      });

    } catch (error) {
      console.error("Upload failed:", error);
      setUploadState(prev => ({ ...prev, isUploading: false, isProcessing: false }));
      throw error;
    }
  }, []);

  const clearResults = useCallback(() => {
    setUploadState(prev => ({ ...prev, results: null }));
  }, []);

  return (
    <UploadContext.Provider value={{ uploadState, startUpload, clearResults }}>
      {children}
    </UploadContext.Provider>
  );
}

export function useUpload() {
  const context = useContext(UploadContext);
  if (context === undefined) {
    throw new Error('useUpload must be used within an UploadProvider');
  }
  return context;
}
