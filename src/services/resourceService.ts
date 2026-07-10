import { 
  collection, 
  addDoc, 
  updateDoc, 
  doc, 
  query, 
  where, 
  getDocs, 
  serverTimestamp,
  orderBy,
  limit
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { ResourcePack, LessonPlan, ResourceStatus } from '../types';
import { geminiService } from './geminiService';

export const resourceService = {
  async getResourcePackForLesson(lessonId: string): Promise<ResourcePack | null> {
    const q = query(
      collection(db, 'resourcePacks'),
      where('lessonId', '==', lessonId),
      orderBy('createdAt', 'desc'),
      limit(1)
    );
    
    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) return null;
    
    const data = querySnapshot.docs[0].data();
    return { id: querySnapshot.docs[0].id, ...data } as ResourcePack;
  },

  async generateAndSaveResourcePack(lesson: LessonPlan): Promise<ResourcePack> {
    if (!auth.currentUser) throw new Error('User not authenticated');
    if (!lesson.id) throw new Error('Lesson ID is required');

    const generatedData = await geminiService.generateResourcePack(lesson);
    
    const resourcePack: Omit<ResourcePack, 'id'> = {
      lessonId: lesson.id,
      authorUid: auth.currentUser.uid,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      teacherNotes: generatedData.teacherNotes || '',
      studentNotes: generatedData.studentNotes || '',
      boardWork: generatedData.boardWork || '',
      activities: generatedData.activities || {
        wholeClass: '',
        pairGroup: '',
        independent: '',
        extension: '',
        remediation: ''
      },
      worksheets: generatedData.worksheets || {
        content: '',
        answerKey: ''
      },
      assessment: generatedData.assessment || {
        exitTicket: '',
        miniQuiz: '',
        oralPrompts: []
      },
      visualAids: generatedData.visualAids || {
        chartContent: '',
        anchorChartIdeas: '',
        displayIdeas: ''
      },
      materialsList: generatedData.materialsList || [],
      homework: generatedData.homework || '',
      videoAssistant: generatedData.videoAssistant || {
        topic: '',
        usage: '',
        timing: 'Concept Explanation'
      },
      teacherDisplaySupport: generatedData.teacherDisplaySupport || ''
    };

    const docRef = await addDoc(collection(db, 'resourcePacks'), resourcePack);
    
    // Update lesson status
    await updateDoc(doc(db, 'lessonPlans', lesson.id), {
      resourceStatus: 'Generated' as ResourceStatus
    });

    return { id: docRef.id, ...resourcePack } as ResourcePack;
  },

  async updateResourceStatus(lessonId: string, status: ResourceStatus) {
    await updateDoc(doc(db, 'lessonPlans', lessonId), {
      resourceStatus: status
    });
  }
};
