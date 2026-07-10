import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  setDoc,
  getDocs,
  DocumentData,
  QueryConstraint
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { normalizeSubject } from '../services/subjectService';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId: string | undefined;
    email: string | null | undefined;
    emailVerified: boolean | undefined;
    isAnonymous: boolean | undefined;
    tenantId: string | null | undefined;
    providerInfo: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

/**
 * Recursively removes undefined values from an object.
 * Firestore does not support undefined values.
 */
function sanitizeData(data: any): any {
  if (Array.isArray(data)) {
    return data.map(v => sanitizeData(v));
  } else if (data !== null && typeof data === 'object' && !(data instanceof Date)) {
    return Object.fromEntries(
      Object.entries(data)
        .filter(([_, v]) => v !== undefined)
        .map(([k, v]) => [k, sanitizeData(v)])
    );
  }
  return data;
}

export function useFirestore<T extends DocumentData>(collectionPath: string, constraints: QueryConstraint[] = []) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!auth.currentUser) {
      setData([]);
      setLoading(false);
      return;
    }

    const q = query(collection(db, collectionPath), ...constraints);
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const items: T[] = [];
      snapshot.forEach((doc) => {
        const docData = doc.data();
        if (docData && typeof docData.subject === 'string') {
          docData.subject = normalizeSubject(docData.subject);
        }
        items.push({ ...docData, id: doc.id } as unknown as T);
      });
      setData(items);
      setLoading(false);
    }, (err) => {
      setLoading(false);
      try {
        handleFirestoreError(err, OperationType.LIST, collectionPath);
      } catch (e) {
        setError(e as Error);
      }
    });

    return () => unsubscribe();
  }, [collectionPath, JSON.stringify(constraints), auth.currentUser?.uid]);

  const add = async (item: Omit<T, 'id'>) => {
    try {
      const copy = { ...item } as any;
      if (copy && typeof copy.subject === 'string') {
        copy.subject = normalizeSubject(copy.subject);
      }
      const sanitized = sanitizeData({
        ...copy,
        authorUid: auth.currentUser?.uid,
        createdAt: new Date().toISOString()
      });
      const docRef = await addDoc(collection(db, collectionPath), sanitized);
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, collectionPath);
    }
  };

  const update = async (id: string, item: Partial<T>) => {
    try {
      const copy = { ...item } as any;
      if (copy && typeof copy.subject === 'string') {
        copy.subject = normalizeSubject(copy.subject);
      }
      const sanitized = sanitizeData(copy);
      const docRef = doc(db, collectionPath, id);
      await updateDoc(docRef, sanitized as DocumentData);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${collectionPath}/${id}`);
    }
  };

  const remove = async (id: string) => {
    try {
      const docRef = doc(db, collectionPath, id);
      await deleteDoc(docRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `${collectionPath}/${id}`);
    }
  };

  const upsert = async (id: string, item: T) => {
    try {
      const copy = { ...item } as any;
      if (copy && typeof copy.subject === 'string') {
        copy.subject = normalizeSubject(copy.subject);
      }
      const sanitized = sanitizeData({
        ...copy,
        authorUid: auth.currentUser?.uid,
        updatedAt: new Date().toISOString()
      });
      const docRef = doc(db, collectionPath, id);
      await setDoc(docRef, sanitized, { merge: true });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${collectionPath}/${id}`);
    }
  };

  return { data, loading, error, add, update, remove, upsert };
}
