import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  LogOut,
  BookOpen,
  Calendar,
  User,
  Sun,
  Moon,
  Clock,
  BadgeCheck,
  Mail,
  GraduationCap,
  List,
  ChevronRight,
  RefreshCw,
  Search,
  KeyRound,
  CheckSquare,
  AlertCircle,
  Loader2 // <-- ADDED: Loader2 imported here to fix the build error
} from 'lucide-react';

// --- INLINED DEPENDENCIES FOR PORTABILITY ---
// In your actual app, you can replace these with your actual imports.

const StatusBar = {
  getInfo: async () => ({ statusBarHeight: 0 })
};

const useTheme = () => {
  const [isDarkMode, setIsDarkMode] = useState(false);
  const toggleTheme = () => {
    setIsDarkMode(!isDarkMode);
    if (document.documentElement.classList.contains('dark')) {
      document.documentElement.classList.remove('dark');
    } else {
      document.documentElement.classList.add('dark');
    }
  };
  return { isDarkMode, toggleTheme };
};

const useNetworkStatus = () => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);
  return { isOnline };
};

const offlineService = {
  getCachedData: (key) => {
    try { return JSON.parse(localStorage.getItem('offline_app_' + key)); } catch(e) { return null; }
  },
  setCachedData: (key, data) => {
    try { localStorage.setItem('offline_app_' + key, JSON.stringify(data)); } catch(e) {}
  },
  getSyncQueue: () => [],
  updateQueueItem: () => {},
  clearSyncedItems: () => {},
  getQueueStats: () => ({ total: 0, pending: 0, failed: 0, synced: 0 })
};

const API_BASE_URL = 'http://192.168.1.7/attendance_api';
const api = {
  get: async (url, config = {}) => {
    try {
      const fullUrl = `${API_BASE_URL}/${url.replace(/^\//, '')}`;
      const response = await fetch(fullUrl, { headers: { 'Content-Type': 'application/json' } });
      const text = await response.text();
      return { data: JSON.parse(text) };
    } catch (error) {
      throw error;
    }
  },
  post: async (url, body) => {
    try {
      const fullUrl = `${API_BASE_URL}/${url.replace(/^\//, '')}`;
      const response = await fetch(fullUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const text = await response.text();
      return { data: JSON.parse(text) };
    } catch (error) {
      throw error;
    }
  }
};


// --- CONSTANTS & UTILS ---
const TABS = {
  COURSES: 'courses',
  HISTORY: 'history',
  TIMETABLE: 'timetable',
  MISCELLANEOUS: 'miscellaneous',
  PROFILE: 'profile',
};

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const fetchWithCache = async (cacheKey, apiCall, onSuccess, isOnline, onError, bypassCache = false) => {
  let hydratedFromCache = false;

  if (!bypassCache) {
    const cached = offlineService.getCachedData(cacheKey);
    if (cached && ((Array.isArray(cached) && cached.length > 0) || (!Array.isArray(cached) && cached))) {
      hydratedFromCache = true;
      onSuccess(cached);
      if (!isOnline) return;
    }
  }

  if (!isOnline) return;

  try {
    let data = await apiCall();
    if (typeof data === 'string') {
      const braceIdx = data.indexOf('{');
      const bracketIdx = data.indexOf('[');
      const startIdx = Math.min(
        braceIdx === -1 ? Infinity : braceIdx,
        bracketIdx === -1 ? Infinity : bracketIdx,
      );
      if (startIdx !== Infinity && startIdx > 0) {
        try { data = JSON.parse(data.slice(startIdx)); } catch (e) { return; }
      }
    }
    onSuccess(data, cacheKey);
  } catch (error) {
    onError(error, hydratedFromCache);
  }
};

// --- ANIMATED UI COMPONENTS (GLASSMORPHISM 2.0) ---

const Button = ({ className, variant, size, children, ...props }) => {
  const base = "relative inline-flex items-center justify-center rounded-[1.25rem] text-sm font-black transition-all duration-300 focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none overflow-hidden group";
  const variants = {
    default: "bg-indigo-600/90 backdrop-blur-xl text-white shadow-[0_4px_24px_rgba(79,70,229,0.4)] border border-white/20 hover:bg-indigo-500",
    destructive: "bg-rose-600/90 backdrop-blur-xl text-white shadow-[0_4px_24px_rgba(225,29,72,0.4)] border border-white/20 hover:bg-rose-500",
    outline: "border-2 border-white/30 bg-white/10 backdrop-blur-xl hover:bg-white/20 text-slate-800 dark:text-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 shadow-sm",
    secondary: "bg-white/30 backdrop-blur-xl text-slate-900 hover:bg-white/50 dark:bg-black/40 dark:text-white dark:hover:bg-white/10 border border-white/30 dark:border-white/10 shadow-lg",
    ghost: "hover:bg-white/20 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200",
  };
  const sizes = {
    default: "h-14 py-2 px-6",
    sm: "h-10 px-4 text-xs rounded-xl",
    lg: "h-16 px-8 rounded-[1.5rem] text-base",
    icon: "h-12 w-12",
  };
  return (
    <motion.button 
      whileHover={{ scale: 1.02, y: -2 }} 
      whileTap={{ scale: 0.96 }}
      className={`${base} ${variants[variant || 'default']} ${sizes[size || 'default']} ${className}`} 
      {...props}
    >
      <span className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 pointer-events-none" />
      {children}
    </motion.button>
  );
};

const Input = ({ className, ...props }) => (
  <input className={`flex h-14 w-full rounded-[1.25rem] border border-white/30 bg-white/30 backdrop-blur-2xl px-5 py-2 text-sm text-slate-900 shadow-inner placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:bg-white/50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-black/30 dark:placeholder:text-slate-400 dark:text-white dark:focus-visible:bg-white/10 transition-all duration-300 ${className}`} {...props} />
);

const Label = ({ className, children, ...props }) => (
  <label className={`text-[11px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400 block mb-2 ${className}`} {...props}>
    {children}
  </label>
);

const Card = ({ className, children, ...props }) => (
  <motion.div 
    whileHover={{ y: -4 }}
    transition={{ type: "spring", stiffness: 300, damping: 20 }}
    className={`rounded-[2rem] border border-white/40 bg-white/20 dark:bg-slate-900/40 backdrop-blur-[40px] backdrop-saturate-[180%] text-slate-900 shadow-[0_8px_32px_0_rgba(31,38,135,0.1)] dark:border-white/10 dark:text-slate-50 dark:shadow-[0_8px_32px_0_rgba(0,0,0,0.4)] relative overflow-hidden group ${className}`} 
    {...props}
  >
    <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent dark:from-white/5 dark:to-transparent pointer-events-none z-0" />
    {children}
  </motion.div>
);

const CardHeader = ({ className, children, ...props }) => (
  <div className={`flex flex-col space-y-1.5 p-7 relative z-10 ${className}`} {...props}>{children}</div>
);
const CardTitle = ({ className, children, ...props }) => (
  <h3 className={`text-2xl font-black leading-none tracking-tight ${className}`} {...props}>{children}</h3>
);
const CardContent = ({ className, children, ...props }) => (
  <div className={`p-7 pt-0 relative z-10 ${className}`} {...props}>{children}</div>
);
const CardFooter = ({ className, children, ...props }) => (
  <div className={`p-7 pt-0 flex items-center relative z-10 ${className}`} {...props}>{children}</div>
);

// --- FRAMER MOTION VARIANTS ---
const pageVariants = {
  initial: { opacity: 0, y: 20, scale: 0.98 },
  in: { opacity: 1, y: 0, scale: 1 },
  out: { opacity: 0, y: -20, scale: 0.98 }
};
const pageTransition = { type: 'spring', stiffness: 280, damping: 25 };

const staggerContainer = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } }
};
const staggerItem = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

const FacultyDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(TABS.COURSES);
  const { isDarkMode, toggleTheme } = useTheme();

  const [facultyName, setFacultyName] = useState('');
  const [facultyDetails, setFacultyDetails] = useState({});
  const [myCourses, setMyCourses] = useState([]);
  const [attendanceHistory, setAttendanceHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [courseSearchTerm, setCourseSearchTerm] = useState('');
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const { isOnline } = useNetworkStatus();
  const [authChecking, setAuthChecking] = useState(true);
  const [queueStats, setQueueStats] = useState({ total: 0, pending: 0, failed: 0, synced: 0 });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [miscDetails, setMiscDetails] = useState({ year: '', branch: '', section: '' });
  const [now, setNow] = useState(() => new Date());
  const [statusBarHeight, setStatusBarHeight] = useState(0);

  useEffect(() => {
    const setStatusVarHeight = async () => {
      try {
        const info = await StatusBar.getInfo();
        setStatusBarHeight(info.statusBarHeight);
      } catch (e) {
        console.error('Failed to get status bar height', e);
      }
    };
    setStatusVarHeight();
  }, []);

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => clearInterval(intervalId);
  }, []);

  const handleTakeMiscellaneousAttendance = () => {
    if (!miscDetails.year || !miscDetails.branch) {
      alert('Please provide both year and branch.');
      return;
    }
    const course = {
      year: miscDetails.year,
      branch: miscDetails.branch,
      section: miscDetails.section,
      course_name: 'Miscellaneous Class',
      course_code: `${miscDetails.branch.toUpperCase()}-${miscDetails.year}${
        miscDetails.section ? `-${miscDetails.section.toUpperCase()}` : ''
      }`,
    };
    navigate('/take-attendance', { state: { course } });
  };

  const filteredHistory = useMemo(() => {
    if (!historySearchTerm) return attendanceHistory;
    return attendanceHistory.filter((log) =>
      (log.course_code || '')
        .toLowerCase()
        .includes(historySearchTerm.toLowerCase()),
    );
  }, [attendanceHistory, historySearchTerm]);

  const groupedHistory = useMemo(() => {
    if (filteredHistory.length === 0) return {};
    const grouped = filteredHistory.reduce((acc, log) => {
      try {
        const logDate = new Date(log.submission_time);
        if (isNaN(logDate.getTime())) throw new Error();
        const dateKey = logDate.toLocaleDateString('en-US', {
          year: 'numeric', month: 'long', day: 'numeric',
        });
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(log);
      } catch {
        const dateKey = 'Unknown Date';
        if (!acc[dateKey]) acc[dateKey] = [];
        acc[dateKey].push(log);
      }
      return acc;
    }, {});
    Object.keys(grouped).forEach((date) => {
      grouped[date].sort(
        (a, b) => new Date(b.submission_time).getTime() - new Date(a.submission_time).getTime(),
      );
    });
    return grouped;
  }, [filteredHistory]);

  const latestLogByCode = useMemo(() => {
    const map = {};
    attendanceHistory.forEach((log) => {
      if (!log.course_code) return;
      const key = `${log.course_code}__${log.section || 'A'}__${log.date || new Date().toISOString().split('T')[0]}`;
      if (!map[key] || new Date(log.submission_time).getTime() > new Date(map[key].submission_time).getTime()) {
        map[key] = log;
      }
    });
    return map;
  }, [attendanceHistory]);

  const sortedHistoryDates = useMemo(
    () => Object.keys(groupedHistory).sort((a, b) => {
        if (a === 'Unknown Date') return 1;
        if (b === 'Unknown Date') return -1;
        return new Date(b).getTime() - new Date(a).getTime();
      }),
    [groupedHistory],
  );

  useEffect(() => {
    const checkAuth = async () => {
      const storedUser = localStorage.getItem('user');
      if (!storedUser) {
        // Mock fallback for Canvas demonstration if no local storage
        setFacultyName('Professor Smith');
        setFacultyDetails({ id: 'FAC123', role: 'faculty', department: 'Computer Science' });
        setMyCourses([{
          course_code: "CS301",
          course_name: "Data Structures",
          year: "3", section: "A",
          slots: [{ day: new Date().toLocaleDateString('en-US', { weekday: 'long' }), period: "1", start_time: "09:00", end_time: "09:50" }]
        }]);
        setAuthChecking(false);
        setLoading(false);
        return;
      }
      try {
        const userObj = JSON.parse(storedUser);
        if (userObj.role !== 'faculty' && userObj.role !== 'admin') {
          navigate('/login', { replace: true });
          return;
        }
        setFacultyName(userObj.name || 'Faculty Member');
        setFacultyDetails(userObj);
        setAuthChecking(false);
        await fetchMyCourses(userObj);
        await fetchHistory(userObj.id);
      } catch (e) {
        console.error('Auth Error', e);
        localStorage.clear();
        navigate('/login', { replace: true });
      }
    };
    checkAuth();
  }, [navigate]);

  useEffect(() => {
    const handleOnline = async () => {
      await processSyncQueue();
      if (facultyDetails.id) {
        await fetchMyCourses(facultyDetails, true);
        await fetchHistory(facultyDetails.id, true);
      }
    };
    if (isOnline && facultyDetails.id) handleOnline();
  }, [isOnline, facultyDetails.id]);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    await fetchMyCourses(facultyDetails, true);
    await fetchHistory(facultyDetails.id, true);
    setIsRefreshing(false);
  };

  const processSyncQueue = async () => {
    const queue = offlineService.getSyncQueue();
    if (!queue.length) return;
    const pendingItems = queue.filter(
      (item) => !item.synced && item.retries < item.maxRetries,
    );
    if (!pendingItems.length) return;
    for (const item of pendingItems) {
      try {
        const endpoint = (item.endpoint || '').replace(/^\//, '');
        const response = await api.post(endpoint, item.payload);
        if (response?.data?.status === 'success' || response?.data?.status === 'partial') {
          offlineService.updateQueueItem(item.id, { synced: true });
        } else {
          offlineService.updateQueueItem(item.id, {
            retries: item.retries + 1,
            error: response?.data?.message || 'Sync failed',
          });
        }
      } catch (error) {
        const retryCount = item.retries + 1;
        offlineService.updateQueueItem(item.id, {
          retries: retryCount,
          error: error?.message || 'Network error',
        });
      }
    }
    offlineService.clearSyncedItems();
    const stats = offlineService.getQueueStats();
    setQueueStats(stats);
    if (facultyDetails.id) fetchHistory(facultyDetails.id, true);
  };

  useEffect(() => {
    const statsInterval = setInterval(() => {
      const stats = offlineService.getQueueStats();
      setQueueStats(stats);
    }, 1000);
    return () => clearInterval(statsInterval);
  }, []);

  useEffect(() => {
    if (activeTab === TABS.HISTORY && facultyDetails.id) {
      fetchHistory(facultyDetails.id);
    }
  }, [activeTab, facultyDetails.id]);

  const fetchMyCourses = async (user, bypassCache = false) => {
    setLoading(true);
    const cacheKey = `courses_${user.id}`;

    await fetchWithCache(
      cacheKey,
      () => api.get(`/get_faculty_dashboard.php?id=${user.id}`).then(r => r.data),
      (data) => {
        const courses = Array.isArray(data) ? data : (data?.status === 'success' ? (data.courses || []) : null);
        if (courses === null) return;
        setMyCourses(courses);
        try { offlineService.setCachedData(cacheKey, courses); } catch (e) {}
      },
      isOnline,
      (error, hydratedFromCache) => {
        if (!hydratedFromCache) setMyCourses([]);
      },
      bypassCache
    );
    setLoading(false);
  };

  const fetchHistory = async (fid, bypassCache = false) => {
    const cacheKey = `history_${fid}`;

    await fetchWithCache(
      cacheKey,
      () => api.get(`/get_attendance_history.php?faculty_id=${fid}`).then(r => r.data),
      (data) => {
        const historyArr = Array.isArray(data) ? data : (data?.status === 'success' ? (data.history || []) : null);
        if (historyArr === null) return;
        setAttendanceHistory(historyArr);
        try { offlineService.setCachedData(cacheKey, historyArr); } catch (e) {}
      },
      isOnline,
      (error, hydratedFromCache) => {
        if (!hydratedFromCache) setAttendanceHistory([]);
      },
      bypassCache
    );
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      localStorage.clear();
      navigate('/login', { replace: true });
    }
  };

  if (authChecking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#0b0f19]">
        <motion.div animate={{ rotate: 360, scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}>
            <Loader2 className="h-12 w-12 text-indigo-500 drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
        </motion.div>
      </div>
    );
  }

  const handleTakeAttendance = (course, slot) => {
    navigate('/take-attendance', { state: { course, slot } });
  };

  const showSyncBar = queueStats.pending > 0;

  const navItems = [
    { id: TABS.COURSES, label: 'Classes', icon: BookOpen },
    { id: TABS.HISTORY, label: 'History', icon: Clock },
    { id: TABS.TIMETABLE, label: 'Timetable', icon: Calendar },
    { id: TABS.MISCELLANEOUS, label: 'Misc', icon: List },
  ];

  return (
    <div className={`min-h-screen flex overflow-hidden relative font-sans ${isDarkMode ? 'bg-[#020617] text-slate-100' : 'bg-[#e2e8f0] text-slate-900'} selection:bg-indigo-300 dark:selection:bg-indigo-500/50 transition-colors duration-700`}>
      
      {/* --- GLASSMORPHISM 2.0 ANIMATED BACKGROUND ORBS --- */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen">
        <motion.div
          animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0], x: [0, 50, 0], y: [0, 30, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -top-[10%] -left-[10%] w-[50vw] h-[50vw] rounded-full bg-indigo-500/30 dark:bg-indigo-600/20 blur-[100px] md:blur-[140px]"
        />
        <motion.div
          animate={{ scale: [1, 1.3, 1], rotate: [0, -90, 0], x: [0, -50, 0], y: [0, -30, 0] }}
          transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }}
          className="absolute -bottom-[10%] -right-[5%] w-[45vw] h-[45vw] rounded-full bg-blue-500/30 dark:bg-blue-700/20 blur-[100px] md:blur-[140px]"
        />
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: [0, 45, 0], x: [0, 30, -30, 0], y: [0, -30, 30, 0] }}
          transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
          className="absolute top-[40%] left-[20%] w-[30vw] h-[30vw] rounded-full bg-teal-400/20 dark:bg-teal-700/10 blur-[100px] md:blur-[140px]"
        />
      </div>

      {/* BOTTOM NAV */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md pointer-events-none">
         <motion.div 
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="pointer-events-auto bg-white/60 dark:bg-black/60 backdrop-blur-[40px] backdrop-saturate-[200%] border border-white/40 dark:border-white/10 shadow-[0_12px_48px_rgba(0,0,0,0.2)] rounded-[2.5rem] p-2 flex justify-between items-center w-full relative overflow-hidden"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center flex-1 h-14 rounded-[2rem] transition-colors duration-300 ease-out touch-manipulation z-10 ${
                  isActive ? 'text-indigo-700 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {isActive && (
                  <motion.div 
                    layoutId="mobileActiveTabFaculty" 
                    className="absolute inset-0 bg-white/80 dark:bg-white/10 rounded-[2rem] -z-10 shadow-[0_4px_16px_rgba(0,0,0,0.1)] border border-white/50 dark:border-white/10" 
                  />
                )}
                <Icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? '-translate-y-0.5 scale-110' : ''}`} />
                <span className={`text-[10px] font-black tracking-wide transition-all duration-300 ${isActive ? 'opacity-100 translate-y-0.5' : 'opacity-0 h-0'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </motion.div>
      </div>

      <main className="flex-1 h-screen relative w-full flex flex-col" style={{ overflow: 'hidden' }}>
        
        {/* HEADER */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full sticky top-0 z-40 bg-white/20 dark:bg-black/20 backdrop-blur-[30px] border-b border-white/30 dark:border-white/10 shadow-[0_4px_32px_rgba(0,0,0,0.02)]"
        >
          <div className="flex items-center justify-between px-5 py-4" style={{ paddingTop: statusBarHeight + 16 }}>
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 bg-white/40 dark:bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/50 dark:border-white/20 shadow-sm">
                <LayoutDashboard className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <span className="font-black text-slate-900 dark:text-white text-lg leading-tight block">
                  MIC Portal
                </span>
                <span className="text-[10px] text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] font-black">
                  {facultyName.split(' ')[0]}
                </span>
              </div>
            </div>
            <div className="flex gap-2 relative">
              {facultyDetails.role === 'admin' && (
                <Button variant="secondary" size="icon" onClick={() => navigate('/admin-dashboard')} className="!h-10 !w-10 !rounded-full !bg-white/40 dark:!bg-white/10">
                  <LayoutDashboard className="h-4 w-4" />
                </Button>
              )}
              <Button variant="secondary" size="icon" onClick={handleRefresh} disabled={isRefreshing} className="!h-10 !w-10 !rounded-full !bg-white/40 dark:!bg-white/10">
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
              <Button variant="secondary" size="icon" onClick={toggleTheme} className="!h-10 !w-10 !rounded-full !bg-white/40 dark:!bg-white/10 text-amber-500">
                {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4 text-indigo-600" />}
              </Button>
              <Button variant="secondary" size="icon" onClick={() => setActiveTab(TABS.PROFILE)} className="!h-10 !w-10 !rounded-full !bg-white/40 dark:!bg-white/10">
                <User className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {showSyncBar && (
            <div className="text-[11px] font-black uppercase tracking-wider flex items-center justify-center gap-2 py-2 bg-amber-500/20 text-amber-700 dark:text-amber-300 border-b border-amber-500/30 backdrop-blur-md">
              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              <span>
                {queueStats.pending} offline submission{queueStats.pending !== 1 ? 's' : ''} waiting to sync
              </span>
            </div>
          )}
        </motion.div>

        {/* BODY */}
        <div className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-10 pb-28 pt-6 custom-scrollbar relative z-10">
          <div className="w-full max-w-4xl mx-auto">
            {loading ? (
              <div className="flex items-center justify-center mt-32">
                <motion.div animate={{ rotate: 360, scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}>
                    <Loader2 className="h-12 w-12 text-indigo-500 drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
                </motion.div>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  variants={pageVariants}
                  initial="initial"
                  animate="in"
                  exit="out"
                  transition={pageTransition}
                >
                  {activeTab === TABS.COURSES && (
                    <CoursesSection
                      isDarkMode={isDarkMode}
                      myCourses={myCourses}
                      latestLogByCode={latestLogByCode}
                      now={now}
                      handleTakeAttendance={handleTakeAttendance}
                    />
                  )}

                  {activeTab === TABS.HISTORY && (
                    <HistorySection
                      isDarkMode={isDarkMode}
                      queueStats={queueStats}
                      isOnline={isOnline}
                      sortedHistoryDates={sortedHistoryDates}
                      groupedHistory={groupedHistory}
                      attendanceHistory={attendanceHistory}
                      historySearchTerm={historySearchTerm}
                      setHistorySearchTerm={setHistorySearchTerm}
                    />
                  )}

                  {activeTab === TABS.TIMETABLE && (
                    <TimetableSection
                      isDarkMode={isDarkMode}
                      myCourses={myCourses}
                    />
                  )}

                  {activeTab === TABS.MISCELLANEOUS && (
                    <MiscSection
                      isDarkMode={isDarkMode}
                      miscDetails={miscDetails}
                      setMiscDetails={setMiscDetails}
                      handleTakeMiscellaneousAttendance={
                        handleTakeMiscellaneousAttendance
                      }
                    />
                  )}

                  {activeTab === TABS.PROFILE && (
                    <ProfileSection
                      isDarkMode={isDarkMode}
                      facultyName={facultyName}
                      facultyDetails={facultyDetails}
                      handleLogout={handleLogout}
                      navigate={navigate}
                    />
                  )}
                </motion.div>
              </AnimatePresence>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};

/* --- Sections --- */

const CoursesSection = ({
  isDarkMode,
  myCourses,
  latestLogByCode,
  now,
  handleTakeAttendance,
}) => {
  const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' });
  const selectedDay = DAYS.includes(currentDay) ? currentDay : 'Monday';

  const slotsByDay = useMemo(() => {
    const byDay = {};
    DAYS.forEach((d) => byDay[d] = []);

    (myCourses || []).forEach((course) => {
      const slots = course.slots || [];
      slots.forEach((slot) => {
        const day = slot.day || 'Other';
        if (!byDay[day]) byDay[day] = [];
        byDay[day].push({
          day,
          period: slot.period,
          start_time: slot.start_time,
          end_time: slot.end_time,
          course,
        });
      });
    });

    DAYS.forEach((d) => {
      byDay[d].sort((a, b) => (a.start_time || '').localeCompare(b.start_time || ''));
    });

    return byDay;
  }, [myCourses]);

  const hasDaySlots = slotsByDay[selectedDay] && slotsByDay[selectedDay].length > 0;

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={staggerItem} className="flex flex-col mb-2">
        <p className="text-[11px] uppercase tracking-[0.25em] font-black text-indigo-500 dark:text-indigo-400">
          Today's Schedule
        </p>
        <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          {selectedDay}
        </h2>
      </motion.div>

      {myCourses.length > 0 ? (
        <div className="space-y-5">
          {hasDaySlots ? (
            slotsByDay[selectedDay].map((slot, index) => {
              const course = slot.course;
              const lookupKey = `${course.course_code}__${course.section || 'A'}__${now.toISOString().split('T')[0]}`;
              const latestLog = course.course_code ? latestLogByCode[lookupKey] : null;

              let minutesSinceSubmission = Infinity;
              if (latestLog) {
                minutesSinceSubmission = (now.getTime() - new Date(latestLog.submission_time).getTime()) / (1000 * 60);
              }
              const isWithinGracePeriod = minutesSinceSubmission < 15;
              const remainingMinutes = isWithinGracePeriod ? Math.max(0, Math.ceil(15 - minutesSinceSubmission)) : 0;

              const latestDateStr = latestLog ? new Date(latestLog.submission_time).toDateString() : null;
              const todayStr = now.toDateString();
              const hasLogToday = latestDateStr === todayStr;
              const canUpdate = hasLogToday && isWithinGracePeriod;

              let statusLabel = 'Pending';
              let statusClasses = 'bg-slate-500/10 text-slate-600 dark:text-slate-300 border-slate-500/20';

              if (hasLogToday) {
                if (canUpdate) {
                  statusLabel = 'Update Mode';
                  statusClasses = 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30';
                } else {
                  statusLabel = 'Completed';
                  statusClasses = 'bg-teal-500/20 text-teal-700 dark:text-teal-300 border-teal-500/30';
                }
              }

              return (
                <motion.div
                  variants={staggerItem}
                  key={`${selectedDay}-${course.course_code}-${slot.start_time}-${index}`}
                  className="relative p-5 rounded-[2rem] bg-white/30 dark:bg-black/30 border border-white/40 dark:border-white/10 backdrop-blur-2xl shadow-[0_8px_32px_rgba(0,0,0,0.05)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.3)] group overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent dark:from-white/5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                  
                  <div className="flex flex-col md:flex-row gap-5 items-start md:items-center relative z-10">
                     {/* Time & Period Block */}
                     <div className="flex flex-row md:flex-col justify-center items-center p-4 rounded-[1.5rem] bg-white/50 dark:bg-white/10 border border-white/50 dark:border-white/20 min-w-[130px] w-full md:w-auto shadow-inner">
                        <span className="text-[10px] uppercase tracking-widest font-black text-indigo-600 dark:text-indigo-400">Period {slot.period || '-'}</span>
                        <div className="flex flex-row md:flex-col items-center gap-2 md:gap-0 ml-auto md:ml-0">
                            <span className="text-xl font-black text-slate-900 dark:text-white mt-0 md:mt-1">{slot.start_time}</span>
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">to {slot.end_time}</span>
                        </div>
                     </div>
                     
                     {/* Context Block */}
                     <div className="flex-1 w-full pl-2 md:pl-0">
                        <h4 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white leading-tight">
                            {course.course_name || 'Unnamed Course'}
                        </h4>
                        <div className="flex flex-wrap gap-2 mt-3">
                           <span className="px-3 py-1.5 rounded-xl bg-white/60 dark:bg-white/10 border border-white/40 dark:border-white/5 text-[11px] font-black tracking-wider text-slate-700 dark:text-slate-300 shadow-sm">
                               {course.course_code}
                           </span>
                           {course.year && course.section && (
                               <span className="px-3 py-1.5 rounded-xl bg-white/60 dark:bg-white/10 border border-white/40 dark:border-white/5 text-[11px] font-black tracking-wider text-slate-700 dark:text-slate-300 shadow-sm">
                                   Yr {course.year} • Sec {course.section}
                               </span>
                           )}
                        </div>
                     </div>
                     
                     {/* Action Block */}
                     <div className="flex flex-col items-end md:items-center gap-3 w-full md:w-[160px] shrink-0 mt-4 md:mt-0 pt-4 md:pt-0 border-t md:border-t-0 border-white/30 dark:border-white/10">
                        <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border shadow-sm w-full md:w-auto text-center ${statusClasses}`}>
                            {statusLabel}
                        </span>
                        
                        <Button
                          className={`w-full !rounded-[1.25rem] !h-12 shadow-lg text-xs tracking-wide ${
                              canUpdate ? '!bg-amber-500 hover:!bg-amber-400 !text-black !shadow-amber-500/30' : 
                              hasLogToday ? '!bg-slate-200 dark:!bg-white/10 !text-slate-800 dark:!text-white !shadow-none' : 
                              '!bg-indigo-600 hover:!bg-indigo-500 text-white'
                          }`}
                          onClick={() => handleTakeAttendance(course, slot)}
                          variant="default"
                        >
                          {canUpdate ? 'Update Now' : hasLogToday ? 'View Only' : 'Take Attendance'}
                        </Button>
                        
                        {canUpdate && (
                            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                                <Clock className="h-3 w-3" /> {remainingMinutes} mins left
                            </span>
                        )}
                     </div>
                  </div>
                </motion.div>
              );
            })
          ) : (
            <motion.div variants={staggerItem} className="text-center py-16 rounded-[2rem] border-2 border-dashed border-white/40 dark:border-white/10 bg-white/10 dark:bg-black/10 backdrop-blur-xl text-slate-600 dark:text-slate-400 font-semibold">
              <Calendar className="h-12 w-12 mx-auto opacity-40 mb-4 text-indigo-500" />
              <p className="text-lg font-black text-slate-800 dark:text-slate-200">Free Day!</p>
              <p className="text-sm mt-1">No periods scheduled for {selectedDay}.</p>
            </motion.div>
          )}
        </div>
      ) : (
        <motion.div variants={staggerItem} className="text-center py-20 rounded-[2.5rem] border-2 border-dashed shadow-xl backdrop-blur-[40px] bg-white/20 dark:bg-black/20 border-white/40 dark:border-white/10">
          <BookOpen className="h-16 w-16 mx-auto mb-4 opacity-30 text-indigo-500" />
          <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">
            No Courses Assigned
          </h3>
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
            Contact your administrator to allocate courses.
          </p>
        </motion.div>
      )}
    </motion.div>
  );
};

const HistorySection = ({
  isDarkMode,
  queueStats,
  isOnline,
  sortedHistoryDates,
  groupedHistory,
  attendanceHistory,
  historySearchTerm,
  setHistorySearchTerm,
}) => (
  <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-6">
    {queueStats.total > 0 && (
      <motion.div variants={staggerItem}>
          <Card className="bg-gradient-to-br from-indigo-500/10 to-purple-500/10 dark:from-indigo-900/30 dark:to-purple-900/30 border-indigo-500/20">
            <CardContent className="pt-6">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                <div>
                  <h3 className="font-black text-lg flex items-center gap-2">
                    {queueStats.pending > 0 ? (
                        <><RefreshCw className="h-5 w-5 animate-spin text-amber-500" /> Syncing Data</>
                    ) : (
                        <><CheckSquare className="h-5 w-5 text-teal-500" /> All Synced</>
                    )}
                  </h3>
                  <div className="flex flex-wrap gap-4 mt-4 text-xs font-black uppercase tracking-wider">
                    <div className="bg-white/40 dark:bg-black/40 px-3 py-2 rounded-xl shadow-inner">Total: {queueStats.total}</div>
                    <div className="bg-sky-500/20 text-sky-700 dark:text-sky-300 px-3 py-2 rounded-xl">Pending: {queueStats.pending}</div>
                    <div className="bg-teal-500/20 text-teal-700 dark:text-teal-300 px-3 py-2 rounded-xl">Synced: {queueStats.synced}</div>
                    {queueStats.failed > 0 && <div className="bg-rose-500/20 text-rose-700 dark:text-rose-300 px-3 py-2 rounded-xl">Failed: {queueStats.failed}</div>}
                  </div>
                </div>
                {queueStats.pending > 0 && (
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-500 bg-white/40 dark:bg-black/40 px-3 py-2 rounded-xl shadow-inner">
                    {isOnline ? 'Online • Processing...' : 'Offline • Waiting'}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
      </motion.div>
    )}

    <motion.div variants={staggerItem}>
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/30 dark:border-white/10">
            <CardTitle className="text-xl">Submission History</CardTitle>
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <Input
                placeholder="Filter by course..."
                className="pl-11 !h-12 !text-xs !rounded-xl"
                value={historySearchTerm}
                onChange={(e) => setHistorySearchTerm(e.target.value)}
              />
            </div>
          </CardHeader>
          <CardContent className="pt-6 px-4 md:px-7">
            {sortedHistoryDates.length > 0 ? (
              <div className="space-y-6">
                  {sortedHistoryDates.map((date) => (
                      <div key={date} className="space-y-3">
                          <h4 className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400 pl-2">
                              {date}
                          </h4>
                          <div className="space-y-3">
                              {groupedHistory[date].map((log, index) => (
                                  <div key={`${log.submission_time}-${log.course_code}-${index}`} className="flex items-center justify-between p-4 md:p-5 rounded-[1.5rem] bg-white/40 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-sm backdrop-blur-md hover:bg-white/60 dark:hover:bg-white/5 transition-colors">
                                      <div className="flex items-center gap-4">
                                          <div className="hidden sm:flex flex-col items-center justify-center p-3 rounded-xl bg-white/60 dark:bg-white/10 shadow-inner min-w-[80px]">
                                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Time</span>
                                              <span className="text-sm font-black text-slate-900 dark:text-white">
                                                  {new Date(log.submission_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                                              </span>
                                          </div>
                                          <div>
                                              <p className="font-black text-slate-900 dark:text-white text-base">{log.course_code}</p>
                                              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mt-0.5 max-w-[150px] sm:max-w-xs truncate">{log.course_name}</p>
                                              <p className="sm:hidden text-[10px] font-bold text-slate-400 mt-1">{new Date(log.submission_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</p>
                                          </div>
                                      </div>
                                      <div className="flex items-center gap-4 md:gap-8">
                                          <div className="text-right">
                                              <span className="text-xs font-bold text-slate-500 dark:text-slate-400">Attendance</span>
                                              <p className="font-black text-lg">
                                                  <span className="text-teal-600 dark:text-teal-400">{log.present_count}</span>
                                                  <span className="text-slate-400 text-sm"> / {log.total_students}</span>
                                              </p>
                                          </div>
                                          <div className="hidden md:block">
                                              <span className="px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-teal-500/20 text-teal-700 dark:text-teal-300 border border-teal-500/30">
                                                  Logged
                                              </span>
                                          </div>
                                      </div>
                                  </div>
                              ))}
                          </div>
                      </div>
                  ))}
              </div>
            ) : attendanceHistory.length > 0 ? (
              <div className="p-12 text-center border-2 border-dashed rounded-[2rem] backdrop-blur-xl border-white/40 dark:border-white/10 bg-white/10 dark:bg-black/10">
                <Search className="h-10 w-10 mx-auto mb-4 opacity-30" />
                <h3 className="text-lg font-black text-slate-900 dark:text-white mb-2">No Logs Found</h3>
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">
                  No matches for &quot;{historySearchTerm}&quot;.
                </p>
              </div>
            ) : (
              <div className="p-12 text-center border-2 border-dashed rounded-[2rem] backdrop-blur-xl border-white/40 dark:border-white/10 bg-white/10 dark:bg-black/10">
                <Clock className="h-10 w-10 mx-auto mb-4 opacity-30" />
                <p className="text-sm font-semibold text-slate-600 dark:text-slate-400">No recent attendance records found.</p>
              </div>
            )}
          </CardContent>
        </Card>
    </motion.div>
  </motion.div>
);

const TimetableSection = ({ isDarkMode, myCourses }) => {
  const slotsByDay = useMemo(() => {
    const byDay = {};
    DAYS.forEach((d) => byDay[d] = []);
    (myCourses || []).forEach((course) => {
      (course.slots || []).forEach((slot) => {
        const day = slot.day || 'Other';
        if (!byDay[day]) byDay[day] = [];
        byDay[day].push({
          ...slot,
          course_code: course.course_code,
          course_name: course.course_name,
          section: course.section,
          year: course.year,
        });
      });
    });
    DAYS.forEach((d) => byDay[d].sort((a, b) => (a.start_time || '').localeCompare(b.start_time || '')));
    return byDay;
  }, [myCourses]);

  const hasAnySlots = DAYS.some((d) => slotsByDay[d].length > 0);

  return (
    <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-6">
      <motion.div variants={staggerItem}>
          <Card>
            <CardHeader className="pb-5 border-b border-white/30 dark:border-white/10">
              <CardTitle className="text-2xl">Weekly Timetable</CardTitle>
              <span className="text-xs uppercase tracking-[0.2em] font-bold text-slate-500 mt-2 block">
                Derived from admin allocations
              </span>
            </CardHeader>
            <CardContent className="pt-6">
              {hasAnySlots ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {DAYS.map((day) => (
                    <div key={day} className="space-y-4 bg-white/20 dark:bg-black/20 p-5 rounded-[2rem] border border-white/30 dark:border-white/5 shadow-inner">
                      <div className="text-sm font-black uppercase tracking-[0.2em] text-indigo-600 dark:text-indigo-400 text-center pb-2 border-b border-white/30 dark:border-white/10">
                        {day}
                      </div>
                      {slotsByDay[day].length > 0 ? (
                        <div className="space-y-3">
                          {slotsByDay[day].map((slot, idx) => (
                            <div key={`${day}-${slot.course_code}-${slot.start_time}-${idx}`} className="rounded-[1.25rem] border border-white/50 dark:border-white/10 bg-white/50 dark:bg-white/5 p-4 shadow-sm backdrop-blur-md hover:scale-[1.02] transition-transform">
                              <div className="flex justify-between items-center mb-2">
                                <span className="font-black text-xs text-slate-800 dark:text-slate-200 bg-white/60 dark:bg-black/40 px-2 py-1 rounded-md shadow-inner">
                                  {slot.start_time} - {slot.end_time}
                                </span>
                                {slot.period && (
                                  <span className="text-[10px] font-black uppercase tracking-widest text-indigo-500 bg-indigo-500/10 px-2 py-1 rounded-md">
                                    P{slot.period}
                                  </span>
                                )}
                              </div>
                              <div className="mt-2">
                                <span className="text-sm font-black text-slate-900 dark:text-white block">
                                  {slot.course_code}
                                </span>
                                {slot.course_name && (
                                  <span className="block text-xs font-semibold text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                    {slot.course_name}
                                  </span>
                                )}
                              </div>
                              {slot.section && (
                                <div className="mt-2 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                                  Yr {slot.year || '-'} • Sec {slot.section}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs font-bold text-slate-400 dark:text-slate-500 text-center py-6">
                          No classes
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-12 text-center text-sm font-bold text-slate-500 bg-white/10 dark:bg-black/10 rounded-[2rem] border-2 border-dashed border-white/30 dark:border-white/10">
                  <Calendar className="h-10 w-10 mx-auto mb-4 opacity-30" />
                  No timetable information found. Ensure admin has allocated classes.
                </div>
              )}
            </CardContent>
          </Card>
      </motion.div>
    </motion.div>
  );
};

const MiscSection = ({
  isDarkMode,
  miscDetails,
  setMiscDetails,
  handleTakeMiscellaneousAttendance,
}) => (
  <motion.div variants={staggerContainer} initial="hidden" animate="show" className="max-w-xl mx-auto mt-10">
    <motion.div variants={staggerItem}>
        <Card className="border-indigo-500/20 shadow-[0_20px_60px_rgba(79,70,229,0.15)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.5)]">
          <CardHeader className="text-center pb-6">
            <div className="w-16 h-16 mx-auto bg-indigo-500/20 rounded-full flex items-center justify-center mb-4 border border-indigo-500/30">
                <AlertCircle className="h-8 w-8 text-indigo-500" />
            </div>
            <CardTitle className="text-2xl font-black">
              Miscellaneous Attendance
            </CardTitle>
            <p className="text-sm font-semibold text-slate-500 mt-2">
              Log attendance for extraordinary or unscheduled classes.
            </p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-2 gap-5">
                <div>
                <Label htmlFor="misc-year">Year</Label>
                <Input
                    id="misc-year"
                    placeholder="e.g., 3"
                    value={miscDetails.year}
                    onChange={(e) => setMiscDetails({ ...miscDetails, year: e.target.value })}
                />
                </div>
                <div>
                <Label htmlFor="misc-branch">Branch</Label>
                <Input
                    id="misc-branch"
                    placeholder="e.g., CSE"
                    value={miscDetails.branch}
                    onChange={(e) => setMiscDetails({ ...miscDetails, branch: e.target.value })}
                />
                </div>
            </div>
            <div>
              <Label htmlFor="misc-section">Section (Optional)</Label>
              <Input
                id="misc-section"
                placeholder="e.g., A"
                value={miscDetails.section}
                onChange={(e) => setMiscDetails({ ...miscDetails, section: e.target.value })}
              />
            </div>
          </CardContent>
          <CardFooter className="pt-4">
            <Button
              onClick={handleTakeMiscellaneousAttendance}
              className="w-full text-base shadow-indigo-500/30"
            >
              Proceed to Take Attendance <ChevronRight className="h-5 w-5 ml-2" />
            </Button>
          </CardFooter>
        </Card>
    </motion.div>
  </motion.div>
);

const ProfileSection = ({
  isDarkMode,
  facultyName,
  facultyDetails,
  handleLogout,
  navigate,
}) => (
  <motion.div variants={staggerContainer} initial="hidden" animate="show" className="max-w-xl mx-auto mt-6">
    <motion.div variants={staggerItem}>
        <Card>
          <CardHeader className="text-center pb-8 border-b border-white/25 dark:border-white/10 relative">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-indigo-500/20 rounded-full blur-[60px] pointer-events-none" />
            <div className="w-28 h-28 mx-auto rounded-[2rem] flex items-center justify-center text-5xl font-black shadow-2xl mb-6 relative z-10 bg-gradient-to-br from-indigo-500 to-purple-600 text-white border-4 border-white/20 dark:border-white/10 transform rotate-3 hover:rotate-0 transition-transform">
              {facultyName.charAt(0)}
            </div>
            <CardTitle className="text-3xl font-black relative z-10">{facultyName}</CardTitle>
            <p className="text-sm font-bold text-slate-500 uppercase tracking-widest mt-2 relative z-10">
              {facultyDetails.department || 'Department N/A'}
            </p>
          </CardHeader>
          <CardContent className="pt-8 space-y-4">
            <ProfileRow
              icon={BadgeCheck}
              label="Faculty ID"
              value={facultyDetails.id || 'N/A'}
              colorClass="text-indigo-500 bg-indigo-500/10"
            />
            <ProfileRow
              icon={Mail}
              label="Email Address"
              value={facultyDetails.email || 'No email linked'}
              colorClass="text-teal-500 bg-teal-500/10"
            />
            <ProfileRow
              icon={GraduationCap}
              label="Assigned Role"
              value={facultyDetails.role || 'Faculty Member'}
              colorClass="text-amber-500 bg-amber-500/10"
            />
          </CardContent>
          <CardFooter className="pt-6 mt-4 border-t border-white/25 dark:border-white/10 flex flex-col sm:flex-row gap-4">
            <Button variant="outline" className="w-full gap-2 text-sm !rounded-[1.25rem] !h-14" onClick={() => navigate('/change-password')}>
              <KeyRound className="h-4 w-4" /> Change Password
            </Button>
            <Button variant="destructive" className="w-full gap-2 text-sm !rounded-[1.25rem] !h-14" onClick={handleLogout}>
              <LogOut className="h-4 w-4" /> Secure Logout
            </Button>
          </CardFooter>
        </Card>
    </motion.div>
  </motion.div>
);

const ProfileRow = ({ icon: Icon, label, value, colorClass }) => (
  <div className="flex items-center p-5 rounded-[1.5rem] bg-white/40 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-sm backdrop-blur-md hover:bg-white/60 dark:hover:bg-white/5 transition-colors">
    <div className={`p-4 rounded-[1.25rem] mr-5 shadow-inner border border-white/20 dark:border-white/5 ${colorClass}`}>
      <Icon className="h-6 w-6" />
    </div>
    <div>
      <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
        {label}
      </p>
      <p className="text-sm font-black text-slate-900 dark:text-slate-100">
        {value}
      </p>
    </div>
  </div>
);

export default FacultyDashboard;