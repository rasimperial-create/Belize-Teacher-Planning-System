import { auth, db, getStorageInstance } from '../firebase';
import { collection, addDoc, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import { CurriculumFile, CurriculumFolder } from '../types';
import { curriculumService } from './curriculumService';
import { geminiService } from './geminiService';
import { matchSubjectFromFileName, normalizeSubject, matchGradeFromFileName } from './subjectService';

export const folderUploadService = {
  // Phase 1: Fast Upload
  async uploadFiles(
    files: FileList,
    onProgress: (progress: number) => void
  ): Promise<{
    total: number;
    uploaded: number;
    skipped: number;
    failed: number;
    folders: CurriculumFolder[];
    fileData: { id: string; file: File }[];
  }> {
    const fileArray = Array.from(files);
    const results = {
      total: fileArray.length,
      uploaded: 0,
      skipped: 0,
      failed: 0,
      folders: [] as CurriculumFolder[],
      fileData: [] as { id: string; file: File }[]
    };

    if (!auth.currentUser) throw new Error("User must be authenticated");

    // Group files by folder path
    const folderMap = new Map<string, File[]>();
    fileArray.forEach(file => {
      const path = (file as any).webkitRelativePath || file.name;
      const folderPath = path.includes('/') ? path.substring(0, path.lastIndexOf('/')) : 'Root';
      if (!folderMap.has(folderPath)) {
        folderMap.set(folderPath, []);
      }
      folderMap.get(folderPath)!.push(file);
    });

    let completedFiles = 0;

    for (const [folderPath, folderFiles] of folderMap.entries()) {
      const fileIds: string[] = [];

      const filePromises = folderFiles.map(async (file) => {
        // Performance Rule: Limit file size (10MB)
        if (file.size > 10 * 1024 * 1024) {
          console.warn(`File ${file.name} exceeds 10MB limit. Skipping.`);
          results.skipped++;
          completedFiles++;
          onProgress(Math.round((completedFiles / results.total) * 100));
          return null;
        }

        const isSupported = this.isSupportedFile(file);
        if (!isSupported) {
          results.skipped++;
          completedFiles++;
          onProgress(Math.round((completedFiles / results.total) * 100));
          return null;
        }

        const filePath = (file as any).webkitRelativePath || file.name;
        
        // Performance Rule: Skip duplicate files (check by name and size in current session)
        // In a real app, we'd check Firestore, but for speed we'll just proceed
        
        const curriculumFile: Omit<CurriculumFile, 'id'> = {
          name: file.name,
          type: file.type,
          path: filePath,
          size: file.size,
          lastModified: file.lastModified,
          status: 'Pending',
          workspaceId: 'default',
          authorUid: auth.currentUser?.uid || '',
          createdAt: new Date().toISOString()
        };

        try {
          // Fast Upload: Just storage + metadata
          let downloadURL = '';
          const storageInstance = await getStorageInstance();
          
          if (storageInstance) {
            const { ref, uploadBytes, getDownloadURL } = await import('firebase/storage');
            const storageRef = ref(storageInstance, `curriculum/${auth.currentUser?.uid}/${crypto.randomUUID()}_${file.name}`);
            const uploadResult = await uploadBytes(storageRef, file);
            downloadURL = await getDownloadURL(uploadResult.ref);
          }
          
          const docRef = await addDoc(collection(db, 'curriculumFiles'), {
            ...curriculumFile,
            ...(downloadURL ? { downloadURL } : {})
          });
          
          fileIds.push(docRef.id);
          results.fileData.push({ id: docRef.id, file });
          results.uploaded++;
          
          completedFiles++;
          onProgress(Math.round((completedFiles / results.total) * 100));
          return docRef.id;
        } catch (error) {
          console.error(`Error uploading file ${file.name}:`, error);
          results.failed++;
          completedFiles++;
          onProgress(Math.round((completedFiles / results.total) * 100));
          return null;
        }
      });

      await Promise.all(filePromises);
      
      const folder: Omit<CurriculumFolder, 'id'> = {
        name: folderPath.split('/').pop() || 'Root',
        path: folderPath,
        workspaceId: 'default',
        authorUid: auth.currentUser?.uid || '',
        createdAt: new Date().toISOString(),
        fileIds: fileIds
      };

      const folderDocRef = await addDoc(collection(db, 'curriculumFolders'), folder);
      results.folders.push({ id: folderDocRef.id, ...folder });
    }

    return results;
  },

  // Phase 2: Background Processing
  async processFiles(
    fileData: { id: string; file: File }[],
    onProgress: (processed: number, total: number) => void
  ): Promise<void> {
    const BATCH_SIZE = 1; // Process one-by-one to avoid rate limits and handle deep parsing
    const total = fileData.length;
    let processedCount = 0;

    for (let i = 0; i < fileData.length; i++) {
      const item = fileData[i];
      try {
        const isCurriculumRelated = this.isCurriculumRelated(item.file);
        
        if (isCurriculumRelated) {
          await updateDoc(doc(db, 'curriculumFiles', item.id), { status: 'Processing' });
          
          const text = await curriculumService.extractTextFromFile(item.file);
          const extractedData = await geminiService.extractCurriculumData(text);
          
          // Detect class and subject
          const matchedGrade = matchGradeFromFileName(item.file.name);
          const matchedSub = matchSubjectFromFileName(item.file.name);
          
          let finalGrade = matchedGrade;
          let finalSubject = matchedSub;
          
          if (extractedData) {
            if (!finalGrade && extractedData.grade) {
              finalGrade = matchGradeFromFileName(extractedData.grade);
            }
            if (finalSubject === 'Unassigned Curriculum' && extractedData.subject) {
              finalSubject = normalizeSubject(extractedData.subject);
            }
          }
          
          // Check if successfully mapped
          if (finalGrade && finalSubject && finalSubject !== 'Unassigned Curriculum') {
            // Autocomplete: parse full curriculum from the extracted textbook contents
            const entries = await geminiService.parseCurriculum(text);
            if (entries && entries.length > 0) {
              const standardizedEntries = entries.map(ent => ({
                ...ent,
                grade: finalGrade!,
                subject: finalSubject!,
                authorUid: auth.currentUser?.uid || ''
              }));
              
              const guideId = crypto.randomUUID();
              const cycles = Array.from(new Set(standardizedEntries.map(e => e.cycle || 'Cycle 1')));
              
              const guideData = {
                id: guideId,
                fileName: item.file.name,
                fileType: item.file.type,
                uploadDate: new Date().toISOString(),
                uploadedBy: auth.currentUser?.email || 'System Background Processor',
                grade: finalGrade,
                subject: finalSubject,
                cycles,
                topicCount: new Set(standardizedEntries.map(e => e.topic)).size,
                outcomeCount: standardizedEntries.reduce((acc, e) => acc + (e.learningOutcomes?.length || 0), 0),
                status: 'Completed' as const,
                rawText: text,
                authorUid: auth.currentUser?.uid || ''
              };
              
              const entriesWithGuide = standardizedEntries.map(e => ({ ...e, guideId }));
              
              // Save guide and entries
              await curriculumService.saveCurriculumGuide(guideData);
              await curriculumService.saveCurriculumEntries(entriesWithGuide);
            }
            
            await updateDoc(doc(db, 'curriculumFiles', item.id), {
              content: text,
              extractedData: {
                grade: finalGrade,
                subject: finalSubject,
                units: (extractedData && extractedData.units) || []
              },
              status: 'Completed'
            });
          } else {
            // No match found -> Place into unassigned queue
            await updateDoc(doc(db, 'curriculumFiles', item.id), {
              content: text,
              extractedData: {
                grade: finalGrade || 'Unassigned Grade',
                subject: finalSubject || 'Unassigned Subject',
                units: (extractedData && extractedData.units) || []
              },
              status: 'Needs Review'
            });
          }
        } else {
          await updateDoc(doc(db, 'curriculumFiles', item.id), { status: 'Skipped' });
        }
      } catch (error) {
        console.error(`Error processing file ${item.id}:`, error);
        await updateDoc(doc(db, 'curriculumFiles', item.id), { 
          status: 'Failed',
          error: error instanceof Error ? error.message : String(error)
        });
      } finally {
        processedCount++;
        onProgress(processedCount, total);
      }

      // Add a small delay to prevent rate limit
      if (i < fileData.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 800));
      }
    }
  },

  isSupportedFile(file: File): boolean {
    const supportedTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain',
      'image/jpeg',
      'image/png'
    ];
    const supportedExtensions = ['.pdf', '.docx', '.txt', '.jpg', '.jpeg', '.png'];
    const fileName = file.name.toLowerCase();
    return supportedTypes.includes(file.type) || supportedExtensions.some(ext => fileName.endsWith(ext));
  },

  isCurriculumRelated(file: File): boolean {
    return this.isSupportedFile(file);
  }
};
