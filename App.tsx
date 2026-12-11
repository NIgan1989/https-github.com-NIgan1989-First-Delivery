
import React, { useState, useEffect } from 'react';
import { NavBar } from './components/NavBar';
import { TopBar } from './components/TopBar';
import { CommandPalette } from './components/CommandPalette';
import { pageTitle, PARENT_TAB, startViewFor } from './components/navItems';
import { useTheme } from './lib/theme';
import { useNotices } from './lib/notifications';
import { RentModal } from './components/RentModal';
import { Toast, ToastType } from './components/Toast';
import { MobileHeader } from './components/MobileHeader';
import { LogoMark } from './components/Logo';
import { Icons } from './components/Icons';
import { EquipmentSheet } from './components/EquipmentSheet';
import { haptic, useKeyboardOpen } from './lib/mobile';
import { User, UserRole, Equipment, RentRequest, RequestStatus } from './types';
import { mockService } from './services/mockService';
import { 
  supabase, 
  OPENED_FROM_RECOVERY_LINK,
  getProfile, 
  fetchEquipment, 
  createEquipment, 
  updateEquipmentInDb, 
  deleteEquipmentFromDb, 
  fetchRequests,
  createRequestInDb,
  updateRequestStatusInDb,
  updateRequestInDb
} from './services/supabase';

// Import Views
import { LoginView } from './views/LoginView';
import { SetNewPasswordView } from './views/SetNewPasswordView';
import { CatalogView } from './views/CatalogView';
import { RequestsView } from './views/RequestsView';
import { AdminDashboardView } from './views/AdminDashboardView';
import { AdminEquipmentView } from './views/AdminEquipmentView';
import { EquipmentFormView } from './views/EquipmentFormView';
import { ProfileView } from './views/ProfileView';
import { CalendarView } from './views/CalendarView';
import { HomeView, ActiveRentalBanner } from './views/HomeView';
import { NotificationsView } from './views/NotificationsView';
import { SettingsView } from './views/SettingsView';
import { SupportView } from './views/SupportView';
import { LanguageProvider, useLanguage, translate, getLanguage } from './context/LanguageContext';

/** Translate in the current language; safe inside long-lived closures (realtime callbacks). */
const tr = (key: string, vars?: Record<string, string | number>) => translate(getLanguage(), key, vars);

const ADMIN_EMAILS = [
  'aidar.karabalayev@firstdelivery.kz',
  'maxat.iskaliyev@gmail.com',
  'dulat280489@gmail.com',
  'denis.burtsev@firstdelivery.kz'
];

