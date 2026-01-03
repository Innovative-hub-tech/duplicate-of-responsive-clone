import { useState, useEffect } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updatePassword as firebaseUpdatePassword,
  User as FirebaseUser,
} from 'firebase/auth';
import { initializeApp, getApp, getApps } from 'firebase/app';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db, firebaseConfig } from '@/lib/firebase';
import { User } from '@/types/crm';

export function useFirebaseAuth() {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);

      if (user) {
        // Fetch user profile from Firestore
        const userDoc = await getDoc(doc(db, 'users', user.uid));
        if (userDoc.exists()) {
          const userData = userDoc.data() as Omit<User, 'id'>;
          const fullUser = { id: user.uid, ...userData };
          setAppUser(fullUser);

          // Don't set as authenticated if password change is required
          // The login function handles this case separately
          if (userData.needsPasswordChange) {
            setIsAuthenticated(false);
          } else {
            setIsAuthenticated(true);
          }
        } else {
          setAppUser(null);
          setIsAuthenticated(false);
        }
      } else {
        setAppUser(null);
        setIsAuthenticated(false);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (
    email: string,
    password: string
  ): Promise<{ success: boolean; needsPasswordChange?: boolean; user?: User; error?: string }> => {
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);

      // Fetch user profile
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data() as Omit<User, 'id'>;
        const user = { id: result.user.uid, ...userData };

        if (userData.needsPasswordChange) {
          return { success: true, needsPasswordChange: true, user };
        }

        return { success: true, needsPasswordChange: false, user };
      }

      return { success: false, error: 'User profile not found' };
    } catch (error: any) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  };

  const register = async (
    userData: Partial<User>,
    password: string,
    isFirstUser: boolean = false
  ): Promise<{ success: boolean; user?: User; error?: string }> => {
    try {
      const result = await createUserWithEmailAndPassword(auth, userData.email!, password);

      const newUser: Omit<User, 'id'> = {
        name: userData.name || '',
        email: userData.email || '',
        phone: userData.phone || '',
        department: isFirstUser ? 'Admin' : (userData.department || 'Customer Care'),
        role: isFirstUser ? 'global_admin' : 'staff',
        status: 'active',
        createdAt: new Date(),
      };

      // Save user profile to Firestore
      await setDoc(doc(db, 'users', result.user.uid), newUser);

      const user = { id: result.user.uid, ...newUser };
      return { success: true, user };
    } catch (error: any) {
      console.error('Registration error:', error);
      return { success: false, error: error.message };
    }
  };

  const registerByHR = async (
    userData: Partial<User>,
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      // IMPORTANT:
      // Creating a user with the primary `auth` will switch the currently logged-in user
      // to the newly created account. To keep HR/Admin signed in, we create the user
      // with a secondary Firebase app instance.
      const secondaryName = 'hr-secondary';
      const secondaryApp = getApps().some(a => a.name === secondaryName)
        ? getApp(secondaryName)
        : initializeApp(firebaseConfig, secondaryName);

      // Lazy-load to avoid circular import issues with auth exports
      const { getAuth } = await import('firebase/auth');
      const secondaryAuth = getAuth(secondaryApp);

      const result = await createUserWithEmailAndPassword(secondaryAuth, userData.email!, password);

      const dept = userData.department || 'Customer Care';
      const role = dept === 'Admin' ? 'admin' : 'staff';

      const newUser: Omit<User, 'id'> = {
        name: userData.name || '',
        email: userData.email || '',
        phone: userData.phone || '',
        department: dept,
        role,
        status: 'active',
        initialPassword: password,
        needsPasswordChange: true,
        createdAt: new Date(),
        createdById: firebaseUser?.uid,
        createdByName: appUser?.name || firebaseUser?.email || 'HR/Admin',
      };

      // Save user profile to Firestore
      await setDoc(doc(db, 'users', result.user.uid), newUser);

      // Keep primary auth session intact, but clean up secondary session.
      await signOut(secondaryAuth);

      return { success: true };
    } catch (error: any) {
      console.error('HR Registration error:', error);
      return { success: false, error: error.message };
    }
  };

  const updatePassword = async (newPassword: string): Promise<boolean> => {
    try {
      if (!firebaseUser) return false;

      await firebaseUpdatePassword(firebaseUser, newPassword);

      // Update needsPasswordChange flag in Firestore
      await setDoc(
        doc(db, 'users', firebaseUser.uid),
        { needsPasswordChange: false },
        { merge: true }
      );

      // Now set authenticated since password has been changed
      if (appUser) {
        setAppUser({ ...appUser, needsPasswordChange: false });
      }
      setIsAuthenticated(true);

      return true;
    } catch (error) {
      console.error('Password update error:', error);
      return false;
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const refreshUserProfile = async () => {
    if (firebaseUser) {
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
      if (userDoc.exists()) {
        const userData = userDoc.data() as Omit<User, 'id'>;
        setAppUser({ id: firebaseUser.uid, ...userData });
      }
    }
  };

  return {
    firebaseUser,
    appUser,
    loading,
    isAuthenticated,
    login,
    register,
    registerByHR,
    updatePassword,
    logout,
    refreshUserProfile,
    setAppUser,
  };
}
