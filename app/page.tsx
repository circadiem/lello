'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ScanBarcode, Plus, Check, Film, HelpCircle, X } from 'lucide-react';
import AddBookModal, { GoogleBook } from '@/components/AddBookModal';
import BookDetailModal from '@/components/BookDetailModal';
import AdaptationModal, { AdaptationFormInput } from '@/components/AdaptationModal';
import QuizModal, { QuizSavePayload } from '@/components/QuizModal';
import GoalAdjustmentModal from '@/components/GoalAdjustmentModal';
import PinModal from '@/components/PinModal';
import AddChildModal from '@/components/AddChildModal';
import AvatarModal from '@/components/AvatarModal';
import OnboardingWizard from '@/components/OnboardingWizard'; 
import DiscoverModal from '@/components/DiscoverModal';
import BarcodeScanner from '@/components/BarcodeScanner';
import MilestoneToast, { Milestone } from '@/components/MilestoneToast';
import MagicLogModal from '@/components/MagicLogModal';
import YearInReview from '@/components/YearInReview';
import { supabase } from '@/lib/supabaseClient';
import { getStoredPin, storePin, clearStoredPin, PinRecord } from '@/lib/pin';
import { uploadMemoryPhoto } from '@/lib/uploadMemoryPhoto';

// A log id is "pending" (optimistic, not yet persisted) until the DB row swaps
// in. Temp ids are prefixed with "temp"; guard edits that need a real row id.
const isPendingLogId = (id: string | number) => typeof id === 'string' && id.startsWith('temp');

import { MILESTONES } from '@/lib/constants';
import type { Tab, Book, ReadingLog, DisplayItem, Adaptation, AdaptationStatus, Quiz, QuizAttempt } from '@/lib/types';
import { findSeedAdaptations, isSameBookTitle, type SeedSuggestion } from '@/lib/adaptations-seed';
import { adaptationOffer, dismissNudge, isNudgeDismissed, type AdaptationOffer } from '@/lib/adaptationMatch';
import { buildDemoState, DEMO_USER_ID, demoWantsFirstRun, demoWantsParent, isDemoRequest } from '@/lib/demoData';
import { firstReadLine, householdFromFirstRun, needsFirstRun, setupStorageKey, shouldOfferSetup, type FirstBookPick } from '@/lib/firstRun';
import type { GoalPair } from '@/lib/goals';
import { nextNonce, nextTempId } from '@/lib/tempId';
import CoverImage from '@/components/CoverImage';
import { getAvatarUrl } from '@/lib/helpers';
import { useStats } from '@/hooks/useStats';

import LandingPage from '@/components/LandingPage';
import ThemeToggle from '@/components/ThemeToggle';
import AdaptationMatchPrompt from '@/components/AdaptationMatchPrompt';
import ConfirmDialog, { type ConfirmOptions } from '@/components/ConfirmDialog';
import ReauthDialog from '@/components/ReauthDialog';
import { booksToCsv, exportJson, logsToCsv } from '@/lib/exportData';
import { downloadText } from '@/lib/downloadText';
import BottomNav from '@/components/BottomNav';
import ParentDashboard from '@/components/views/ParentDashboard';
import HistoryView from '@/components/views/HistoryView';
import HomeView from '@/components/views/HomeView';
import LibraryView from '@/components/views/LibraryView';

