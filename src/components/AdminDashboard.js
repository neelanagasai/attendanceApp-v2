import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  BookOpen,
  LogOut,
  Plus,
  Search,
  MoreVertical,
  X,
  FileText,
  Filter,
  Loader2,
  Sun,
  Moon,
  Calendar,
  List,
  RefreshCw,
  ChevronLeft,
  Clock,
  AlertCircle,
  CheckCircle2,
  Info
} from 'lucide-react';
import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
  ScatterChart,
  Scatter
} from 'recharts';

// --- INLINED DEPENDENCIES FOR COMPILATION ---
const offlineService = {
  getCachedData: (key) => {
    try { return JSON.parse(localStorage.getItem('offline_app_' + key)); } catch(e) { return null; }
  },
  setCachedData: (key, data) => {
    try { localStorage.setItem('offline_app_' + key, JSON.stringify(data)); } catch(e) {}
  }
};

// --- ADVANCED ML PIPELINE IMPLEMENTATION ---
const calculateStreaks = (pattern = []) => {
    let maxAbsentStreak = 0;
    let currentAbsentStreak = 0;
    let bunkCount = 0;

    pattern.forEach(dayStatus => {
        if (dayStatus === 0) {
            currentAbsentStreak++;
            maxAbsentStreak = Math.max(maxAbsentStreak, currentAbsentStreak);
        } else {
            currentAbsentStreak = 0;
        }
        if (dayStatus === 1) bunkCount++;
    });

    return { maxAbsentStreak, bunkCount };
};

const runAttendanceRandomForest = (data) => {
  if (!Array.isArray(data) || data.length === 0) return [];

  return data.map(s => {
    const pattern = s.daily_pattern || []; 
    const x = Number(s.days_absent) || 0;
    const y = Number(s.classes_missed) || 0;

    const { maxAbsentStreak, bunkCount } = calculateStreaks(pattern);

    const trees = [
      () => (maxAbsentStreak >= 3) ? 'Irregular Student' : (bunkCount >= 3 ? 'Bunker' : (x > 2 ? 'Regular Absentee' : 'Regular Performer')),
      () => (bunkCount > 4) ? 'Bunker' : (x > 4 ? 'Regular Absentee' : 'Regular Performer'),
      () => (x >= 2 && y >= 3) ? 'Irregular Student' : (x >= 2 ? 'Regular Absentee' : (y >= 3 ? 'Bunker' : 'Regular Performer')),
      () => (pattern.slice(-3).every(d => d === 0)) ? 'Regular Absentee' : (pattern.slice(-3).includes(1) ? 'Bunker' : 'Regular Performer'),
      () => (y >= 5) ? 'Bunker' : (x >= 4 ? 'Regular Absentee' : (x >= 2 && y >= 2 ? 'Irregular Student' : 'Regular Performer'))
    ];

    const votes = {};
    trees.forEach(tree => {
      const prediction = tree();
      votes[prediction] = (votes[prediction] || 0) + 1;
    });

    let maxVotes = 0;
    let predictedLabel = 'Regular Performer';
    for (const [label, count] of Object.entries(votes)) {
      if (count > maxVotes) {
        maxVotes = count;
        predictedLabel = label;
      }
    }

    const confidence = Math.round((maxVotes / trees.length) * 100);
    return { id: s.id, predictedLabel, confidence };
  });
};

const kmeans2D = (items, k = 4, valueSelector = (item) => ({ x: 0, y: 0 }), maxIterations = 50) => {
  if (!Array.isArray(items) || items.length === 0 || k <= 0) {
    return { centroids: [], clusters: [] };
  }

  const points = items
    .map((item, index) => {
      const { x, y } = valueSelector(item);
      return (Number.isFinite(x) && Number.isFinite(y)) ? { x, y, index } : null;
    })
    .filter(Boolean);

  if (points.length === 0) return { centroids: [], clusters: [] };

  const effectiveK = Math.min(k, points.length);
  points.sort((a, b) => (a.x + a.y) - (b.x + b.y));

  const centroids = [];
  for (let i = 0; i < effectiveK; i++) {
    const pos = Math.round((i / (effectiveK - 1 || 1)) * (points.length - 1));
    centroids.push({ x: points[pos].x, y: points[pos].y });
  }

  let assignments = new Array(points.length).fill(0);
  const distance = (p1, p2) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

  for (let iter = 0; iter < maxIterations; iter++) {
    let changed = false;

    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      let bestIdx = 0;
      let bestDist = distance(p, centroids[0]);
      
      for (let c = 1; c < effectiveK; c++) {
        const d = distance(p, centroids[c]);
        if (d < bestDist) {
          bestDist = d;
          bestIdx = c;
        }
      }
      if (assignments[i] !== bestIdx) {
        assignments[i] = bestIdx;
        changed = true;
      }
    }

    const sumsX = new Array(effectiveK).fill(0);
    const sumsY = new Array(effectiveK).fill(0);
    const counts = new Array(effectiveK).fill(0);

    for (let i = 0; i < points.length; i++) {
      const clusterIdx = assignments[i];
      sumsX[clusterIdx] += points[i].x;
      sumsY[clusterIdx] += points[i].y;
      counts[clusterIdx] += 1;
    }

    let centroidChanged = false;
    for (let c = 0; c < effectiveK; c++) {
      if (counts[c] === 0) continue; 
      const newX = sumsX[c] / counts[c];
      const newY = sumsY[c] / counts[c];
      if (Math.abs(newX - centroids[c].x) > 1e-3 || Math.abs(newY - centroids[c].y) > 1e-3) {
        centroidChanged = true;
      }
      centroids[c] = { x: newX, y: newY };
    }

    if (!changed && !centroidChanged) break;
  }

  const clusters = Array.from({ length: effectiveK }, () => []);
  for (let i = 0; i < points.length; i++) {
    const clusterIdx = assignments[i];
    clusters[clusterIdx].push(items[points[i].index]);
  }

  return { centroids, clusters };
};

// --- API DEFINITIONS FOR PORTABILITY ---

const getEnvVar = () => {
  if (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API_BASE_URL) {
    return process.env.REACT_APP_API_BASE_URL;
  }
  return 'https://competition-orders-democrats-copied.trycloudflare.com/attendance_api';
};

const API_BASE_URL = getEnvVar();

const api = {
  get: async (url, config = {}) => {
    try {
      const cleanBase = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
      const cleanEndpoint = url.startsWith('/') ? url.slice(1) : url;
      let fullUrl = `${cleanBase}/${cleanEndpoint}`;
      
      if (config.params) {
        const separator = fullUrl.includes('?') ? '&' : '?';
        fullUrl += separator + new URLSearchParams(config.params).toString();
      }
      
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json', 
        },
      });
      
      const text = await response.text();
      if (!response.ok) throw new Error(`HTTP Error ${response.status}`);

      try {
        const data = JSON.parse(text);
        return { data };
      } catch (parseError) {
        throw parseError;
      }
    } catch (error) {
      throw error;
    }
  },
  post: async (url, body, config = {}) => {
    try {
      const isFormData = body instanceof FormData;
      const headers = isFormData ? {} : { 'Content-Type': 'application/json' };
      
      const cleanBase = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
      const cleanEndpoint = url.startsWith('/') ? url.slice(1) : url;
      const fullUrl = `${cleanBase}/${cleanEndpoint}`;

      const response = await fetch(fullUrl, {
        method: 'POST',
        headers,
        body: isFormData ? body : JSON.stringify(body),
      });

      const text = await response.text();
      if (!response.ok) throw new Error(`HTTP Error ${response.status}`);

      try {
        const data = JSON.parse(text);
        return { data };
      } catch (parseError) {
        throw parseError;
      }
    } catch (error) {
       throw error;
    }
  }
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

const getLegacyCachedData = (key) => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch (error) {
    return null;
  }
};

const getCachedOfflineData = (key) => {
  const sharedCache = offlineService.getCachedData(key);
  if (sharedCache !== null) {
    return sharedCache;
  }

  const legacyCache = getLegacyCachedData(key);
  if (legacyCache !== null) {
    offlineService.setCachedData(key, legacyCache);
    try {
      localStorage.removeItem(key);
    } catch (error) {}
  }
  return legacyCache;
};

const setCachedOfflineData = (key, data) => {
  offlineService.setCachedData(key, data);
  try {
    localStorage.removeItem(key);
  } catch (error) {}
};

// --- ANIMATED UI COMPONENTS (GLASSMORPHISM 2.0) ---

const Button = ({ className, variant, size, children, ...props }) => {
  const base = "relative inline-flex items-center justify-center rounded-2xl text-sm font-bold transition-all duration-300 focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none overflow-hidden group";
  const variants = {
    default: "bg-indigo-600/80 backdrop-blur-xl text-white shadow-[0_4px_24px_rgba(79,70,229,0.4)] border border-white/20 hover:bg-indigo-500/90",
    destructive: "bg-rose-600/80 backdrop-blur-xl text-white shadow-[0_4px_24px_rgba(225,29,72,0.4)] border border-white/20 hover:bg-rose-500/90",
    outline: "border border-white/30 bg-white/10 backdrop-blur-xl hover:bg-white/20 text-slate-800 dark:text-slate-100 dark:border-white/10 dark:bg-white/5 dark:hover:bg-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.05)]",
    secondary: "bg-white/30 backdrop-blur-xl text-slate-900 hover:bg-white/50 dark:bg-black/20 dark:text-white dark:hover:bg-white/10 border border-white/30 dark:border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.1)]",
    ghost: "hover:bg-white/20 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200",
  };
  const sizes = {
    default: "h-12 py-2 px-6",
    sm: "h-10 px-4 text-xs rounded-xl",
    lg: "h-14 px-8 rounded-2xl text-base",
    icon: "h-12 w-12",
  };
  return (
    <motion.button 
      whileHover={{ scale: 1.02, y: -2 }} 
      whileTap={{ scale: 0.95 }}
      className={`${base} ${variants[variant || 'default']} ${sizes[size || 'default']} ${className}`} 
      {...props}
    >
      <span className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 pointer-events-none" />
      {children}
    </motion.button>
  );
};

const Input = ({ className, ...props }) => (
  <input className={`flex h-12 w-full rounded-2xl border border-white/30 bg-white/20 backdrop-blur-2xl backdrop-saturate-150 px-4 py-2 text-sm text-slate-900 shadow-[0_8px_32px_rgba(0,0,0,0.05)] placeholder:text-slate-500/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:bg-white/40 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-black/20 dark:placeholder:text-slate-400 dark:text-white dark:focus-visible:bg-white/10 transition-all duration-300 ${className}`} {...props} />
);

const SelectInput = ({ className, children, ...props }) => (
  <select className={`flex h-12 w-full rounded-2xl border border-white/30 bg-white/20 backdrop-blur-2xl backdrop-saturate-150 px-4 py-2 text-sm text-slate-900 shadow-[0_8px_32px_rgba(0,0,0,0.05)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:bg-white/40 disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/10 dark:bg-black/20 dark:text-white dark:focus-visible:bg-white/10 transition-all duration-300 appearance-none cursor-pointer ${className}`} {...props}>
    {children}
  </select>
);

const Card = ({ className, children, ...props }) => (
  <motion.div 
    whileHover={{ y: -5 }}
    transition={{ type: "spring", stiffness: 300, damping: 20 }}
    className={`rounded-[2rem] border border-white/40 bg-white/20 dark:bg-[#0f172a]/40 backdrop-blur-[40px] backdrop-saturate-[180%] text-slate-900 shadow-[0_8px_32px_0_rgba(31,38,135,0.1)] dark:border-white/10 dark:text-slate-50 dark:shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] relative overflow-hidden group ${className}`} 
    {...props}
  >
    <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent dark:from-white/5 dark:to-transparent pointer-events-none z-0" />
    {children}
  </motion.div>
);

const CardHeader = ({ className, ...props }) => (
  <div className={`flex flex-col space-y-1.5 p-7 relative z-10 ${className}`} {...props} />
);

const CardTitle = ({ className, ...props }) => (
  <h3 className={`text-2xl font-bold leading-none tracking-tight ${className}`} {...props} />
);

const CardDescription = ({ className, ...props }) => (
  <p className={`text-sm text-slate-600 dark:text-slate-400 ${className}`} {...props} />
);

const CardContent = ({ className, ...props }) => (
  <div className={`p-7 pt-0 relative z-10 ${className}`} {...props} />
);

const PIE_COLORS = ['#14b8a6', '#f43f5e', '#6366f1', '#f59e0b']; 

const ScatterTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl p-4 rounded-2xl shadow-xl border border-white/40 dark:border-white/10 z-50">
              <p className="font-bold text-slate-900 dark:text-white text-sm mb-2">{data.name}</p>
              <div className="space-y-1">
                <p className="text-xs font-bold text-rose-500 flex justify-between gap-4"><span>Days Absent:</span> <span>{data.x}</span></p>
                <p className="text-xs font-bold text-amber-500 flex justify-between gap-4"><span>Periods Bunked:</span> <span>{data.y}</span></p>
              </div>
          </div>
      );
  }
  return null;
};

const getLocalDateString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const localDate = new Date(now.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

// --- FRAMER MOTION VARIANTS ---
const pageVariants = {
  initial: { opacity: 0, y: 30, scale: 0.98 },
  in: { opacity: 1, y: 0, scale: 1 },
  out: { opacity: 0, y: -30, scale: 0.98 }
};
const pageTransition = { type: 'spring', stiffness: 260, damping: 25 };

const staggerContainer = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};
const staggerItem = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } }
};

const modalVariants = {
  hidden: { opacity: 0, scale: 0.9, y: 40 },
  visible: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', damping: 25, stiffness: 300 } },
  exit: { opacity: 0, scale: 0.9, y: 40, transition: { duration: 0.2 } }
};

const overlayVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 }
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const { isDarkMode, toggleTheme } = useTheme();
  const { isOnline } = useNetworkStatus();

  const [dashboardData, setDashboardData] = useState({
    stats: { faculty: 0, students: 0, courses: 0 },
  });
  const [facultyList, setFacultyList] = useState([]);
  const [courseList, setCourseList] = useState([]);
  const [studentList, setStudentList] = useState([]);
  const [allocationList, setAllocationList] = useState([]);

  const [adminDept, setAdminDept] = useState('Loading...');
  const [openStudentMenu, setOpenStudentMenu] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');

  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentAttendanceSummary, setStudentAttendanceSummary] = useState(null);
  const [studentPersona, setStudentPersona] = useState(null);
  const [isAttendanceLoading, setIsAttendanceLoading] = useState(false);
  const [attendancePercentage, setAttendancePercentage] = useState(0);
  const [studentDailyAttendance, setStudentDailyAttendance] = useState([]);
  const [studentMonthlyAttendance, setStudentMonthlyAttendance] = useState([]);

  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [reportYear, setReportYear] = useState('');
  const [reportSection, setReportSection] = useState('');
  const [dailyReportYear, setDailyReportYear] = useState('');
  const [dailyReportSection, setDailyReportSection] = useState('');
  const [generatingReport, setGeneratingReport] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Dynamic Report UI States
  const [selectedReportData, setSelectedReportData] = useState(null);
  const [selectedReportTitle, setSelectedReportTitle] = useState('');
  const [reportViewMode, setReportViewMode] = useState('table'); // 'table' or 'json'

  const [ttYear, setTtYear] = useState('');
  const [ttSection, setTtSection] = useState('');
  const [ttSem, setTtSem] = useState('');
  const [ttFile, setTtFile] = useState(null);
  const [isUploadingTt, setIsUploadingTt] = useState(false);

  const [dailyClassesOverview, setDailyClassesOverview] = useState([]);
  const [selectedDailyClass, setSelectedDailyClass] = useState(null); 
  const [isTimetableModalOpen, setIsTimetableModalOpen] = useState(false);

  const [selectedYear, setSelectedYear] = useState('2');
  const [classStats, setClassStats] = useState({
    totalStudents: 0,
    avgAttendance: 0,
    atRiskCount: 0,
  });
  const [sectionStats, setSectionStats] = useState([]);
  const [periodStats, setPeriodStats] = useState([]);
  const [monthlyPeakHours, setMonthlyPeakHours] = useState([]);
  const [isDepartmentAnalyticsLoading, setIsDepartmentAnalyticsLoading] = useState(false);
  const [selectedAnalyticsSection, setSelectedAnalyticsSection] = useState(null);
  const [selectedPeriodDetail, setSelectedPeriodDetail] = useState(null);
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [isPeriodLoading, setIsPeriodLoading] = useState(false);
  
  const [bunkersList, setBunkersList] = useState([]);
  const [dailyAbsenteesList, setDailyAbsenteesList] = useState([]);
  const [dailyDefaulterTab, setDailyDefaulterTab] = useState('bunkers');
  
  const [behavioralClusters, setBehavioralClusters] = useState([]); 
  
  const [analyticsMonth, setAnalyticsMonth] = useState(
    () => new Date().toISOString().slice(0, 7),
  );

  const isDailyAnalytics = activeTab === 'analytics-daily';
  const isMonthlyAnalytics = activeTab === 'analytics-monthly';
  const [selectedDayDetails, setSelectedDayDetails] = useState(null);

  // GLOBAL FEEDBACK MODAL STATES
  const [appMessage, setAppMessage] = useState(null);
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      const storedUser = localStorage.getItem('user');
      if (!storedUser) {
        navigate('/login');
        return;
      }
      try {
        const userObj = JSON.parse(storedUser);
        if (userObj.role !== 'admin') {
          navigate('/login');
          return;
        }
        const dept = userObj.department || userObj.Department;
        if (!dept) {
          navigate('/login');
          return;
        }
        setAdminDept(dept);
        await fetchDashboardData(dept);
      } catch (e) {
        console.error('Auth Error', e);
        navigate('/login');
      }
    };
    checkAuth();
  }, [navigate]);

  useEffect(() => {
    if ((activeTab === 'analytics-daily' || activeTab === 'overview') && adminDept && adminDept !== 'Loading...') {
      if (activeTab === 'overview') {
        fetchDailyOverview(adminDept);
      } else if (activeTab === 'analytics-daily') {
        if (!selectedDailyClass) {
          fetchDailyOverview(adminDept);
        } else {
          fetchDepartmentAnalytics(adminDept, selectedDailyClass.year, selectedDailyClass.section);
        }
      }
    }
  }, [activeTab, adminDept, selectedDailyClass, isOnline]);

  useEffect(() => {
    if (activeTab === 'analytics-monthly' && adminDept && adminDept !== 'Loading...') {
      fetchDepartmentAnalytics(adminDept, selectedYear, selectedAnalyticsSection);
    }
  }, [activeTab, adminDept, selectedYear, selectedAnalyticsSection, analyticsMonth, isOnline]);

  const fetchDashboardData = async (dept, bypassCache = false) => {
    setIsLoading(true);
    const cacheKey = `dashboarddata_${dept}`;
    let hydratedFromCache = false;

    if (!bypassCache) {
      const cachedData = getCachedOfflineData(cacheKey);
      if (cachedData) {
        hydratedFromCache = true;
        if (cachedData.stats) {
          setDashboardData((prev) => ({ ...prev, stats: cachedData.stats }));
        }
        if (cachedData.facultyList) setFacultyList(cachedData.facultyList);
        if (cachedData.courseList) setCourseList(cachedData.courseList);
        if (cachedData.studentList) setStudentList(cachedData.studentList);
        if (cachedData.allocationList)
          setAllocationList(cachedData.allocationList);
      }
    }

    if (!isOnline) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.get('get_dashboard_data.php', { params: { dept } });
      const responseData = response.data || {};
      
      if (responseData.status === 'success') {
        const dataToCache = {};
        
        if (responseData.stats) {
          const newStats = {
             faculty: responseData.stats.faculty || 0,
             students: responseData.stats.students || 0,
             courses: responseData.stats.courses || 0,
          };
          setDashboardData((prev) => ({ ...prev, stats: newStats }));
          dataToCache.stats = newStats;
        }

        const newFacultyList = responseData.facultyList || [];
        const newCourseList = responseData.courseList || [];
        const newStudentList = responseData.studentList || [];
        const newAllocationList = responseData.allocationList || [];

        setFacultyList(newFacultyList);
        setCourseList(newCourseList);
        setStudentList(newStudentList);
        setAllocationList(newAllocationList);

        dataToCache.facultyList = newFacultyList;
        dataToCache.courseList = newCourseList;
        dataToCache.studentList = newStudentList;
        dataToCache.allocationList = newAllocationList;

        if (Object.keys(dataToCache).length > 0) {
          setCachedOfflineData(cacheKey, dataToCache);
        }
      }
    } catch (error) {
      console.error('API Error fetching dashboard:', error);
      if (!hydratedFromCache) {
        setDashboardData({
          stats: { faculty: 0, students: 0, courses: 0 },
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fetchDailyOverview = async (dept, bypassCache = false) => {
    setIsDepartmentAnalyticsLoading(true);
    const dateParam = getLocalDateString();
    const cacheKey = `daily_overview_${dept}_${dateParam}`;

    if (!bypassCache && !isOnline) {
      const cached = getCachedOfflineData(cacheKey);
      if (cached) setDailyClassesOverview(cached);
      setIsDepartmentAnalyticsLoading(false);
      return;
    }

    try {
      const response = await api.get('get_daily_analytics.php', { params: { dept, date: dateParam } });
      const rawPayload = response.data?.data || response.data || {};
      const classReports = Array.isArray(rawPayload.classReports) ? rawPayload.classReports : [];

      const overview = classReports.map(cr => {
        let allRows = [];
        if (cr.classification) {
          allRows = [...(cr.classification.present || []), ...(cr.classification.bunked || []), ...(cr.classification.absent || [])];
        } else if (cr.categories) {
          allRows = [...(cr.categories.above75 || []), ...(cr.categories.between60and74 || []), ...(cr.categories.below60 || [])];
        } else if (Array.isArray(cr.students)) {
          allRows = cr.students;
        } else if (Array.isArray(cr.data)) {
          allRows = cr.data;
        }

        const strength = allRows.length;
        let sum = 0;
        let lowCount = 0;
        allRows.forEach(row => {
          const val = Number(row.overall ?? row.percentage ?? row.percent ?? row.attendance) || 0;
          sum += val;
          if (val < 60) lowCount++;
        });
        const avgAttendance = strength > 0 ? Math.round((sum / strength) * 100) / 100 : 0;

        return {
          year: cr.year || 'N/A',
          section: cr.section || cr.name || 'N/A',
          strength,
          avgAttendance,
          lowCount
        };
      });

      overview.sort((a, b) => {
        if (a.year !== b.year) return String(a.year).localeCompare(String(b.year));
        return String(a.section).localeCompare(String(b.section));
      });

      setDailyClassesOverview(overview);
      setCachedOfflineData(cacheKey, overview);
    } catch (error) {
      console.error("Failed to fetch daily overview", error);
    } finally {
      setIsDepartmentAnalyticsLoading(false);
    }
  };

  const fetchDepartmentAnalytics = async (dept, year, section = null, bypassCache = false) => {
    setIsDepartmentAnalyticsLoading(true);

    const normalizeSec = (secStr) => {
        if (!secStr) return '';
        return String(secStr).replace(/section/ig, '').replace(/sec/ig, '').replace(/[-_\s]/g, '').toUpperCase();
    };

    let startDateStr, endDateStr, dateParam = null, monthParam = null;

    if (isMonthlyAnalytics) {
      if (!analyticsMonth || !analyticsMonth.includes("-")) {
        setAppMessage({ title: "Invalid Input", message: 'Invalid month selection. Please select a valid month.', type: "error" });
        setIsDepartmentAnalyticsLoading(false);
        return;
      }
      monthParam = analyticsMonth;
    } else {
      startDateStr = getLocalDateString();
      dateParam = startDateStr;
    }

    try {
      const params = { dept };
      if (year) params.year = year;
      if (section && section !== 'All Sec') params.sec = section;

      let endpoint = isMonthlyAnalytics ? "get_monthly_analytics.php" : "get_daily_analytics.php";
      if (isMonthlyAnalytics) params.month = monthParam;
      else params.date = dateParam;

      const response = await api.get(endpoint, { params });
      const responseData = response.data || {};
      
      const rawPayload = responseData.data || responseData;

      const isValidData = responseData.status === "success" || responseData.success === true || Array.isArray(rawPayload) || rawPayload.periodStats || rawPayload.period_stats || rawPayload.bunkers;

      if (!isValidData) {
        setClassStats({ totalStudents: 0, avgAttendance: 0, atRiskCount: 0 });
        setSectionStats([]);
        setPeriodStats([]);
        setBunkersList([]);
        setDailyAbsenteesList([]);
        setBehavioralClusters([]);
        setIsDepartmentAnalyticsLoading(false);
        return;
      }

      const targetSecNormalized = normalizeSec(section);
      const isFilteringSection = section && section !== 'All Sec';

      if (isMonthlyAnalytics) {
        const periodFromServer = Array.isArray(rawPayload.periodStats) ? rawPayload.periodStats : (Array.isArray(rawPayload.period_stats) ? rawPayload.period_stats : []);

        const mappedPeriods = periodFromServer.map(p => {
          const bunkRate = parseFloat(p.bunk_rate || p.bunkRate) || 0;
          const attendancePercent = p.percent != null ? parseFloat(p.percent) : (100 - bunkRate);
          return {
            ...p,
            percent: attendancePercent
          };
        });
        setPeriodStats(mappedPeriods);
        
        const peakHoursArr = Array.isArray(rawPayload.peakBunkHours) ? rawPayload.peakBunkHours : (Array.isArray(rawPayload.peak_bunk_hours) ? rawPayload.peak_bunk_hours : []);
        setMonthlyPeakHours(peakHoursArr);

        const rawStudentsList = Array.isArray(rawPayload.students) ? rawPayload.students : [];
        const bunkers = Array.isArray(rawPayload.bunkers) ? rawPayload.bunkers : [];
        const absentees = Array.isArray(rawPayload.absentees) ? rawPayload.absentees : [];

        const combinedMap = new Map();
        
        [...rawStudentsList, ...bunkers, ...absentees].forEach(s => {
          if (isFilteringSection && normalizeSec(s.section) !== targetSecNormalized) return;

          const id = s.id ?? s.student_id;
          const daysAbs = Number(s.days_absent) || 0;
          const classesMissed = Number(s.classes_missed) || 0;

          if(!combinedMap.has(id)) {
            combinedMap.set(id, { ...s, id, days_absent: daysAbs, classes_missed: classesMissed, daily_pattern: s.daily_pattern || [] });
          } else {
            const existing = combinedMap.get(id);
            existing.days_absent = Math.max(existing.days_absent, daysAbs);
            existing.classes_missed = Math.max(existing.classes_missed, classesMissed);
            if (s.daily_pattern && s.daily_pattern.length > 0) {
              existing.daily_pattern = s.daily_pattern;
            }
          }
        });
        
        const combinedDefaulters = Array.from(combinedMap.values());

        let generatedClusters = [];
        let rfPredictions = [];
        let finalListForUI = [];

        try {
            if (combinedDefaulters.length >= 2) {
              const studentPoints = combinedDefaulters.map(s => ({
                id: s.id,
                name: s.name || s.student_name,
                x: Number(s.days_absent) || 0,
                y: Number(s.classes_missed) || 0
              }));

              const { centroids, clusters } = kmeans2D(studentPoints, 4, (s) => ({ x: s.x, y: s.y }));
              let kmeansLabels = {};
              
              centroids.forEach((c, idx) => {
                let label = "Regular Performer";
                let color = "#14b8a6"; 

                if (c.x >= 2 && c.y >= 3) { label = "Irregular Student"; color = "#f43f5e"; } 
                else if (c.x >= 2) { label = "Regular Absentee"; color = "#f59e0b"; } 
                else if (c.y >= 3) { label = "Bunker"; color = "#0ea5e9"; } 

                const pts = [];
                (clusters[idx] || []).forEach(p => {
                  let studentObj = null;
                  if (p && p.id !== undefined) studentObj = p;
                  else if (p && p.index !== undefined) studentObj = studentPoints[p.index];
                  else if (typeof p === 'number') studentObj = studentPoints[p];

                  if (studentObj) {
                    kmeansLabels[studentObj.id] = label;
                    pts.push(studentObj);
                  }
                });

                generatedClusters.push({ clusterId: idx, label: label, centroid: c, data: pts, fill: color });
              });
              
              const allClassStudents = studentList.filter(s => {
                  const matchYear = String(s.year) === String(year);
                  const matchSec = !isFilteringSection || normalizeSec(s.section || s.sec) === targetSecNormalized;
                  return matchYear && matchSec;
              });

              const fullDataset = allClassStudents.map(stu => {
                  const defaulterRecord = combinedDefaulters.find(d => d.id === stu.id);
                  return {
                      ...stu,
                      days_absent: defaulterRecord ? defaulterRecord.days_absent : 0,
                      classes_missed: defaulterRecord ? defaulterRecord.classes_missed : 0,
                      daily_pattern: defaulterRecord ? defaulterRecord.daily_pattern : [],
                      kmeansLabel: defaulterRecord ? (kmeansLabels[stu.id] || 'Regular Performer') : 'Regular Performer'
                  };
              });

              const rfInput = fullDataset.length > 0 
                  ? fullDataset 
                  : combinedDefaulters.map(s => ({ ...s, kmeansLabel: kmeansLabels[s.id] || 'Regular Performer' }));
              
              rfPredictions = runAttendanceRandomForest(rfInput);

              rfInput.forEach(stu => {
                stu.kmeansLabel = kmeansLabels[stu.id] || 'Regular Performer';
                const rf = rfPredictions.find(d => d.id === stu.id);
                stu.rfLabel = rf ? rf.predictedLabel : 'Pending';
                stu.confidence = rf ? rf.confidence : 0;
              });

              finalListForUI = rfInput.filter(s => s.rfLabel !== 'Regular Performer');
            }
        } catch (mlError) {
            console.error("Machine Learning Pipeline Error gracefully caught:", mlError);
            combinedDefaulters.forEach(stu => {
                stu.kmeansLabel = 'Pending';
                stu.rfLabel = 'Pending';
                stu.confidence = 0;
            });
            finalListForUI = combinedDefaulters;
        }

        setBehavioralClusters(generatedClusters);
        setBunkersList(finalListForUI);

        let avgAttendance = mappedPeriods.length > 0 ? mappedPeriods.reduce((acc, p) => acc + (Number(p.percent) || 0), 0) / mappedPeriods.length : 0;
        
        let totalStudentsFound = studentList.filter(s => {
            const matchYear = String(s.year) === String(year);
            const matchSec = !isFilteringSection || normalizeSec(s.section || s.sec) === targetSecNormalized;
            return matchYear && matchSec;
        }).length;
        
        if (totalStudentsFound === 0 && Array.isArray(rawPayload.classReports)) {
             rawPayload.classReports.forEach(cr => {
                 const matchSec = !isFilteringSection || normalizeSec(cr.section || cr.name) === targetSecNormalized;
                 if (matchSec) {
                     let crRows = [];
                     if (cr.classification) crRows = [...(cr.classification.present||[]), ...(cr.classification.bunked||[]), ...(cr.classification.absent||[])];
                     else if (cr.categories) crRows = [...(cr.categories.above75||[]), ...(cr.categories.between60and74||[]), ...(cr.categories.below60||[])];
                     else if (Array.isArray(cr.students)) crRows = cr.students;
                     else if (Array.isArray(cr.data)) crRows = cr.data;

                     totalStudentsFound += crRows.length || Number(cr.strength) || Number(cr.total_students) || Number(cr.totalStudents) || Number(cr.total) || 0;
                 }
             });
        }

        totalStudentsFound = Math.max(totalStudentsFound, combinedDefaulters.length);
        
        setClassStats({
            totalStudents: totalStudentsFound, 
            avgAttendance: Math.round(avgAttendance * 100) / 100,
            atRiskCount: finalListForUI.length, 
        });

      } else {
        const periodFromServer = Array.isArray(rawPayload.periodStats) ? rawPayload.periodStats : [];
        setPeriodStats(periodFromServer);

        const dailyBunkers = Array.isArray(rawPayload.bunkers) ? rawPayload.bunkers : [];
        setBunkersList(dailyBunkers.filter(b => !isFilteringSection || normalizeSec(b.section) === targetSecNormalized));
        
        const dailyAbsentees = Array.isArray(rawPayload.absentees) ? rawPayload.absentees : [];
        setDailyAbsenteesList(dailyAbsentees.filter(a => !isFilteringSection || normalizeSec(a.section) === targetSecNormalized));

        const classReports = Array.isArray(rawPayload.classReports) ? rawPayload.classReports : [];
        const filtered = classReports.filter((cr) => {
          const matchYear = cr.year == null || String(cr.year).trim() === String(year).trim();
          const matchSec = !isFilteringSection || normalizeSec(cr.section || cr.name) === targetSecNormalized;
          return matchYear && matchSec;
        });

        let totalStudents = 0, overallSum = 0, overallCount = 0;
        const computedSectionStats = [];

        filtered.forEach((cr) => {
          let allRows = [];
          if (cr.classification) {
            allRows = [...(cr.classification.present || []), ...(cr.classification.bunked || []), ...(cr.classification.absent || [])];
          } else if (cr.categories) {
            allRows = [...(cr.categories.above75 || []), ...(cr.categories.between60and74 || []), ...(cr.categories.below60 || [])];
          } else if (Array.isArray(cr.students)) {
            allRows = cr.students;
          } else if (Array.isArray(cr.data)) {
            allRows = cr.data;
          }

          const sectionStudentsCount = allRows.length || Number(cr.strength) || Number(cr.total_students) || Number(cr.totalStudents) || Number(cr.total) || 0;
          totalStudents += sectionStudentsCount;

          let sectionSum = 0, manualLowCount = 0;

          allRows.forEach((row) => {
            const overall = Number(row.overall ?? row.percentage ?? row.percent ?? row.attendance) || 0;
            sectionSum += overall;
            if (overall < 60) manualLowCount++;
          });

          let sectionAvg = 0;
          if (allRows.length > 0) {
              sectionAvg = Math.round((sectionSum / allRows.length) * 100) / 100;
              overallSum += sectionSum;
              overallCount += allRows.length;
          } else {
              sectionAvg = Number(cr.avg_attendance) || Number(cr.avgAttendance) || Number(cr.percent) || Number(cr.attendance) || 0;
              overallSum += (sectionAvg * sectionStudentsCount); 
              overallCount += sectionStudentsCount;
          }

          const sectionLowCount = (cr.categories && cr.categories.below60) ? cr.categories.below60.length : manualLowCount;

          let trendLabel = "Stable";
          if (sectionAvg < 70) trendLabel = "Critical";
          else if (sectionAvg < 80) trendLabel = "Watch";

          computedSectionStats.push({
            section: cr.section || cr.name || "N/A",
            avgAttendance: sectionAvg,
            strength: sectionStudentsCount,
            lowCount: sectionLowCount,
            trendLabel,
          });
        });

        const avgAttendance = overallCount ? Math.round((overallSum / overallCount) * 100) / 100 : 0;
        const atRiskCount = computedSectionStats.reduce((sum, sec) => sum + sec.lowCount, 0);

        setClassStats({ totalStudents, avgAttendance, atRiskCount });
        setSectionStats(computedSectionStats);
      }
    } catch (error) {
      console.error("Failed to fetch department analytics", error);
    } finally {
      setIsDepartmentAnalyticsLoading(false);
    }
  };

  const handleViewAttendance = async (student) => {
    setOpenStudentMenu(null);
    setSelectedStudent(student);
    setIsAttendanceLoading(true);
    setStudentAttendanceSummary(null);
    setStudentPersona(null);
    setAttendancePercentage(0);
    setStudentDailyAttendance([]);
    setStudentMonthlyAttendance([]);

    const cacheKey = `student_attendance_${student.id}`;

    if (!isOnline) {
      const cached = getCachedOfflineData(cacheKey);
      if (cached) {
        const summary = cached.summary || cached;
        const dailyAttendance = Array.isArray(cached.dailyAttendance) ? cached.dailyAttendance : [];
        const monthlyAttendance = Array.isArray(cached.monthlyAttendance) ? cached.monthlyAttendance : [];

        setStudentAttendanceSummary(summary);
        setStudentDailyAttendance(dailyAttendance);
        setStudentMonthlyAttendance(monthlyAttendance);

        if (summary && summary.collegeworkingdays > 0) {
          const percentage = Math.round(((summary.studentpresentdays / summary.collegeworkingdays) * 100) * 100) / 100;
          setAttendancePercentage(percentage);
        }
      } else {
        setStudentAttendanceSummary({ error: "You are offline and this student's attendance summary has not been cached yet." });
      }
      setIsAttendanceLoading(false);
      return;
    }

    try {
      const response = await api.get('get_attendance_history.php', { params: { studentid: student.id } });
      if (response.data && response.data.status === 'success') {
        const summary = response.data.summary;
        const dailyAttendance = response.data.dailyAttendance || [];
        const monthlyAttendance = response.data.monthlyAttendance || [];

        if (summary && summary.collegeworkingdays > 0) {
          const totalWorking = summary.collegeworkingdays;
          const presentDays = summary.studentpresentdays;
          const percentage = Math.round(((presentDays / totalWorking) * 100) * 100) / 100;
          const absentDays = Math.max(0, totalWorking - presentDays);
          const requiredFor75 = Math.max(0, Math.ceil(0.75 * totalWorking - presentDays));

          let statusLabel = 'Safe';
          let persona = "🌟 Regular Performer";
          let personaColor = "text-teal-600 bg-teal-50 border-teal-200 dark:text-teal-400 dark:bg-teal-500/20 dark:border-teal-500/30";

          if (percentage < 75 && percentage >= 60) statusLabel = 'Borderline';
          else if (percentage < 60) statusLabel = 'At risk';

          if (percentage < 85) {
            const totalRecentBunks = dailyAttendance.reduce((acc, d) => acc + (d.bunked || 0), 0);
            
            if (totalRecentBunks > absentDays && absentDays > 3) {
              persona = "⚠️ Irregular Student";
              personaColor = "text-rose-600 bg-rose-50 border-rose-200 dark:text-rose-400 dark:bg-rose-500/20 dark:border-rose-500/30";
            } else if (totalRecentBunks > absentDays) {
              persona = "🕵️‍♂️ Bunker";
              personaColor = "text-cyan-600 bg-cyan-50 border-cyan-200 dark:text-cyan-400 dark:bg-cyan-500/20 dark:border-cyan-500/30";
            } else if (absentDays > 3) {
              persona = "🏠 Regular Absentee";
              personaColor = "text-amber-600 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-500/20 dark:border-amber-500/30";
            } 
          }

          setStudentPersona({ text: persona, colorClass: personaColor });

          const enrichedSummary = { ...summary, absentDays, requiredFor75, statusLabel };
          setStudentAttendanceSummary(enrichedSummary);
          setAttendancePercentage(percentage);
          setStudentDailyAttendance(dailyAttendance);
          setStudentMonthlyAttendance(monthlyAttendance);
          setCachedOfflineData(cacheKey, {
            summary: enrichedSummary,
            dailyAttendance,
            monthlyAttendance,
          });
        } else {
          setStudentAttendanceSummary(summary);
          setStudentDailyAttendance(dailyAttendance);
          setStudentMonthlyAttendance(monthlyAttendance);
        }
      } else {
        setStudentAttendanceSummary({ error: response.data?.message || 'Failed to load data.' });
      }
    } catch (error) {
      setStudentAttendanceSummary({ error: 'An API error occurred.' });
    } finally {
      setIsAttendanceLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    await fetchDashboardData(adminDept, isOnline);
    if (activeTab === 'overview' && adminDept !== 'Loading...') {
       await fetchDailyOverview(adminDept, isOnline);
    } else if (activeTab === 'analytics-daily' && adminDept !== 'Loading...') {
      if (selectedDailyClass) {
        await fetchDepartmentAnalytics(adminDept, selectedDailyClass.year, selectedDailyClass.section, isOnline);
      } else {
        await fetchDailyOverview(adminDept, isOnline);
      }
    } else if (activeTab === 'analytics-monthly' && adminDept !== 'Loading...') {
      await fetchDepartmentAnalytics(adminDept, selectedYear, selectedAnalyticsSection, isOnline);
    }
    setIsRefreshing(false);
  };

  const handleViewPeriodAbsentees = async (period) => {
    const currentSection = activeTab === 'analytics-daily' && selectedDailyClass ? selectedDailyClass.section : selectedAnalyticsSection;
    const currentYear = activeTab === 'analytics-daily' && selectedDailyClass ? selectedDailyClass.year : selectedYear;

    if (!currentSection) {
      setAppMessage({ title: "Selection Required", message: 'Please select a specific section to view its absentees.', type: "error" });
      return;
    }
    
    setIsPeriodLoading(true);
    setSelectedPeriodDetail({ ...period, absentees: [] });
    setIsPeriodModalOpen(true);
    const todayStr = getLocalDateString();

    let startHour = '';
    if (period.start_hour) startHour = String(period.start_hour);
    else if (period.start_time) startHour = String(period.start_time).split(':')[0];
    else if (period.label && typeof period.label === 'string') {
      startHour = period.label.startsWith('H') ? period.label.substring(1) : period.label;
    }

    const cacheKey = `period_absentees_${adminDept}_${currentYear}_${currentSection || 'all'}_${todayStr}_${startHour}`;

    if (!isOnline) {
      const cached = getCachedOfflineData(cacheKey);
      if (cached) setSelectedPeriodDetail((prev) => ({ ...(prev || period), absentees: cached }));
      else setSelectedPeriodDetail((prev) => ({ ...(prev || period), absentees: [] }));
      setIsPeriodLoading(false);
      return;
    }

    try {
      const response = await api.get('get_period_absents.php', {
        params: { dept: adminDept, year: currentYear, section: currentSection, sec: currentSection, date: todayStr, start_hour: startHour },
      });

      if (response.data && response.data.status === 'success') {
        const absentees = response.data.absentees || [];
        setSelectedPeriodDetail((prev) => ({ ...(prev || period), absentees }));
        setCachedOfflineData(cacheKey, absentees);
      } else {
        setSelectedPeriodDetail((prev) => ({ ...(prev || period), absentees: [] }));
      }
    } catch (error) {
      setSelectedPeriodDetail((prev) => ({ ...(prev || period), absentees: [] }));
    } finally {
      setIsPeriodLoading(false);
    }
  };

  const handleViewReport = async (type) => {
    const params = { dept: adminDept, mode: 'view' };

    if (type === 'custom') {
      if (!customStartDate || !customEndDate) {
        setAppMessage({ title: "Dates Required", message: 'Please select both start and end dates.', type: "error" });
        return;
      }
      params.start = customStartDate;
      params.end = customEndDate;
      if (reportYear) {
        params.year = reportYear;
        if (reportSection) params.sec = reportSection;
      }
    } else if (type === 'Daily') {
      params.type = type;
      if (dailyReportYear) {
        params.year = dailyReportYear;
        if (dailyReportSection) params.sec = dailyReportSection;
      }
    }

    const cacheKey = `report_data_${params.dept}_${type || 'Daily'}_${params.start || 'na'}_${params.end || 'na'}_${params.year || 'all'}_${params.sec || 'all'}`;

    setGeneratingReport(true);
    setSelectedReportData(null);
    setReportViewMode('table');

    if (!isOnline) {
      const cached = getCachedOfflineData(cacheKey);
      if (!cached) {
        setAppMessage({ title: "Offline", message: 'You are offline and no cached report is available for these filters.', type: "error" });
        setGeneratingReport(false);
        return;
      }
      setSelectedReportTitle(cached.title);
      setSelectedReportData(cached.data);
      setGeneratingReport(false);
      return;
    }

    try {
      const response = await api.get('generate_report.php', { params });
      const reportTitle = type === 'Daily' ? "Today's Attendance Report" : 'Custom Attendance Report';
      setSelectedReportTitle(reportTitle);
      
      // Simply store the raw data, rendering logic parses it safely
      setSelectedReportData(response.data);
      setCachedOfflineData(cacheKey, { title: reportTitle, data: response.data });
    } catch (error) {
      setAppMessage({ title: "Error", message: 'Failed to load report. Please try again.', type: "error" });
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleUploadTimetable = async () => {
    if (!ttFile || !ttYear || !ttSem || !ttSection) {
      setAppMessage({ title: "Missing Information", message: 'Please select year, semester, section and choose a file.', type: "error" });
      return;
    }

    if (!isOnline) {
      setAppMessage({ title: "Offline", message: 'You are currently offline. Timetable upload requires an active internet connection.', type: "error" });
      return;
    }

    const formData = new FormData();
    formData.append('file', ttFile);
    formData.append('dept', adminDept);
    formData.append('year', ttYear);
    formData.append('sem', ttSem);
    formData.append('section', ttSection);

    setIsUploadingTt(true);
    try {
      const res = await api.post('parse_timetable.php', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.data.status === 'success') {
        setAppMessage({ title: "Success", message: 'Timetable processed and allocations saved.', type: "success" });
        await fetchDashboardData(adminDept, true);
      } else {
        setAppMessage({ title: "Error", message: res.data.message || 'Failed to process timetable.', type: "error" });
      }
    } catch (err) {
      setAppMessage({ title: "Error", message: 'Error while processing timetable.', type: "error" });
    } finally {
      setIsUploadingTt(false);
    }
  };

  const handleLogout = () => {
    setLogoutConfirm(true);
  };

  const confirmLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  const handleAdminTakeAttendance = (course) => {
    if (!course.code || !course.name) {
      setAppMessage({ title: "Invalid Data", message: 'Invalid course data. Missing course code or name.', type: "error" });
      return;
    }

    if (adminDept === 'Loading...' || !adminDept) {
      setAppMessage({ title: "Loading", message: 'Please wait for department information to load before proceeding.', type: "info" });
      return;
    }

    const courseForAttendance = {
      course_code: course.code || '',
      course_name: course.name || '',
      year: course.year || '',
      branch: course.dept || course.branch || adminDept,
      department: course.dept || course.department || adminDept,
      sem: course.sem || '',
      section: course.section || '',
    };
    navigate('/take-attendance', { state: { course: courseForAttendance } });
  };

  const filteredFaculty = facultyList.filter((f) => (f.name || '').toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredStudents = studentList.filter((s) => (s.name || '').toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredCourses = courseList.filter((c) => (c.name || '').toLowerCase().includes(searchTerm.toLowerCase()));

  const stats = [
    {
      title: 'Dept Faculty',
      value: dashboardData.stats.faculty || facultyList.length,
      icon: Users,
      color: 'text-indigo-600 dark:text-indigo-400',
      bg: 'bg-indigo-500/20',
    },
    {
      title: 'Dept Students',
      value: dashboardData.stats.students || studentList.length,
      icon: GraduationCap,
      color: 'text-teal-600 dark:text-teal-400',
      bg: 'bg-teal-500/20',
    },
    {
      title: 'Active Courses',
      value: dashboardData.stats.courses || courseList.length,
      icon: BookOpen,
      color: 'text-rose-600 dark:text-rose-400',
      bg: 'bg-rose-500/20',
    },
  ];

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students', icon: GraduationCap },
    { id: 'courses', label: 'Courses', icon: BookOpen },
    { id: 'reports', label: 'Reports', icon: FileText },
    { id: 'analytics-daily', label: 'Daily Analytics', icon: List },
    { id: 'analytics-monthly', label: 'Monthly Analytics', icon: Calendar },
  ];

  const overallAttendance = Number(classStats.avgAttendance || 0);
  const overallAttendanceClamped = Math.min(Math.max(overallAttendance, 0), 100);
  const overallBunkPercent = 100 - overallAttendanceClamped;

  const overallAttendancePieData = [
    { name: 'Present %', value: Number(overallAttendanceClamped.toFixed(1)) },
    { name: 'Bunk %', value: Number(overallBunkPercent.toFixed(1)) },
  ];

  let bestPeriod = null;
  let worstPeriod = null;
  let monthlyAvgPresent = null;

  if (isMonthlyAnalytics) {
    if (monthlyPeakHours && monthlyPeakHours.length > 0) {
      const sortedByBunk = [...monthlyPeakHours].sort((a, b) => Number(b.bunk_rate || 0) - Number(a.bunk_rate || 0));
      const worst = sortedByBunk[0];
      worstPeriod = { label: worst.period_label || worst.time, time: worst.time, absentPercent: Number(worst.bunk_rate || 0) };
      const best = sortedByBunk[sortedByBunk.length - 1];
      bestPeriod = { label: best.period_label || best.time, time: best.time, percent: 100 - Number(best.bunk_rate || 0) };
    }
    if (periodStats && periodStats.length > 0) {
      const sum = periodStats.reduce((acc, p) => acc + (Number(p.percent) || 0), 0);
      monthlyAvgPresent = sum / periodStats.length;
    }
  }

  const currentNavItem = navItems.find((item) => item.id === activeTab);

  // Dynamic Parsing for Flexible JSON Data Table Rendering
  let parsedReportData = [];
  if (selectedReportData) {
      const resData = selectedReportData;
      if (Array.isArray(resData)) {
          parsedReportData = resData;
      } else if (resData && typeof resData === 'object') {
          if (Array.isArray(resData.data)) parsedReportData = resData.data;
          else if (Array.isArray(resData.records)) parsedReportData = resData.records;
          else if (Array.isArray(resData.report)) parsedReportData = resData.report;
          else {
              const possibleArray = Object.values(resData).find(val => Array.isArray(val));
              if (possibleArray) parsedReportData = possibleArray;
              else parsedReportData = [resData];
          }
      }
  }
  const validTableData = parsedReportData.length > 0 && typeof parsedReportData[0] === 'object' && parsedReportData[0] !== null;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] dark:bg-[#0b0f19]">
        <motion.div animate={{ rotate: 360, scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1.5, ease: "easeInOut" }}>
            <Loader2 className="h-12 w-12 text-indigo-500 drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-[#e2e8f0] dark:bg-[#020617] flex font-sans text-slate-900 dark:text-slate-100 selection:bg-indigo-300 dark:selection:bg-indigo-500/50 overflow-hidden relative transition-colors duration-700`}>
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen">
        <motion.div animate={{ scale: [1, 1.2, 1], rotate: [0, 90, 0], x: [0, 100, 0], y: [0, 50, 0] }} transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }} className="absolute -top-[20%] -left-[10%] w-[50vw] h-[50vw] rounded-full bg-indigo-500/30 dark:bg-indigo-600/20 blur-[100px] md:blur-[140px]" />
        <motion.div animate={{ scale: [1, 1.3, 1], rotate: [0, -90, 0], x: [0, -100, 0], y: [0, -50, 0] }} transition={{ duration: 30, repeat: Infinity, ease: "easeInOut" }} className="absolute -bottom-[20%] -right-[10%] w-[50vw] h-[50vw] rounded-full bg-rose-500/30 dark:bg-rose-700/20 blur-[100px] md:blur-[140px]" />
        <motion.div animate={{ scale: [1, 1.1, 1], rotate: [0, 45, 0], x: [0, 50, -50, 0], y: [0, -50, 50, 0] }} transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }} className="absolute top-[30%] left-[30%] w-[40vw] h-[40vw] rounded-full bg-teal-400/30 dark:bg-teal-700/20 blur-[100px] md:blur-[140px]" />
      </div>

      <aside className="hidden md:flex fixed top-0 left-0 z-40 h-screen w-72 bg-white/5 dark:bg-black/10 backdrop-blur-3xl border-r border-white/20 dark:border-white/5 flex-col shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
        <div className="absolute inset-0 bg-gradient-to-b from-white/10 to-transparent dark:from-white/5 pointer-events-none -z-10" />
        <div className="px-6 py-8 flex items-center gap-4 border-b border-white/20 dark:border-white/5 relative z-10">
          <motion.div whileHover={{ scale: 1.05, rotate: 5 }} className="h-12 w-12 bg-white/40 dark:bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/50 dark:border-white/20 shadow-sm">
            <LayoutDashboard className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          </motion.div>
          <div className="flex flex-col">
            <span className="font-extrabold text-slate-900 dark:text-white tracking-tight text-xl leading-tight">MIC Admin</span>
            <span className="text-[11px] text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.25em] font-black mt-0.5">{adminDept}</span>
          </div>
        </div>
        <div className="px-5 py-6 flex-1 overflow-y-auto custom-scrollbar relative z-10">
          <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase tracking-[0.2em] font-extrabold mb-4 px-3">Menu Options</div>
          <nav className="space-y-2 relative">
            {navItems.map((item) => (
              <NavItem key={item.id} icon={item.icon} label={item.label} isActive={activeTab === item.id} onClick={() => setActiveTab(item.id)} />
            ))}
          </nav>
        </div>
        <div className="p-6 border-t border-white/20 dark:border-white/5 flex flex-col gap-3 relative z-10 bg-gradient-to-t from-white/10 to-transparent dark:from-black/10">
          <Button variant="secondary" className="w-full justify-start gap-3 shadow-sm bg-white/20 hover:bg-white/30 dark:bg-white/5 dark:hover:bg-white/10" onClick={() => navigate('/faculty-dashboard')}>
            <Users className="h-5 w-5 text-indigo-500" /> Faculty Panel
          </Button>
          <Button variant="ghost" className="w-full justify-start text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 dark:hover:bg-rose-500/20 gap-3" onClick={handleLogout}>
            <LogOut className="h-5 w-5" /> Logout Securely
          </Button>
        </div>
      </aside>

      <div className="md:hidden fixed z-50 left-4 right-4 pointer-events-none" style={{ bottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}>
        <motion.div initial={{ y: 50, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="pointer-events-auto bg-white/10 dark:bg-[#0f172a]/20 backdrop-blur-[40px] backdrop-saturate-[200%] border border-white/20 dark:border-white/5 shadow-[0_8px_32px_rgba(0,0,0,0.1)] rounded-[2.5rem] p-2 flex justify-between items-center max-w-md mx-auto relative overflow-hidden ring-1 ring-white/30 dark:ring-white/10">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            const mobileLabel = item.label.replace(' Analytics', '');
            return (
              <button key={item.id} onClick={() => setActiveTab(item.id)} className={`relative flex flex-col items-center justify-center flex-1 h-14 rounded-[2rem] transition-colors duration-300 ease-out touch-manipulation z-10 outline-none ${isActive ? 'text-indigo-900 dark:text-indigo-100' : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}>
                {isActive && <motion.div layoutId="mobileActiveTab" className="absolute inset-0 bg-white/40 dark:bg-white/10 rounded-[2rem] -z-10 shadow-sm border border-white/50 dark:border-white/10" transition={{ type: "spring", stiffness: 300, damping: 25 }} />}
                <Icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? '-translate-y-0.5 scale-110 text-indigo-600 dark:text-indigo-400 drop-shadow-sm' : ''}`} />
                <span className={`text-[10px] font-bold tracking-wide transition-all duration-300 ${isActive ? 'opacity-100 translate-y-0.5' : 'opacity-0 h-0'}`}>{mobileLabel}</span>
              </button>
            );
          })}
        </motion.div>
      </div>

      <main className="flex-1 md:ml-72 h-screen relative w-full flex flex-col pb-20 md:pb-0 z-10">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="w-full sticky top-0 z-30 bg-white/5 dark:bg-[#020617]/10 backdrop-blur-3xl border-b border-white/10 dark:border-white/5 shadow-sm supports-[backdrop-filter]:bg-white/5">
          <div className="md:hidden flex items-center justify-between px-4 py-4 mt-6">
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 bg-white/40 dark:bg-white/10 backdrop-blur-xl rounded-xl flex items-center justify-center border border-white/50 dark:border-white/20 shadow-sm">
                <LayoutDashboard className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <span className="font-extrabold text-slate-900 dark:text-white text-sm leading-tight block">MIC Admin</span>
                <span className="text-[9px] text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] font-black">{adminDept}</span>
              </div>
            </div>
            <div className="flex gap-1.5 relative">
              <Button variant="secondary" size="icon" onClick={() => navigate('/faculty-dashboard')} className="!h-10 !w-10 !rounded-full bg-white/20 dark:bg-white/5"><Users className="h-4 w-4 text-indigo-500" /></Button>
              <Button variant="secondary" size="icon" onClick={handleRefresh} disabled={isRefreshing} className="!h-10 !w-10 !rounded-full bg-white/20 dark:bg-white/5"><RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} /></Button>
              <Button variant="secondary" size="icon" onClick={toggleTheme} className="!h-10 !w-10 !rounded-full text-amber-500 bg-white/20 dark:bg-white/5">{isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4 text-indigo-600" />}</Button>
              <Button variant="secondary" size="icon" onClick={handleLogout} className="!h-10 !w-10 !rounded-full text-rose-500 hover:bg-rose-500/20 bg-white/20 dark:bg-white/5"><LogOut className="h-4 w-4" /></Button>
            </div>
          </div>

          <header className="hidden md:flex justify-between items-center px-10 py-6">
            <div>
              <motion.h1 key={activeTab} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className="text-3xl font-black text-slate-900 dark:text-white tracking-tight drop-shadow-sm">
                {activeTab === 'overview' ? `${adminDept} Dashboard` : currentNavItem?.label || 'Dashboard'}
              </motion.h1>
              <p className="text-slate-600 dark:text-slate-300 text-sm mt-1.5 font-semibold">
                Managing metrics and intelligence for <strong className="text-indigo-600 dark:text-indigo-400">{adminDept}</strong>.
              </p>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="secondary" onClick={() => navigate('/faculty-dashboard')} className="!rounded-2xl gap-2 font-bold shadow-sm bg-white/20 dark:bg-white/5"><Users className="h-5 w-5 text-indigo-500" /> Faculty Panel</Button>
              <Button variant="secondary" size="icon" onClick={handleRefresh} disabled={isRefreshing} className="!rounded-2xl bg-white/20 dark:bg-white/5"><RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} /></Button>
              <Button variant="secondary" size="icon" onClick={toggleTheme} className="!rounded-2xl text-amber-500 bg-white/20 dark:bg-white/5">{isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5 text-indigo-600" />}</Button>
              <Button variant="secondary" size="icon" onClick={handleLogout} className="!rounded-2xl text-rose-500 hover:bg-rose-500/20 bg-white/20 dark:bg-white/5"><LogOut className="h-5 w-5" /></Button>
            </div>
          </header>
        </motion.div>

        <div className="flex-1 overflow-y-auto px-5 md:px-10 py-6 md:py-10 pb-32 md:pb-12 relative custom-scrollbar">
          <AnimatePresence mode="wait">
            <motion.div key={activeTab} variants={pageVariants} initial="initial" animate="in" exit="out" transition={pageTransition} className="space-y-8">
              
              {activeTab === 'overview' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-8">
                  <motion.div variants={staggerItem}>
                      <Card className="bg-gradient-to-br from-indigo-500/10 to-rose-500/10 dark:from-indigo-900/20 dark:to-rose-900/20">
                        <CardHeader className="pb-5">
                          <CardTitle className="text-3xl tracking-tight">Welcome back</CardTitle>
                          <CardDescription className="text-base font-medium mt-2 text-slate-700 dark:text-slate-300">
                            Here's the intelligent overview of the {adminDept} department at a glance.
                          </CardDescription>
                        </CardHeader>
                      </Card>
                  </motion.div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {stats.map((stat, index) => {
                      const Icon = stat.icon;
                      return (
                        <motion.div key={index} variants={staggerItem}>
                            <Card className="hover:shadow-[0_12px_48px_rgba(99,102,241,0.2)] dark:hover:shadow-[0_12px_48px_rgba(99,102,241,0.1)]">
                              <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardTitle className="text-[11px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-[0.2em]">{stat.title}</CardTitle>
                                <div className={`p-3 rounded-2xl ${stat.bg} shadow-inner border border-white/20 backdrop-blur-md`}><Icon className={`h-6 w-6 ${stat.color}`} /></div>
                              </CardHeader>
                              <CardContent>
                                <div className="text-5xl font-black text-slate-900 dark:text-white drop-shadow-sm">{stat.value}</div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 font-semibold">Current academic year</p>
                              </CardContent>
                            </Card>
                        </motion.div>
                      );
                    })}
                  </div>

                  {dailyClassesOverview && dailyClassesOverview.length > 0 && (
                    <motion.div variants={staggerItem} className="pt-6">
                      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-6 gap-4">
                        <div>
                          <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Today's Pulse</h3>
                          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mt-1">Live attendance overview across all classes.</p>
                        </div>
                        <Button variant="outline" size="sm" onClick={() => setActiveTab('analytics-daily')} className="gap-2 !rounded-xl border-white/40">
                          View Full Analytics <ChevronLeft className="h-4 w-4 rotate-180" />
                        </Button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                        {dailyClassesOverview.map((cls, idx) => (
                          <motion.button
                            variants={staggerItem} whileHover={{ y: -5, scale: 1.02 }} whileTap={{ scale: 0.98 }} key={idx}
                            onClick={() => { setSelectedDailyClass({ year: cls.year, section: cls.section }); setActiveTab('analytics-daily'); }}
                            className="text-left p-6 rounded-[2rem] bg-white/20 dark:bg-[#0f172a]/40 border border-white/40 dark:border-white/10 backdrop-blur-[40px] backdrop-saturate-[150%] shadow-[0_8px_32px_rgba(31,38,135,0.1)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.5)] group relative overflow-hidden"
                          >
                            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent dark:from-white/5 pointer-events-none" />
                            <div className="flex justify-between items-center mb-4 relative z-10">
                              <p className="text-xl font-black text-slate-900 dark:text-white">Year {cls.year} <span className="text-indigo-400 dark:text-indigo-500 mx-1">•</span> Sec {cls.section}</p>
                              <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-full border shadow-sm ${cls.avgAttendance < 70 ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/30' : cls.avgAttendance < 80 ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30' : 'bg-teal-500/20 text-teal-700 dark:text-teal-300 border-teal-500/30'}`}>
                                {cls.avgAttendance < 70 ? 'Critical' : cls.avgAttendance < 80 ? 'Watch' : 'Stable'}
                              </span>
                            </div>
                            <div className="mt-6 relative z-10">
                              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400">Avg Attendance</p>
                              <p className={`text-5xl font-black mt-2 drop-shadow-md ${cls.avgAttendance >= 80 ? 'text-teal-600 dark:text-teal-400' : cls.avgAttendance >= 70 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`}>{cls.avgAttendance.toFixed(1)}%</p>
                            </div>
                            <div className="mt-8 pt-5 border-t border-white/30 dark:border-white/10 flex justify-between items-center text-xs font-bold relative z-10">
                              <span className="text-slate-700 dark:text-slate-300">{cls.strength} Students</span>
                              <span className="text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform">Analyze →</span>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {activeTab === 'students' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-6">
                  <motion.div variants={staggerItem} className="flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
                    <div className="relative w-full md:w-96">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                      <Input placeholder="Search students by name..." className="pl-12 h-14 text-base rounded-[1.5rem]" onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                  </motion.div>
                  <motion.div variants={staggerItem}>
                      <DataTable
                        headers={['Roll No', 'Name', 'Year', 'Department', 'Actions']}
                        rows={filteredStudents.map((s) => [
                          <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400" key="id">{s.id}</span>,
                          <span className="font-extrabold text-slate-900 dark:text-white" key="name">{s.name}</span>,
                          <span className="font-semibold text-slate-600 dark:text-slate-300" key="year">{s.year} Year</span>,
                          <span className="font-semibold text-slate-600 dark:text-slate-300" key="dept">{s.dept}</span>,
                          <div className="relative" key="actions">
                            <Button variant="secondary" size="icon" className="h-10 w-10 !rounded-full" onClick={() => setOpenStudentMenu(openStudentMenu === s.id ? null : s.id)}><MoreVertical className="h-4 w-4" /></Button>
                            <AnimatePresence>
                                {openStudentMenu === s.id && (
                                <motion.div initial={{ opacity: 0, scale: 0.9, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.9, y: 10 }} className="absolute right-0 z-20 mt-2 w-56 origin-top-right rounded-[1.5rem] bg-white/60 dark:bg-black/60 backdrop-blur-[40px] shadow-[0_12px_48px_rgba(0,0,0,0.2)] border border-white/50 dark:border-white/10 p-2" onMouseLeave={() => setOpenStudentMenu(null)}>
                                    <button className="text-slate-800 dark:text-slate-200 block w-full px-4 py-3 rounded-[1rem] text-left text-sm font-bold hover:bg-white/50 dark:hover:bg-white/10 transition-colors" onClick={() => handleViewAttendance(s)}>View detailed attendance</button>
                                </motion.div>
                                )}
                            </AnimatePresence>
                          </div>,
                        ])}
                        emptyMessage="No students found."
                      />
                  </motion.div>
                </motion.div>
              )}

              {activeTab === 'courses' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-6">
                  <motion.div variants={staggerItem} className="flex flex-col md:flex-row justify-between gap-4 items-start md:items-center">
                    <div className="relative w-full md:w-96">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                      <Input placeholder="Search courses..." className="pl-12 h-14 text-base rounded-[1.5rem]" onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                    <Button className="gap-2 w-full md:w-auto h-14 text-base shadow-lg !rounded-[1.5rem]"><Plus className="h-5 w-5" /> Add New Course</Button>
                  </motion.div>
                  <motion.div variants={staggerItem}>
                      <DataTable
                        headers={['Code', 'Course Name', 'Year', 'Semester', 'Actions']}
                        rows={filteredCourses.map((c) => [
                          <span className="font-mono font-bold text-rose-600 dark:text-rose-400" key="code">{c.code}</span>,
                          <span className="font-extrabold text-slate-900 dark:text-white" key="name">{c.name}</span>,
                          <span className="font-semibold text-slate-600 dark:text-slate-300" key="year">{c.year} Year</span>,
                          <span className="font-semibold text-slate-600 dark:text-slate-300" key="sem">Sem {c.sem}</span>,
                          <Button variant="outline" size="sm" className="gap-2 text-xs font-bold" onClick={() => handleAdminTakeAttendance(c)} key="btn">Take attendance</Button>,
                        ])}
                        emptyMessage="No courses found."
                      />
                  </motion.div>
                </motion.div>
              )}

              {activeTab === 'reports' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-8">
                  <motion.div variants={staggerItem} className="flex justify-between items-center">
                    <h3 className="text-2xl font-black text-slate-900 dark:text-white drop-shadow-sm">Attendance Generation Hub</h3>
                  </motion.div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    <motion.div variants={staggerItem}>
                        <Card>
                          <CardHeader className="pb-4">
                            <div className="flex justify-between items-start mb-4">
                              <div className="p-4 rounded-[1.5rem] bg-indigo-500/20 shadow-inner border border-white/20 backdrop-blur-md"><FileText className="h-8 w-8 text-indigo-600 dark:text-indigo-400" /></div>
                              <span className="text-[10px] font-black px-4 py-1.5 rounded-full bg-white/40 dark:bg-white/10 text-slate-700 dark:text-slate-300 border border-white/50 dark:border-white/20 uppercase tracking-[0.2em] shadow-sm">Automated</span>
                            </div>
                            <CardTitle className="text-xl">Daily Report</CardTitle>
                            <CardDescription className="text-sm font-semibold mt-1">Generate consolidated attendance for today across active courses.</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-6">
                            <div className="grid grid-cols-2 gap-5">
                              <div>
                                <label className="text-[11px] text-slate-600 dark:text-slate-400 mb-2 block uppercase tracking-[0.2em] font-black">Year</label>
                                <SelectInput value={dailyReportYear} onChange={(e) => setDailyReportYear(e.target.value)}>
                                  <option value="">All Years</option>
                                  <option value="1">1st Year</option>
                                  <option value="2">2nd Year</option>
                                  <option value="3">3rd Year</option>
                                  <option value="4">4th Year</option>
                                </SelectInput>
                              </div>
                              <div>
                                <label className="text-[11px] text-slate-600 dark:text-slate-400 mb-2 block uppercase tracking-[0.2em] font-black">Section</label> 
                                <SelectInput value={dailyReportSection} onChange={(e) => setDailyReportSection(e.target.value)}>
                                  <option value="">All Sections</option>
                                  {['A', 'B', 'C', 'D', 'E', 'F'].map((sec) => <option key={sec} value={sec}>{sec}</option>)}
                                </SelectInput>
                              </div>
                            </div>
                            <Button className="w-full h-14 text-sm gap-2 font-black shadow-lg" onClick={() => handleViewReport('Daily')} disabled={generatingReport}>
                              <FileText className="h-5 w-5" /> {generatingReport ? 'Generating...' : "View Today's Report"}
                            </Button>
                          </CardContent>
                        </Card>
                    </motion.div>

                    <motion.div variants={staggerItem}>
                        <Card>
                          <CardHeader className="pb-4">
                            <div className="flex justify-between items-start mb-4">
                              <div className="p-4 rounded-[1.5rem] bg-teal-500/20 shadow-inner border border-white/20 backdrop-blur-md"><Filter className="h-8 w-8 text-teal-600 dark:text-teal-400" /></div>
                              <span className="text-[10px] font-black px-4 py-1.5 rounded-full bg-white/40 dark:bg-white/10 text-slate-700 dark:text-slate-300 border border-white/50 dark:border-white/20 uppercase tracking-[0.2em] shadow-sm">Custom</span>
                            </div>
                            <CardTitle className="text-xl">Customised Report</CardTitle>
                            <CardDescription className="text-sm font-semibold mt-1">Select specific date ranges and filters to analyze trends.</CardDescription>
                          </CardHeader>
                          <CardContent className="space-y-6">
                            <div className="grid grid-cols-2 gap-5">
                              <div>
                                <label className="text-[11px] text-slate-600 dark:text-slate-400 mb-2 block uppercase tracking-[0.2em] font-black">Start Date</label>
                                <div className="relative">
                                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                  <Input type="date" className="pl-11" value={customStartDate} onChange={(e) => setCustomStartDate(e.target.value)} />
                                </div>
                              </div>
                              <div>
                                <label className="text-[11px] text-slate-600 dark:text-slate-400 mb-2 block uppercase tracking-[0.2em] font-black">End Date</label>
                                <div className="relative">
                                  <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
                                  <Input type="date" className="pl-11" value={customEndDate} onChange={(e) => setCustomEndDate(e.target.value)} />
                                </div>
                              </div>
                            </div>
                            <div className="grid grid-cols-2 gap-5">
                              <div>
                                <label className="text-[11px] text-slate-600 dark:text-slate-400 mb-2 block uppercase tracking-[0.2em] font-black">Year</label>
                                <SelectInput value={reportYear} onChange={(e) => setReportYear(e.target.value)}>
                                  <option value="">All Years</option>
                                  <option value="1">1st Year</option>
                                  <option value="2">2nd Year</option>
                                  <option value="3">3rd Year</option>
                                  <option value="4">4th Year</option>
                                </SelectInput>
                              </div>
                              <div>
                                <label className="text-[11px] text-slate-600 dark:text-slate-400 mb-2 block uppercase tracking-[0.2em] font-black">Section</label>
                                <SelectInput value={reportSection} onChange={(e) => setReportSection(e.target.value)}>
                                  <option value="">All Sections</option>
                                  {['A', 'B', 'C', 'D', 'E', 'F'].map((sec) => <option key={sec} value={sec}>{sec}</option>)}
                                </SelectInput>
                              </div>
                            </div>
                            <Button variant="outline" className="w-full h-14 text-sm gap-2 font-black" onClick={() => handleViewReport('custom')} disabled={generatingReport}>
                              <FileText className="h-5 w-5" /> {generatingReport ? 'Generating...' : 'View Custom Report'}
                            </Button>
                          </CardContent>
                        </Card>
                    </motion.div>
                  </div>

                  <motion.div variants={staggerItem}>
                      <Card>
                        <CardHeader className="pb-4">
                          <CardTitle className="text-xl">Upload Timetable (🚧)</CardTitle>
                          <CardDescription className="text-sm font-semibold mt-1">Upload a timetable CSV or Excel file to automatically create faculty allocations.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                            <div>
                              <label className="text-[11px] text-slate-600 dark:text-slate-400 mb-2 block uppercase tracking-[0.2em] font-black">Year</label>
                              <SelectInput value={ttYear} onChange={(e) => setTtYear(e.target.value)}>
                                <option value="">Select year</option>
                                <option value="1">1st Year</option>
                                <option value="2">2nd Year</option>
                                <option value="3">3rd Year</option>
                                <option value="4">4th Year</option>
                              </SelectInput>
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-600 dark:text-slate-400 mb-2 block uppercase tracking-[0.2em] font-black">Semester</label>
                              <SelectInput value={ttSem} onChange={(e) => setTtSem(e.target.value)}>
                                <option value="">Select sem</option>
                                <option value="1">Sem 1</option>
                                <option value="2">Sem 2</option>
                              </SelectInput>
                            </div>
                            <div>
                              <label className="text-[11px] text-slate-600 dark:text-slate-400 mb-2 block uppercase tracking-[0.2em] font-black">Section</label>
                              <SelectInput value={ttSection} onChange={(e) => setTtSection(e.target.value)}>
                                <option value="">Select section</option>
                                {['A', 'B', 'C', 'D', 'E', 'F'].map((sec) => <option key={sec} value={sec}>{sec}</option>)}
                              </SelectInput>
                            </div>
                          </div>
                          <div className="p-8 rounded-[2rem] bg-white/20 dark:bg-black/20 border-2 border-white/40 dark:border-white/10 border-dashed backdrop-blur-xl relative overflow-hidden group hover:border-indigo-400 transition-colors">
                            <label className="text-xs text-slate-800 dark:text-slate-200 mb-4 block uppercase tracking-[0.2em] font-black text-center relative z-10">Drop Timetable File Here</label>
                            <input type="file" accept=".csv,.xlsx,.xls" onChange={(e) => setTtFile(e.target.files?.[0] || null)} className="w-full text-sm text-slate-700 dark:text-slate-300 file:mr-4 file:py-3 file:px-6 file:rounded-[1rem] file:border-0 file:text-sm file:font-bold file:bg-indigo-600/80 file:text-white file:backdrop-blur-md hover:file:bg-indigo-500 cursor-pointer block mx-auto relative z-10" />
                          </div>
                          <Button className="w-full h-14 text-base font-black shadow-lg" disabled={!ttFile || !ttYear || !ttSem || !ttSection || isUploadingTt} onClick={handleUploadTimetable}>
                            {isUploadingTt ? 'Processing…' : 'Upload & Allocate Faculty'}
                          </Button>
                        </CardContent>
                      </Card>
                  </motion.div>

                  <AnimatePresence>
                      {selectedReportData && (
                        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                            <Card>
                            <CardHeader className="pb-4 border-b border-white/30 dark:border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div>
                                    <CardTitle className="text-xl">{selectedReportTitle}</CardTitle>
                                    <CardDescription className="text-sm font-semibold mt-2 flex items-center gap-3">
                                        <button onClick={() => setReportViewMode('table')} className={`transition-colors px-3 py-1 rounded-lg ${reportViewMode === 'table' ? 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold' : 'hover:bg-white/10'}`}>Table View</button>
                                        <button onClick={() => setReportViewMode('json')} className={`transition-colors px-3 py-1 rounded-lg ${reportViewMode === 'json' ? 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-400 font-bold' : 'hover:bg-white/10'}`}>Raw JSON</button>
                                    </CardDescription>
                                </div>
                                <Button variant="ghost" size="icon" onClick={() => setSelectedReportData(null)} className="h-8 w-8 !rounded-full shrink-0 hover:bg-rose-500/20 hover:text-rose-500">
                                    <X className="h-4 w-4" />
                                </Button>
                            </CardHeader>
                            <CardContent className="pt-6 overflow-hidden">
                                {reportViewMode === 'table' ? (
                                    validTableData ? (
                                        <div className="overflow-x-auto custom-scrollbar max-h-[500px] border border-white/20 dark:border-white/10 rounded-2xl bg-white/10 dark:bg-black/10">
                                            <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                                                <thead className="bg-white/40 dark:bg-black/40 text-slate-900 dark:text-slate-200 uppercase tracking-[0.1em] text-[11px] font-black sticky top-0 z-10 backdrop-blur-xl">
                                                    <tr>
                                                        {Object.keys(parsedReportData[0]).map((key, idx) => (
                                                            <th key={idx} className="px-6 py-4 whitespace-nowrap">
                                                                {key.replace(/_/g, ' ')}
                                                            </th>
                                                        ))}
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-white/40 dark:divide-white/5">
                                                    {parsedReportData.map((row, i) => (
                                                        <tr key={i} className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors duration-300">
                                                            {Object.keys(parsedReportData[0]).map((key, j) => {
                                                                const val = row[key];
                                                                return (
                                                                    <td key={j} className="px-6 py-4 align-middle whitespace-nowrap">
                                                                        {val === null || val === undefined ? '-' : typeof val === 'object' ? JSON.stringify(val) : String(val)}
                                                                    </td>
                                                                );
                                                            })}
                                                        </tr>
                                                    ))}
                                                </tbody>
                                            </table>
                                        </div>
                                    ) : (
                                        <div className="text-center py-12 text-slate-500 dark:text-slate-400 font-bold bg-white/10 dark:bg-black/10 rounded-[1.5rem] border border-dashed border-white/30">
                                            <FileText className="h-12 w-12 mx-auto opacity-30 mb-3" />
                                            Cannot parse data into a table format. Please use the Raw JSON view.
                                        </div>
                                    )
                                ) : (
                                    <div className="bg-[#0f172a] text-slate-300 p-6 rounded-[1.5rem] overflow-auto custom-scrollbar max-h-[500px] text-xs font-mono shadow-inner border border-white/10">
                                        <pre>{JSON.stringify(selectedReportData, null, 2)}</pre>
                                    </div>
                                )}
                            </CardContent>
                            </Card>
                        </motion.div>
                      )}
                  </AnimatePresence>
                </motion.div>
              )}

              {activeTab === 'analytics-daily' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show">
                {isDepartmentAnalyticsLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-12 w-12 animate-spin text-indigo-500 drop-shadow-md" />
                  </div>
                ) : !selectedDailyClass ? (
                  <div className="space-y-8">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                      <div>
                        <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">Classes Overview</h2>
                        <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mt-2">Select a class to view clustering and absentees for today.</p>
                      </div>
                      <div className="px-6 py-3 rounded-2xl border border-white/40 dark:border-white/10 text-sm font-black text-slate-800 dark:text-slate-200 bg-white/30 dark:bg-black/30 backdrop-blur-xl shadow-lg">
                        Today • {new Date().toLocaleDateString()}
                      </div>
                    </div>

                    {dailyClassesOverview.length > 0 ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
                        {dailyClassesOverview.map((cls, idx) => (
                          <motion.button
                            variants={staggerItem}
                            whileHover={{ y: -5, scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            key={idx}
                            onClick={() => setSelectedDailyClass({ year: cls.year, section: cls.section })}
                            className="text-left p-6 rounded-[2rem] bg-white/20 dark:bg-[#0f172a]/40 border border-white/40 dark:border-white/10 backdrop-blur-[40px] backdrop-saturate-[150%] shadow-[0_8px_32px_rgba(31,38,135,0.1)] dark:shadow-[0_8px_32px_rgba(0,0,0,0.5)] group relative overflow-hidden"
                          >
                            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent dark:from-white/5 pointer-events-none" />
                            <div className="flex justify-between items-center mb-4 relative z-10">
                              <p className="text-xl font-black text-slate-900 dark:text-white">Year {cls.year} <span className="text-indigo-400 dark:text-indigo-500 mx-1">•</span> Sec {cls.section}</p>
                              <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-3 py-1.5 rounded-full border shadow-sm ${cls.avgAttendance < 70 ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/30' : cls.avgAttendance < 80 ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30' : 'bg-teal-500/20 text-teal-700 dark:text-teal-300 border-teal-500/30'}`}>
                                {cls.avgAttendance < 70 ? 'Critical' : cls.avgAttendance < 80 ? 'Watch' : 'Stable'}
                              </span>
                            </div>
                            <div className="mt-6 relative z-10">
                              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400">Avg Attendance</p>
                              <p className={`text-5xl font-black mt-2 drop-shadow-md ${cls.avgAttendance >= 80 ? 'text-teal-600 dark:text-teal-400' : cls.avgAttendance >= 70 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                {cls.avgAttendance.toFixed(1)}%
                              </p>
                            </div>
                            <div className="mt-8 pt-5 border-t border-white/30 dark:border-white/10 flex justify-between items-center text-xs font-bold relative z-10">
                              <span className="text-slate-700 dark:text-slate-300">{cls.strength} Students</span>
                              <span className="text-indigo-600 dark:text-indigo-400 group-hover:translate-x-1 transition-transform">View Details →</span>
                            </div>
                          </motion.button>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-16 px-6 rounded-[2rem] border-2 border-dashed border-white/40 dark:border-white/10 bg-white/10 dark:bg-black/10 backdrop-blur-xl text-slate-600 dark:text-slate-400 font-semibold">
                        <List className="h-12 w-12 mx-auto opacity-40 mb-4" />
                        No attendance records tracked for today yet.
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-8">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 w-full">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-5">
                        <Button variant="outline" size="icon" onClick={() => setSelectedDailyClass(null)} className="!rounded-2xl shrink-0 self-start sm:self-auto">
                          <ChevronLeft className="h-5 w-5" />
                        </Button>
                        <div>
                          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Year {selectedDailyClass.year} • Section {selectedDailyClass.section}</h2>
                          <p className="text-sm font-semibold text-slate-600 dark:text-slate-400 mt-1">Detailed clustering and analysis for today.</p>
                        </div>
                      </div>
                      <Button variant="secondary" onClick={() => setIsTimetableModalOpen(true)} className="gap-2 font-black shadow-lg self-start sm:self-auto shrink-0 h-14">
                        <Clock className="h-5 w-5 text-indigo-500" /> View Timetable
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {[
                          { title: 'Total Students', value: classStats.totalStudents, subtitle: 'Currently enrolled', color: 'text-slate-900 dark:text-white' },
                          { title: 'Avg Attendance', value: `${Number(classStats.avgAttendance || 0).toFixed(1)}%`, subtitle: 'Overall class performance', color: 'text-teal-600 dark:text-teal-400' },
                          { title: 'At-Risk Students', value: classStats.atRiskCount, subtitle: 'Below 75% overall', color: 'text-rose-600 dark:text-rose-400' }
                      ].map((stat, i) => (
                          <motion.div key={i} variants={staggerItem} className="p-6 rounded-[2rem] bg-white/20 dark:bg-black/20 border border-white/40 dark:border-white/10 backdrop-blur-[40px] backdrop-saturate-[150%] shadow-lg relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
                            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400 relative z-10">{stat.title}</p>
                            <p className={`mt-3 text-5xl font-black drop-shadow-md relative z-10 ${stat.color}`}>{stat.value}</p>
                            <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-3 relative z-10">{stat.subtitle}</p>
                          </motion.div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                      {/* Overall Pie Chart */}
                      <motion.div variants={staggerItem} className="flex flex-col h-full">
                          <Card className="flex flex-col h-full">
                            <CardHeader className="pb-4 border-b border-white/30 dark:border-white/10">
                              <CardTitle className="text-xl">Attendance Split</CardTitle>
                            </CardHeader>
                            <CardContent className="flex-1 flex flex-col items-center justify-center p-6 relative min-h-[300px]">
                              <ResponsiveContainer width="99%" height="100%" minHeight={250}>
                                <PieChart>
                                  <Pie data={overallAttendancePieData} dataKey="value" nameKey="name" innerRadius={60} outerRadius={90} paddingAngle={5} stroke="none" strokeWidth={0}>
                                    {overallAttendancePieData.map((entry, index) => (
                                      <Cell key={`overall-slice-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} style={{ filter: 'drop-shadow(0px 4px 10px rgba(0,0,0,0.1))' }}/>
                                    ))}
                                  </Pie>
                                  <Tooltip contentStyle={{ borderRadius: '24px', border: '1px solid rgba(255,255,255,0.2)', backgroundColor: isDarkMode ? 'rgba(0,0,0,0.6)' : 'rgba(255,255,255,0.6)', backdropFilter: 'blur(20px)', fontSize: '14px', fontWeight: '900', color: isDarkMode ? '#fff' : '#000', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }} formatter={(value, name) => [`${value}%`, name]} />
                                  <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: 13, fontWeight: 700, paddingTop: '15px' }} />
                                </PieChart>
                              </ResponsiveContainer>
                              <p className="mt-4 text-xs font-bold text-slate-600 dark:text-slate-300 text-center w-full bg-white/30 dark:bg-black/30 py-2 rounded-xl backdrop-blur-md">
                                Overall bunk percentage: <span className="text-rose-500">{overallBunkPercent.toFixed(1)}%</span>
                              </p>
                            </CardContent>
                          </Card>
                      </motion.div>

                      {/* Period Distribution */}
                      <motion.div variants={staggerItem} className="flex flex-col h-full lg:col-span-1">
                          <Card className="flex flex-col h-full">
                            <CardHeader className="pb-5 border-b border-white/30 dark:border-white/10">
                              <div className="flex justify-between items-center">
                                <CardTitle className="text-xl">Period Distribution</CardTitle>
                                <span className="text-[9px] bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 px-3 py-1.5 rounded-full font-black tracking-widest border border-indigo-500/30">TAP FOR ABSENTEES</span>
                              </div>
                            </CardHeader>
                            <CardContent className="pt-6 flex-1 space-y-4 overflow-y-auto max-h-[350px] custom-scrollbar">
                              {periodStats.length > 0 ? periodStats.map((p) => {
                                const periodTitle = p.subject || p.course_name || p.course || (p.periodNumber != null ? `Period ${p.periodNumber}` : p.label);
                                const periodSubtitle = (p.subject || p.course_name || p.course) ? (p.periodNumber != null ? `Period ${p.periodNumber}` : p.label) : '';

                                return (
                                  <motion.button
                                    whileHover={{ scale: 1.02, x: 5 }}
                                    key={`${p.time}-${p.label}`}
                                    onClick={() => handleViewPeriodAbsentees(p)}
                                    className="w-full text-left p-5 rounded-[1.5rem] bg-white/30 dark:bg-black/30 border border-white/40 dark:border-white/10 backdrop-blur-xl shadow-md group relative overflow-hidden"
                                  >
                                    <div className="absolute inset-0 bg-gradient-to-r from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
                                    <div className="flex justify-between items-center mb-3 relative z-10">
                                      <div className="flex flex-col text-left mr-3">
                                        <span className="text-base font-black text-slate-900 dark:text-slate-100 line-clamp-1" title={periodTitle}>
                                          {periodTitle}
                                        </span>
                                        <span className="text-xs font-bold text-slate-600 dark:text-slate-400 mt-1">
                                          {periodSubtitle}{periodSubtitle ? ' • ' : ''}{p.time}
                                        </span>
                                      </div>
                                      <span className="text-indigo-600 dark:text-indigo-400 font-black text-lg shrink-0">{Number(p.percent || 0).toFixed(1)}%</span>
                                    </div>
                                    <div className="h-3 rounded-full bg-slate-900/10 dark:bg-slate-100/10 overflow-hidden shadow-inner border border-white/20 dark:border-white/5 relative z-10">
                                      <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${Math.min(Math.max(Number(p.percent || 0), 0), 100)}%` }}
                                        transition={{ duration: 1, ease: "easeOut" }}
                                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-purple-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]" 
                                      />
                                    </div>
                                  </motion.button>
                                );
                              }) : (
                                <div className="text-sm font-bold text-slate-500 dark:text-slate-400 text-center py-10">No periods tracked yet.</div>
                              )}
                            </CardContent>
                          </Card>
                      </motion.div>

                      {/* Daily High Risk Students Data (Split into Bunkers vs Absentees) */}
                      <motion.div variants={staggerItem} className="flex flex-col h-full lg:col-span-1">
                          <Card className="flex flex-col h-full">
                            <CardHeader className="pb-4 border-b border-white/30 dark:border-white/10">
                              <div className="flex justify-between items-center">
                                <CardTitle className="text-xl">Today's Defaulters</CardTitle>
                              </div>
                              <div className="flex mt-3 bg-white/20 dark:bg-black/20 p-1.5 rounded-xl border border-white/30 dark:border-white/10 shadow-inner">
                                <button 
                                  onClick={() => setDailyDefaulterTab('bunkers')}
                                  className={`flex-1 text-xs font-bold py-2 rounded-lg transition-all duration-300 ${dailyDefaulterTab === 'bunkers' ? 'bg-white/80 dark:bg-slate-800 shadow-sm text-rose-600 dark:text-rose-400' : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                                >
                                  Bunkers ({bunkersList.length})
                                </button>
                                <button 
                                  onClick={() => setDailyDefaulterTab('absentees')}
                                  className={`flex-1 text-xs font-bold py-2 rounded-lg transition-all duration-300 ${dailyDefaulterTab === 'absentees' ? 'bg-white/80 dark:bg-slate-800 shadow-sm text-amber-600 dark:text-amber-400' : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'}`}
                                >
                                  Absentees ({dailyAbsenteesList.length})
                                </button>
                              </div>
                            </CardHeader>
                            <CardContent className="pt-6 flex-1 overflow-y-auto max-h-[350px] custom-scrollbar">
                              <AnimatePresence mode="wait">
                                <motion.div
                                  key={dailyDefaulterTab}
                                  initial={{ opacity: 0, x: 10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  exit={{ opacity: 0, x: -10 }}
                                  transition={{ duration: 0.2 }}
                                >
                                  {dailyDefaulterTab === 'bunkers' ? (
                                    bunkersList && bunkersList.length > 0 ? (
                                      <ul className="space-y-4">
                                        {bunkersList.map((stu, idx) => (
                                          <motion.li 
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: idx * 0.05 }}
                                            key={`bunker-${stu.id}-${idx}`} 
                                            className="p-5 rounded-[1.5rem] bg-white/30 dark:bg-black/30 border border-white/40 dark:border-white/10 backdrop-blur-xl shadow-md relative overflow-hidden"
                                          >
                                            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]" />
                                            <div className="pl-3">
                                              <p className="text-base font-black text-slate-900 dark:text-slate-100 pr-2">
                                                {stu.name} {stu.section && <span className="text-[10px] text-slate-700 dark:text-slate-300 font-bold ml-2 bg-white/50 dark:bg-white/10 px-2 py-1 rounded-md border border-white/20">Sec {stu.section}</span>}
                                              </p>
                                              <div className="flex items-center gap-2 mt-3">
                                                <span className="text-[11px] font-black text-slate-700 dark:text-slate-200 bg-white/50 dark:bg-white/10 px-2.5 py-1 rounded-lg border border-white/40 dark:border-white/10 font-mono shrink-0 shadow-inner">
                                                  {stu.id}
                                                </span>
                                              </div>
                                            </div>
                                          </motion.li>
                                        ))}
                                      </ul>
                                    ) : (
                                      <div className="text-sm font-bold text-slate-500 dark:text-slate-400 text-center py-10 bg-white/10 dark:bg-black/10 rounded-[1.5rem] border border-dashed border-white/30 mt-4">
                                        No active bunkers tracked today.
                                      </div>
                                    )
                                  ) : (
                                    dailyAbsenteesList && dailyAbsenteesList.length > 0 ? (
                                      <ul className="space-y-4">
                                        {dailyAbsenteesList.map((stu, idx) => (
                                          <motion.li 
                                            initial={{ opacity: 0, y: 10 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            transition={{ delay: idx * 0.05 }}
                                            key={`absentee-${stu.id}-${idx}`} 
                                            className="p-5 rounded-[1.5rem] bg-white/30 dark:bg-black/30 border border-white/40 dark:border-white/10 backdrop-blur-xl shadow-md relative overflow-hidden"
                                          >
                                            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]" />
                                            <div className="pl-3">
                                              <p className="text-base font-black text-slate-900 dark:text-slate-100 pr-2">
                                                {stu.name} {stu.section && <span className="text-[10px] text-slate-700 dark:text-slate-300 font-bold ml-2 bg-white/50 dark:bg-white/10 px-2 py-1 rounded-md border border-white/20">Sec {stu.section}</span>}
                                              </p>
                                              <div className="flex items-center gap-2 mt-3">
                                                <span className="text-[11px] font-black text-slate-700 dark:text-slate-200 bg-white/50 dark:bg-white/10 px-2.5 py-1 rounded-lg border border-white/40 dark:border-white/10 font-mono shrink-0 shadow-inner">
                                                  {stu.id}
                                                </span>
                                              </div>
                                            </div>
                                          </motion.li>
                                        ))}
                                      </ul>
                                    ) : (
                                      <div className="text-sm font-bold text-slate-500 dark:text-slate-400 text-center py-10 bg-white/10 dark:bg-black/10 rounded-[1.5rem] border border-dashed border-white/30 mt-4">
                                        No full-day absentees tracked today.
                                      </div>
                                    )
                                  )}
                                </motion.div>
                              </AnimatePresence>
                            </CardContent>
                          </Card>
                      </motion.div>
                    </div>
                  </div>
                )}
                </motion.div>
              )}

              {/* MONTHLY ANALYTICS TAB */}
              {activeTab === 'analytics-monthly' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show">
                {isDepartmentAnalyticsLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <Loader2 className="h-12 w-12 animate-spin text-indigo-500 drop-shadow-md" />
                  </div>
                ) : (
                  <div className="space-y-8">
                    <motion.div variants={staggerItem}>
                        <Card>
                          <CardHeader className="pb-6 border-b border-white/30 dark:border-white/10">
                            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-6">
                              <div>
                                <CardTitle className="text-3xl font-black">Monthly Analytics</CardTitle>
                                <CardDescription className="text-sm font-semibold mt-2">Deep dive into month-wise attendance and behavioral patterns.</CardDescription>
                              </div>
                              <div className="flex flex-wrap items-center gap-4">
                                <input
                                  type="month"
                                  className="border border-white/40 dark:border-white/10 rounded-2xl px-5 py-3 text-sm font-black bg-white/30 dark:bg-black/30 backdrop-blur-xl text-slate-900 dark:text-slate-100 shadow-md outline-none transition-all focus:ring-2 focus:ring-indigo-500"
                                  value={analyticsMonth}
                                  onChange={(e) => setAnalyticsMonth(e.target.value)}
                                />
                                
                                <div className="flex p-1.5 bg-white/30 dark:bg-black/30 backdrop-blur-xl rounded-[1.5rem] border border-white/40 dark:border-white/10 shadow-inner">
                                  {['1', '2', '3', '4'].map((y) => (
                                    <button
                                      key={y}
                                      onClick={() => setSelectedYear(y)}
                                      className={`px-5 py-2.5 text-sm font-black rounded-xl transition-all duration-300 ${
                                        selectedYear === y 
                                          ? 'bg-white/80 dark:bg-white/20 text-indigo-700 dark:text-indigo-300 shadow-md backdrop-blur-md' 
                                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/20'
                                      }`}
                                    >
                                      Yr {y}
                                    </button>
                                  ))}
                                </div>

                                <div className="flex p-1.5 bg-white/30 dark:bg-black/30 backdrop-blur-xl rounded-[1.5rem] border border-white/40 dark:border-white/10 shadow-inner overflow-x-auto max-w-full hide-scrollbar">
                                  <button
                                    onClick={() => setSelectedAnalyticsSection(null)}
                                    className={`px-5 py-2.5 text-sm font-black rounded-xl transition-all duration-300 whitespace-nowrap ${
                                      !selectedAnalyticsSection 
                                        ? 'bg-white/80 dark:bg-white/20 text-teal-700 dark:text-teal-300 shadow-md backdrop-blur-md' 
                                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/20'
                                    }`}
                                  >
                                    All Sec
                                  </button>
                                  {['A', 'B', 'C', 'D', 'E', 'F'].map((sec) => (
                                    <button
                                      key={sec}
                                      onClick={() => setSelectedAnalyticsSection(sec)}
                                      className={`px-5 py-2.5 text-sm font-black rounded-xl transition-all duration-300 whitespace-nowrap ${
                                        selectedAnalyticsSection === sec 
                                          ? 'bg-white/80 dark:bg-white/20 text-teal-700 dark:text-teal-300 shadow-md backdrop-blur-md' 
                                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-white/20'
                                      }`}
                                    >
                                      {sec}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </CardHeader>
                          <CardContent className="pt-8">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                              {[
                                  { title: 'Total Students', value: classStats.totalStudents, subtitle: `Enrolled in Year ${selectedYear} ${selectedAnalyticsSection ? `(Sec ${selectedAnalyticsSection})` : ''}`, color: 'text-slate-900 dark:text-white' },
                                  { title: 'Avg Attendance', value: `${Number(classStats.avgAttendance || 0).toFixed(1)}%`, subtitle: 'Overall class performance', color: 'text-teal-600 dark:text-teal-400' },
                                  { title: 'At-Risk Students', value: classStats.atRiskCount, subtitle: 'Students < 60% or high bunks', color: 'text-rose-600 dark:text-rose-400' }
                              ].map((stat, i) => (
                                <motion.div whileHover={{ y: -5 }} key={i} className="p-6 rounded-[2rem] bg-white/20 dark:bg-black/20 border border-white/40 dark:border-white/10 backdrop-blur-[40px] shadow-lg relative overflow-hidden">
                                  <div className="absolute inset-0 bg-gradient-to-br from-white/10 to-transparent pointer-events-none" />
                                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400 relative z-10">{stat.title}</p>
                                  <p className={`mt-3 text-5xl font-black drop-shadow-md relative z-10 ${stat.color}`}>{stat.value}</p>
                                  <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-3 relative z-10">{stat.subtitle}</p>
                                </motion.div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                    </motion.div>

                    {/* Behavioral Scatter Plot */}
                    <motion.div variants={staggerItem}>
                        <Card className="col-span-full">
                            <CardHeader className="pb-4 border-b border-white/30 dark:border-white/10">
                                <CardTitle className="text-2xl font-black">Behavioral Profiling (AI/ML)</CardTitle>
                                <CardDescription className="text-sm font-semibold mt-2">Algorithmically grouping high-risk students using AI clustering models.</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-8">
                                <div className="h-[450px] w-full relative p-6 rounded-[2rem] bg-white/20 dark:bg-black/20 border border-white/40 dark:border-white/10 backdrop-blur-xl shadow-inner">
                                    {behavioralClusters && behavioralClusters.length > 0 ? (
                                        <ResponsiveContainer width="100%" height="100%" minHeight={400}>
                                            <ScatterChart margin={{ top: 20, right: 30, bottom: 20, left: 10 }}>
                                                <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'} />
                                                <XAxis type="number" dataKey="x" name="Days Absent" stroke={isDarkMode ? '#cbd5e1' : '#475569'} tick={{ fontSize: 13, fontWeight: 700 }} tickLine={false} axisLine={false} label={{ value: 'Full Days Absent', position: 'insideBottomRight', offset: -15, fill: isDarkMode ? '#cbd5e1' : '#475569', fontSize: 13, fontWeight: 900 }}/>
                                                <YAxis type="number" dataKey="y" name="Periods Bunked" stroke={isDarkMode ? '#cbd5e1' : '#475569'} tick={{ fontSize: 13, fontWeight: 700 }} tickLine={false} axisLine={false} label={{ value: 'Individual Periods Bunked', angle: -90, position: 'insideLeft', offset: -5, fill: isDarkMode ? '#cbd5e1' : '#475569', fontSize: 13, fontWeight: 900 }}/>
                                                <Tooltip cursor={{strokeDasharray: '3 3', stroke: 'rgba(99,102,241,0.5)', strokeWidth: 2}} content={<ScatterTooltip />} />
                                                <Legend wrapperStyle={{ fontSize: 14, fontWeight: 800, paddingTop: '20px' }} iconType="circle" />
                                                {behavioralClusters.map((cluster, idx) => (
                                                    <Scatter key={idx} name={cluster.label} data={cluster.data} fill={cluster.fill} style={{ filter: `drop-shadow(0px 0px 8px ${cluster.fill}80)` }}>
                                                        {cluster.data.map((entry, index) => (
                                                          <Cell key={`cell-${index}`} fill={cluster.fill} />
                                                        ))}
                                                    </Scatter>
                                                ))}
                                            </ScatterChart>
                                        </ResponsiveContainer>
                                    ) : (
                                        <div className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-500 dark:text-slate-400 bg-white/10 dark:bg-black/10 m-6 rounded-[1.5rem] border border-dashed border-white/30">
                                            Not enough behavioral data to generate clustering model for this selection.
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>

                    {/* Monthly peak hour summary */}
                    {bestPeriod && worstPeriod && (
                      <motion.div variants={staggerItem}>
                          <Card>
                            <CardHeader className="pb-5 border-b border-white/30 dark:border-white/10">
                              <CardTitle className="text-2xl font-black">Peak Hours</CardTitle>
                              <CardDescription className="text-sm font-semibold mt-1">Best and worst performing periods across the selected month.</CardDescription>
                            </CardHeader>
                            <CardContent className="pt-8">
                              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div className="p-6 rounded-[2rem] bg-white/20 dark:bg-black/20 border border-white/40 dark:border-white/10 backdrop-blur-xl shadow-lg relative overflow-hidden">
                                  <div className="absolute top-0 right-0 w-32 h-32 bg-teal-500/20 rounded-full blur-[40px] -mr-10 -mt-10 pointer-events-none" />
                                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400 relative z-10">Peak Attendance</p>
                                  <p className="mt-3 text-2xl font-black text-slate-900 dark:text-white relative z-10">{bestPeriod.label}</p>
                                  <p className="text-base font-black text-teal-600 dark:text-teal-400 mt-2 relative z-10">{bestPeriod.percent.toFixed(1)}% present</p>
                                </div>
                                <div className="p-6 rounded-[2rem] bg-white/20 dark:bg-black/20 border border-white/40 dark:border-white/10 backdrop-blur-xl shadow-lg relative overflow-hidden">
                                  <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/20 rounded-full blur-[40px] -mr-10 -mt-10 pointer-events-none" />
                                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400 relative z-10">Peak Bunking</p>
                                  <p className="mt-3 text-2xl font-black text-slate-900 dark:text-white relative z-10">{worstPeriod.label}</p>
                                  <p className="text-base font-black text-rose-600 dark:text-rose-400 mt-2 relative z-10">{worstPeriod.absentPercent.toFixed(1)}% absent</p>
                                </div>
                                {monthlyAvgPresent !== null && (
                                  <div className="p-6 rounded-[2rem] bg-white/20 dark:bg-black/20 border border-white/40 dark:border-white/10 backdrop-blur-xl shadow-lg">
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400">Average Period</p>
                                    <p className="mt-3 text-4xl font-black text-slate-900 dark:text-white drop-shadow-sm">{monthlyAvgPresent.toFixed(1)}%</p>
                                    <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-2">Across all recorded periods</p>
                                  </div>
                                )}
                              </div>
                            </CardContent>
                          </Card>
                      </motion.div>
                    )}

                    {/* Two columns for Periods and High Risk List */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                      <motion.div variants={staggerItem} className="h-full">
                          <Card className="h-full flex flex-col">
                            <CardHeader className="pb-5 border-b border-white/30 dark:border-white/10">
                              <CardTitle className="text-xl font-black">Student Behavioral Profiles</CardTitle>
                              <CardDescription className="text-sm font-semibold mt-1">
                                Actionable behavioral profiling generated by AI models across the entire class.
                              </CardDescription>
                            </CardHeader>
                            <CardContent className="pt-6 max-h-[500px] overflow-y-auto custom-scrollbar">
                              {bunkersList.length > 0 ? (
                                <ul className="space-y-4">
                                  {bunkersList.map((stu, idx) => {
                                    const { maxAbsentStreak, bunkCount } = calculateStreaks(stu.daily_pattern);
                                    const finalLabel = stu.rfLabel || stu.kmeansLabel || stu.riskType || 'Regular Performer';
                                    
                                    let labelColor = 'text-teal-700 bg-teal-500/20 border-teal-500/30 dark:text-teal-300';
                                    let lineGradient = 'from-teal-400 to-teal-600';
                                    let shadowColor = 'rgba(20,184,166,0.5)';
                                    
                                    if (finalLabel === 'Bunker') {
                                        labelColor = 'text-cyan-700 bg-cyan-500/20 border-cyan-500/30 dark:text-cyan-300';
                                        lineGradient = 'from-cyan-400 to-cyan-600';
                                        shadowColor = 'rgba(6,182,212,0.5)';
                                    } else if (finalLabel === 'Regular Absentee') {
                                        labelColor = 'text-amber-700 bg-amber-500/20 border-amber-500/30 dark:text-amber-300';
                                        lineGradient = 'from-amber-400 to-amber-600';
                                        shadowColor = 'rgba(245,158,11,0.5)';
                                    } else if (finalLabel === 'Irregular Student') {
                                        labelColor = 'text-rose-700 bg-rose-500/20 border-rose-500/30 dark:text-rose-300';
                                        lineGradient = 'from-rose-400 to-rose-600';
                                        shadowColor = 'rgba(225,29,72,0.5)';
                                    }

                                    return (
                                      <motion.li 
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        transition={{ delay: idx * 0.05 }}
                                        key={`${stu.id}-${idx}`} 
                                        className="p-5 rounded-[1.5rem] bg-white/30 dark:bg-black/30 border border-white/40 dark:border-white/10 backdrop-blur-xl shadow-md flex flex-col xl:flex-row xl:items-center justify-between gap-4 relative overflow-hidden"
                                      >
                                        <div className={`absolute left-0 top-0 bottom-0 w-1.5 bg-gradient-to-b ${lineGradient}`} style={{ boxShadow: `0 0 10px ${shadowColor}` }} />
                                        
                                        <div className="pl-3 flex-1 min-w-0">
                                          <p className="font-black text-slate-900 dark:text-slate-100 text-lg">
                                            {stu.name} {stu.section && <span className="text-[10px] text-slate-700 dark:text-slate-300 font-bold ml-2 bg-white/50 dark:bg-white/10 px-2.5 py-1 rounded-md border border-white/20 shadow-inner">Sec {stu.section}</span>}
                                          </p>
                                          
                                          {/* Stats tracking row showing the newly extracted Streaks */}
                                          <div className="flex flex-wrap items-center gap-3 mt-3">
                                            <span className="text-[11px] font-black text-slate-700 dark:text-slate-300 bg-white/50 dark:bg-white/10 px-2.5 py-1 rounded-lg border border-white/40 dark:border-white/10 font-mono shadow-inner">
                                              {stu.id}
                                            </span>
                                            
                                            {maxAbsentStreak > 0 && (
                                                <span className="text-[10px] font-bold text-amber-700 dark:text-amber-300 bg-amber-500/10 px-2 py-1 rounded-md border border-amber-500/20 flex items-center gap-1.5">
                                                    🔥 Longest Streak: {maxAbsentStreak} Days
                                                </span>
                                            )}

                                            {bunkCount > 0 && (
                                                <span className="text-[10px] font-bold text-cyan-700 dark:text-cyan-300 bg-cyan-500/10 px-2 py-1 rounded-md border border-cyan-500/20 flex items-center gap-1.5">
                                                    🏃‍♂️ Total Bunks: {stu.classes_missed || bunkCount}
                                                </span>
                                            )}
                                          </div>
                                        </div>

                                        <div className="flex flex-col items-end gap-2 pl-3 xl:pl-0 shrink-0">
                                            <span className={`text-[10px] font-black px-3 py-1.5 rounded-lg border shadow-sm whitespace-nowrap ${labelColor}`}>
                                              🧠 Profile: {finalLabel}
                                            </span>
                                            {stu.confidence > 0 && (
                                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                                    Confidence: {stu.confidence}%
                                                </span>
                                            )}
                                        </div>
                                      </motion.li>
                                    );
                                  })}
                                </ul>
                              ) : (
                                <div className="text-sm font-bold text-slate-500 dark:text-slate-400 text-center py-12 bg-white/10 dark:bg-black/10 rounded-[1.5rem] border border-dashed border-white/30">
                                  No high-risk students found. Excellent!
                                </div>
                              )}
                            </CardContent>
                          </Card>
                      </motion.div>
                    </div>
                  </div>
                )}
                </motion.div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* --- GLOBAL APP MODALS --- */}
        
        {/* Generic Alert/Message Modal */}
        <AnimatePresence>
        {appMessage && (
          <motion.div variants={overlayVariants} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setAppMessage(null)}></div>
            <motion.div variants={modalVariants} className="w-full max-w-sm relative z-10">
                <Card className="shadow-2xl !bg-white/90 dark:!bg-[#0f172a]/90 !backdrop-blur-[60px] border border-white/20 overflow-hidden">
                    <div className={`h-1.5 w-full ${appMessage.type === 'error' ? 'bg-rose-500' : appMessage.type === 'success' ? 'bg-teal-500' : 'bg-indigo-500'}`} />
                    <CardHeader className="pb-2 border-b border-white/10 flex flex-row items-center gap-3">
                        {appMessage.type === 'error' ? <AlertCircle className="h-6 w-6 text-rose-500" /> : 
                         appMessage.type === 'success' ? <CheckCircle2 className="h-6 w-6 text-teal-500" /> : 
                         <Info className="h-6 w-6 text-indigo-500" />}
                        <CardTitle className={`text-xl font-black ${appMessage.type === 'error' ? 'text-rose-500' : appMessage.type === 'success' ? 'text-teal-500' : 'text-indigo-500'}`}>
                            {appMessage.title}
                        </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300 leading-relaxed">{appMessage.message}</p>
                        <div className="mt-8 flex justify-end">
                            <Button onClick={() => setAppMessage(null)} className="w-full">OK</Button>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* Secure Logout Confirmation Modal */}
        <AnimatePresence>
        {logoutConfirm && (
          <motion.div variants={overlayVariants} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setLogoutConfirm(false)}></div>
            <motion.div variants={modalVariants} className="w-full max-w-sm relative z-10">
                <Card className="shadow-2xl !bg-white/90 dark:!bg-[#0f172a]/90 !backdrop-blur-[60px] border border-white/20 overflow-hidden">
                    <div className="h-1.5 w-full bg-rose-500" />
                    <CardHeader className="pb-4 border-b border-white/10 flex flex-row items-center gap-3">
                        <LogOut className="h-6 w-6 text-rose-500" />
                        <CardTitle className="text-xl font-black text-rose-500">Confirm Logout</CardTitle>
                    </CardHeader>
                    <CardContent className="pt-6">
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-300">Are you sure you want to securely end your session?</p>
                        <div className="mt-8 flex justify-end gap-3">
                            <Button variant="ghost" className="flex-1" onClick={() => setLogoutConfirm(false)}>Cancel</Button>
                            <Button variant="destructive" className="flex-1" onClick={confirmLogout}>Logout</Button>
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* TIMETABLE MODAL */}
        <AnimatePresence>
        {isTimetableModalOpen && selectedDailyClass && (
          <motion.div 
            variants={overlayVariants} initial="hidden" animate="visible" exit="exit"
            className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-6"
          >
            <div className="absolute inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-md" onClick={() => setIsTimetableModalOpen(false)}></div>
            <motion.div variants={modalVariants} className="w-full max-w-2xl relative z-10">
                <Card className="shadow-[0_20px_80px_rgba(0,0,0,0.4)] !bg-white/80 dark:!bg-[#0f172a]/80 !backdrop-blur-[60px] border border-white/60 dark:border-white/10 max-h-[85vh] flex flex-col rounded-[2.5rem]">
                <CardHeader className="flex flex-row items-center justify-between border-b border-white/40 dark:border-white/10 px-8 py-6">
                    <div>
                    <CardTitle className="text-2xl font-black text-slate-900 dark:text-white drop-shadow-sm flex items-center gap-3">
                        <Clock className="h-6 w-6 text-indigo-500" /> Today's Timetable
                    </CardTitle>
                    <CardDescription className="text-sm font-bold mt-2">
                        Year {selectedDailyClass.year} • Section {selectedDailyClass.section}
                    </CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" className="!rounded-full bg-white/50 dark:bg-white/10 border border-white/50 dark:border-white/20 h-12 w-12 shrink-0 hover:bg-rose-500/20 hover:text-rose-600 dark:hover:text-rose-400" onClick={() => setIsTimetableModalOpen(false)}>
                    <X className="h-6 w-6" />
                    </Button>
                </CardHeader>
                <CardContent className="p-8 overflow-y-auto flex-1 custom-scrollbar">
                    {periodStats.length > 0 ? (
                    <div className="space-y-5">
                        {periodStats.map((p, idx) => {
                        const periodTitle = p.subject || p.course_name || p.course || `Subject Missing in Data`;
                        return (
                            <motion.div initial={{opacity:0, y:20}} animate={{opacity:1, y:0}} transition={{delay: idx * 0.05}} key={idx} className="flex gap-5 items-center p-5 rounded-[2rem] bg-white/40 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-lg backdrop-blur-xl relative overflow-hidden group hover:border-indigo-400/50 transition-colors">
                            <div className="w-20 h-20 shrink-0 rounded-[1.5rem] bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex flex-col items-center justify-center text-indigo-700 dark:text-indigo-300 font-black border border-indigo-500/30 shadow-inner">
                                <span className="text-[10px] uppercase tracking-[0.2em] opacity-80">Per</span>
                                <span className="text-2xl leading-none mt-1">{p.periodNumber ?? (idx + 1)}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <h4 className="text-lg font-black text-slate-900 dark:text-slate-100 truncate" title={periodTitle}>
                                {periodTitle}
                                </h4>
                                <p className="text-sm font-bold text-slate-600 dark:text-slate-400 mt-1 flex items-center gap-2">
                                <Clock className="h-4 w-4 text-indigo-500/70" /> {p.time || 'Time not specified'}
                                </p>
                                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/60 dark:bg-white/10 border border-white/40 dark:border-white/10 text-xs font-black text-slate-700 dark:text-slate-200 shadow-inner">
                                <Users className="h-4 w-4 text-teal-500" />
                                Class Attendance: {Number(p.percent || 0).toFixed(1)}%
                                </div>
                            </div>
                            </motion.div>
                        )
                        })}
                    </div>
                    ) : (
                    <div className="text-center py-16 text-slate-500 dark:text-slate-400 flex flex-col items-center bg-white/10 dark:bg-black/10 rounded-[2rem] border border-dashed border-white/30">
                        <Calendar className="h-16 w-16 opacity-30 mb-4" />
                        <p className="font-black text-slate-700 dark:text-slate-300 text-lg">No Timetable Available</p>
                        <p className="mt-2 text-sm font-semibold">No period data has been tracked for today yet.</p>
                    </div>
                    )}
                </CardContent>
                </Card>
            </motion.div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* PERIOD ABSENTEES OVERLAY */}
        <AnimatePresence>
        {isPeriodModalOpen && selectedPeriodDetail && (
          <motion.div variants={overlayVariants} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-6">
            <div className="absolute inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-md" onClick={() => setIsPeriodModalOpen(false)}></div>
            <motion.div variants={modalVariants} className="w-full max-w-xl relative z-10">
                <Card className="shadow-[0_20px_80px_rgba(0,0,0,0.4)] !bg-white/80 dark:!bg-[#0f172a]/80 !backdrop-blur-[60px] border border-white/60 dark:border-white/10 max-h-[85vh] flex flex-col rounded-[2.5rem]">
                <CardHeader className="flex flex-row items-center justify-between border-b border-white/40 dark:border-white/10 px-8 py-6">
                    <div>
                    <CardTitle className="text-2xl font-black text-slate-900 dark:text-white drop-shadow-sm">
                        Absentees: {selectedPeriodDetail.time}
                    </CardTitle>
                    <CardDescription className="text-sm font-bold mt-2">
                        Section {activeTab === 'analytics-daily' && selectedDailyClass ? selectedDailyClass.section : selectedAnalyticsSection || '-'} • Year {activeTab === 'analytics-daily' && selectedDailyClass ? selectedDailyClass.year : selectedYear}
                    </CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" className="!rounded-full bg-white/50 dark:bg-white/10 border border-white/50 dark:border-white/20 h-12 w-12 shrink-0 hover:bg-rose-500/20 hover:text-rose-600 dark:hover:text-rose-400" onClick={() => { setIsPeriodModalOpen(false); setTimeout(()=>setSelectedPeriodDetail(null), 200); }}>
                    <X className="h-6 w-6" />
                    </Button>
                </CardHeader>
                <CardContent className="p-8 overflow-y-auto flex-1 custom-scrollbar">
                    {isPeriodLoading ? (
                    <div className="flex justify-center items-center py-16">
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                            <Loader2 className="h-10 w-10 text-indigo-500 drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
                        </motion.div>
                    </div>
                    ) : selectedPeriodDetail.absentees && selectedPeriodDetail.absentees.length > 0 ? (
                    <ul className="space-y-4">
                        {selectedPeriodDetail.absentees.map((stu, idx) => (
                        <motion.li initial={{opacity:0, x:20}} animate={{opacity:1, x:0}} transition={{delay: idx*0.05}} key={stu.student_id} className="flex justify-between items-center p-5 rounded-[1.5rem] bg-white/40 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-lg backdrop-blur-xl relative overflow-hidden">
                            <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]" />
                            <span className="font-black text-slate-900 dark:text-slate-100 text-lg pl-3">{stu.student_name}</span>
                            <span className="font-mono text-[11px] font-black text-slate-700 dark:text-slate-300 bg-white/60 dark:bg-white/10 px-3 py-1.5 rounded-xl border border-white/40 dark:border-white/10 shadow-inner">{stu.student_id}</span>
                        </motion.li>
                        ))}
                    </ul>
                    ) : (
                    <div className="text-center py-16 text-slate-500 dark:text-slate-400 text-sm font-bold bg-white/10 dark:bg-black/10 rounded-[2rem] border border-dashed border-white/30">
                        No absentees recorded for this period. Brilliant!
                    </div>
                    )}
                </CardContent>
                </Card>
            </motion.div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* STUDENT ATTENDANCE OVERLAY */}
        <AnimatePresence>
        {selectedStudent && (
          <motion.div variants={overlayVariants} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 z-[60] flex items-center justify-center p-4 md:p-6">
            <div className="absolute inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-md" onClick={() => setSelectedStudent(null)}></div>
            <motion.div variants={modalVariants} className="w-full max-w-lg relative z-10">
                <Card className="shadow-[0_20px_80px_rgba(0,0,0,0.4)] !bg-white/80 dark:!bg-[#0f172a]/80 !backdrop-blur-[60px] border border-white/60 dark:border-white/10 max-h-[90vh] flex flex-col rounded-[2.5rem]">
                <CardHeader className="flex flex-row items-center justify-between border-b border-white/40 dark:border-white/10 px-8 py-6">
                    <div>
                    <CardTitle className="text-2xl font-black text-slate-900 dark:text-white drop-shadow-sm">
                        Student Intelligence
                    </CardTitle>
                    <CardDescription className="text-sm font-bold mt-2 flex items-center gap-2">
                        {selectedStudent.name} 
                        <span className="font-mono bg-white/50 dark:bg-white/10 px-2 py-1 rounded-lg border border-white/40 dark:border-white/20 text-[10px] tracking-widest">{selectedStudent.id}</span>
                    </CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" className="!rounded-full bg-white/50 dark:bg-white/10 border border-white/50 dark:border-white/20 h-12 w-12 shrink-0 hover:bg-rose-500/20 hover:text-rose-600 dark:hover:text-rose-400" onClick={() => setSelectedStudent(null)}>
                    <X className="h-6 w-6" />
                    </Button>
                </CardHeader>
                <CardContent className="p-8 overflow-y-auto flex-1 custom-scrollbar">
                    {isAttendanceLoading ? (
                    <div className="flex justify-center items-center py-16">
                        <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1, ease: "linear" }}>
                            <Loader2 className="h-10 w-10 text-indigo-500 drop-shadow-[0_0_15px_rgba(99,102,241,0.5)]" />
                        </motion.div>
                    </div>
                    ) : studentAttendanceSummary && !studentAttendanceSummary.error ? (
                    <div className="space-y-6">
                        <div className="text-center p-8 rounded-[2rem] bg-white/40 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-lg backdrop-blur-xl relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent pointer-events-none" />
                            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400 relative z-10">Overall Attendance</p>
                            <p className={`text-6xl font-black mt-4 drop-shadow-lg relative z-10 ${attendancePercentage >= 75 ? 'text-teal-500' : attendancePercentage >= 60 ? 'text-amber-500' : 'text-rose-500'}`}>
                                {attendancePercentage.toFixed(1)}%
                            </p>
                            <div className="mt-6 flex flex-col items-center gap-3 relative z-10">
                                {studentAttendanceSummary.statusLabel && (
                                <span className={`text-xs font-black inline-block px-4 py-1.5 rounded-xl border shadow-md ${attendancePercentage >= 75 ? 'bg-teal-500/20 text-teal-700 dark:text-teal-300 border-teal-500/30' : attendancePercentage >= 60 ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/30' : 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/30'}`}>
                                    Status: {studentAttendanceSummary.statusLabel}
                                </span>
                                )}
                                {studentPersona && (
                                <span className={`text-[11px] font-black inline-block px-4 py-1.5 rounded-xl border shadow-md ${studentPersona.colorClass}`}>
                                    {studentPersona.text}
                                </span>
                                )}
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-5">
                            <div className="text-center p-5 rounded-[1.5rem] bg-white/40 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-md backdrop-blur-xl">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400">Present</p>
                                <p className="text-3xl font-black text-teal-600 dark:text-teal-400 mt-2">{studentAttendanceSummary.studentpresentdays}</p>
                            </div>
                            <div className="text-center p-5 rounded-[1.5rem] bg-white/40 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-md backdrop-blur-xl">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400">Total Working</p>
                                <p className="text-3xl font-black text-slate-900 dark:text-white mt-2">{studentAttendanceSummary.collegeworkingdays}</p>
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-2 gap-5">
                            <div className="text-center p-5 rounded-[1.5rem] bg-white/40 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-md backdrop-blur-xl relative overflow-hidden">
                                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-rose-500" />
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400">Bunked</p>
                                <p className="text-3xl font-black text-rose-600 dark:text-rose-400 mt-2">
                                {studentAttendanceSummary.absentDays ?? Math.max(0, (studentAttendanceSummary.collegeworkingdays || 0) - (studentAttendanceSummary.studentpresentdays || 0))}
                                </p>
                            </div>
                            <div className="text-center p-5 rounded-[1.5rem] bg-white/40 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-md backdrop-blur-xl relative overflow-hidden">
                                <div className="absolute left-0 top-0 bottom-0 w-1.5 bg-indigo-500" />
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-600 dark:text-slate-400">To Reach 75%</p>
                                <p className="text-3xl font-black text-indigo-600 dark:text-indigo-400 mt-2">{studentAttendanceSummary.requiredFor75 ?? 0}</p>
                            </div>
                        </div>

                        {/* Daily Attendance Breakdown */}
                        {studentDailyAttendance && studentDailyAttendance.length > 0 && (
                        <div className="rounded-[2rem] bg-gradient-to-br from-white/30 to-white/10 dark:from-white/5 dark:to-transparent border border-white/50 dark:border-white/10 shadow-lg backdrop-blur-xl p-6">
                            <div className="flex justify-between items-center mb-5">
                            <h3 className="text-base font-black text-slate-900 dark:text-white">Recent Attendance</h3>
                            <span className="text-[9px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 bg-white/60 dark:bg-white/10 px-3 py-1.5 rounded-full border border-white/50 dark:border-white/20 shadow-inner">
                                Last 3 Days
                            </span>
                            </div>
                            
                            <div className="space-y-4 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                            {studentDailyAttendance.slice(0, 3).map((day, idx) => (
                                <motion.button 
                                whileHover={{ scale: 1.02 }}
                                key={idx} 
                                onClick={() => setSelectedDayDetails(day)}
                                className="w-full text-left flex items-center justify-between p-4 rounded-[1.5rem] bg-white/50 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-md hover:border-indigo-400/50 transition-colors group relative overflow-hidden"
                                >
                                <div className="absolute inset-0 bg-gradient-to-r from-white/20 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
                                <div className="flex-1 relative z-10">
                                    <p className="text-sm font-black text-slate-900 dark:text-white mb-2 flex items-center gap-2">
                                    <Calendar className="h-4 w-4 text-indigo-500" /> {day.date}
                                    </p>
                                    
                                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-widest">
                                    {day.present > 0 && (
                                        <span className="text-teal-700 dark:text-teal-300 bg-teal-500/20 border border-teal-500/30 px-2.5 py-1 rounded-lg">
                                        Present: {day.present}
                                        </span>
                                    )}
                                    {day.bunked > 0 && (
                                        <span className="text-rose-700 dark:text-rose-300 bg-rose-500/20 border border-rose-500/30 px-2.5 py-1 rounded-lg">
                                        Bunked: {day.bunked}
                                        </span>
                                    )}
                                    {day.absent > 0 && (
                                        <span className="text-amber-700 dark:text-amber-300 bg-amber-500/20 border border-amber-500/30 px-2.5 py-1 rounded-lg">
                                        Absent: {day.absent}
                                        </span>
                                    )}
                                    </div>
                                </div>
                                
                                <div className="text-right shrink-0 ml-4 relative z-10">
                                    <p className={`text-xl font-black ${day.percentage >= 75 ? 'text-teal-600 dark:text-teal-400' : day.percentage >= 60 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                    {day.percentage.toFixed(1)}%
                                    </p>
                                    <p className="text-[10px] font-black uppercase tracking-widest text-indigo-500 mt-2 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0">
                                    Details →
                                    </p>
                                </div>
                                </motion.button>
                            ))}
                            </div>
                        </div>
                        )}

                        {/* Monthly Attendance Breakdown */}
                        {studentMonthlyAttendance && studentMonthlyAttendance.length > 0 && (
                        <div className="rounded-[2rem] bg-gradient-to-br from-white/30 to-white/10 dark:from-white/5 dark:to-transparent border border-white/50 dark:border-white/10 shadow-lg backdrop-blur-xl p-6">
                            <h3 className="text-base font-black text-slate-900 dark:text-white mb-5">Monthly Record</h3>
                            <div className="space-y-3 max-h-64 overflow-y-auto custom-scrollbar pr-2">
                            {studentMonthlyAttendance.map((month, idx) => (
                                <div key={idx} className="flex items-center justify-between p-4 rounded-xl bg-white/40 dark:bg-black/40 border border-white/40 dark:border-white/10 shadow-sm">
                                <div className="flex-1">
                                    <p className="text-sm font-black text-slate-800 dark:text-slate-200">{month.month}</p>
                                    <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">{month.present} / {month.total} sessions</p>
                                </div>
                                <div className="text-right">
                                    <p className={`text-lg font-black ${month.percentage >= 75 ? 'text-teal-600 dark:text-teal-400' : month.percentage >= 60 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400'}`}>
                                    {month.percentage.toFixed(1)}%
                                    </p>
                                </div>
                                </div>
                            ))}
                            </div>
                        </div>
                        )}
                    </div>
                    ) : (
                    <div className="text-center py-16 text-slate-500 dark:text-slate-400 bg-white/10 dark:bg-black/10 rounded-[2rem] border border-dashed border-white/30">
                        <List className="h-16 w-16 mx-auto opacity-30 mb-4" />
                        <p className="font-black text-slate-700 dark:text-slate-300 text-lg">No Records</p>
                        <p className="mt-2 text-sm font-semibold px-8">
                        {studentAttendanceSummary?.error || 'Attendance records are not available for this student.'}
                        </p>
                    </div>
                    )}
                </CardContent>
                </Card>
            </motion.div>
          </motion.div>
        )}
        </AnimatePresence>

        {/* DAY DETAIL SUB-MODAL */}
        <AnimatePresence>
        {selectedDayDetails && (
          <motion.div variants={overlayVariants} initial="hidden" animate="visible" exit="exit" className="fixed inset-0 z-[70] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-xl" onClick={() => setSelectedDayDetails(null)}></div>
            <motion.div variants={modalVariants} className="w-full max-w-sm relative z-10">
                <Card className="shadow-[0_20px_80px_rgba(0,0,0,0.6)] !bg-white/90 dark:!bg-[#0f172a]/90 !backdrop-blur-[60px] border border-white/60 dark:border-white/10 max-h-[85vh] flex flex-col rounded-[2.5rem]">
                <CardHeader className="flex flex-row items-center justify-between border-b border-white/40 dark:border-white/10 px-6 py-5">
                    <div>
                    <CardTitle className="text-xl font-black text-slate-900 dark:text-white drop-shadow-sm flex items-center gap-2">
                        <Calendar className="h-5 w-5 text-indigo-500" /> Date Report
                    </CardTitle>
                    <CardDescription className="text-sm font-black text-indigo-600 dark:text-indigo-400 mt-2">
                        {selectedDayDetails.date}
                    </CardDescription>
                    </div>
                    <Button variant="ghost" size="icon" className="!rounded-full bg-white/50 dark:bg-white/10 border border-white/50 dark:border-white/20 h-10 w-10 shrink-0 hover:bg-rose-500/20 hover:text-rose-600" onClick={() => setSelectedDayDetails(null)}>
                    <X className="h-5 w-5" />
                    </Button>
                </CardHeader>
                <CardContent className="p-6 overflow-y-auto flex-1 custom-scrollbar">
                    <ul className="space-y-4">
                    {selectedDayDetails.sessions.map((sess, idx) => (
                        <motion.li initial={{opacity:0, y:10}} animate={{opacity:1, y:0}} transition={{delay: idx*0.05}} key={idx} className="flex justify-between items-center p-4 rounded-2xl bg-white/50 dark:bg-black/40 border border-white/50 dark:border-white/10 shadow-md backdrop-blur-xl">
                        <div className="min-w-0 pr-4">
                            <p className="font-black text-slate-900 dark:text-slate-100 text-sm truncate">{sess.subject}</p>
                            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5" /> {sess.time}
                            </p>
                        </div>
                        <span className={`text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg border shadow-sm shrink-0 ${sess.status === 'Present' ? 'bg-teal-500/20 text-teal-700 dark:text-teal-300 border-teal-500/30' : 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/30'}`}>
                            {sess.status}
                        </span>
                        </motion.li>
                    ))}
                    </ul>
                </CardContent>
                </Card>
            </motion.div>
          </motion.div>
        )}
        </AnimatePresence>

      </main>
    </div>
  );
};

const NavItem = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl text-sm font-bold transition-all duration-500 relative group overflow-hidden outline-none ${
      isActive
        ? 'text-indigo-900 dark:text-indigo-100 scale-[1.02]'
        : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
    }`}
  >
    {isActive && (
      <motion.div
        layoutId="desktopActiveTab"
        className="absolute inset-0 bg-white/40 dark:bg-white/10 backdrop-blur-md border border-white/50 dark:border-white/10 shadow-sm pointer-events-none rounded-2xl"
        transition={{ type: "spring", stiffness: 300, damping: 25 }}
      />
    )}
    <div className="absolute inset-0 bg-white/20 dark:bg-white/5 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none rounded-2xl" />
    <Icon className={`h-5 w-5 relative z-10 transition-colors duration-500 ${isActive ? 'text-indigo-600 dark:text-indigo-400 drop-shadow-sm' : 'text-slate-400 group-hover:text-indigo-500/70'}`} />
    <span className="relative z-10">{label}</span>
  </button>
);

const DataTable = ({ headers, rows, emptyMessage }) => (
  <div className="rounded-[2.5rem] border border-white/50 dark:border-white/10 bg-white/30 dark:bg-[#0f172a]/40 backdrop-blur-[40px] backdrop-saturate-[150%] overflow-x-auto shadow-[0_8px_32px_0_rgba(31,38,135,0.05)] dark:shadow-[0_8px_32px_0_rgba(0,0,0,0.5)] custom-scrollbar">
    <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300 min-w-[700px]">
      <thead className="bg-white/40 dark:bg-black/30 text-slate-900 dark:text-slate-200 uppercase tracking-[0.2em] text-[11px] font-black border-b border-white/40 dark:border-white/10">
        <tr>
          {headers.map((h, i) => (
            <th key={i} className="px-6 py-5 whitespace-nowrap">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-white/40 dark:divide-white/5">
        <AnimatePresence>
            {rows.length > 0 ? (
            rows.map((row, i) => (
                <motion.tr 
                  initial={{opacity: 0, y: 10}}
                  animate={{opacity: 1, y: 0}}
                  transition={{delay: i * 0.02}}
                  key={i} 
                  className="hover:bg-white/60 dark:hover:bg-white/5 transition-colors duration-300 group"
                >
                {row.map((cell, j) => (
                    <td key={j} className="px-6 py-4 align-middle">
                    {cell}
                    </td>
                ))}
                </motion.tr>
            ))
            ) : (
            <motion.tr initial={{opacity:0}} animate={{opacity:1}}>
                <td colSpan={headers.length} className="px-6 py-16 text-center text-sm font-bold text-slate-500">
                {emptyMessage}
                </td>
            </motion.tr>
            )}
        </AnimatePresence>
      </tbody>
    </table>
    <style dangerouslySetInnerHTML={{__html: `
      .hide-scrollbar::-webkit-scrollbar { display: none; }
      .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
      .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
      .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(148, 163, 184, 0.4); border-radius: 20px; border: 2px solid transparent; background-clip: padding-box; }
      .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(148, 163, 184, 0.6); border: 2px solid transparent; background-clip: padding-box;}
      .dark .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255, 255, 255, 0.2); border: 2px solid transparent; background-clip: padding-box;}
      .dark .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: rgba(255, 255, 255, 0.3); border: 2px solid transparent; background-clip: padding-box;}
    `}} />
  </div>
);

export default AdminDashboard;