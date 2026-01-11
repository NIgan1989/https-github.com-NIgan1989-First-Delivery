
import React, { useState, useEffect } from 'react';
import { NavBar } from './components/NavBar';
import { Sidebar } from './components/Sidebar';
import { RentModal } from './components/RentModal';
import { Toast, ToastType } from './components/Toast';
import { User, UserRole, Equipment, RentRequest, RequestStatus } from './types';
import { mockService } from './services/mockService';
import { 
  supabase, 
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
import { CatalogView } from './views/CatalogView';
import { RequestsView } from './views/RequestsView';
import { AdminDashboardView } from './views/AdminDashboardView';
import { AdminEquipmentView } from './views/AdminEquipmentView';
import { EquipmentFormView } from './views/EquipmentFormView';
import { ProfileView } from './views/ProfileView';
import { CalendarView } from './views/CalendarView';
import { LanguageProvider } from './context/LanguageContext';

const ADMIN_EMAILS = [
  'aidar.karabalayev@firstdelivery.kz',
  'maxat.iskaliyev@gmail.com'
];

const AppContent: React.FC = () => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingText, setLoadingText] = useState('');
  const [view, setView] = useState<string>('catalog');
  
  // Track user ID in ref to access it in closures without stale state
  const userIdRef = React.useRef<string | null>(null);
  
  // Theme State
  const [isDarkMode, setIsDarkMode] = useState(true);
  
  const [equipmentList, setEquipmentList] = useState<Equipment[]>([]);
  const [requests, setRequests] = useState<RentRequest[]>([]);
  
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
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
                icon: '/favicon.ico', // Ensure this exists or use a CDN link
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
        
        // 1. Clear Local Storage (except theme)
        const theme = localStorage.getItem('fd_theme');
        localStorage.clear();
        if (theme) localStorage.setItem('fd_theme', theme);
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

    // Check local storage for theme
    const savedTheme = localStorage.getItem('fd_theme');
    if (savedTheme) {
      setIsDarkMode(savedTheme === 'dark');
    }
  }, []);

  useEffect(() => {
    // Apply theme to html element
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('fd_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('fd_theme', 'light');
    }
  }, [isDarkMode]);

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
         setLoadingText('Загрузка данных...');
         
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
                     'APPROVED': 'ОДОБРЕНА ✅',
                     'REJECTED': 'ОТКЛОНЕНА ❌',
                     'PENDING': 'НА РАССМОТРЕНИИ ⏳'
                 };
                 const statusText = statusMap[newRecord.status] || newRecord.status;
                 showToast(`Статус вашей заявки обновлен: ${statusText}`, 'info');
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
        await Promise.all([
            fetchUserData(session.user),
            loadRequests(),
            loadEquipment() // Refresh equipment on login just in case
        ]);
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
            name: authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Пользователь',
            email: authUser.email,
            role: isActualAdmin ? UserRole.ADMIN : UserRole.PARTNER,
            companyName: 'Новый Пользователь',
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
      if (isActualAdmin && view === 'catalog' && loading) {
          setView('profile'); // Redirect to profile (where dashboard is)
      }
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

  const handleRentSubmit = async (startDate: Date, endDate: Date, totalPrice: number, details: string) => {
    if (!user || !selectedEquipment) return;
    try {
      if (editingRequest) {
        await updateRequestInDb(editingRequest.id, {
          startDate: startDate.toISOString(),
          endDate: endDate.toISOString(),
          totalPrice,
          rentDetails: details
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
          rentDetails: details
        });
        setView('my_requests');
      }
      
      setSelectedEquipment(null);
      setEditingRequest(null);
      loadRequests();
      showToast(editingRequest ? "Заявка успешно обновлена" : "Заявка успешно создана", "success");
    } catch (error) {
      showToast("Ошибка при сохранении заявки", "error");
    }
  };

  const handleStatusChange = async (reqId: string, status: RequestStatus) => {
    try {
      await updateRequestStatusInDb(reqId, status);
      loadRequests();
      const statusText = status === RequestStatus.APPROVED ? 'одобрена' : status === RequestStatus.REJECTED ? 'отклонена' : 'обновлена';
      showToast(`Заявка успешно ${statusText}`, status === RequestStatus.REJECTED ? 'warning' : 'success');
    } catch (e) {
      showToast("Ошибка обновления статуса", "error");
    }
  };

  const handleAvailabilityToggle = async (id: string, currentStatus: boolean) => {
    const item = equipmentList.find(e => e.id === id);
    if (item) {
       await updateEquipmentInDb({ ...item, isAvailable: !currentStatus });
       loadEquipment();
       showToast(`Статус техники "${item.name}" обновлен`, "info");
    }
  };

  const handleAddEquipment = async (item: Omit<Equipment, 'id'>) => {
    try {
      await createEquipment(item);
      loadEquipment();
      showToast("Техника успешно добавлена", "success");
    } catch (e) {
      showToast("Ошибка при добавлении техники", "error");
    }
  };

  const handleUpdateEquipment = async (item: Equipment) => {
    try {
      await updateEquipmentInDb(item);
      loadEquipment();
      showToast("Данные техники обновлены", "success");
    } catch (e) {
      showToast("Ошибка обновления техники", "error");
    }
  };

  const handleDeleteEquipment = async (id: string) => {
    if (!window.confirm("Удалить технику?")) return;
    try {
      await deleteEquipmentFromDb(id);
      loadEquipment();
      showToast("Техника удалена", "warning");
    } catch (e) {
      showToast("Ошибка при удалении", "error");
    }
  };

  const updateAI = async (id: string, text: string) => {
    const item = equipmentList.find(e => e.id === id);
    if (item) {
       await updateEquipmentInDb({ ...item, aiSummary: text });
       loadEquipment();
       showToast("AI-анализ сохранен", "success");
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex flex-col items-center justify-center gap-4 transition-colors">
        <div className="w-12 h-12 border-4 border-brand-yellow border-t-transparent rounded-full animate-spin"></div>
        {loadingText && <p className="text-gray-500 dark:text-gray-400 text-sm animate-pulse">{loadingText}</p>}
      </div>
    );
  }

  if (!user) return <LoginView />;

  return (
    <div className="min-h-screen bg-brand-light dark:bg-brand-dark font-sans text-brand-dark dark:text-gray-100 flex transition-colors duration-300 relative">
      {/* Background Pattern */}
      <div className="fixed inset-0 z-0 pointer-events-none opacity-40 dark:opacity-20 bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
      
      {/* Desktop Sidebar - Hidden on mobile, visible on lg screens */}
      <Sidebar 
        currentView={view} 
        onNavigate={setView} 
        isAdmin={user.role === UserRole.ADMIN} 
        user={user}
        onLogout={handleLogout}
        isDarkMode={isDarkMode}
        onToggleTheme={() => setIsDarkMode(!isDarkMode)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-[300px] relative z-10">
        {/* Responsive Header Container - Only visible on mobile/tablet */}
        <div className="lg:hidden sticky top-0 z-40 glass border-b border-gray-200/50 dark:border-gray-800/50 shadow-sm transition-colors">
          <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
            <div className="font-black text-xl tracking-tighter text-gray-900 dark:text-white flex items-center gap-3 cursor-pointer" onClick={() => setView('catalog')}>
              <div className="bg-brand-yellow w-10 h-10 rounded-xl flex items-center justify-center text-brand-dark font-black text-sm border-2 border-brand-yellow shadow-lg shadow-brand-yellow/20">FD</div>
              <span className="text-lg hidden sm:inline">First Delivery</span>
            </div>
            
            <div className="flex items-center gap-3">
              <a href="https://wa.me/77001711701" target="_blank" rel="noopener noreferrer" className="w-10 h-10 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-600 active:bg-green-500 active:text-white transition-colors">
                 <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                   <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                 </svg>
              </a>
              <button onClick={() => setIsDarkMode(!isDarkMode)} className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 flex items-center justify-center text-gray-600 dark:text-yellow-400">
                {isDarkMode ? '☀️' : '🌙'}
              </button>
              <button onClick={() => setView('profile')} className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 flex items-center justify-center p-0.5">
                {user.avatarUrl ? (
                   <img src={user.avatarUrl} className="w-full h-full rounded-full object-cover" alt="Profile" />
                ) : (
                   <span className="text-xs font-bold text-gray-500 dark:text-gray-300">{user.name[0]}</span>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Dynamic Content View */}
        <main className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 min-h-screen pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-8 pt-6 lg:pt-8">
          {view === 'catalog' && (
            <CatalogView 
              equipmentList={computedEquipmentList} 
              userRole={user.role} 
              onRent={(eq) => setSelectedEquipment(eq)} 
              onUpdateAI={updateAI} 
              onDelete={user.role === UserRole.ADMIN ? handleDeleteEquipment : undefined}
            />
          )}
          {view === 'my_requests' && (
            <RequestsView 
              requests={requests} 
              userId={user.id} 
              onEditRequest={handleEditRequest}
              isAdmin={user.role === UserRole.ADMIN}
              onStatusChange={handleStatusChange}
            />
          )}
          {view === 'admin_equipment' && (
            <AdminEquipmentView 
              equipmentList={equipmentList} 
              onAddClick={handleAdminAddClick} 
              onEditClick={handleAdminEditClick}
              onToggleAvailability={handleAvailabilityToggle}
              onDeleteEquipment={handleDeleteEquipment}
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
              onNavigate={setView}
              onStatusChange={handleStatusChange}
              onUpdateEquipment={handleUpdateEquipment}
            />
          )}
          {view === 'calendar' && <CalendarView requests={requests} />}
        </main>

        {/* Mobile Bottom Nav - Visible only on small/medium screens */}
        <NavBar currentView={view} onNavigate={setView} isAdmin={user.role === UserRole.ADMIN} />
      </div>
      
      {/* Mobile-only padding for bottom nav */}
      <div className="lg:hidden h-20"></div>
      
      {selectedEquipment && (
        <RentModal 
          equipment={selectedEquipment} 
          existingRequests={requests} // Pass all requests to check for overlaps
          initialData={editingRequest || undefined}
          onClose={() => { setSelectedEquipment(null); setEditingRequest(null); }} 
          onSubmit={handleRentSubmit} 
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
