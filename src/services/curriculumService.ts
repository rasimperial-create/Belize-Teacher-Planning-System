import * as pdfjs from 'pdfjs-dist';
import mammoth from 'mammoth';
import { geminiService } from './geminiService';
import { CurriculumEntry, CurriculumGuide, Grade, Cycle } from '../types';
import { auth, db } from '../firebase';
import { collection, addDoc, query, where, getDocs, deleteDoc, doc, updateDoc } from 'firebase/firestore';

// Set up PDF.js worker using a URL that works in Vite/browser
const pdfjsWorker = new URL('pdfjs-dist/build/pdf.worker.mjs', import.meta.url).href;
pdfjs.GlobalWorkerOptions.workerSrc = pdfjsWorker;

export const curriculumService = {
  async extractTextFromFile(file: File): Promise<string> {
    const fileType = file.type;
    console.log(`Extracting text from file: ${file.name} (${fileType})`);
    
    try {
      if (fileType === 'application/pdf') {
        return await this.extractTextFromPDF(file);
      } else if (fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
        return await this.extractTextFromDOCX(file);
      } else if (fileType === 'text/plain') {
        return await file.text();
      } else if (fileType.startsWith('image/')) {
        return await this.extractTextFromImage(file);
      } else {
        throw new Error('Unsupported file type. Please upload PDF, DOCX, TXT, or Image.');
      }
    } catch (error) {
      console.error('Error in extractTextFromFile:', error);
      throw error;
    }
  },

  async extractTextFromImage(file: File): Promise<string> {
    console.log('Starting Image extraction via Gemini...');
    const base64 = await this.fileToBase64(file);
    // We'll use Gemini to "read" the image
    return await geminiService.extractTextFromImage(base64, file.type);
  },

  async fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const base64String = (reader.result as string).split(',')[1];
        resolve(base64String);
      };
      reader.onerror = error => reject(error);
    });
  },

  async extractTextFromScannedPDF(pdf: any): Promise<string> {
    console.log('Scanned PDF detected. Rendering pages to images and OCRing with Gemini...');
    let text = '';
    const maxPages = Math.min(pdf.numPages, 3); // Limit to first 3 pages to be fast and safe on rate limits
    for (let i = 1; i <= maxPages; i++) {
      try {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale: 1.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        if (!context) continue;
        
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        
        await page.render({
          canvasContext: context,
          viewport: viewport
        }).promise;
        
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const base64 = dataUrl.split(',')[1];
        const pageText = await geminiService.extractTextFromImage(base64, 'image/jpeg');
        text += pageText + '\n';
      } catch (err) {
        console.error(`Failed to OCR page ${i}:`, err);
      }
    }
    return text;
  },

  async extractTextFromPDF(file: File): Promise<string> {
    console.log('Starting PDF extraction...');
    const arrayBuffer = await file.arrayBuffer();
    try {
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      const pdf = await loadingTask.promise;
      console.log(`PDF loaded. Pages: ${pdf.numPages}`);
      
      let fullText = '';
      
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += pageText + '\n';
      }
      
      // If the extracted text is suspiciously short, it is likely a scanned or legacy PDF
      if (fullText.trim().length < 150 && pdf.numPages > 0) {
        try {
          const ocrText = await this.extractTextFromScannedPDF(pdf);
          if (ocrText.trim().length > 100) {
            console.log('Scanned PDF OCR successful.');
            return ocrText;
          }
        } catch (ocrError) {
          console.error('OCR fallback failed:', ocrError);
        }
      }
      
      console.log('PDF extraction complete.');
      return fullText;
    } catch (error) {
      console.error('PDF.js error:', error);
      throw new Error('Failed to read PDF file. It might be corrupted or protected.');
    }
  },

  async extractTextFromDOCX(file: File): Promise<string> {
    const arrayBuffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer });
    return result.value;
  },

  async saveCurriculumGuide(guide: Omit<CurriculumGuide, 'id'>): Promise<string> {
    const docRef = await addDoc(collection(db, 'curriculumGuides'), {
      ...guide,
      authorUid: auth.currentUser?.uid
    });
    return docRef.id;
  },

  async saveCurriculumEntries(entries: Omit<CurriculumEntry, 'id'>[]): Promise<void> {
    const batch = entries.map(entry => addDoc(collection(db, 'curriculum'), {
      ...entry,
      authorUid: auth.currentUser?.uid
    }));
    await Promise.all(batch);
  },

  async getCurriculumGuides(): Promise<CurriculumGuide[]> {
    if (!auth.currentUser) return [];
    const q = query(collection(db, 'curriculumGuides'), where('authorUid', '==', auth.currentUser.uid));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CurriculumGuide));
  },

  async deleteCurriculumGuide(guideId: string): Promise<void> {
    // Delete the guide
    await deleteDoc(doc(db, 'curriculumGuides', guideId));
    
    // Delete associated entries
    const q = query(collection(db, 'curriculum'), where('guideId', '==', guideId));
    const querySnapshot = await getDocs(q);
    const deleteBatch = querySnapshot.docs.map(d => deleteDoc(d.ref));
    await Promise.all(deleteBatch);
  },

  async checkForDuplicate(grade: string, subject: string): Promise<CurriculumGuide | null> {
    if (!auth.currentUser) return null;
    const q = query(
      collection(db, 'curriculumGuides'), 
      where('authorUid', '==', auth.currentUser.uid),
      where('grade', '==', grade),
      where('subject', '==', subject)
    );
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
      return { id: querySnapshot.docs[0].id, ...querySnapshot.docs[0].data() } as CurriculumGuide;
    }
    return null;
  }
};