// --- MAIN APP ---
export default function Home() {
  // Global State
  const [session, setSession] = useState<{ user: { id: string; email?: string | null } } | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);
  const [needsOnboarding, setNeedsOnboarding] = useState(false);
  
  const [activeTab, setActiveTab] = useState<Tab>('home');
  const [libraryFocus, setLibraryFocus] = useState<{ id: string; nonce: number } | null>(null);
  const [showReaderMenu, setShowReaderMenu] = useState(false);
  
  const [activeReader, setActiveReader] = useState('');
  // Id of the household's canonical profile (the first member's). Profile
  // writes target this, not necessarily the signed-in user — so both parents
  // in a household edit the same shared family config.
  const [profileId, setProfileId] = useState<string | null>(null);
  const [readers, setReaders] = useState<string[]>([]);
  const [firstRead, setFirstRead] = useState<{ child: string; title: string } | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const [readerGoals, setReaderGoals] = useState<Record<string, GoalPair>>({});
  const [readerAvatars, setReaderAvatars] = useState<Record<string, string>>({});

  const [library, setLibrary] = useState<Book[]>([]); 
  const [logs, setLogs] = useState<ReadingLog[]>([]);
  const [adaptations, setAdaptations] = useState<Adaptation[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [quizAttempts, setQuizAttempts] = useState<QuizAttempt[]>([]);

  // Modals
  const [isAddModalOpen, setAddModalOpen] = useState(false);
  const [isScannerOpen, setScannerOpen] = useState(false);
  const [scanQuery, setScanQuery] = useState('');
  const [selectedBook, setSelectedBook] = useState<DisplayItem | null>(null);
  const [adaptationModalTarget, setAdaptationModalTarget] = useState<{
    bookTitle: string;
    bookAuthor?: string | null;
    libraryId?: string | null;
    editing?: Adaptation | null;
  } | null>(null);
  const [quizModalTarget, setQuizModalTarget] = useState<{
    bookTitle: string;
    adaptationId?: string | null;
    readingLogId?: string | null;
  } | null>(null);
  const [finishPrompt, setFinishPrompt] = useState<{
    bookTitle: string;
    bookAuthor?: string | null;
    libraryId?: string | null;
    readingLogId?: string | null;
  } | null>(null);
  const [isGoalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoalType, setEditingGoalType] = useState<'daily' | 'weekly'>('daily');
  const [isPinModalOpen, setPinModalOpen] = useState(false);
  const [pinEpoch, setPinEpoch] = useState(0);
  const [pinIntent, setPinIntent] = useState<'access' | 'change'>('access');
  const [isChildModalOpen, setChildModalOpen] = useState(false);
  const [pendingReaderChange, setPendingReaderChange] = useState<string | null>(null);
  const [isAvatarModalOpen, setAvatarModalOpen] = useState(false); 
  const [editingAvatarFor, setEditingAvatarFor] = useState<string | null>(null);
  const [isDiscoverOpen, setDiscoverOpen] = useState(false);
  const [isMagicLogOpen, setMagicLogOpen] = useState(false);
  const [assistantReady, setAssistantReady] = useState<boolean | null>(null);
  const [showYearReview, setShowYearReview] = useState(false);

  // Lightweight feedback for failed writes + milestone celebrations.
  const [toast, setToast] = useState<string | null>(null);
  const [undoRead, setUndoRead] = useState<{ id: string | number; title: string } | null>(null);
  const undoTimer = useRef<number>(0);
  const cancelledReads = useRef<Set<string>>(new Set());
  const [confirmRequest, setConfirmRequest] = useState<(ConfirmOptions & { resolve: (ok: boolean) => void }) | null>(null);
  const [reauthOpen, setReauthOpen] = useState(false);
  const [matchPrompt, setMatchPrompt] = useState<AdaptationOffer | null>(null);
  const [savingMatch, setSavingMatch] = useState(false);
  const [householdReload, setHouseholdReload] = useState(0);
  const [milestoneToast, setMilestoneToast] = useState<Milestone | null>(null);
  const celebratedInit = useRef<Set<string>>(new Set()); // readers backfilled this session
  const activeReaderRef = useRef(activeReader);
  useEffect(() => {
    activeReaderRef.current = activeReader;
  }, [activeReader]);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const showAssistantTools = session?.user.id === DEMO_USER_ID || assistantReady === true;

  useEffect(() => {
    if (!session || session.user.id === DEMO_USER_ID) return;
    let cancelled = false;
    fetch('/api/assistant')
      .then((response) => response.json())
      .then((data: { enabled?: boolean }) => {
        if (!cancelled) setAssistantReady(Boolean(data.enabled));
      })
      .catch(() => {
        if (!cancelled) setAssistantReady(false);
      });
    return () => { cancelled = true; };
  }, [session]);

  useEffect(() => {
    // Demo mode is a URL flag with no session to subscribe to. Reading it
    // during render would disagree with the server HTML, so the fixture is
    // copied into state after mount.
    if (isDemoRequest()) {
      /* eslint-disable react-hooks/set-state-in-effect -- demo fixture is applied once after mount; reading the URL during render would mismatch the server HTML */
      if (demoWantsFirstRun()) {
        setSession({ user: { id: DEMO_USER_ID, email: 'demo@example.com' } });
        setNeedsOnboarding(true);
        setReaders([]);
        setReaderGoals({});
        setLibrary([]);
        setLogs([]);
        setLoadingSession(false);
        return;
      }
      const demo = buildDemoState();
      setSession(demo.session);
      setProfileId('demo-profile');
      setNeedsOnboarding(false);
      setReaders(demo.readers);
      setReaderGoals(demo.goals);
      setReaderAvatars(demo.avatars);
      setLibrary(demo.library);
      setLogs(demo.logs);
      setAdaptations(demo.adaptations);
      setActiveReader(demoWantsParent() ? demo.readers[demo.readers.length - 1] : demo.readers[0]);
      if (new URLSearchParams(window.location.search).get('nudge') === '1') {
        const suggestions = adaptationOffer("Charlotte's Web", demo.adaptations, false);
        if (suggestions.length > 0) {
          setMatchPrompt({
            bookTitle: "Charlotte's Web",
            bookAuthor: 'E. B. White',
            libraryId: 'demo-charlotte',
            suggestions,
          });
        }
      }
      setLoadingSession(false);
      /* eslint-enable react-hooks/set-state-in-effect */
      return;
    }
    const loadHousehold = async (userId: string) => {
      // Read the household's canonical profile (the oldest one RLS lets us see).
      // For a solo family that's simply the user's own profile; for a joined
      // partner it's the first parent's profile (their empty one is ignored).
      // No profile, or a profile with no readers, is a new account.
      const { data: profiles } = await supabase.from('profiles').select('*').order('created_at', { ascending: true }).limit(1);
      const profile = profiles?.[0] as { id: string; readers?: unknown; goals?: Record<string, { daily?: number; weekly?: number }>; avatars?: Record<string, string> } | undefined;
      if (needsFirstRun(profile)) {
          setNeedsOnboarding(true);
          setReaders([]);
          setProfileId(profile?.id ?? null);
      } else if (profile) {
          setNeedsOnboarding(false);
          setProfileId(profile.id);
          const profileReaders = Array.isArray(profile.readers) ? profile.readers.filter((name): name is string => typeof name === 'string') : [];
          setReaders(profileReaders);
          setReaderGoals(profile.goals || {});
          setReaderAvatars(profile.avatars || {});
          if (!activeReaderRef.current && profileReaders.length > 0) setActiveReader(profileReaders[0]);
          try { setSetupOpen(shouldOfferSetup(localStorage.getItem(setupStorageKey(userId)))); } catch { setSetupOpen(false); }
      }
      const { data: libData } = await supabase.from('library').select('*');
      if (libData) setLibrary(libData as Book[]);
      const { data: logData } = await supabase.from('reading_logs').select('*');
      if (logData) setLogs(logData as ReadingLog[]);
      // Read Then Watch tables (migration 07) — tolerate missing tables on unmigrated installs.
      const [adaptRes, quizRes, attemptRes] = await Promise.all([
          supabase.from('adaptations').select('*').order('created_at', { ascending: false }),
          supabase.from('quizzes').select('*').order('created_at', { ascending: false }),
          supabase.from('quiz_attempts').select('*').order('completed_at', { ascending: false }),
      ]);
      if (adaptRes.data) setAdaptations(adaptRes.data as Adaptation[]);
      if (quizRes.data) setQuizzes(quizRes.data as Quiz[]);
      if (attemptRes.data) setQuizAttempts(attemptRes.data as QuizAttempt[]);
    };

    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) void loadHousehold(session.user.id).finally(() => setLoadingSession(false));
      else setLoadingSession(false);
    });
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      if (session) void loadHousehold(session.user.id);
      else setLoadingSession(false);
    });
    return () => subscription.unsubscribe();
  }, [householdReload]);

  // The PIN lives in localStorage for this device. Re-read it when the signed-in
  // user changes or after a set/clear (pinEpoch).
  // pinEpoch forces a re-read after set/clear. localStorage is the source of truth.
  const pinRecord: PinRecord | null =
    session?.user?.id && pinEpoch >= 0 ? getStoredPin(session.user.id) : null;

  // FIX: Robust lookup for covers, handles exact matches and simple fuzzy logic
  const getBookCover = (title: string) => {
      if (!title) return null;
      const exact = library.find(b => b.title === title);
      if (exact) return exact.cover_url;
      // Fuzzy fallback
      const fuzzy = library.find(b => b.title.toLowerCase().trim() === title.toLowerCase().trim());
      return fuzzy ? fuzzy.cover_url : null;
  };

  const { stats, streak, chartData, uniqueShelves, groupedHistory } = useStats({ logs, library, activeReader, readerGoals });

  // Milestone unlocks. Progress is kept in localStorage per (user, reader) so
  // each badge only celebrates once. The first computation for a reader this
  // session backfills silently (no retroactive spam for existing achievements).
  useEffect(() => {
    if (!activeReader || !session) return;
    const key = `lello:badges:${session.user.id}:${activeReader}`;
    let stored: string[] = [];
    try { stored = JSON.parse(localStorage.getItem(key) || '[]'); } catch { /* ignore */ }

    const ctx = { lifetime: stats.lifetimeCount, streak: streak.current };
    const unlocked = MILESTONES.filter(m => m.test(ctx)).map(m => m.id);
    // First-ever solo read for this reader, computed straight from the logs.
    const hasSolo = logs.some(l => l.reader_name === activeReader && l.read_mode === 'by_child' && l.timestamp);
    if (hasSolo) unlocked.push('first-solo');
    const newly = unlocked.filter(id => !stored.includes(id));
    if (newly.length === 0) return;

    try { localStorage.setItem(key, JSON.stringify(unlocked)); } catch { /* ignore */ }

    if (celebratedInit.current.has(activeReader)) {
      // Badge ids live in localStorage. Reading them during render would
      // mismatch the server HTML, so the toast is raised from this effect.
      /* eslint-disable react-hooks/set-state-in-effect -- localStorage subscription, see comment above */
      if (newly.includes('first-solo')) {
        setMilestoneToast({ id: 'first-solo', label: 'First Solo Read! 🌟', emoji: '🌟' });
      } else {
        const top = MILESTONES.filter(m => newly.includes(m.id)).pop();
        if (top) setMilestoneToast({ id: top.id, label: top.label, emoji: top.emoji });
      }
      /* eslint-enable react-hooks/set-state-in-effect */
    } else {
      celebratedInit.current.add(activeReader);
    }
  }, [stats.lifetimeCount, streak, activeReader, session, logs]);

  // --- Handlers ---
  const handleReaderChangeRequest = (name: string) => {
      setShowReaderMenu(false);
      const isParent = readers.length > 0 && name === readers[readers.length - 1];
      if (isParent || name === 'Parents') { setPinIntent('access'); setPendingReaderChange(name); setPinModalOpen(true); }
      else { setActiveReader(name); }
  };
  const finishFirstRun = (saved: { childName: string; book: FirstBookPick } | null) => {
      if (!session) return;
      if (saved) {
          setFirstRead({ child: saved.childName, title: saved.book.title });
          try { localStorage.setItem(setupStorageKey(session.user.id), 'open'); } catch { /* ignore */ }
          setSetupOpen(true);
      }
      if (session.user.id === DEMO_USER_ID) {
          if (!saved) return;
          const household = householdFromFirstRun(saved.childName);
          if (!household) return;
          setProfileId('demo-profile');
          setReaders([...household.readers]);
          setReaderGoals({});
          setReaderAvatars({});
          setActiveReader(household.readers[0]);
          setLibrary([{
              id: 'first-book',
              user_id: DEMO_USER_ID,
              title: saved.book.title,
              author: saved.book.author,
              cover_url: saved.book.coverUrl,
              ownership_status: 'owned',
              in_wishlist: false,
              rating: 0,
              memo: null,
              shelves: [],
          }]);
          setLogs([{
              id: 'first-log',
              user_id: DEMO_USER_ID,
              book_title: saved.book.title,
              book_author: saved.book.author,
              reader_name: household.readers[0],
              timestamp: new Date().toISOString(),
              read_mode: 'to_child',
          }]);
          setNeedsOnboarding(false);
          return;
      }
      setNeedsOnboarding(false);
      setHouseholdReload((n) => n + 1);
  };
  const dismissSetup = () => {
      setSetupOpen(false);
      if (!session) return;
      try { localStorage.setItem(setupStorageKey(session.user.id), 'dismissed'); } catch { /* ignore */ }
  };
  // PIN verified (verify mode) → enter the pending parent profile.
  const onPinVerified = () => { setPinModalOpen(false); if (pendingReaderChange) { setActiveReader(pendingReaderChange); setPendingReaderChange(null); }};
  // PIN created/changed (set mode) → save to this device. First-time setup
  // during a parent-access attempt also drops them into parent mode.
  const onPinSet = (hash: string, salt: string) => {
      if (session) storePin(session.user.id, hash, salt);
      setPinEpoch((n) => n + 1);
      setPinModalOpen(false);
      if (pinIntent === 'access' && pendingReaderChange) { setActiveReader(pendingReaderChange); setPendingReaderChange(null); }
      else { showToast('Parent PIN updated.'); }
  };
  const handleChangePin = () => { setPinIntent('change'); setPinModalOpen(true); };
  const askConfirm = (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
          setConfirmRequest({ ...options, resolve });
      });
  const settleConfirm = (ok: boolean) => {
      confirmRequest?.resolve(ok);
      setConfirmRequest(null);
  };
  const handleForgotPin = () => {
      if (!session?.user?.email) return;
      setReauthOpen(true);
  };
  const handleReauthenticated = () => {
      if (!session) return;
      clearStoredPin(session.user.id);
      setPinEpoch((n) => n + 1);
      setReauthOpen(false);
      showToast('Password confirmed. Choose a new PIN.');
  };
  const handleAddChildClick = () => setChildModalOpen(true);
  const handleSaveChild = async (name: string, avatar: string | null) => {
      if (!profileId) return;
      if (!readers.includes(name)) {
          const parentName = readers.length > 0 ? readers[readers.length - 1] : 'Parents';
          const kids = readers.slice(0, -1);
          const newReaders = [...kids, name, parentName];
          const newGoals = { ...readerGoals };
          const newAvatars = { ...readerAvatars };
          if (avatar) newAvatars[name] = avatar;
          setReaders(newReaders); setReaderGoals(newGoals); setReaderAvatars(newAvatars);
          const { error } = await supabase.from('profiles').update({ readers: newReaders, goals: newGoals, avatars: newAvatars }).eq('id', profileId);
          if (error) showToast("Couldn't save that child. Please try again.");
      }
  };
  const handleDeleteChild = async (name: string) => {
      if (!session) return;
      const ok = await askConfirm({
          title: `Remove ${name}?`,
          body: 'This also permanently deletes their reading history. This cannot be undone.',
          confirmLabel: 'Remove',
          tone: 'danger',
      });
      if (!ok) return;
      const newReaders = readers.filter(r => r !== name);
      const newGoals = { ...readerGoals }; delete newGoals[name];
      const newAvatars = { ...readerAvatars }; delete newAvatars[name];
      // Optimistic local cleanup
      setReaders(newReaders);
      setReaderGoals(newGoals);
      setReaderAvatars(newAvatars);
      setLogs(prev => prev.filter(l => l.reader_name !== name));
      setQuizAttempts(prev => prev.filter(a => a.reader_name !== name));
      if (activeReader === name) setActiveReader(newReaders[0] || '');
      // Persist: shared family profile + cascade-delete this reader's logs.
      // The log delete is household-scoped by RLS (no user_id filter) so a
      // child's reads logged by either parent are all removed.
      if (profileId) await supabase.from('profiles').update({ readers: newReaders, goals: newGoals, avatars: newAvatars }).eq('id', profileId);
      await supabase.from('reading_logs').delete().eq('reader_name', name);
      await supabase.from('quiz_attempts').delete().eq('reader_name', name);
  };
  const handleExport = (kind: 'json' | 'csv') => {
      const stamp = new Date().toISOString().slice(0, 10);
      switch (kind) {
          case 'json':
              downloadText(`lello-${stamp}.json`, exportJson(library, logs, new Date().toISOString()), 'application/json');
              return;
          case 'csv':
              downloadText(`lello-books-${stamp}.csv`, booksToCsv(library), 'text/csv');
              downloadText(`lello-logs-${stamp}.csv`, logsToCsv(logs), 'text/csv');
              return;
          default: {
              const unexpected: never = kind;
              return unexpected;
          }
      }
  };
  const handleDeleteAccountData = async () => {
      if (!session) return;
      if (session.user.id === DEMO_USER_ID) {
          showToast('This preview does not delete anything.');
          return;
      }
      const uid = session.user.id;
      const { data: files } = await supabase.storage.from('memories').list(uid);
      if (files && files.length > 0) {
          await supabase.storage.from('memories').remove(files.map((file) => `${uid}/${file.name}`));
      }
      // Wipe data, then the profile (so the next sign-in starts fresh at onboarding).
      await supabase.from('quiz_attempts').delete().eq('user_id', uid);
      await supabase.from('quizzes').delete().eq('user_id', uid);
      await supabase.from('adaptations').delete().eq('user_id', uid);
      await supabase.from('reading_logs').delete().eq('user_id', uid);
      await supabase.from('library').delete().eq('user_id', uid);
      await supabase.from('profiles').delete().eq('id', uid);
      clearStoredPin(uid);
      setPinEpoch((n) => n + 1);
      await supabase.auth.signOut();
  };
  const handleUpdateChildGoal = async (child: string, type: 'daily' | 'weekly', value: number) => {
      if (!profileId) return;
      const previous = readerGoals[child] ?? {};
      const newGoals = { ...readerGoals, [child]: { ...previous, [type]: value } };
      setReaderGoals(newGoals);
      if (session?.user.id === DEMO_USER_ID) return;
      await supabase.from('profiles').update({ goals: newGoals }).eq('id', profileId);
  };
  const handleGoalSave = (newGoal: number) => handleUpdateChildGoal(activeReader, editingGoalType, newGoal);
  const handleLogout = async () => { await supabase.auth.signOut(); };
  const handleOpenAvatarModal = (name: string) => { setEditingAvatarFor(name); setAvatarModalOpen(true); };
  const handleSaveAvatar = async (newAvatar: string) => { if (!editingAvatarFor || !profileId) return; const newAvatars = { ...readerAvatars, [editingAvatarFor]: newAvatar }; setReaderAvatars(newAvatars); await supabase.from('profiles').update({ avatars: newAvatars }).eq('id', profileId); };

  // --- FIXED: ADD BOOK LOGIC (Optimistic Updates) ---
  const handleAddBook = async (book: GoogleBook, selectedReaders: string[], status: 'owned' | 'borrowed' | 'wishlist', shouldLog: boolean, note: string, readDateIso?: string, quote: string = '', photoFile: File | null = null, readMode: string = 'to_child') => {
    setAddModalOpen(false);
    if (!session) return;

    // Duplicate guard: same ISBN, or same title+author (case-insensitive).
    const dupe = library.find(b =>
        (book.isbn && b.isbn && b.isbn === book.isbn) ||
        (b.title.trim().toLowerCase() === book.title.trim().toLowerCase() &&
         (b.author || '').trim().toLowerCase() === (book.author || '').trim().toLowerCase())
    );
    if (dupe) {
        const addAnyway = await askConfirm({
            title: 'Already in your library',
            body: `"${book.title}" is already in your library. Add another copy anyway? Open the book from your Library to log a read instead.`,
            confirmLabel: 'Add another copy',
        });
        if (!addAnyway) return;
    }

    const isWishlist = status === 'wishlist';
    const timestamp = readDateIso || new Date().toISOString();
    // Use a temp ID for optimistic UI
    const tempId = nextTempId();

    // 1. OPTIMISTIC UPDATE: Add to Library State immediately
    const optimisticBook: Book = { 
        id: tempId,
        user_id: session.user.id,
        title: book.title,
        author: book.author,
        cover_url: book.coverUrl, 
        ownership_status: isWishlist ? 'owned' : (status as 'owned' | 'borrowed'), 
        in_wishlist: isWishlist,
        rating: 0,
        memo: '',
        shelves: [],
        created_at: timestamp
    };
    setLibrary(prev => [optimisticBook, ...prev]);

    // 2. OPTIMISTIC UPDATE: Add to Logs State immediately if needed
    const readersToAdd = selectedReaders.length > 0 ? selectedReaders : [activeReader];
    const optimisticLogIds: string[] = [];
    if (!isWishlist && shouldLog) {
        const newOptimisticLogs = readersToAdd.map((reader) => {
            const id = nextTempId('temp-log');
            optimisticLogIds.push(id);
            return {
                id,
                user_id: session.user.id,
                book_title: book.title,
                book_author: book.author,
                reader_name: reader,
                timestamp,
                notes: note || undefined,
                quote: quote || undefined,
                read_mode: readMode,
            };
        });
        setLogs(prev => [...newOptimisticLogs, ...prev]);
    }

    // 3. BACKGROUND: Insert to DB
    const newBookPayload = {
        user_id: session.user.id,
        title: book.title,
        author: book.author,
        cover_url: book.coverUrl,
        isbn: book.isbn ?? null,
        ownership_status: isWishlist ? 'owned' : status,
        in_wishlist: isWishlist,
        rating: 0,
        memo: '',
        shelves: []
    };

    const { data: insertedBook, error } = await supabase.from('library').insert(newBookPayload).select().single();

    // 4. RECONCILE: swap temp ID with the real row, or roll back on failure.
    if (insertedBook) {
        setLibrary(prev => prev.map(b => b.id === tempId ? (insertedBook as Book) : b));
        if (!isWishlist) offerAdaptation(book.title, book.author || null, (insertedBook as Book).id);
    } else if (error) {
        console.error("Library Insert Error:", error);
        setLibrary(prev => prev.filter(b => b.id !== tempId));
        setLogs(prev => prev.filter(l => !optimisticLogIds.includes(l.id)));
        showToast("Couldn't save that book. Please try again.");
        return;
    }

    // 5. BACKGROUND: Insert Logs to DB
    if (!isWishlist && shouldLog) {
        // Upload the memory photo first (if any) so its URL goes in with the logs.
        let photoUrl: string | null = null;
        if (photoFile) {
            try { photoUrl = await uploadMemoryPhoto(photoFile, session.user.id); }
            catch { showToast("Saved, but the photo didn't upload."); }
        }
        const newLogs = readersToAdd.map(reader => ({
            user_id: session.user.id,
            book_title: book.title,
            book_author: book.author,
            reader_name: reader,
            timestamp: timestamp,
            notes: note || null,
            quote: quote || null,
            photo_url: photoUrl,
            read_mode: readMode,
        }));

        const { data: insertedLogs, error: logError } = await supabase.from('reading_logs').insert(newLogs).select();
        if (logError) {
            console.error("Log Insert Error:", logError);
            setLogs(prev => prev.filter(l => !optimisticLogIds.includes(l.id)));
            showToast("Saved the book, but couldn't log the read.");
        } else if (insertedLogs) {
            // Swap the optimistic logs for the real rows so they carry real IDs
            // (needed to delete/edit them later this session).
            setLogs(prev => [
                ...(insertedLogs as ReadingLog[]),
                ...prev.filter(l => !optimisticLogIds.includes(l.id)),
            ]);
        }
    }
  };

  const handleQuickAdd = async (e: React.MouseEvent, book: DisplayItem) => { 
      e.stopPropagation(); 
      if (!session) return; 
      
      const timestamp = new Date().toISOString();
      const newLog = {
          user_id: session.user.id,
          book_title: book.title,
          book_author: book.author,
          reader_name: activeReader,
          timestamp: timestamp,
          read_mode: 'to_child'
      };

      // Optimistic Update
      const optimisticLog: ReadingLog = { ...newLog, id: nextTempId() };
      setLogs(prev => [optimisticLog, ...prev]);

      const { data, error } = await supabase.from('reading_logs').insert(newLog).select().single();
      if (data) {
          // Swap ID
          setLogs(prev => prev.map(l => l.id === optimisticLog.id ? (data as ReadingLog) : l));
      } else if (error) {
          setLogs(prev => prev.filter(l => l.id !== optimisticLog.id));
          showToast("Couldn't log that read. Please try again.");
      }
  };

  const handleReadAgain = async (book: { title: string; author: string }, readMode: string = 'to_child') => {
      if (!session) return;
      const title = book.title;
      const author = book.author;
      const timestamp = new Date().toISOString();

      const newLog = {
          user_id: session.user.id,
          book_title: title,
          book_author: author,
          reader_name: activeReader,
          timestamp: timestamp,
          read_mode: readMode
      };

      // Optimistic
      const optimisticLog: ReadingLog = { ...newLog, id: nextTempId() };
      setLogs(prev => [optimisticLog, ...prev]);
      setSelectedBook((prev) => prev ? ({ ...prev, count: (prev.count || 0) + 1 }) : null);

      const { data, error } = await supabase.from('reading_logs').insert(newLog).select().single();
      if (data) {
          setLogs(prev => prev.map(l => l.id === optimisticLog.id ? (data as ReadingLog) : l));
      } else if (error) {
          setLogs(prev => prev.filter(l => l.id !== optimisticLog.id));
          setSelectedBook(prev => prev ? ({ ...prev, count: Math.max((prev.count || 1) - 1, 0) }) : null);
          showToast("Couldn't log that read. Please try again.");
      }
  };

  const handleTonightRead = async (book: { title: string; author: string }) => {
      if (!session) return;
      const newLog = {
          user_id: session.user.id,
          book_title: book.title,
          book_author: book.author,
          reader_name: activeReader,
          timestamp: new Date().toISOString(),
          read_mode: 'to_child',
      };
      const optimisticLog: ReadingLog = { ...newLog, id: nextTempId() };
      setLogs(prev => [optimisticLog, ...prev]);
      window.clearTimeout(undoTimer.current);
      setUndoRead({ id: optimisticLog.id, title: book.title });
      undoTimer.current = window.setTimeout(() => setUndoRead(null), 5000);

      if (session.user.id === DEMO_USER_ID) return;

      const { data, error } = await supabase.from('reading_logs').insert(newLog).select().single();
      if (cancelledReads.current.has(String(optimisticLog.id))) {
          cancelledReads.current.delete(String(optimisticLog.id));
          if (data) await supabase.from('reading_logs').delete().eq('id', (data as ReadingLog).id);
          return;
      }
      if (data) {
          setLogs(prev => prev.map(l => l.id === optimisticLog.id ? (data as ReadingLog) : l));
          setUndoRead(prev => prev && prev.id === optimisticLog.id ? { id: (data as ReadingLog).id, title: book.title } : prev);
      } else if (error) {
          setLogs(prev => prev.filter(l => l.id !== optimisticLog.id));
          setUndoRead(prev => prev && prev.id === optimisticLog.id ? null : prev);
          showToast("Couldn't log that read. Please try again.");
      }
  };

  const undoTonightRead = async () => {
      if (!undoRead || !session) return;
      const id = undoRead.id;
      window.clearTimeout(undoTimer.current);
      setUndoRead(null);
      setLogs(prev => prev.filter(l => l.id !== id));
      if (isPendingLogId(id)) {
          cancelledReads.current.add(String(id));
          return;
      }
      if (session.user.id === DEMO_USER_ID) return;
      await supabase.from('reading_logs').delete().eq('id', id);
  };

  const saveForAnotherNight = async (title: string) => {
      if (!session) return;
      const suggestion = findSeedAdaptations(title)[0];
      if (!suggestion) return;
      const book = library.find((item) => isSameBookTitle(item.title, title));
      const optimistic: Adaptation = {
          id: nextTempId('temp-adapt'),
          user_id: session.user.id,
          book_title: title,
          book_author: book?.author ?? suggestion.book_author,
          library_id: book?.id ?? null,
          title: suggestion.title,
          media_type: suggestion.media_type,
          release_year: suggestion.release_year,
          platform: null,
          status: 'want',
          watched_at: null,
          rating: 0,
          notes: suggestion.note ?? null,
          created_at: new Date().toISOString(),
      };
      setAdaptations((cur) => [optimistic, ...cur]);
      showToast('Saved for another night.');
      if (session.user.id === DEMO_USER_ID) return;
      const { data, error } = await supabase.from('adaptations').insert({
          user_id: optimistic.user_id,
          book_title: optimistic.book_title,
          book_author: optimistic.book_author,
          library_id: optimistic.library_id,
          title: optimistic.title,
          media_type: optimistic.media_type,
          release_year: optimistic.release_year,
          platform: optimistic.platform,
          status: optimistic.status,
          watched_at: optimistic.watched_at,
          rating: optimistic.rating,
          notes: optimistic.notes,
      }).select().single();
      if (data) {
          setAdaptations((cur) => cur.map((row) => row.id === optimistic.id ? (data as Adaptation) : row));
      } else if (error) {
          setAdaptations((cur) => cur.filter((row) => row.id !== optimistic.id));
          showToast("Couldn't save that adaptation.");
      }
  };

  const handleRemoveBook = async (id: number | string) => {
      const ok = await askConfirm({
          title: 'Delete this reading log?',
          body: 'This removes that one entry. The book stays in your library.',
          confirmLabel: 'Delete',
          tone: 'danger',
      });
      if (!ok) return;
      // Optimistic Delete
      setLogs(prev => prev.filter(i => i.id !== id));
      setSelectedBook(null);
      // Background DB
      await supabase.from('reading_logs').delete().eq('id', id);
  };

  const handleDeleteAsset = async (id: string | number, title: string) => {
      if (!session) return;
      const ok = await askConfirm({
          title: `Remove "${title}"?`,
          body: 'This takes the book off your library shelf.',
          confirmLabel: 'Remove',
          tone: 'danger',
      });
      if (!ok) return;
      // Resolve the library row by id (opened from Library) or by title
      // (opened from a log-derived card, where id may be a log id).
      const libBook = library.find(b => b.id === id) || library.find(b => b.title === title);
      const targetId = libBook?.id ?? id;
      // Optimistic Delete
      setLibrary(prev => prev.filter(b => b.id !== targetId));
      setSelectedBook(null);
      // Background DB — by id so duplicate titles are safe
      if (libBook) {
          await supabase.from('library').delete().eq('id', libBook.id).eq('user_id', session.user.id);
      } else {
          await supabase.from('library').delete().eq('title', title).eq('user_id', session.user.id);
      }
  };
  
  const handleUpdateStatus = async (id: string, newStatus: 'owned' | 'borrowed') => {
      // A due date only makes sense for a borrowed book; drop it when the book
      // becomes owned.
      const clearsDue = newStatus === 'owned';
      // Optimistic
      setLibrary(prev => prev.map(b => b.id === id ? { ...b, ownership_status: newStatus, ...(clearsDue ? { due_date: null } : {}) } : b));
      setSelectedBook((prev) => prev ? ({ ...prev, ownershipStatus: newStatus, ...(clearsDue ? { due_date: null } : {}) }) : null);
      // DB
      await supabase.from('library').update({ ownership_status: newStatus, ...(clearsDue ? { due_date: null } : {}) }).eq('id', id);
  };

  const handleUpdateDueDate = async (id: string, due: string | null) => {
      const prev = library.find(b => b.id === id)?.due_date ?? null;
      // Optimistic
      setLibrary(cur => cur.map(b => b.id === id ? { ...b, due_date: due } : b));
      setSelectedBook(cur => cur ? { ...cur, due_date: due } : null);
      // DB
      const { error } = await supabase.from('library').update({ due_date: due }).eq('id', id);
      if (error) {
          setLibrary(cur => cur.map(b => b.id === id ? { ...b, due_date: prev } : b));
          setSelectedBook(cur => cur ? { ...cur, due_date: prev } : null);
          showToast("Couldn't update the due date.");
      }
  };

  const handleUpdateWishlist = async (id: string, inWishlist: boolean) => {
      // Optimistic
      setLibrary(prev => prev.map(b => b.id === id ? { ...b, in_wishlist: inWishlist } : b));
      setSelectedBook(prev => prev ? { ...prev, inWishlist: inWishlist } : null);
      // DB
      await supabase.from('library').update({ in_wishlist: inWishlist }).eq('id', id);
  };

  const handleUpdateOccasion = async (id: string, occasion: string | null) => {
      setLibrary(prev => prev.map(b => b.id === id ? { ...b, occasion } : b));
      const { error } = await supabase.from('library').update({ occasion }).eq('id', id);
      if (error) showToast("Couldn't update the occasion.");
  };

  const handleUpdateRating = async (id: string, rating: number) => {
      setLibrary(prev => prev.map(b => b.id === id ? { ...b, rating } : b));
      setSelectedBook(prev => prev ? { ...prev, rating } : null);
      await supabase.from('library').update({ rating }).eq('id', id);
  };

  const handleUpdateMemo = async (id: string, memo: string) => {
      setLibrary(prev => prev.map(b => b.id === id ? { ...b, memo } : b));
      setSelectedBook(prev => prev ? { ...prev, memo } : null);
      await supabase.from('library').update({ memo }).eq('id', id);
  };

  const handleUpdateShelves = async (id: string | number, newShelves: string[]) => {
      // Resolve the library row by id (opened from Library) or by title (opened
      // from a log-derived card, where the id is a log id, not a library id).
      const libBook = library.find(b => b.id === id) || (selectedBook ? library.find(b => b.title === selectedBook.title) : undefined);
      if (!libBook) { showToast("Couldn't find that book to update its shelves."); return; }
      // Optimistic
      setLibrary(prev => prev.map(b => b.id === libBook.id ? { ...b, shelves: newShelves } : b));
      setSelectedBook(prev => prev ? { ...prev, shelves: newShelves } : prev);
      // DB
      const { error } = await supabase.from('library').update({ shelves: newShelves }).eq('id', libBook.id);
      if (error) { console.error('Shelf update error:', error); showToast("Couldn't save that shelf. Please try again."); }
  };

  const handleUpdateLogDate = async (id: string | number, iso: string) => {
      // Backdate (or correct) when a book was read.
      setLogs(prev => prev.map(l => l.id === id ? { ...l, timestamp: iso } : l));
      const { error } = await supabase.from('reading_logs').update({ timestamp: iso }).eq('id', id);
      if (error) showToast("Couldn't update the date. Please try again.");
  };

  // Attach a photo and/or quote to an existing read (Reading Memories).
  const handleAddMemory = async (logId: string | number, memory: { quote?: string; file?: File | null }) => {
      if (!session) return;
      if (isPendingLogId(logId)) { showToast('Give that read a moment to save, then add the memory.'); return; }
      const prevLog = logs.find(l => l.id === logId);
      let photoUrl: string | null = prevLog?.photo_url ?? null;
      if (memory.file) {
          try { photoUrl = await uploadMemoryPhoto(memory.file, session.user.id); }
          catch { showToast("The photo didn't upload. Please try again."); return; }
      }
      const quote = memory.quote?.trim() || prevLog?.quote || null;
      // Optimistic
      setLogs(prev => prev.map(l => l.id === logId ? { ...l, photo_url: photoUrl, quote } : l));
      const { error } = await supabase.from('reading_logs').update({ photo_url: photoUrl, quote }).eq('id', logId);
      if (error) {
          // Roll back to the prior values.
          setLogs(prev => prev.map(l => l.id === logId ? { ...l, photo_url: prevLog?.photo_url ?? null, quote: prevLog?.quote ?? null } : l));
          showToast("Couldn't save that memory. Please try again.");
      }
  };

  // --- Chapter books ("Currently Reading") ---
  const handleStartReading = async (book: { title: string; author: string }, startIso: string) => {
      if (!session) return;
      const tempId = nextTempId();
      const optimistic: ReadingLog = {
          id: tempId, user_id: session.user.id,
          book_title: book.title, book_author: book.author,
          reader_name: activeReader, timestamp: null, started_at: startIso,
      };
      setLogs(prev => [optimistic, ...prev]);
      const { data, error } = await supabase.from('reading_logs').insert({
          user_id: session.user.id, book_title: book.title, book_author: book.author,
          reader_name: activeReader, started_at: startIso, timestamp: null,
      }).select().single();
      if (data) {
          setLogs(prev => prev.map(l => l.id === tempId ? (data as ReadingLog) : l));
          showToast(`Started "${book.title}".`);
      } else if (error) {
          console.error('Start reading error:', error);
          setLogs(prev => prev.filter(l => l.id !== tempId));
          showToast(error.message ? `Couldn't start: ${error.message}` : "Couldn't start that book. Please try again.");
      }
  };

  const handleUpdateStartDate = async (logId: string | number, iso: string) => {
      setLogs(prev => prev.map(l => l.id === logId ? { ...l, started_at: iso } : l));
      const { error } = await supabase.from('reading_logs').update({ started_at: iso }).eq('id', logId);
      if (error) showToast("Couldn't update the start date.");
  };

  const handleFinishReading = async (logId: string | number, finishIso: string, readMode: string = 'to_child') => {
      const targetLog = logs.find(l => l.id === logId);
      const prevMode = targetLog?.read_mode ?? 'to_child';
      setLogs(prev => prev.map(l => l.id === logId ? { ...l, timestamp: finishIso, read_mode: readMode } : l));
      const { error } = await supabase.from('reading_logs').update({ timestamp: finishIso, read_mode: readMode }).eq('id', logId);
      if (error) {
          setLogs(prev => prev.map(l => l.id === logId ? { ...l, timestamp: null, read_mode: prevMode } : l));
          showToast("Couldn't finish that book. Please try again.");
      } else {
          showToast('Nice — book finished! 🎉');
          if (targetLog) {
              const libMatch = library.find(b => isSameBookTitle(b.title, targetLog.book_title));
              setFinishPrompt({
                  bookTitle: targetLog.book_title,
                  bookAuthor: targetLog.book_author || libMatch?.author || null,
                  libraryId: libMatch?.id ?? null,
                  readingLogId: isPendingLogId(logId) ? null : String(logId),
              });
          }
      }
  };

  // --- Read Then Watch (adaptations + parent-guided kid quizzes) ---
  const resolveLibraryIdForTitle = (bookTitle: string, candidateId?: string | number | null): string | null => {
      if (candidateId) {
          const byId = library.find(b => b.id === String(candidateId));
          if (byId && !byId.id.startsWith('temp-')) return byId.id;
      }
      const byTitle = library.find(b => isSameBookTitle(b.title, bookTitle));
      return byTitle && !byTitle.id.startsWith('temp-') ? byTitle.id : null;
  };

  const handleSaveAdaptation = async (input: AdaptationFormInput) => {
      if (!session) return;
      setAdaptationModalTarget(null);
      const resolvedLibraryId = resolveLibraryIdForTitle(input.book_title, input.library_id);
      const watchedAt = input.status === 'watched' ? new Date().toISOString() : null;

      if (input.id) {
          const prev = adaptations.find(a => a.id === input.id);
          const nextWatchedAt =
              input.status === 'watched' ? (prev?.watched_at || watchedAt) : null;
          setAdaptations(cur =>
              cur.map(a =>
                  a.id === input.id
                      ? {
                            ...a,
                            title: input.title,
                            media_type: input.media_type,
                            release_year: input.release_year,
                            platform: input.platform,
                            status: input.status,
                            watched_at: nextWatchedAt,
                            rating: input.rating,
                            notes: input.notes,
                        }
                      : a
              )
          );
          const { error } = await supabase
              .from('adaptations')
              .update({
                  title: input.title,
                  media_type: input.media_type,
                  release_year: input.release_year,
                  platform: input.platform,
                  status: input.status,
                  watched_at: nextWatchedAt,
                  rating: input.rating,
                  notes: input.notes,
              })
              .eq('id', input.id);
          if (error) {
              if (prev) setAdaptations(cur => cur.map(a => a.id === input.id ? prev : a));
              showToast("Couldn't update that adaptation.");
          }
          return;
      }

      const tempId = nextTempId('temp-adapt');
      const optimistic: Adaptation = {
          id: tempId,
          user_id: session.user.id,
          book_title: input.book_title,
          book_author: input.book_author ?? null,
          library_id: resolvedLibraryId,
          title: input.title,
          media_type: input.media_type,
          release_year: input.release_year,
          platform: input.platform,
          status: input.status,
          watched_at: watchedAt,
          rating: input.rating,
          notes: input.notes,
          created_at: new Date().toISOString(),
      };
      setAdaptations(cur => [optimistic, ...cur]);

      const { data, error } = await supabase
          .from('adaptations')
          .insert({
              user_id: session.user.id,
              book_title: input.book_title,
              book_author: input.book_author ?? null,
              library_id: resolvedLibraryId,
              title: input.title,
              media_type: input.media_type,
              release_year: input.release_year,
              platform: input.platform,
              status: input.status,
              watched_at: watchedAt,
              rating: input.rating,
              notes: input.notes,
          })
          .select()
          .single();

      if (data) {
          setAdaptations(cur => cur.map(a => a.id === tempId ? (data as Adaptation) : a));
          showToast(`Added "${input.title}".`);
      } else if (error) {
          setAdaptations(cur => cur.filter(a => a.id !== tempId));
          showToast("Couldn't save that adaptation.");
      }
  };

  const offerAdaptation = (title: string, author: string | null, libraryId: string | null) => {
      if (!session?.user?.id) return;
      const suggestions = adaptationOffer(
          title,
          adaptations,
          isNudgeDismissed(session.user.id, title)
      );
      if (suggestions.length === 0) return;
      setMatchPrompt({ bookTitle: title, bookAuthor: author, libraryId, suggestions });
  };

  const dismissMatch = () => {
      if (matchPrompt && session?.user?.id) dismissNudge(session.user.id, matchPrompt.bookTitle);
      setMatchPrompt(null);
  };

  const acceptMatch = async () => {
      if (!matchPrompt || !session) return;
      const prompt = matchPrompt;
      setSavingMatch(true);
      const rows = prompt.suggestions.map((suggestion) => ({
          user_id: session.user.id,
          book_title: prompt.bookTitle,
          book_author: prompt.bookAuthor ?? suggestion.book_author,
          library_id: resolveLibraryIdForTitle(prompt.bookTitle, prompt.libraryId),
          title: suggestion.title,
          media_type: suggestion.media_type,
          release_year: suggestion.release_year,
          platform: null,
          status: 'want' as const,
          watched_at: null,
          rating: 0,
          notes: suggestion.note ?? null,
      }));
      const optimistic: Adaptation[] = rows.map((row) => ({
          ...row,
          id: nextTempId('temp-adapt'),
          created_at: new Date().toISOString(),
      }));
      setAdaptations((cur) => [...optimistic, ...cur]);
      setMatchPrompt(null);
      if (session.user.id === DEMO_USER_ID) {
          setSavingMatch(false);
          showToast(rows.length > 1 ? `Saved ${rows.length} adaptations.` : `Saved "${rows[0].title}".`);
          return;
      }
      const { data, error } = await supabase.from('adaptations').insert(rows).select();
      setSavingMatch(false);
      if (error || !data) {
          setAdaptations((cur) => cur.filter((row) => !optimistic.some((item) => item.id === row.id)));
          showToast("Couldn't save that adaptation.");
          return;
      }
      setAdaptations((cur) => [
          ...(data as Adaptation[]),
          ...cur.filter((row) => !optimistic.some((item) => item.id === row.id)),
      ]);
      showToast(rows.length > 1 ? `Saved ${rows.length} adaptations.` : `Saved "${rows[0].title}".`);
  };

  const handleQuickAddAdaptation = (bookTitle: string, bookAuthor: string | null | undefined, libraryId: string | number | null | undefined, suggestion: SeedSuggestion) => {
      void handleSaveAdaptation({
          book_title: bookTitle,
          book_author: bookAuthor ?? suggestion.book_author,
          library_id: libraryId ? String(libraryId) : null,
          title: suggestion.title,
          media_type: suggestion.media_type,
          release_year: suggestion.release_year,
          platform: null,
          status: 'want',
          rating: 0,
          notes: suggestion.note ?? null,
      });
  };

  const handleUpdateAdaptationStatus = async (id: string, status: AdaptationStatus) => {
      const prev = adaptations.find(a => a.id === id);
      if (!prev) return;
      const watchedAt = status === 'watched' ? (prev.watched_at || new Date().toISOString()) : null;
      setAdaptations(cur => cur.map(a => a.id === id ? { ...a, status, watched_at: watchedAt } : a));
      const { error } = await supabase
          .from('adaptations')
          .update({ status, watched_at: watchedAt })
          .eq('id', id);
      if (error) {
          setAdaptations(cur => cur.map(a => a.id === id ? prev : a));
          showToast("Couldn't update status.");
      }
  };

  const handleDeleteAdaptation = async (adaptation: Adaptation) => {
      const ok = await askConfirm({
          title: `Remove "${adaptation.title}"?`,
          body: 'This drops it from Read Then Watch. The book stays.',
          confirmLabel: 'Remove',
          tone: 'danger',
      });
      if (!ok) return;
      setAdaptations(cur => cur.filter(a => a.id !== adaptation.id));
      const { error } = await supabase.from('adaptations').delete().eq('id', adaptation.id);
      if (error) {
          setAdaptations(cur => [adaptation, ...cur]);
          showToast("Couldn't delete that adaptation.");
      }
  };

  const handleCompleteQuiz = async (payload: QuizSavePayload) => {
      if (!session) return;
      const validAdaptationId =
          payload.adaptationId && !payload.adaptationId.startsWith('temp-')
              ? payload.adaptationId
              : null;
      const validLogId =
          payload.readingLogId && !isPendingLogId(payload.readingLogId)
              ? payload.readingLogId
              : null;

      const { data: quizRow, error: quizError } = await supabase
          .from('quizzes')
          .insert({
              user_id: session.user.id,
              book_title: payload.bookTitle,
              adaptation_id: validAdaptationId,
              reading_log_id: validLogId,
              reader_name: payload.readerName,
              questions: payload.questions,
          })
          .select()
          .single();

      if (quizError || !quizRow) {
          showToast("Couldn't save the quiz right now.");
          return;
      }

      const savedQuiz = quizRow as Quiz;
      setQuizzes(cur => [savedQuiz, ...cur]);

      const { data: attemptRow, error: attemptError } = await supabase
          .from('quiz_attempts')
          .insert({
              user_id: session.user.id,
              quiz_id: savedQuiz.id,
              reader_name: payload.readerName,
              answers: payload.answers,
              score: null,
              total: payload.questions.length,
          })
          .select()
          .single();

      if (attemptError || !attemptRow) {
          showToast("Quiz saved, but couldn't record the answers.");
          return;
      }

      setQuizAttempts(cur => [attemptRow as QuizAttempt, ...cur]);
      showToast(`Saved ${payload.readerName}'s story quiz!`);
  };

  const handleCancelReading = async (logId: string | number) => {
      const ok = await askConfirm({
          title: 'Stop tracking this chapter book?',
          body: 'This removes the in-progress entry.',
          confirmLabel: 'Stop tracking',
          tone: 'danger',
      });
      if (!ok) return;
      setLogs(prev => prev.filter(l => l.id !== logId));
      await supabase.from('reading_logs').delete().eq('id', logId);
  };

  const handleDiscoverAdd = async (title: string, author: string, status: 'owned' | 'wishlist') => {
      if (!session) return;
      const isWishlist = status === 'wishlist';
      
      // Optimistic
      const tempId = nextTempId();
      const optimisticBook: Book = {
          id: tempId,
          user_id: session.user.id,
          title,
          author,
          cover_url: null,
          ownership_status: 'owned',
          in_wishlist: isWishlist,
          rating: 0,
          memo: '',
          shelves: [],
          created_at: new Date().toISOString()
      };
      setLibrary(prev => [optimisticBook, ...prev]);

      // Best-effort cover enrichment: the AI only gives us a title/author, so
      // look the book up via the same search route to grab a cover.
      let coverUrl: string | null = null;
      try {
          const res = await fetch('/api/search', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ query: `${title} ${author}` }),
          });
          const searchData = await res.json();
          coverUrl = searchData?.results?.[0]?.coverUrl ?? null;
          if (coverUrl) setLibrary(prev => prev.map(b => b.id === tempId ? { ...b, cover_url: coverUrl } : b));
      } catch { /* cover is best-effort */ }

      const { data, error } = await supabase.from('library').insert({
          user_id: session.user.id,
          title,
          author,
          cover_url: coverUrl,
          ownership_status: 'owned',
          in_wishlist: isWishlist,
          rating: 0,
          memo: ''
      }).select().single();

      if (data) {
          setLibrary(prev => prev.map(b => b.id === tempId ? (data as Book) : b));
          if (!isWishlist) offerAdaptation(title, author, (data as Book).id);
      } else if (error) {
          console.error('Discover Add Error:', error);
          setLibrary(prev => prev.filter(b => b.id !== tempId));
          showToast("Couldn't add that book. Please try again.");
      }
  };

  const handleMagicLogged = (log: ReadingLog) => {
      // The route already inserted the row; just reflect it locally.
      setLogs(prev => [log, ...prev]);
      if (log.reader_name) setActiveReader(log.reader_name);
      showToast(`Logged "${log.book_title}" for ${log.reader_name}.`);
  };

  const selectedBookHistory = useMemo(() => {
      if (!selectedBook) return [];
      // Only completed reads appear in history; in-progress chapter books show
      // in the "Currently reading" control instead.
      return logs
        .filter((l): l is ReadingLog & { timestamp: string } => l.book_title === selectedBook.title && Boolean(l.timestamp))
        .map((l) => ({
            id: l.id, title: l.book_title, author: l.book_author, reader: l.reader_name, timestamp: l.timestamp, notes: l.notes, started_at: l.started_at, photo_url: l.photo_url, quote: l.quote,
        }))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  }, [selectedBook, logs]);

  // The active reader's in-progress chapter book for the open title (if any).
  const selectedBookActiveReading = useMemo(() => {
      if (!selectedBook) return null;
      return logs.find(l => l.book_title === selectedBook.title && l.reader_name === activeReader && l.started_at && !l.timestamp) || null;
  }, [selectedBook, logs, activeReader]);

  const selectedBookAdaptations = useMemo(() => {
      if (!selectedBook) return [];
      return adaptations.filter(
          a => a.library_id === String(selectedBook.id) || isSameBookTitle(a.book_title, selectedBook.title)
      );
  }, [selectedBook, adaptations]);

  const selectedBookQuizAttemptCount = useMemo(() => {
      if (!selectedBook) return 0;
      const matchingQuizIds = new Set(
          quizzes.filter(q => isSameBookTitle(q.book_title, selectedBook.title)).map(q => q.id)
      );
      return quizAttempts.filter(a => matchingQuizIds.has(a.quiz_id)).length;
  }, [selectedBook, quizzes, quizAttempts]);

  // --- RENDER FUNCTIONS ---
  
  if (loadingSession) return (
    <div className="min-h-screen bg-canvas px-6 pt-16" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-40 rounded-xl bg-sunken" />
      <div className="mt-6 h-24 rounded-[2rem] bg-sunken" />
      <div className="mt-3 h-24 rounded-[2rem] bg-sunken" />
      <div className="mt-3 h-24 rounded-[2rem] bg-sunken" />
    </div>
  );
  if (!session) return <LandingPage />;
  if (needsOnboarding) return <OnboardingWizard userId={session.user.id} preview={session.user.id === DEMO_USER_ID} onComplete={finishFirstRun} />;

  return (
    <>
    <div className="flex flex-col min-h-screen pb-32">
      <header className="fixed top-0 left-0 right-0 bg-canvas/90 backdrop-blur-md z-[100] flex items-center justify-between px-6 pt-[max(1rem,env(safe-area-inset-top))] pb-4">
        {/* Scanner */}
        <button
            onClick={() => setScannerOpen(true)}
            className="p-2 hover:bg-sunken rounded-2xl active:scale-90"
            aria-label="Scan a barcode"
        >
            <ScanBarcode size={28} className="text-ink" />
        </button>
        <div className="flex items-center gap-3">
            <div className="relative">
                <button onClick={() => setShowReaderMenu(!showReaderMenu)} className="w-10 h-10 rounded-full overflow-hidden border-2 border-surface shadow-sm ring-1 ring-line-strong active:scale-90 transition-transform" aria-label="Reader menu">
                    {/* Fixed Avatar Crash by using safe helper */}
                    <CoverImage
                        src={getAvatarUrl(activeReader, readerAvatars)}
                        className="w-full h-full object-cover bg-accent-soft"
                        alt={activeReader ? `${activeReader} avatar` : 'Reader avatar'}
                    />
                </button>
                {showReaderMenu && (
                <>
                    <div className="fixed inset-0 z-10" onClick={() => setShowReaderMenu(false)} />
                    <div className="absolute right-0 mt-3 w-56 bg-surface rounded-3xl shadow-2xl border border-line py-3 z-20 animate-in fade-in zoom-in-95 duration-200">
                    <div className="px-5 py-2 text-[10px] font-bold text-faint uppercase tracking-widest">Reader</div>
                    {readers.map(name => (
                        <button key={name} onClick={() => handleReaderChangeRequest(name)} className="w-full px-5 py-3 flex items-center justify-between hover:bg-canvas transition-colors">
                        <span className="font-bold text-ink">{name}</span>
                        {activeReader === name && <Check size={18} className="text-good" strokeWidth={3} />}
                        </button>
                    ))}
                    <div className="mx-3 mt-2 border-t border-line pt-3">
                        <p className="px-2 pb-2 text-[10px] font-bold text-faint uppercase tracking-widest">Theme</p>
                        <ThemeToggle />
                    </div>
                    </div>
                </>
                )}
            </div>
        </div>
      </header>
      <main className="mt-[calc(5.5rem+env(safe-area-inset-top))] px-6 max-w-lg mx-auto w-full">
        {readers.length > 0 && activeReader === readers[readers.length-1] ? (
          <ParentDashboard
            readers={readers}
            readerAvatars={readerAvatars}
            readerGoals={readerGoals}
            onOpenAvatar={handleOpenAvatarModal}
            onDeleteChild={handleDeleteChild}
            onUpdateChildGoal={handleUpdateChildGoal}
            onAddChild={handleAddChildClick}
            onShowYearReview={() => setShowYearReview(true)}
            onChangePin={handleChangePin}
            onExportJson={() => handleExport('json')}
            onExportCsv={() => handleExport('csv')}
            onDeleteAccountData={() => { void handleDeleteAccountData(); }}
            onLogout={handleLogout}
            onExitParentMode={() => setActiveReader(readers[0] || '')}
            preview={session.user.id === DEMO_USER_ID}
          />
        ) : (activeTab === 'library' ? (
          <LibraryView
            library={library}
            adaptations={adaptations}
            uniqueShelves={uniqueShelves}
            userId={session.user.id}
            onSelectBook={setSelectedBook}
            onUpdateOccasion={handleUpdateOccasion}
            focusFilter={libraryFocus}
          />
        ) : activeTab === 'home' ? (
          <HomeView
            activeReader={activeReader}
            stats={stats}
            streak={streak}
            library={library}
            logs={logs}
            adaptations={adaptations}
            getBookCover={getBookCover}
            onSelectBook={setSelectedBook}
            onReadTonight={(book) => { void handleTonightRead(book); }}
            onSaveForLater={(title) => { void saveForAnotherNight(title); }}
            onViewBorrowed={() => { setLibraryFocus({ id: 'borrowed', nonce: nextNonce() }); setActiveTab('library'); }}
            firstReadLine={firstRead ? firstReadLine(firstRead.child, firstRead.title) : null}
            setup={setupOpen ? {
              onDismiss: dismissSetup,
              onInvite: () => { const parent = readers[readers.length - 1]; if (parent) handleReaderChangeRequest(parent); },
              onGoal: () => { setEditingGoalType('daily'); setGoalModalOpen(true); },
              onWish: () => { setScanQuery(''); setAddModalOpen(true); },
            } : null}
          />
        ) : (
          <HistoryView
            stats={stats}
            chartData={chartData}
            activeReader={activeReader}
            groupedHistory={groupedHistory}
            adaptations={adaptations}
            quizzes={quizzes}
            quizAttempts={quizAttempts}
            onSelectBook={setSelectedBook}
            onQuickAdd={handleQuickAdd}
            onOpenGoal={(type) => { setEditingGoalType(type); setGoalModalOpen(true); }}
          />
        ))}
      </main>
      {readers.length > 0 && activeReader !== readers[readers.length-1] && (<BottomNav activeTab={activeTab} onTabChange={setActiveTab} />)}
      {readers.length > 0 && activeReader !== readers[readers.length-1] && (
        <div className="fixed bottom-24 left-0 right-0 flex justify-center items-center gap-4 z-40 pointer-events-none">
            {/* Standard Add Button */}
            <button 
                onClick={() => { setScanQuery(''); setAddModalOpen(true); }}
                className="pointer-events-auto bg-fill text-on-fill px-8 py-4 rounded-full font-bold shadow-2xl flex items-center gap-2 active:scale-95 transition-transform hover:bg-fill-hover min-h-14"
                aria-label="Add a book"
            >
                <Plus size={20} strokeWidth={3} />
                <span>Add</span>
            </button>
        </div>
      )}
    </div>
    
    <AddBookModal 
        isOpen={isAddModalOpen} 
        onClose={() => setAddModalOpen(false)} 
        onAdd={handleAddBook} 
        readers={readers.slice(0, -1)} 
        activeReader={activeReader === readers[readers.length-1] ? readers[0] : activeReader}
        initialQuery={scanQuery}
        onTypeSentence={showAssistantTools ? () => { setAddModalOpen(false); setMagicLogOpen(true); } : undefined}
        onHelpChoose={showAssistantTools ? () => { setAddModalOpen(false); setDiscoverOpen(true); } : undefined}
    />
    <BarcodeScanner
        isOpen={isScannerOpen}
        onClose={() => setScannerOpen(false)}
        onDetected={(isbn) => {
            setScannerOpen(false);
            setScanQuery(isbn);     // search route auto-detects ISBN
            setAddModalOpen(true);  // hand off to the existing add flow
        }}
    />
    <BookDetailModal 
        book={selectedBook} 
        history={selectedBookHistory} 
        onClose={() => setSelectedBook(null)} 
        onReadAgain={handleReadAgain} 
        onRemove={handleRemoveBook} 
        onDeleteAsset={handleDeleteAsset} 
        onUpdateStatus={handleUpdateStatus}
        onUpdateDueDate={handleUpdateDueDate}
        onUpdateWishlist={handleUpdateWishlist}
        onUpdateRating={handleUpdateRating} 
        onUpdateMemo={handleUpdateMemo}
        onUpdateShelves={handleUpdateShelves}
        onUpdateLogDate={handleUpdateLogDate}
        onAddMemory={handleAddMemory}
        allShelves={uniqueShelves}
        activeReader={activeReader}
        activeReading={selectedBookActiveReading}
        onStartReading={handleStartReading}
        onUpdateStartDate={handleUpdateStartDate}
        onFinishReading={handleFinishReading}
        onCancelReading={handleCancelReading}
        adaptations={selectedBookAdaptations}
        quizAttemptCount={selectedBookQuizAttemptCount}
        onAddAdaptation={() => {
            if (!selectedBook) return;
            setAdaptationModalTarget({
                bookTitle: selectedBook.title,
                bookAuthor: selectedBook.author,
                libraryId: resolveLibraryIdForTitle(selectedBook.title, selectedBook.id),
                editing: null,
            });
        }}
        onEditAdaptation={(adaptation) => {
            if (!selectedBook) return;
            setAdaptationModalTarget({
                bookTitle: selectedBook.title,
                bookAuthor: selectedBook.author,
                libraryId: adaptation.library_id ?? resolveLibraryIdForTitle(selectedBook.title, selectedBook.id),
                editing: adaptation,
            });
        }}
        onDeleteAdaptation={handleDeleteAdaptation}
        onUpdateAdaptationStatus={handleUpdateAdaptationStatus}
        onQuickAddAdaptation={(suggestion) => {
            if (!selectedBook) return;
            handleQuickAddAdaptation(selectedBook.title, selectedBook.author, selectedBook.id, suggestion);
        }}
        onOpenQuiz={(adaptationId) => {
            if (!selectedBook) return;
            setQuizModalTarget({
                bookTitle: selectedBook.title,
                adaptationId: adaptationId ?? null,
                readingLogId: null,
            });
        }}
    />
    {adaptationModalTarget && (
        <AdaptationModal
            key={`${adaptationModalTarget.bookTitle}-${adaptationModalTarget.editing?.id || 'new'}`}
            bookTitle={adaptationModalTarget.bookTitle}
            bookAuthor={adaptationModalTarget.bookAuthor}
            libraryId={adaptationModalTarget.libraryId}
            initialAdaptation={adaptationModalTarget.editing}
            onClose={() => setAdaptationModalTarget(null)}
            onSave={handleSaveAdaptation}
        />
    )}
    {quizModalTarget && (
        <QuizModal
            key={`${quizModalTarget.bookTitle}-${quizModalTarget.adaptationId || 'book'}`}
            bookTitle={quizModalTarget.bookTitle}
            readers={readers}
            activeReader={activeReader}
            adaptations={adaptations.filter(a => isSameBookTitle(a.book_title, quizModalTarget.bookTitle))}
            initialAdaptationId={quizModalTarget.adaptationId}
            readingLogId={quizModalTarget.readingLogId}
            onClose={() => setQuizModalTarget(null)}
            onComplete={handleCompleteQuiz}
        />
    )}
    <GoalAdjustmentModal isOpen={isGoalModalOpen} onClose={() => setGoalModalOpen(false)} type={editingGoalType} currentGoal={readerGoals[activeReader]?.[editingGoalType] ?? 1} onSave={handleGoalSave} />
    <PinModal
        isOpen={isPinModalOpen}
        mode={pinIntent === 'change' || !pinRecord ? 'set' : 'verify'}
        pinRecord={pinRecord}
        onClose={() => setPinModalOpen(false)}
        onVerified={onPinVerified}
        onSet={onPinSet}
        onForgot={handleForgotPin}
    />
    {reauthOpen && session?.user?.email && (
        <ReauthDialog
            email={session.user.email}
            preview={session.user.id === DEMO_USER_ID}
            onClose={() => setReauthOpen(false)}
            onVerified={handleReauthenticated}
        />
    )}
    {confirmRequest && (
        <ConfirmDialog
            title={confirmRequest.title}
            body={confirmRequest.body}
            confirmLabel={confirmRequest.confirmLabel}
            tone={confirmRequest.tone}
            onConfirm={() => settleConfirm(true)}
            onCancel={() => settleConfirm(false)}
        />
    )}
    <AddChildModal isOpen={isChildModalOpen} onClose={() => setChildModalOpen(false)} onAdd={handleSaveChild} existingNames={readers} />
    <AvatarModal isOpen={isAvatarModalOpen} onClose={() => setAvatarModalOpen(false)} onSave={handleSaveAvatar} currentAvatar={editingAvatarFor ? readerAvatars[editingAvatarFor] : null} name={editingAvatarFor || ''} />
    <DiscoverModal 
        isOpen={isDiscoverOpen} 
        onClose={() => setDiscoverOpen(false)} 
        onAddBook={handleDiscoverAdd}
    />
    <MagicLogModal
        isOpen={isMagicLogOpen}
        onClose={() => setMagicLogOpen(false)}
        readers={readers.slice(0, -1)}
        onLogged={handleMagicLogged}
    />
    {showYearReview && (
        <YearInReview
            logs={logs}
            library={library}
            readerName={activeReader}
            onClose={() => setShowYearReview(false)}
        />
    )}
    {milestoneToast && <MilestoneToast milestone={milestoneToast} onDone={() => setMilestoneToast(null)} />}
    {matchPrompt && (
      <div className={`fixed inset-x-0 ${toast || finishPrompt ? 'bottom-44' : 'bottom-28'} z-[127] flex justify-center px-4 pointer-events-none transition-all`}>
        <AdaptationMatchPrompt
          offer={matchPrompt}
          onDismiss={dismissMatch}
          onSave={() => { void acceptMatch(); }}
          saving={savingMatch}
        />
      </div>
    )}
    {finishPrompt && (
      <div className={`fixed inset-x-0 ${toast ? 'bottom-44' : 'bottom-28'} z-[126] flex justify-center px-4 pointer-events-none transition-all`}>
        <div className="pointer-events-auto w-full max-w-md bg-surface border border-line-strong rounded-3xl p-4 shadow-2xl animate-in slide-in-from-bottom-4 fade-in duration-200">
          <div className="flex items-start justify-between gap-2 mb-3">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-good uppercase tracking-widest">Book Finished</p>
              <p className="text-sm font-bold text-ink truncate">{finishPrompt.bookTitle}</p>
            </div>
            <button
              type="button"
              onClick={() => setFinishPrompt(null)}
              className="p-1 text-faint hover:text-muted rounded-full"
              aria-label="Dismiss"
            >
              <X size={16} />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const promptData = finishPrompt;
                setFinishPrompt(null);
                setQuizModalTarget({
                  bookTitle: promptData.bookTitle,
                  adaptationId: adaptations.find(a => isSameBookTitle(a.book_title, promptData.bookTitle))?.id ?? null,
                  readingLogId: promptData.readingLogId ?? null,
                });
              }}
              className="flex-1 py-2.5 px-3 rounded-2xl bg-accent-soft text-accent-ink border border-accent-line text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-accent-soft active:scale-95 transition-all"
            >
              <HelpCircle size={14} /> Take a quick quiz?
            </button>
            <button
              type="button"
              onClick={() => {
                const promptData = finishPrompt;
                setFinishPrompt(null);
                setAdaptationModalTarget({
                  bookTitle: promptData.bookTitle,
                  bookAuthor: promptData.bookAuthor,
                  libraryId: promptData.libraryId,
                  editing: null,
                });
              }}
              className="flex-1 py-2.5 px-3 rounded-2xl bg-info-soft text-info border border-info-line text-xs font-bold flex items-center justify-center gap-1.5 hover:bg-info-soft active:scale-95 transition-all"
            >
              <Film size={14} /> Save for another night
            </button>
          </div>
        </div>
      </div>
    )}
    {undoRead && (
      <div className="fixed inset-x-0 bottom-28 z-[125] flex justify-center px-4 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3 bg-fill text-on-fill text-sm font-bold rounded-2xl pl-5 pr-2 py-2 shadow-2xl animate-in slide-in-from-bottom-4 fade-in duration-200 max-w-md">
          <span className="truncate">Logged {undoRead.title}</span>
          <button type="button" onClick={() => { void undoTonightRead(); }} className="min-h-11 px-4 rounded-xl bg-surface text-ink font-bold">
            Undo
          </button>
        </div>
      </div>
    )}
    {toast && !undoRead && (
      <div className="fixed inset-x-0 bottom-28 z-[125] flex justify-center px-4 pointer-events-none">
        <div className="pointer-events-auto bg-fill text-on-fill text-sm font-bold rounded-2xl px-5 py-3 shadow-2xl animate-in slide-in-from-bottom-4 fade-in duration-200">
          {toast}
        </div>
      </div>
    )}
    </>
  );
};
