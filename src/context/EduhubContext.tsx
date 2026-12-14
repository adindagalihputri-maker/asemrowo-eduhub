import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../constants/sdmi.ts';
import {
  fetchApprovedMedia,
  fetchSchools,
  fetchSubjects,
  fetchTeacherDirectory,
  fetchUserProfile,
} from '../lib/eduhubService.ts';
import { auth, db, googleProvider } from '../lib/firebase.ts';
import type {
  AppView,
  MediaRecord,
  SchoolRecord,
  SubjectRecord,
  TeacherSummary,
  UserProfile,
} from '../types/eduhub.ts';

interface EduhubContextValue {
  firebaseUser: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  isAdmin: boolean;
  schools: SchoolRecord[];
  subjects: SubjectRecord[];
  approvedMedia: MediaRecord[];
  teacherDirectory: TeacherSummary[];
  loadingCatalog: boolean;
  currentView: AppView;
  editingMedia: MediaRecord | null;
  setCurrentView: (view: AppView) => void;
  setEditingMedia: (media: MediaRecord | null) => void;
  signInWithGoogle: () => Promise<User | null>;
  logout: () => Promise<void>;
  refreshCatalog: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const EduhubContext = createContext<EduhubContextValue | null>(null);

export function EduhubProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isAdminDoc, setIsAdminDoc] = useState(false);
  const [authReady, setAuthReady] = useState(false);

  const [schools, setSchools] = useState<SchoolRecord[]>([]);
  const [subjects, setSubjects] = useState<SubjectRecord[]>([]);
  const [approvedMedia, setApprovedMedia] = useState<MediaRecord[]>([]);
  const [teacherDirectory, setTeacherDirectory] = useState<TeacherSummary[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [currentView, setCurrentView] = useState<AppView>('landing');
  const [editingMedia, setEditingMedia] = useState<MediaRecord | null>(null);

  const refreshCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    try {
      const [schoolsData, subjectsData, mediaData, dirData] = await Promise.all([
        fetchSchools(),
        fetchSubjects(),
        fetchApprovedMedia(),
        fetchTeacherDirectory(),
      ]);
      setSchools(schoolsData);
      setSubjects(subjectsData);
      setApprovedMedia(mediaData);
      setTeacherDirectory(dirData);
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  const loadUserDetails = useCallback(async (user: User | null) => {
    if (!user) {
      setProfile(null);
      setIsAdminDoc(false);
      return;
    }
    try {
      const [userProf, adminSnap] = await Promise.all([
        fetchUserProfile(user.uid),
        getDoc(doc(db, 'admins', user.uid)).catch(() => null),
      ]);
      setProfile(userProf);
      setIsAdminDoc(Boolean(adminSnap?.exists()) || userProf?.role === 'admin');
    } catch {
      setProfile(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    await loadUserDetails(auth.currentUser);
  }, [loadUserDetails]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      await loadUserDetails(user);
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadUserDetails]);

  const isAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      (firebaseUser.email === BOOTSTRAPPED_ADMIN_EMAIL || isAdminDoc)
  );

  const signInWithGoogle = useCallback(async () => {
    const result = await signInWithPopup(auth, googleProvider);
    await loadUserDetails(result.user);
    return result.user;
  }, [loadUserDetails]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setProfile(null);
    setIsAdminDoc(false);
    setEditingMedia(null);
    setCurrentView('landing');
  }, []);

  return (
    <EduhubContext.Provider
      value={{
        firebaseUser,
        profile,
        authReady,
        isAdmin,
        schools,
        subjects,
        approvedMedia,
        teacherDirectory,
        loadingCatalog,
        currentView,
        editingMedia,
        setCurrentView,
        setEditingMedia,
        signInWithGoogle,
        logout,
        refreshCatalog,
        refreshProfile,
      }}
    >
      {children}
    </EduhubContext.Provider>
  );
}

export function useEduhub(): EduhubContextValue {
  const ctx = useContext(EduhubContext);
  if (!ctx) {
    throw new Error('useEduhub must be used within EduhubProvider.');
  }
  return ctx;
}