const AppContent: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  // True after the user opens the "reset password" link from the email.
  const [isRecovery, setIsRecovery] = useState(OPENED_FROM_RECOVERY_LINK);
  const [loadingText, setLoadingText] = useState('');
  const [view, setView] = useState<string>('home');
  // Mobile: content scrolls inside this container so header and tab bar stay put
  const scrollRef = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [view]);

  // Partners start on the equipment list (they have no «Сегодня» screen)
  useEffect(() => {
    if (user && user.role !== UserRole.ADMIN && view === 'home') setView('catalog');
  }, [user, view]);

  // Tapping the tab you're already on scrolls back to the top (iOS/Android convention)
  const navigate = (raw: string) => {
    // Partners have no «Сегодня» screen: the equipment list is their start screen
    const id = raw === 'home' && user?.role !== UserRole.ADMIN ? 'catalog' : raw;
    if (id === view) { scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (id !== 'catalog') setCatalogFav(false);
    setView(id);
  };

  // Hide the floating tab bar while the on-screen keyboard is open
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  useKeyboardOpen(setKeyboardOpen);

  // Pull to refresh (phones): drag the list down from the very top
  const pull = React.useRef<{ y: number } | null>(null);
  const [pullDy, setPullDy] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const PULL_TRIGGER = 70;
  const onPullStart = (e: React.TouchEvent) => {
    if ((scrollRef.current?.scrollTop ?? 1) <= 0 && !refreshing) pull.current = { y: e.touches[0].clientY };
  };
  const onPullMove = (e: React.TouchEvent) => {
    if (!pull.current) return;
    const dy = e.touches[0].clientY - pull.current.y;
    if (dy <= 0) { setPullDy(0); return; }
    const eased = Math.min(110, dy * 0.5);
    if (eased >= PULL_TRIGGER && pullDy < PULL_TRIGGER) haptic(8);
    setPullDy(eased);
  };
  const onPullEnd = async () => {
    if (!pull.current) return;
    pull.current = null;
    if (pullDy >= PULL_TRIGGER) {
      setRefreshing(true); setPullDy(48);
      await Promise.all([loadEquipment(), loadRequests()]).catch(() => {});
      setRefreshing(false);
    }
    setPullDy(0);
  };
  
  // Track user ID in ref to access it in closures without stale state
  const userIdRef = React.useRef<string | null>(null);
  
  // Theme: white or neutral (dark theme removed)
  const { theme, setTheme } = useTheme();
  const { language, t } = useLanguage();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [catalogFav, setCatalogFav] = useState(false);
  
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [requests, setRequests] = useState<RentRequest[]>([]);
  
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [detailEquipment, setDetailEquipment] = useState<Equipment | null>(null);
  const [equipmentLoading, setEquipmentLoading] = useState(true);
  const [adminEditingEquipment, setAdminEditingEquipment] = useState<Equipment | null>(null);
  const [editingRequest, setEditingRequest] = useState<RentRequest | null>(null);
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);

  useEffect(() => {
    // Request notification permission on mount
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const showToast = (message: string, type: ToastType = 'info') => {
    setToast({ message, type });

    // Send System Notification (Push-like)
    if ('Notification' in window && Notification.permission === 'granted') {
        // Prevent duplicate notifications if tab is focused (optional, but good UX)
        // But for "push feel", we usually send it anyway or check document.hidden
        // Let's send it always to ensure user sees it
        
        try {
            const icons = {
                success: '✅',
                error: '❌',
                warning: '⚠️',
                info: 'ℹ️'
            };
            
            new Notification('First Delivery', {
                body: message,
                icon: '/icon-192.png', // Ensure this exists or use a CDN link
                tag: message, // Simple dedup by message content
                requireInteraction: type === 'error' || type === 'warning' // Keep important ones on screen
            });
        } catch (e) {
            console.error("Notification API error", e);
        }
    }
  };

  const isSupabaseReady = (supabase as any).supabaseKey && (supabase as any).supabaseKey !== 'MISSING_KEY';

  useEffect(() => {
    if (user?.id) {
       userIdRef.current = user.id;
    } else {
       userIdRef.current = null;
    }
  }, [user]);

  useEffect(() => {
    // 0. SELF-HEALING: Version Check & Cache Clearing
    const APP_VERSION = '1.1.0'; // Increment this on every major deploy
    const storedVersion = localStorage.getItem('app_version');

    if (storedVersion !== APP_VERSION) {
        console.log(`🚀 New version detected (${APP_VERSION}). Clearing cache...`);
        
        // 1. Clear Local Storage, but keep the user's own preferences (fd_*: theme, language, favorites, view)
        const keep: Record<string, string> = {};
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && k.startsWith('fd_')) keep[k] = localStorage.getItem(k) || '';
        }
        localStorage.clear();
        Object.entries(keep).forEach(([k, v]) => localStorage.setItem(k, v));
        localStorage.setItem('app_version', APP_VERSION);

        // 2. Unregister Service Workers (to force reload index.html)
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker.getRegistrations().then(registrations => {
                for (let registration of registrations) {
                    registration.unregister();
                }
            });
        }
        
        // 3. Clear Supabase Auth (Just in case)
        // We can't use supabase.auth.signOut() easily here without async, 
        // but clearing localStorage handles the persistence part mostly.
    }

  }, []);

  // ⌘K / Ctrl+K opens search from anywhere
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen(v => !v); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Browser tab title follows the screen
  useEffect(() => {
    document.title = `${pageTitle(view, language) || 'First Delivery'} · First Delivery`;
  }, [view, language]);

  // Load Public Data (Equipment) immediately
  const loadEquipment = async () => {
    try {
      // Add timeout to equipment fetch (Increased to 15s for cold starts)
      const fetchPromise = fetchEquipment();
      const timeoutPromise = new Promise<null>((resolve) => setTimeout(() => resolve(null), 15000));
      
      const dbEquip = await Promise.race([fetchPromise, timeoutPromise]);
      
      if (dbEquip && dbEquip.length > 0) {
        setEquipmentList(dbEquip);
      } else {
        // Only use mocks if we strictly have NO data and request failed
        // But better to show empty state or error than fake data in production
        console.warn("Equipment fetch failed or empty.");
        // setEquipmentList(mockService.getEquipment()); // DISABLED MOCKS to prevent stale data confusion
      }
    } catch (e) {
      console.error("Load equipment error", e);
      // setEquipmentList(mockService.getEquipment()); // DISABLED MOCKS
    } finally {
      setEquipmentLoading(false);
    }
  };

  const loadRequests = async () => {
      try {
         const dbRequests = await fetchRequests();
         setRequests(dbRequests);
      } catch (e) {
         console.error("Load requests error", e);
      }
  };

  useEffect(() => {
    let isMounted = true;

    // Optimization: Load equipment immediately, it's public
    loadEquipment();

    const slowLoadTimer = setTimeout(() => {
      // Only show loading text if loading takes longer than 1.5s
      // And auto-disable loading after 5 seconds to prevent infinite spinner
      if (loading && isMounted) {
         console.log('⏳ Slow loading detected, showing text...');
         setLoadingText(tr('app.loading_data'));
         
         // Failsafe: if still loading after 20s total, force stop loading
         setTimeout(() => {
             if (isMounted) {
                console.log('⚠️ Loading timeout reached (failsafe), forcing app render');
                setLoading(false);
             }
         }, 20000); 
      }
    }, 1500);

    const initAuth = async () => {
      try {
        console.log('🔐 initAuth started');
        if (!isSupabaseReady) {
          console.warn('Supabase key missing');
          if (isMounted) setLoading(false);
          return;
        }

        // Add timeout to prevent hanging on initial load (Increased to 10s)
        const sessionPromise = supabase.auth.getSession();
        const timeoutPromise = new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Auth Timeout')), 10000)
        );

        let data, error;
        try {
            const result = await Promise.race([sessionPromise, timeoutPromise]) as any;
            data = result.data;
            error = result.error;
        } catch (e) {
            console.warn("⚠️ Auth check timed out or failed, assuming no session:", e);
            // AUTO-FIX: Force clean state on timeout
            await supabase.auth.signOut();
            setUser(null);
            userIdRef.current = null;
            if (isMounted) setLoading(false);
            return;
        }
        
        if (error) {
           console.error("Session check error", error);
           if (error.message.includes("Refresh Token Not Found") || error.message.includes("Invalid Refresh Token")) {
              console.warn("⚠️ Invalid refresh token detected. Logging out...");
              await supabase.auth.signOut();
              setUser(null);
              userIdRef.current = null;
              if (isMounted) setLoading(false);
              return;
           }
        }

        console.log('Session check:', data?.session ? 'Found' : 'No session');
        
        if (data?.session && isMounted) {
          // If session exists, fetch user AND requests in parallel
          await Promise.all([
             fetchUserData(data.session.user),
             loadRequests()
          ]);
        }
      } catch (err) {
        console.error("Auth init error", err);
      } finally {
        console.log('✅ initAuth finished');
        if (isMounted) {
           setLoading(false); 
        }
        clearTimeout(slowLoadTimer);
      }
    };

    initAuth();

    // Subscribe to ALL relevant tables to ensure "identical information" across clients
    const changesChannel = supabase.channel('db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'equipment' }, () => loadEquipment())
      .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, (payload) => {
          loadRequests();
          
          // REALTIME NOTIFICATIONS
          // Payload gives us { new, old, eventType }
          // We can use userIdRef.current (which is updated via useEffect) to know who we are
          const currentUserId = userIdRef.current;
          
          if (!currentUserId) return;

          const newRecord = payload.new as any; // DB record has snake_case keys like user_id, equipment_id
          const oldRecord = payload.old as any;
          const eventType = payload.eventType;

          // 1. Notify Admin about NEW requests
          // We need to know if we are admin. We can check user state? 
          // `user` variable in closure is stale (initial render), so we rely on fetching profile or checking local storage?
          // Actually, we can check if `user` state has role ADMIN, but `user` is stale in this closure.
          // BUT `userIdRef` helps us know ID. We can't easily know role inside this closure without a ref for role too.
          // Let's assume if we see a request NOT from us, and we are on the dashboard (implied admin?), or just check a roleRef.
          
          // Let's just handle "My Request Status Changed" first, which is safe.
          if (eventType === 'UPDATE' && newRecord.user_id === currentUserId) {
             if (newRecord.status !== oldRecord.status) {
                 const statusMap: Record<string, string> = {
                     'APPROVED': tr('app.st_approved'),
                     'REJECTED': tr('app.st_rejected'),
                     'PENDING': tr('app.st_pending')
                 };
                 const statusText = statusMap[newRecord.status] || newRecord.status;
                 showToast(tr('app.status_changed', { status: statusText }), 'info');
             }
          }

          // 2. Notify Admin about NEW requests (Simple heuristic: if I am not the creator, it's a new request for me to see)
          // But wait, every user would see this if we don't check role.
          // Since we can't easily check role here without refactoring, let's skip "New Request" notification for now
          // OR we can add `userRoleRef`.
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, () => {
         // Optionally refresh specific user profile if needed, but requests often contain updated names
      })
      .subscribe();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!isMounted) return;

      if (event === 'PASSWORD_RECOVERY') setIsRecovery(true);

      // Don't trigger full reload on TOKEN_REFRESHED if we already have a user
      if (event === 'TOKEN_REFRESHED' || event === 'SIGNED_IN') {
         // If just refreshing token or signing in and we already have a user (checked via ref), do nothing
         if (userIdRef.current && session && userIdRef.current === session.user.id) {
            return;
         }
      }

      if (session) {
        // If we already have this user loaded (checked via ref), don't show loading spinner again
        if (userIdRef.current && userIdRef.current === session.user.id) {
           return;
        }

        // Do not set global loading here to avoid flashing spinner on tab resume/focus.
        // Data fetching will happen in background.
        // On initial load, initAuth handles the loading state.
        // On login, the LoginView handles its own loading state until user is set.
        // IMPORTANT: never await Supabase calls directly inside onAuthStateChange.
        // The callback runs while supabase-js holds its auth lock, so awaiting
        // supabase.from(...) here deadlocks (page reload hung ~20s, then logged the user out).
        // Defer the work to the next tick so the lock is released first.
        const authUser = session.user;
        setTimeout(() => {
          if (!isMounted) return;
          Promise.all([
            fetchUserData(authUser),
            loadRequests(),
            loadEquipment() // Refresh equipment on login just in case
          ]);
        }, 0);
      } else {
        setUser(null);
        userIdRef.current = null;
        setRequests([]); // Clear requests on logout
        setLoading(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      supabase.removeChannel(changesChannel);
      clearTimeout(slowLoadTimer);
    };
  }, []);

  const fetchUserData = async (authUser: any) => {
    try {
      const userEmail = (authUser.email || '').toLowerCase().trim();
      const isActualAdmin = ADMIN_EMAILS.includes(userEmail);
      let profile = await getProfile(authUser.id);

      if (profile) {
        // Force update DB role if it doesn't match the hardcoded admin list
        if (isActualAdmin && profile.role !== UserRole.ADMIN) {
           supabase.from('profiles').update({ role: UserRole.ADMIN }).eq('id', authUser.id).then(() => {});
           profile.role = UserRole.ADMIN;
        }
        setUser({ ...profile, role: isActualAdmin ? UserRole.ADMIN : UserRole.PARTNER });
      } else {
        // Profile missing in DB. Create it.
        const newProfileState = {
            id: authUser.id,
            name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || tr('ui.user'),
            email: authUser.email,
            role: isActualAdmin ? UserRole.ADMIN : UserRole.PARTNER,
            companyName: tr('app.new_user_company'),
            phone: ''
        };

        const newProfileDb = {
            id: newProfileState.id,
            name: newProfileState.name,
            email: newProfileState.email,
            role: newProfileState.role,
            company_name: newProfileState.companyName,
            phone: newProfileState.phone
        };

        // Don't wait for the INSERT to finish to unblock UI if possible, 
        // but since we need the user object, we must wait, but we optimize by not refetching
        const { error } = await supabase.from('profiles').upsert(newProfileDb, { onConflict: 'id' });
        
        if (!error) {
             setUser(newProfileState);
        }
      }
      
      // Auto-redirect admin to dashboard only on initial load
      // (Admins and partners both start on "home": overview for admins, dashboard for partners)
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    await supabase.auth.signOut();
    // setLoading(false) handled in onAuthStateChange
  };

  const handleUserUpdate = (updatedUser: User) => {
    setUser(updatedUser);
  };

  const handleEditRequest = (req: RentRequest) => {
    const eq = equipmentList.find(e => e.id === req.equipmentId);
    if (eq) {
      setEditingRequest(req);
      setSelectedEquipment(eq);
    }
  };

  const handleRentSubmit = async (startDate: Date, endDate: Date, totalPrice: number, details: string, workSite: string) => {
    if (!user || !selectedEquipment) return;
    try {
      if (editingRequest) {
        await updateRequestInDb(editingRequest.id, {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          totalPrice,
          rentDetails: details,
          workSite
        });
      } else {
        await createRequestInDb({
          equipmentId: selectedEquipment.id,
          userId: user.id,
          userName: user.name, // Ensure userName is saved
          userPhone: user.phone, // Ensure userPhone is saved
          userCompany: user.companyName, // Save company
          userJobTitle: user.jobTitle, // Save job title
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          totalPrice,
          rentDetails: details,
          workSite
        });
        setView('my_requests');
      }
      
      setSelectedEquipment(null);
      setEditingRequest(null);
      loadRequests();
      showToast(editingRequest ? tr('app.req_updated') : tr('app.req_created'), "success");
    } catch (error) {
      showToast(tr('app.req_save_error'), "error");
    }
  };

  const handleStatusChange = async (reqId: string, status: RequestStatus) => {
    try {
      await updateRequestStatusInDb(reqId, status);
      loadRequests();
      showToast(tr(status === RequestStatus.APPROVED ? 'app.req_approved' : status === RequestStatus.REJECTED ? 'app.req_rejected' : 'app.req_status_updated'), status === RequestStatus.REJECTED ? 'warning' : 'success');
    } catch (e) {
      showToast(tr('app.status_error'), "error");
    }
  };

  const handleAvailabilityToggle = async (id: string, currentStatus: boolean) => {
    const item = equipmentList.find(e => e.id === id);
    if (item) {
       await updateEquipmentInDb({ ...item, isAvailable: !currentStatus });
       loadEquipment();
       showToast(tr('app.eq_status', { name: item.name }), "info");
    }
  };

  const handleAddEquipment = async (item: Omit<Equipment, 'id'>) => {
    try {
      await createEquipment(item);
      loadEquipment();
      showToast(tr('app.eq_added'), "success");
    } catch (e) {
      showToast(tr('app.eq_add_error'), "error");
    }
  };

  const handleUpdateEquipment = async (item: Equipment) => {
    try {
      await updateEquipmentInDb(item);
      loadEquipment();
      showToast(tr('app.eq_updated'), "success");
    } catch (e) {
      showToast(tr('app.eq_update_error'), "error");
    }
  };

  const handleDeleteEquipment = async (id: string) => {
    if (!window.confirm(tr('app.eq_delete_confirm'))) return;
    try {
      await deleteEquipmentFromDb(id);
      loadEquipment();
      showToast(tr('app.eq_deleted'), "warning");
    } catch (e) {
      showToast(tr('app.eq_delete_error'), "error");
    }
  };

  const updateAI = async (id: string, text: string) => {
    const item = equipmentList.find(e => e.id === id);
    if (item) {
       await updateEquipmentInDb({ ...item, aiSummary: text });
       loadEquipment();
       showToast(tr('app.ai_saved'), "success");
    }
  };

  const handleAdminAddClick = () => {
    setAdminEditingEquipment(null);
    setView('equipment_form');
  };

  const handleAdminEditClick = (eq: Equipment) => {
    setAdminEditingEquipment(eq);
    setView('equipment_form');
  };

  const handleEquipmentFormSubmit = async (data: Omit<Equipment, 'id'> | Equipment) => {
    if (adminEditingEquipment) {
        await handleUpdateEquipment(data as Equipment);
    } else {
        await handleAddEquipment(data as Omit<Equipment, 'id'>);
    }
    setView('admin_equipment');
  };

  // Derived Equipment List with Real-time Availability based on Requests
  const getComputedEquipmentList = () => {
    const now = new Date();
    return equipmentList.map(eq => {
      // 1. Check if manually disabled by admin
      if (!eq.isAvailable) return eq;

      // 2. Check for active APPROVED bookings
      const activeBooking = requests.find(req => 
        req.equipmentId === eq.id && 
        req.status === RequestStatus.APPROVED &&
        new Date(req.startDate) <= now && 
        new Date(req.endDate) >= now
      );

      // If booked right now, mark as unavailable
      if (activeBooking) {
        return { ...eq, isAvailable: false };
      }

      return eq;
    });
  };

  const computedEquipmentList = getComputedEquipmentList();
  const notices = useNotices(requests, equipmentList, user?.id || '', user?.role === UserRole.ADMIN, language);
  const pendingCount = requests.filter(r => r.status === RequestStatus.PENDING && new Date(r.endDate) > new Date()).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-surface-canvas flex flex-col items-center justify-center gap-6">
        <LogoMark size={64} animated className="fd-logo-loop" />
        <div className="w-32 h-1 rounded-full bg-gray-200 dark:bg-surface overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-brand-500 animate-[fdLoad_1.1s_ease-in-out_infinite]" />
        </div>
        {loadingText && <p className="text-gray-500 dark:text-gray-400 text-sm">{loadingText}</p>}
      </div>
    );
  }

  if (isRecovery) {
    return (
      <SetNewPasswordView
        onDone={() => {
          setIsRecovery(false);
          // Drop the recovery token from the address bar.
          window.history.replaceState(null, '', window.location.pathname);
        }}
      />
    );
  }

  if (!user) return <LoginView />;

  const isAdmin = user.role === UserRole.ADMIN;
  const primaryAction = () => (isAdmin ? handleAdminAddClick() : navigate('catalog'));
  const goBack = () => navigate(PARENT_TAB[view] || startViewFor(isAdmin));

  return (
    <div className="app-shell bg-surface-canvas text-gray-900 flex">
      {/* Main content area (no sidebar: floating top bar on desktop, floating tab bar on phones) */}
      <div className="flex-1 flex flex-col min-w-0 min-h-0">
        <TopBar
          user={user}
          isAdmin={isAdmin}
          currentView={view}
          onNavigate={navigate}
          onOpenSearch={() => setPaletteOpen(true)}
          unread={notices.unread}
          onPrimaryAction={primaryAction}
          onLogout={handleLogout}
          theme={theme}
          onThemeChange={setTheme}
        />
        <MobileHeader
          user={user}
          currentView={view}
          onNavigate={navigate}
          onBack={goBack}
          onOpenSearch={() => setPaletteOpen(true)}
          unread={notices.unread}
        />

        {/* Dynamic Content View */}
        <div ref={scrollRef} className="app-scroll" onTouchStart={onPullStart} onTouchMove={onPullMove} onTouchEnd={onPullEnd}>
        <div className="lg:hidden flex justify-center overflow-hidden transition-[height] duration-200" style={{ height: pullDy }} aria-hidden={!refreshing}>
          <span className={`mt-3 w-8 h-8 rounded-full bg-white dark:bg-surface shadow-soft flex items-center justify-center text-accent ${refreshing ? 'animate-spin' : ''}`}
            style={{ transform: refreshing ? undefined : `rotate(${pullDy * 3}deg)`, opacity: Math.min(1, pullDy / 50) }}>
            <Icons.Repeat size={16} />
          </span>
        </div>
        <main key={view} className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-6 pb-[calc(5rem+env(safe-area-inset-bottom))] lg:pb-12 pt-5 lg:pt-6 animate-fade-in">
          {view === 'home' && isAdmin && (
            <HomeView user={user} requests={requests} equipmentList={computedEquipmentList} onNavigate={navigate} />
          )}
          {view === 'reports' && isAdmin && (
            <>
              <header className="page-header">
                <div>
                  <h1 className="page-title">{t('page.reports')}</h1>
                  <p className="page-subtitle">{t('home.reports_sub')}</p>
                </div>
              </header>
              <AdminDashboardView
                requests={requests}
                equipmentList={equipmentList}
                onStatusChange={handleStatusChange}
                onUpdateEquipment={handleUpdateEquipment}
              />
            </>
          )}
          {view === 'notifications' && (
            <NotificationsView items={notices.items} isUnread={notices.isUnread} unread={notices.unread} markAllRead={notices.markAllRead} onNavigate={navigate} />
          )}
          {view === 'settings' && <SettingsView theme={theme} onThemeChange={setTheme} onLogout={handleLogout} />}
          {view === 'support' && <SupportView />}
          {view === 'catalog' && !isAdmin && (
            <ActiveRentalBanner requests={requests} userId={user.id} onOpen={() => navigate('my_requests')} />
          )}
          {view === 'catalog' && (
            <CatalogView 
              equipmentList={computedEquipmentList} 
              userRole={user.role} 
              onRent={(eq) => setSelectedEquipment(eq)} 
              onUpdateAI={updateAI} 
              onDelete={user.role === UserRole.ADMIN ? handleDeleteEquipment : undefined}
              onOpen={setDetailEquipment}
              isLoading={equipmentLoading}
              initialOnlyFav={catalogFav}
            />
          )}
          {(view === 'my_requests' || view === 'calendar') && (
            <div className="segmented mb-5" role="tablist" aria-label={tr('app.view')}>
              {[['my_requests', tr('app.list'), Icons.List], ['calendar', tr('page.calendar'), Icons.Calendar]].map(([id, label, Icon]: any) => (
                <button key={id} role="tab" aria-selected={view === id} onClick={() => navigate(id)} className={`segmented-item ${view === id ? 'segmented-item-active' : ''}`}>
                  <Icon size={16} />{label}
                </button>
              ))}
            </div>
          )}
          {view === 'my_requests' && (
            <RequestsView 
              requests={requests} 
              userId={user.id} 
              onEditRequest={handleEditRequest}
              isAdmin={user.role === UserRole.ADMIN}
              onStatusChange={handleStatusChange}
              onRepeat={(req) => {
                const eq = equipmentList.find(e => e.id === req.equipmentId);
                if (eq) { setEditingRequest(null); setSelectedEquipment(eq); }
                else showToast(tr('app.eq_unavailable'), 'warning');
              }}
            />
          )}
          {view === 'admin_equipment' && (
            <AdminEquipmentView 
              equipmentList={equipmentList} 
              onAddClick={handleAdminAddClick} 
              onEditClick={handleAdminEditClick}
              onToggleAvailability={handleAvailabilityToggle}
              onDeleteEquipment={handleDeleteEquipment}
              onOpen={setDetailEquipment}
              onSilentUpdate={async (eq) => { await updateEquipmentInDb(eq); await loadEquipment(); }}
            />
          )}
          {view === 'equipment_form' && (
            <EquipmentFormView
              initialData={adminEditingEquipment}
              onSubmit={handleEquipmentFormSubmit}
              onCancel={() => setView('admin_equipment')}
            />
          )}
          {view === 'profile' && (
            <ProfileView 
              user={user} 
              onLogout={handleLogout} 
              onUpdateUser={handleUserUpdate} 
              requests={requests} 
              equipmentList={equipmentList}
              onNavigate={navigate}
              onOpenFavorites={() => { setCatalogFav(true); setView('catalog'); }}
              onStatusChange={handleStatusChange}
              onUpdateEquipment={handleUpdateEquipment}
            />
          )}
          {view === 'calendar' && <CalendarView requests={requests} equipmentList={equipmentList} isAdmin={user.role === UserRole.ADMIN} />}
        </main>
        </div>

        {/* Mobile Bottom Nav - Visible only on small/medium screens */}
        {!keyboardOpen && <NavBar currentView={view} onNavigate={navigate} isAdmin={isAdmin} badges={isAdmin ? { my_requests: pendingCount } : {}} />}
      </div>
      
      
      {detailEquipment && (
        <EquipmentSheet
          equipment={equipmentList.find(e => e.id === detailEquipment.id) || detailEquipment}
          requests={requests}
          isAdmin={user.role === UserRole.ADMIN}
          onClose={() => setDetailEquipment(null)}
          onRent={(eq) => { setDetailEquipment(null); setEditingRequest(null); setSelectedEquipment(eq); }}
          onEdit={user.role === UserRole.ADMIN ? (eq) => { setDetailEquipment(null); handleAdminEditClick(eq); } : undefined}
        />
      )}

      {selectedEquipment && (
        <RentModal 
          equipment={selectedEquipment} 
          existingRequests={requests} // Pass all requests to check for overlaps
          initialData={editingRequest || undefined}
          userId={user?.id}
          onClose={() => { setSelectedEquipment(null); setEditingRequest(null); }} 
          onSubmit={handleRentSubmit} 
        />
      )}

      {paletteOpen && (
        <CommandPalette
          isAdmin={isAdmin}
          equipment={computedEquipmentList}
          onClose={() => setPaletteOpen(false)}
          onNavigate={navigate}
          onOpenEquipment={setDetailEquipment}
          onPrimaryAction={primaryAction}
        />
      )}

      {toast && (
        <Toast 
          message={toast.message} 
          type={toast.type} 
          onClose={() => setToast(null)} 
        />
      )}
    </div>
  );
}

const App: React.FC = () => {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
};

export default App;
