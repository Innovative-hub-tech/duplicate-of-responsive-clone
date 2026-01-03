import { initializeApp, FirebaseApp } from 'firebase/app';
import { getAuth, Auth } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';

// Firebase configuration
export const firebaseConfig = {
  apiKey: "AIzaSyDnm8w01XCl3eNPN8vVOJVFtAYJiGHtO5w",
  authDomain: "flyconnect-crm.firebaseapp.com",
  projectId: "flyconnect-crm",
  storageBucket: "flyconnect-crm.firebasestorage.app",
  messagingSenderId: "690288986210",
  appId: "1:690288986210:web:33e3520b20374c05ee293b",
};

// Initialize Firebase
let app: FirebaseApp;
let auth: Auth;
let db: Firestore;

try {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
} catch (error) {
  console.error('Firebase initialization error:', error);
  throw error;
}

export { auth, db };
export default app;
