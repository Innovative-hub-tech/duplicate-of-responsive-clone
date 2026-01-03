import { useState, useEffect, useCallback } from 'react';
import { 
  collection, 
  doc, 
  getDocs, 
  getDoc,
  addDoc, 
  updateDoc, 
  deleteDoc, 
  onSnapshot,
  query,
  where,
  setDoc,
  Timestamp,
  DocumentData
} from 'firebase/firestore';
import { db } from '@/lib/firebase';

// Helper to convert Firestore timestamps to Date objects
const convertTimestamps = (data: DocumentData): any => {
  const result: any = { ...data };
  for (const key in result) {
    if (result[key] instanceof Timestamp) {
      result[key] = result[key].toDate();
    } else if (result[key] && typeof result[key] === 'object' && !Array.isArray(result[key])) {
      result[key] = convertTimestamps(result[key]);
    } else if (Array.isArray(result[key])) {
      result[key] = result[key].map((item: any) => 
        item instanceof Timestamp ? item.toDate() : 
        (typeof item === 'object' ? convertTimestamps(item) : item)
      );
    }
  }
  return result;
};

// Helper to convert Date objects to Firestore timestamps
const convertDatesToTimestamps = (data: any): any => {
  if (data === null || data === undefined) return data;
  
  if (data instanceof Date) {
    return Timestamp.fromDate(data);
  }
  
  if (Array.isArray(data)) {
    return data.map(convertDatesToTimestamps);
  }
  
  if (typeof data === 'object') {
    const result: any = {};
    for (const key in data) {
      result[key] = convertDatesToTimestamps(data[key]);
    }
    return result;
  }
  
  return data;
};

export function useCollection<T>(collectionName: string) {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, collectionName),
      (snapshot) => {
        const items = snapshot.docs.map(doc => ({
          id: doc.id,
          ...convertTimestamps(doc.data())
        })) as T[];
        setData(items);
        setLoading(false);
      },
      (err) => {
        console.error(`Error fetching ${collectionName}:`, err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [collectionName]);

  const addItem = useCallback(async (item: Omit<T, 'id'>) => {
    try {
      const docRef = await addDoc(
        collection(db, collectionName), 
        convertDatesToTimestamps(item)
      );
      return docRef.id;
    } catch (err) {
      console.error(`Error adding to ${collectionName}:`, err);
      throw err;
    }
  }, [collectionName]);

  const updateItem = useCallback(async (id: string, updates: Partial<T>) => {
    try {
      await updateDoc(
        doc(db, collectionName, id), 
        convertDatesToTimestamps(updates)
      );
    } catch (err) {
      console.error(`Error updating ${collectionName}:`, err);
      throw err;
    }
  }, [collectionName]);

  const deleteItem = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, collectionName, id));
    } catch (err) {
      console.error(`Error deleting from ${collectionName}:`, err);
      throw err;
    }
  }, [collectionName]);

  const setItem = useCallback(async (id: string, item: Omit<T, 'id'>) => {
    try {
      await setDoc(
        doc(db, collectionName, id), 
        convertDatesToTimestamps(item)
      );
    } catch (err) {
      console.error(`Error setting ${collectionName}:`, err);
      throw err;
    }
  }, [collectionName]);

  return { data, loading, error, addItem, updateItem, deleteItem, setItem };
}

export function useDocument<T>(collectionName: string, docId: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!docId) {
      setData(null);
      setLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(
      doc(db, collectionName, docId),
      (snapshot) => {
        if (snapshot.exists()) {
          setData({
            id: snapshot.id,
            ...convertTimestamps(snapshot.data())
          } as T);
        } else {
          setData(null);
        }
        setLoading(false);
      },
      (err) => {
        console.error(`Error fetching document:`, err);
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [collectionName, docId]);

  return { data, loading, error };
}
