import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
<<<<<<< HEAD
import * as XLSX from 'xlsx';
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
  Download,
  Filter,
  Loader2,
  Sun,
  Moon,
  Calendar,
  List,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';

// --- INLINE DEFINITIONS FOR PORTABILITY ---

// Utility to get environment variables safely
const getEnvVar = () => {
  // Checks for the environment variable from your .env file
  if (process.env.REACT_APP_API_BASE_URL) {
    return process.env.REACT_APP_API_BASE_URL;
  }
  // Fallback to a default only if .env is not loaded
  return 'http://localhost/attendance_api'; 
};

const API_BASE_URL = getEnvVar();
// 1. API Wrapper (replaces import api from '../api')
const api = {
  get: async (url, config = {}) => {
    try {
      // Ensure clean URL joining
      const cleanBase = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
      const cleanEndpoint = url.startsWith('/') ? url.slice(1) : url;
      let fullUrl = `${cleanBase}/${cleanEndpoint}`;
      
      // Build query string if params exist
      if (config.params) {
        const separator = fullUrl.includes('?') ? '&' : '?';
        fullUrl += separator + new URLSearchParams(config.params).toString();
      }
      
      console.log(`[API GET] Fetching: ${fullUrl}`);
      
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          // Add auth headers here if needed from localStorage
        },
      });
      
      // Safely parse JSON to catch PHP warnings/errors returning as HTML
      const text = await response.text();
      if (!response.ok) {
        console.error(`[API GET] HTTP Error ${response.status}:`, text);
        throw new Error(`HTTP Error ${response.status}`);
      }

      try {
        const data = JSON.parse(text);
        return { data };
      } catch (parseError) {
        console.error("[API GET] JSON Parse Error. Server returned non-JSON text:\n", text);
        throw parseError;
      }
    } catch (error) {
      console.error("[API GET] Network/Fetch Error:", error);
      throw error;
    }
  },
  post: async (url, body, config = {}) => {
    try {
      const isFormData = body instanceof FormData;
      const headers = isFormData ? {} : { 'Content-Type': 'application/json' };
      
      // Ensure clean URL joining
      const cleanBase = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
      const cleanEndpoint = url.startsWith('/') ? url.slice(1) : url;
      const fullUrl = `${cleanBase}/${cleanEndpoint}`;
      
      console.log(`[API POST] Fetching: ${fullUrl}`);

      const response = await fetch(fullUrl, {
        method: 'POST',
        headers,
        body: isFormData ? body : JSON.stringify(body),
      });

      const text = await response.text();
      if (!response.ok) {
        console.error(`[API POST] HTTP Error ${response.status}:`, text);
        throw new Error(`HTTP Error ${response.status}`);
      }

      try {
        const data = JSON.parse(text);
        return { data };
      } catch (parseError) {
        console.error("[API POST] JSON Parse Error. Server returned non-JSON text:\n", text);
        throw parseError;
      }
    } catch (error) {
       console.error("[API POST] Network/Fetch Error:", error);
       throw error;
    }
  }
};

// 2. Offline Service (replaces import offlineService)
const offlineService = {
  getCachedData: (key) => {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : null;
    } catch (e) {
      console.warn("Failed to retrieve cached data", e);
      return null;
    }
  },
  setCachedData: (key, data) => {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.warn("Failed to cache data", e);
    }
  }
};

// 3. Hooks (replaces ThemeContext/NetworkContext)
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

// 4. Kmeans Logic (replaces import from lib)
function kmeans1D(data, k, getValue = (d) => d) {
  if (data.length === 0) return { centroids: [], clusters: [] };
  if (data.length < k) k = data.length;

  let centroids = data.slice(0, k).map(getValue);
  let clusters = Array.from({ length: k }, () => []);
  let iterations = 0;
  let oldCentroids = [];

  while (iterations < 50) {
    clusters = Array.from({ length: k }, () => []);
    data.forEach(point => {
        const val = getValue(point);
        let minInfo = { dist: Infinity, idx: -1 };
        centroids.forEach((c, idx) => {
            const dist = Math.abs(val - c);
            if (dist < minInfo.dist) minInfo = { dist, idx };
        });
        if(minInfo.idx !== -1) clusters[minInfo.idx].push(point);
    });

    oldCentroids = [...centroids];
    centroids = clusters.map(cluster => {
        if (cluster.length === 0) return 0;
        const sum = cluster.reduce((acc, p) => acc + getValue(p), 0);
        return sum / cluster.length;
    });

    const changed = centroids.some((c, i) => Math.abs(c - oldCentroids[i]) > 0.01);
    if (!changed) break;
    iterations++;
  }
  return { centroids, clusters };
}

// 5. UI Components (replaces shadcn/ui imports)
const Button = ({ className, variant, size, ...props }) => {
  const base = "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none";
  const variants = {
    default: "bg-indigo-500 text-white hover:bg-indigo-600",
    destructive: "bg-rose-500 text-white hover:bg-rose-600",
    outline: "border border-slate-200 bg-transparent hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800",
    secondary: "bg-slate-100 text-slate-900 hover:bg-slate-200",
    ghost: "hover:bg-slate-100 dark:hover:bg-slate-800",
    link: "underline-offset-4 hover:underline text-indigo-500",
  };
  const sizes = {
    default: "h-10 py-2 px-4",
    sm: "h-9 px-3 rounded-md",
    lg: "h-11 px-8 rounded-md",
    icon: "h-10 w-10",
  };
  return <button className={`${base} ${variants[variant || 'default']} ${sizes[size || 'default']} ${className}`} {...props} />;
};

const Input = ({ className, ...props }) => (
  <input className={`flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-800 dark:bg-slate-950 dark:placeholder:text-slate-600 ${className}`} {...props} />
);

const Card = ({ className, ...props }) => (
  <div className={`rounded-lg border border-slate-200 bg-white text-slate-950 shadow-sm dark:border-slate-800 dark:bg-slate-950 dark:text-slate-50 ${className}`} {...props} />
);

const CardHeader = ({ className, ...props }) => (
  <div className={`flex flex-col space-y-1.5 p-6 ${className}`} {...props} />
);

const CardTitle = ({ className, ...props }) => (
  <h3 className={`text-2xl font-semibold leading-none tracking-tight ${className}`} {...props} />
);

const CardDescription = ({ className, ...props }) => (
  <p className={`text-sm text-slate-500 dark:text-slate-400 ${className}`} {...props} />
);

const CardContent = ({ className, ...props }) => (
  <div className={`p-6 pt-0 ${className}`} {...props} />
);

// --- END INLINE DEFINITIONS ---

// Premium Pastel Palette for Charts
const PIE_COLORS = ['#14b8a6', '#fb7185', '#818cf8', '#fbbf24']; // Teal, Rose, Indigo, Amber

// Helper to get local date string YYYY-MM-DD (Fixes UTC bug)
const getLocalDateString = () => {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const localDate = new Date(now.getTime() - (offset * 60 * 1000));
  return localDate.toISOString().split('T')[0];
};

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [isLoading, setIsLoading] = useState(true);
  const { isDarkMode, toggleTheme } = useTheme();
  const { isOnline } = useNetworkStatus();

  // Real Data State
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

  // Student Attendance Overlay
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [studentAttendanceSummary, setStudentAttendanceSummary] =
    useState(null);
  const [isAttendanceLoading, setIsAttendanceLoading] = useState(false);
  const [attendancePercentage, setAttendancePercentage] = useState(0);

  // Report state
  const [analyticsData, setAnalyticsData] = useState(null);
  const [isAnalyticsLoading, setIsAnalyticsLoading] = useState(true);
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [reportYear, setReportYear] = useState('');
  const [reportSection, setReportSection] = useState('');
  const [dailyReportYear, setDailyReportYear] = useState('');
  const [dailyReportSection, setDailyReportSection] = useState('');
  const [generatingReport, setGeneratingReport] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Faculty History
  const [facultyHistory, setFacultyHistory] = useState([]);
  const [isFacultyHistoryLoading, setIsFacultyHistoryLoading] = useState(false);

  // Report viewer
  const [selectedReportHtml, setSelectedReportHtml] = useState('');
  const [selectedReportTitle, setSelectedReportTitle] = useState('');

  // Timetable upload state
  const [ttYear, setTtYear] = useState('');
  const [ttSection, setTtSection] = useState('');
  const [ttSem, setTtSem] = useState('');
  const [ttFile, setTtFile] = useState(null);
  const [isUploadingTt, setIsUploadingTt] = useState(false);

  // Analytics tab aggregate state
  const [selectedYear, setSelectedYear] = useState('2');
  const [classStats, setClassStats] = useState({
    totalStudents: 0,
    avgAttendance: 0,
    atRiskCount: 0,
  });
  const [sectionStats, setSectionStats] = useState([]);
  const [periodStats, setPeriodStats] = useState([]);
  const [isDepartmentAnalyticsLoading, setIsDepartmentAnalyticsLoading] = useState(false);
  const [selectedAnalyticsSection, setSelectedAnalyticsSection] = useState(null);
  const [selectedPeriodDetail, setSelectedPeriodDetail] = useState(null); // {label,time,percent,absentees,date}
  const [isPeriodModalOpen, setIsPeriodModalOpen] = useState(false);
  const [isPeriodLoading, setIsPeriodLoading] = useState(false);
  const [bunkersList, setBunkersList] = useState([]);
  const [isBunkersLoading, setIsBunkersLoading] = useState(false);
  const [kmeansClusters, setKmeansClusters] = useState([]); // K-Means clusters of students by attendance
  const [analyticsMonth, setAnalyticsMonth] = useState(
    () => new Date().toISOString().slice(0, 7),
  ); // e.g. '2026-01'

  // Helper flags securely derived from activeTab to prevent race conditions
  const isDailyAnalytics = activeTab === 'analytics-daily';
  const isMonthlyAnalytics = activeTab === 'analytics-monthly';

  // Check auth and load initial data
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
        // Always use the department captured at login; do not fall back
        const dept = userObj.department || userObj.Department;
        if (!dept) {
          console.error('No department found on admin user; redirecting to login.');
          navigate('/login');
          return;
        }
        setAdminDept(dept);
        await fetchDashboardData(dept);
        await fetchAnalyticsData(dept);
      } catch (e) {
        console.error('Auth Error', e);
        navigate('/login');
      }
    };
    checkAuth();
  }, [navigate]);

  // Handle going online: refresh dashboard
  useEffect(() => {
    if (isOnline && adminDept && adminDept !== 'Loading...') {
      // Force refresh from server when we regain connectivity
      fetchDashboardData(adminDept, true);
      fetchAnalyticsData(adminDept, true);
      fetchDepartmentAnalytics(adminDept, selectedYear, selectedAnalyticsSection, true);
    }
  }, [isOnline, adminDept, selectedYear, selectedAnalyticsSection]);

  const fetchDashboardData = async (dept, bypassCache = false) => {
    setIsLoading(true);
    const cacheKey = `dashboarddata_${dept}`;
    let hydratedFromCache = false;

    // Always hydrate from cache first when available so the UI works offline
    if (!bypassCache) {
      const cachedData = offlineService.getCachedData(cacheKey);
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

    // If offline, stop here – we already showed cached data
    if (!isOnline) {
      setIsLoading(false);
      return;
    }

    try {
      const response = await api.get('get_dashboard_data.php', { params: { dept } });
      if (response.data.status === 'success') {
        const data = response.data;
        const dataToCache = {};
        if (data.stats) {
          setDashboardData((prev) => ({ ...prev, stats: data.stats }));
          dataToCache.stats = data.stats;
        }
        if (data.facultyList) {
          setFacultyList(data.facultyList);
          dataToCache.facultyList = data.facultyList;
        }
        if (data.courseList) {
          setCourseList(data.courseList);
          dataToCache.courseList = data.courseList;
        }
        if (data.studentList) {
          setStudentList(data.studentList);
          dataToCache.studentList = data.studentList;
        }
        if (data.allocationList) {
          setAllocationList(data.allocationList);
          dataToCache.allocationList = data.allocationList;
        }

        if (Object.keys(dataToCache).length > 0) {
          offlineService.setCachedData(cacheKey, dataToCache);
        }
      } else {
        console.error('API Error:', response.data.message);
      }
    } catch (error) {
      console.error('API Error fetching dashboard:', error);
      // Only fall back to mock data if we had nothing cached to show
      if (!hydratedFromCache) {
        console.log('Falling back to mock dashboard data.');
        setDashboardData({
          stats: {
            faculty: 50,
            students: 500,
            courses: 30,
          },
        });
      } else {
        console.log('Dashboard API failed, keeping previously cached data.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAnalyticsData = async (dept, bypassCache = false) => {
    // Currently just a placeholder for any future top‑level analytics cards.
    // Kept for symmetry so we can still decide to cache in one place later.
    if (!bypassCache) {
      const cached = offlineService.getCachedData(`top_analytics_${dept}`);
      if (cached) {
        setAnalyticsData(cached);
        setIsAnalyticsLoading(false);
        return;
      }
    }

    if (!isOnline) {
      setIsAnalyticsLoading(false);
      setAnalyticsData(null);
      return;
    }

    setIsAnalyticsLoading(false);
    setAnalyticsData(null);
  };

  const computeBunkersForSection = async (dept, year, section, periodArray) => {
    // Only meaningful for a concrete section; clear for overall view
    if (!section) {
      setBunkersList([]);
      return;
    }

    if (!Array.isArray(periodArray) || periodArray.length === 0) {
      setBunkersList([]);
      return;
    }

    // Skip heavy calls when offline; we rely on live data for bunkers
    if (!isOnline) {
      setBunkersList([]);
      return;
    }

    setIsBunkersLoading(true);

    try {
      // 1) Fetch class roster (used to know who is present in the first period)
      const rosterRes = await api.get('get_class_students.php', {
        params: {
          dept,
          year,
          section,
        },
      });

      if (!rosterRes.data || rosterRes.data.status !== 'success') {
        setBunkersList([]);
        return;
      }

      const students = Array.isArray(rosterRes.data.students)
        ? rosterRes.data.students
        : [];

      if (students.length === 0) {
        setBunkersList([]);
        return;
      }

      const allIds = students.map((s) => s.id);
      const idToName = new Map(students.map((s) => [s.id, s.name]));

      // 2) Normalise periods and sort by start hour derived from label (e.g. H09)
      const normalised = periodArray
        .map((p, index) => {
          let startHour = '';

          if (p.start_hour) {
            startHour = String(p.start_hour);
          } else if (p.start_time) {
            startHour = String(p.start_time).split(':')[0];
          } else if (p.label && typeof p.label === 'string') {
            if (p.label.startsWith('H')) {
              startHour = p.label.substring(1); // H09 -> "09"
            } else {
              startHour = p.label;
            }
          }

          return { ...p, index, startHour };
        })
        .filter((p) => p.startHour);

      if (!normalised.length) {
        setBunkersList([]);
        return;
      }

      normalised.sort((a, b) => Number(a.startHour) - Number(b.startHour));

      const basePeriod = normalised[0];
      const todayStr = getLocalDateString();

      // 3) Fetch absentees for each period of the day
      const absenteesByIndex = {};

      for (const p of normalised) {
        try {
          const res = await api.get('get_period_absents.php', {
            params: {
              dept,
              year,
              // send both names so backend can accept either
              section,
              sec: section,
              date: todayStr,
              start_hour: p.startHour,
            },
          });

          if (res.data && res.data.status === 'success') {
            absenteesByIndex[p.index] = Array.isArray(res.data.absentees)
              ? res.data.absentees
              : [];
          } else {
            absenteesByIndex[p.index] = [];
          }
        } catch (err) {
          console.error('Error fetching period absentees for bunkers', err);
          absenteesByIndex[p.index] = [];
        }
      }

      const baseAbsentees = absenteesByIndex[basePeriod.index] || [];
      const baseAbsentIds = new Set(baseAbsentees.map((s) => s.student_id));
      const basePresentIds = new Set(
        allIds.filter((id) => !baseAbsentIds.has(id)),
      );

      const bunkersMap = new Map();

      normalised.forEach((p) => {
        if (p.index === basePeriod.index) return;

        const absentees = absenteesByIndex[p.index] || [];

        absentees.forEach((stu) => {
          const id = stu.student_id;
          if (!id) return;

          // Student is a "bunker" if present in base period but absent now
          if (!basePresentIds.has(id)) return;

          if (!bunkersMap.has(id)) {
            bunkersMap.set(id, {
              student_id: id,
              student_name:
                stu.student_name || idToName.get(id) || 'Unknown',
              periodsAbsent: [],
            });
          }

          const rec = bunkersMap.get(id);
          const periodNumber =
            p.periodNumber != null ? p.periodNumber : p.index + 1;
          if (!rec.periodsAbsent.includes(periodNumber)) {
            rec.periodsAbsent.push(periodNumber);
          }
        });
      });

      setBunkersList(Array.from(bunkersMap.values()));
    } catch (error) {
      console.error('Failed to compute bunkers list', error);
      setBunkersList([]);
    } finally {
      setIsBunkersLoading(false);
    }
  };

  const fetchDepartmentAnalytics = async (dept, year, section = null, bypassCache = false) => {
    setIsDepartmentAnalyticsLoading(true);

    // Helper flags from your state
    const useCacheForThisMode = isMonthlyAnalytics; // only cache monthly analytics, never daily

    // Determine date / month parameters based on analyticsMode and analyticsMonth
    let startDateStr;
    let endDateStr;
    let dateParam = null;   // for daily endpoint
    let monthParam = null;  // for monthly endpoint

    if (isMonthlyAnalytics) {
      // analyticsMonth is in format YYYY-MM (e.g. "2026-01")
      const [yearStr, monthStr] = analyticsMonth.split("-");
      const monthIndex = parseInt(monthStr, 10) - 1; // JS month index (0-11)
      const yearNum = parseInt(yearStr, 10);

      const firstDay = new Date(yearNum, monthIndex, 1);
      const lastDay = new Date(yearNum, monthIndex + 1, 0);

      startDateStr = firstDay.toISOString().split("T")[0];
      endDateStr = lastDay.toISOString().split("T")[0];

      // Backend expects `month` in YYYY-MM or YYYY-MM-DD
      monthParam = analyticsMonth;
    } else {
      // Daily mode: today only using LOCAL time to avoid UTC mismatch
      startDateStr = getLocalDateString();
      endDateStr = startDateStr;

      // Backend expects a single `date` param
      dateParam = startDateStr;
    }

    const cacheKey = `deptanalytics_${dept}_${year}_${section || "all"}_${
      isMonthlyAnalytics ? `monthly_${analyticsMonth}` : `daily_${startDateStr}_${endDateStr}`
    }`;

    let hadCachedAnalytics = false;

    // 1) Hydrate from cache first so analytics tab works offline (monthly only)
    if (useCacheForThisMode && !bypassCache) {
      const cached = offlineService.getCachedData(cacheKey);
      if (cached) {
        hadCachedAnalytics = true;
        if (cached.classStats) setClassStats(cached.classStats);
        if (Array.isArray(cached.sectionStats)) setSectionStats(cached.sectionStats);
        if (Array.isArray(cached.periodStats)) setPeriodStats(cached.periodStats);
        if (Array.isArray(cached.kmeansClusters)) setKmeansClusters(cached.kmeansClusters);
      }

      // If offline, stop after showing whatever we had in cache
      if (!isOnline) {
        setIsDepartmentAnalyticsLoading(false);
        return;
      }
    }

    // When offline in daily mode, avoid showing stale analytics
    if (!isMonthlyAnalytics && !isOnline) {
      setClassStats({ totalStudents: 0, avgAttendance: 0, atRiskCount: 0 });
      setSectionStats([]);
      setPeriodStats([]);
      setBunkersList([]);
      setKmeansClusters([]);
      setIsDepartmentAnalyticsLoading(false);
      return;
    }

    try {
      // Build params according to backend expectations
      const params = { dept };

      // Year filter if provided (optional filter in PHP)
      if (year) {
        params.year = year;
      }

      if (section) {
        // PHP scripts use `sec` as the section filter
        params.sec = section;
      }

      let endpoint;

      if (isMonthlyAnalytics) {
        // Monthly analytics: backend wants `month`
        endpoint = "get_monthly_analytics.php";
        params.month = monthParam;
      } else {
        // Daily analytics: backend wants `date`
        endpoint = "get_daily_analytics.php";
        params.date = dateParam;
      }

      const response = await api.get(endpoint, { params });
      console.log(`[Analytics API] ${endpoint} response:`, response.data);

      const responseData = response.data || {};
      const isSuccess = responseData.status === "success" || responseData.status === true || responseData.success === true || Array.isArray(responseData);

      if (!isSuccess) {
        if (!hadCachedAnalytics) {
          setClassStats({ totalStudents: 0, avgAttendance: 0, atRiskCount: 0 });
          setSectionStats([]);
          setPeriodStats([]);
          setBunkersList([]);
        }
        return;
      }

      const rawPayload = responseData.data || responseData;

      // Extract Period Stats universally
      const periodFromServer = Array.isArray(rawPayload.periodStats)
        ? rawPayload.periodStats
        : Array.isArray(rawPayload.periods)
        ? rawPayload.periods
        : [];
      setPeriodStats(periodFromServer);

      if (isMonthlyAnalytics) {
        // ---------------------------------------------------------
        // MONTHLY PARSING (Based on get_monthly_analytics.php)
        // ---------------------------------------------------------
        const highRisk = Array.isArray(rawPayload.highRiskStudents) ? rawPayload.highRiskStudents : [];
        const filteredHighRisk = highRisk.filter((s) => {
          let match = true;
          if (s.year != null && String(s.year) !== String(year)) match = false;
          if (section != null && s.section != null && String(s.section) !== String(section)) match = false;
          return match;
        });

        // Calculate average attendance from periods
        let avgAttendance = 0;
        if (periodFromServer.length > 0) {
            const sum = periodFromServer.reduce((acc, p) => acc + (Number(p.percent) || 0), 0);
            avgAttendance = sum / periodFromServer.length;
        }

        const newClassStats = {
            totalStudents: "-", // API doesn't provide total distinct students
            avgAttendance: avgAttendance,
            atRiskCount: filteredHighRisk.length,
        };
        setClassStats(newClassStats);
        setSectionStats([]); // Section performance broken down is not in monthly API

        // Format and map Monthly Bunkers
        const mappedBunkers = filteredHighRisk.map((s) => ({
            student_id: s.id,
            student_name: s.name,
            section: s.section,
            bunk_pct: s.bunk_pct,
            periodsAbsent: [`${s.classes_missed} classes missed`]
        }));
        setBunkersList(mappedBunkers);

        // Compute Clusters based purely on High Risk students
        let computedKmeansClusters = [];
        if (filteredHighRisk.length >= 3) {
            const studentPoints = filteredHighRisk.map(s => ({
                id: s.id,
                name: s.name,
                overall: Number(s.attendance_pct) || 0
            }));
            const { centroids, clusters } = kmeans1D(studentPoints, 3, (s) => s.overall);
            const indexed = centroids.map((c, idx) => ({
              centroid: c,
              idx,
              size: clusters[idx] ? clusters[idx].length : 0,
            })).sort((a, b) => b.centroid - a.centroid);

            const labels = ["High", "Medium", "Low"];
            computedKmeansClusters = indexed.map((entry, i) => {
              const clusterStudents = clusters[entry.idx] || [];
              const sampleNames = clusterStudents.slice(0, 5).map((s) => s.name || s.id).filter(Boolean);
              return {
                label: labels[i] || `Cluster ${i + 1}`,
                centroid: entry.centroid,
                size: entry.size,
                sample: sampleNames,
              };
            });
        }
        setKmeansClusters(computedKmeansClusters);

        if (useCacheForThisMode) {
            offlineService.setCachedData(cacheKey, {
              classStats: newClassStats,
              sectionStats: [],
              periodStats: periodFromServer,
              kmeansClusters: computedKmeansClusters,
            });
        }
      } else {
        // ---------------------------------------------------------
        // DAILY PARSING (Based on get_daily_analytics.php)
        // ---------------------------------------------------------
        const classReports = Array.isArray(rawPayload.classReports) ? rawPayload.classReports : [];
        const filtered = classReports.filter((cr) => {
          if (cr.year == null) return true;
          return String(cr.year) === String(year);
        });

        let totalStudents = 0;
        let overallSum = 0;
        let overallCount = 0;
        const computedSectionStats = [];
        const studentPoints = [];

        filtered.forEach((cr) => {
          let allRows = [];
          if (cr.classification) {
            allRows = [
              ...(cr.classification.present || []),
              ...(cr.classification.bunked || []),
              ...(cr.classification.absent || []),
            ];
          } else if (cr.categories) {
            allRows = [
              ...(cr.categories.above75 || []),
              ...(cr.categories.between60and74 || []),
              ...(cr.categories.below60 || []),
            ];
          } else if (Array.isArray(cr.students)) {
            allRows = cr.students;
          } else if (Array.isArray(cr.data)) {
            allRows = cr.data;
          }

          const sectionStudentsCount = allRows.length;
          totalStudents += sectionStudentsCount;

          let sectionSum = 0;
          let manualLowCount = 0;

          allRows.forEach((row) => {
            const overall = Number(row.overall ?? row.percentage ?? row.percent ?? row.attendance) || 0;
            sectionSum += overall;

            if (overall < 60) manualLowCount++;

            if (Number.isFinite(overall)) {
              studentPoints.push({
                id: row.student_id || row.studentid || row.id,
                name: row.student_name || row.studentname || row.name,
                section: cr.section || 'All',
                year: cr.year || year,
                overall,
              });
            }
          });

          let sectionAvg = 0;
          if (sectionStudentsCount > 0) {
              sectionAvg = sectionSum / sectionStudentsCount;
              overallSum += sectionSum;
              overallCount += sectionStudentsCount;
          }

          const sectionLowCount = (cr.categories && cr.categories.below60) 
              ? cr.categories.below60.length 
              : manualLowCount;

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

        const avgAttendance = overallCount ? overallSum / overallCount : 0;
        const atRiskCount = computedSectionStats.reduce((sum, sec) => sum + sec.lowCount, 0);

        const newClassStats = {
          totalStudents,
          avgAttendance,
          atRiskCount,
        };

        setClassStats(newClassStats);
        setSectionStats(computedSectionStats);

        let computedKmeansClusters = [];
        if (studentPoints.length >= 3) {
            const { centroids, clusters } = kmeans1D(studentPoints, 3, (s) => s.overall);
            const indexed = centroids.map((c, idx) => ({
              centroid: c,
              idx,
              size: clusters[idx] ? clusters[idx].length : 0,
            })).sort((a, b) => b.centroid - a.centroid);

            const labels = ["High", "Medium", "Low"];
            computedKmeansClusters = indexed.map((entry, i) => {
              const clusterStudents = clusters[entry.idx] || [];
              const sampleNames = clusterStudents.slice(0, 5).map((s) => s.name || s.id).filter(Boolean);
              return {
                label: labels[i] || `Cluster ${i + 1}`,
                centroid: entry.centroid,
                size: entry.size,
                sample: sampleNames,
              };
            });
        }
        setKmeansClusters(computedKmeansClusters);

        // Fetch precise periods for bunkers mapping if needed
        if (section) {
          await computeBunkersForSection(dept, year, section, periodFromServer);
        } else {
          setBunkersList([]);
        }
      }

    } catch (error) {
      console.error("Failed to fetch department analytics", error);
      if (!hadCachedAnalytics) {
        setClassStats({ totalStudents: 0, avgAttendance: 0, atRiskCount: 0 });
        setSectionStats([]);
        setPeriodStats([]);
        setBunkersList([]);
      }
    } finally {
      setIsDepartmentAnalyticsLoading(false);
    }
  };

  useEffect(() => {
    if (
      (activeTab === 'analytics-daily' || activeTab === 'analytics-monthly') &&
      adminDept !== 'Loading...'
    ) {
      fetchDepartmentAnalytics(
        adminDept,
        selectedYear,
        selectedAnalyticsSection,
      );
    }
  }, [activeTab, selectedYear, adminDept, selectedAnalyticsSection, analyticsMonth]);

  const handleViewAttendance = async (student) => {
    setOpenStudentMenu(null);
    setSelectedStudent(student);
    setIsAttendanceLoading(true);
    setStudentAttendanceSummary(null);
    setAttendancePercentage(0);

    const cacheKey = `student_attendance_${student.id}`;

    // If offline, try to serve from cache only
    if (!isOnline) {
      const cached = offlineService.getCachedData(cacheKey);
      if (cached) {
        const summary = cached;
        setStudentAttendanceSummary(summary);
        if (summary && summary.collegeworkingdays > 0) {
          const percentage =
            (summary.studentpresentdays / summary.collegeworkingdays) * 100;
          setAttendancePercentage(percentage);
        }
      } else {
        setStudentAttendanceSummary({
          error:
            "You are offline and this student's attendance summary has not been cached yet.",
        });
      }
      setIsAttendanceLoading(false);
      return;
    }

    try {
      const response = await api.get(
        'get_attendance_history.php', { params: { studentid: student.id } }
      );
      if (response.data && response.data.status === 'success') {
        const summary = response.data.summary;

        if (summary && summary.collegeworkingdays > 0) {
          const totalWorking = summary.collegeworkingdays;
          const presentDays = summary.studentpresentdays;
          const percentage = (presentDays / totalWorking) * 100;
          const absentDays = Math.max(0, totalWorking - presentDays);

          // basic 75% rule of thumb: how many additional presents needed if classes stopped today
          const requiredFor75 = Math.max(
            0,
            Math.ceil(0.75 * totalWorking - presentDays),
          );

          let statusLabel = 'Safe';
          if (percentage < 75 && percentage >= 60) statusLabel = 'Borderline';
          else if (percentage < 60) statusLabel = 'At risk';

          const enrichedSummary = {
            ...summary,
            absentDays,
            requiredFor75,
            statusLabel,
          };

          setStudentAttendanceSummary(enrichedSummary);
          setAttendancePercentage(percentage);

          // Cache for offline use
          offlineService.setCachedData(cacheKey, enrichedSummary);
        } else {
          setStudentAttendanceSummary(summary);
        }
      } else {
        console.error(
          'Failed to fetch attendance summary',
          response.data?.message,
        );
        setStudentAttendanceSummary({
          error: response.data?.message || 'Failed to load data.',
        });
      }
    } catch (error) {
      console.error('API Error fetching attendance summary', error);
      setStudentAttendanceSummary({ error: 'An API error occurred.' });
    } finally {
      setIsAttendanceLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    // When offline, keep using cached dashboard/analytics; when online, bypass cache
    await fetchDashboardData(adminDept, isOnline);
    await fetchAnalyticsData(adminDept, isOnline);
    if (
      (activeTab === 'analytics-daily' || activeTab === 'analytics-monthly') &&
      adminDept !== 'Loading...'
    ) {
      await fetchDepartmentAnalytics(
        adminDept,
        selectedYear,
        selectedAnalyticsSection,
        isOnline,
      );
    }
    setIsRefreshing(false);
  };

  const handleViewPeriodAbsentees = async (period) => {
    if (!selectedAnalyticsSection) {
      alert('Please select a section to view its absentees first.');
      return;
    }
    setIsPeriodLoading(true);
    setSelectedPeriodDetail({ ...period, absentees: [] });
    setIsPeriodModalOpen(true);
    const todayStr = getLocalDateString();

    // Derive startHour robustly from period data
    let startHour = '';
    if (period.start_hour) {
      startHour = String(period.start_hour);
    } else if (period.start_time) {
      // e.g. "09:00" -> "09"
      startHour = String(period.start_time).split(':')[0];
    } else if (period.label && typeof period.label === 'string') {
      if (period.label.startsWith('H')) {
        startHour = period.label.substring(1); // H09 -> "09"
      } else {
        startHour = period.label;
      }
    }

    const cacheKey = `period_absentees_${adminDept}_${selectedYear}_${
      selectedAnalyticsSection || 'all'
    }_${todayStr}_${startHour}`;

    // Offline: show cached absentees if present
    if (!isOnline) {
      const cached = offlineService.getCachedData(cacheKey);
      if (cached) {
        setSelectedPeriodDetail((prev) => ({
          ...(prev || period),
          absentees: cached,
        }));
      } else {
        setSelectedPeriodDetail((prev) => ({
          ...(prev || period),
          absentees: [],
        }));
      }
      setIsPeriodLoading(false);
      return;
    }

    try {
      const response = await api.get('get_period_absents.php', {
        params: {
          dept: adminDept,
          year: selectedYear,
          // send both names so backend can accept either
          section: selectedAnalyticsSection,
          sec: selectedAnalyticsSection,
          date: todayStr,
          start_hour: startHour,
        },
      });

      if (response.data && response.data.status === 'success') {
        const absentees = response.data.absentees || [];
        setSelectedPeriodDetail((prev) => ({
          ...(prev || period),
          absentees,
        }));
        // Cache for offline use
        offlineService.setCachedData(cacheKey, absentees);
      } else {
        console.error('Failed to load period absentees', response.data);
        setSelectedPeriodDetail((prev) => ({
          ...(prev || period),
          absentees: [],
        }));
      }
    } catch (error) {
      console.error('Error fetching period absentees', error);
      setSelectedPeriodDetail((prev) => ({
        ...(prev || period),
        absentees: [],
      }));
    } finally {
      setIsPeriodLoading(false);
    }
  };

  // Faculty history API helper
  const getFacultyAttendanceHistory = async (facultyId) => {
    return api.get('get_attendance_history.php', { params: { faculty_id: facultyId } });
  };

  const fetchFacultyHistory = async (facultyId) => {
    if (!facultyId) {
      setFacultyHistory([]);
      return;
    }
    setIsFacultyHistoryLoading(true);

    const cacheKey = `faculty_history_${facultyId}`;
    const cached = offlineService.getCachedData(cacheKey);
    if (cached && Array.isArray(cached)) {
      setFacultyHistory(cached);
      if (!isOnline) {
        setIsFacultyHistoryLoading(false);
        return;
      }
    }

    if (!isOnline) {
      // No fresh network available and nothing in cache beyond what we already set
      setIsFacultyHistoryLoading(false);
      return;
    }

    try {
      const res = await getFacultyAttendanceHistory(facultyId);
      if (res.data.status === 'success') {
        const rows = res.data.history || [];

        const processed = rows.map((r) => {
          const total = Number(r.total_students || 0);
          const present = Number(r.present_count || 0);
          const percent = total > 0 ? (present / total) * 100 : 0;
          return {
            session_id: r.session_id,
            date: r.date,
            course_code: r.course_code,
            section: r.section,
            start_time: r.start_time,
            end_time: r.end_time,
            total_students: total,
            present_count: present,
            percent,
          };
        });

        setFacultyHistory(processed);
        // Cache for offline viewing
        offlineService.setCachedData(cacheKey, processed);
      } else {
        console.error('Faculty history API error', res.data.message);
        setFacultyHistory([]);
      }
    } catch (e) {
      console.error('Faculty history fetch error', e);
      console.log('Falling back to mock faculty history data.');
      const mockHistory = [
        {
          session_id: 'mock_1',
          date: '2024-10-26',
          course_code: 'CS301',
          section: 'A',
          start_time: '09:00',
          end_time: '10:00',
          total_students: 60,
          present_count: 55,
          percent: (55 / 60) * 100,
        },
        {
          session_id: 'mock_2',
          date: '2024-10-26',
          course_code: 'CS302',
          section: 'B',
          start_time: '11:00',
          end_time: '12:00',
          total_students: 55,
          present_count: 45,
          percent: (45 / 55) * 100,
        },
        {
          session_id: 'mock_3',
          date: '2024-10-25',
          course_code: 'CS301',
          section: 'A',
          start_time: '09:00',
          end_time: '10:00',
          total_students: 60,
          present_count: 58,
          percent: (58 / 60) * 100,
        },
        {
          session_id: 'mock_4',
          date: '2024-10-24',
          course_code: 'EE305',
          section: 'A',
          start_time: '14:00',
          end_time: '15:00',
          total_students: 62,
          present_count: 50,
          percent: (50 / 62) * 100,
        },
      ];
      setFacultyHistory(mockHistory);
    } finally {
      setIsFacultyHistoryLoading(false);
    }
  };

  const handleViewReport = async (type) => {
    const params = {
      dept: adminDept,
      mode: 'view',
    };

    if (type === 'custom') {
      if (!customStartDate || !customEndDate) {
        alert('Please select both start and end dates.');
        return;
      }
      params.start = customStartDate;
      params.end = customEndDate;
      if (reportYear) {
        params.year = reportYear;
        if (reportSection) {
          params.sec = reportSection;
        }
      }
    } else if (type === 'Daily') {
      params.type = type;
      if (dailyReportYear) {
        params.year = dailyReportYear;
        if (dailyReportSection) {
          params.sec = dailyReportSection;
        }
      }
    }

    const cacheKey = `report_${params.dept}_${type || 'Daily'}_${
      params.start || 'na'
    }_${params.end || 'na'}_${params.year || 'all'}_${params.sec || 'all'}`;

    setGeneratingReport(true);
    setSelectedReportHtml('');

    // If offline, rely purely on cached report payload for the same filters
    if (!isOnline) {
      const cached = offlineService.getCachedData(cacheKey);
      if (!cached) {
        alert(
          'You are offline and no cached report is available for these filters. Please go online once to generate it.',
        );
        setGeneratingReport(false);
        return;
      }

      setSelectedReportTitle(cached.title);
      setSelectedReportHtml(cached.html);

      if (typeof window !== 'undefined') {
        const popup = window.open(
          '',
          '_blank',
          'width=1000,height=800,scrollbars=yes',
        );
        if (popup) {
          popup.document.write(cached.popupHtml);
          popup.document.close();
        }
      }

      setGeneratingReport(false);
      return;
    }

    try {
      // Backend now returns JSON for reports; pretty‑print for inspection.
      const response = await api.get('generate_report.php', {
        params,
      });

      const reportTitle =
        type === 'Daily'
          ? "Today's Attendance Report (JSON)"
          : 'Custom Attendance Report (JSON)';
      setSelectedReportTitle(reportTitle);

      const jsonString = JSON.stringify(response.data, null, 2);
      const htmlContent = `<pre style="white-space: pre-wrap; font-family: monospace; font-size: 13px;">${jsonString}</pre>`;
      setSelectedReportHtml(htmlContent);

      const popupHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${reportTitle}</title>
  <style>
    body { font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 16px; background: #f8fafc; color: #0f172a; }
    h1 { font-size: 18px; margin-bottom: 12px; }
    pre { background: #0b1120; color: #e5e7eb; padding: 12px; border-radius: 8px; overflow: auto; }
  </style>
</head>
<body>
  <h1>${reportTitle}</h1>
  ${htmlContent}
</body>
</html>`;

      // Also open in a separate browser window for instant viewability
      if (typeof window !== 'undefined') {
        const popup = window.open('', '_blank', 'width=1000,height=800,scrollbars=yes');
        if (popup) {
          popup.document.write(popupHtml);
          popup.document.close();
        } else {
          console.warn('Popup was blocked by the browser.');
        }
      }

      // Cache the rendered content so the same report can be viewed offline
      offlineService.setCachedData(cacheKey, {
        title: reportTitle,
        html: htmlContent,
        popupHtml,
        raw: response.data,
      });
    } catch (error) {
      console.error('Report View Error', error);
      alert('Failed to load report. Please try again.');
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleUploadTimetable = async () => {
    if (!ttFile || !ttYear || !ttSem || !ttSection) {
      alert('Please select year, semester, section and choose a file.');
      return;
    }

    if (!isOnline) {
      alert(
        'You are currently offline. Timetable upload requires an active internet connection so that the server can parse and store allocations.',
      );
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
        alert('Timetable processed and allocations saved.');
        await fetchDashboardData(adminDept, true);
      } else {
        alert(res.data.message || 'Failed to process timetable.');
      }
    } catch (err) {
      console.error('Timetable upload error', err);
      alert('Error while processing timetable.');
    } finally {
      setIsUploadingTt(false);
    }
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      localStorage.clear();
      navigate('/login');
    }
  };

  const handleAdminTakeAttendance = (course) => {
    const courseForAttendance = {
      course_code: course.code,
      course_name: course.name,
      year: course.year,
      branch: course.dept || course.branch || adminDept,
      department: course.dept || course.department || adminDept,
      sem: course.sem,
      section: course.section || '',
    };

    navigate('/take-attendance', { state: { course: courseForAttendance } });
  };

  // Filters
  const filteredFaculty = facultyList.filter((f) =>
    (f.name || '').toLowerCase().includes(searchTerm.toLowerCase()),
  );
  const filteredStudents = studentList.filter((s) =>
    (s.name || '').toLowerCase().includes(searchTerm.toLowerCase()),
  );
  const filteredCourses = courseList.filter((c) =>
    (c.name || '').toLowerCase().includes(searchTerm.toLowerCase()),
  );

  const stats = [
    {
      title: 'Dept Faculty',
      value: dashboardData.stats.faculty || facultyList.length,
      icon: Users,
      color: 'text-indigo-500',
      bg: 'bg-indigo-500/10',
    },
    {
      title: 'Dept Students',
      value: dashboardData.stats.students || studentList.length,
      icon: GraduationCap,
      color: 'text-teal-500',
      bg: 'bg-teal-500/10',
    },
    {
      title: 'Active Courses',
      value: dashboardData.stats.courses || courseList.length,
      icon: BookOpen,
      color: 'text-violet-500',
      bg: 'bg-violet-500/10',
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

  // === Derived datasets for charts ===
  const sectionChartData = sectionStats.map((sec) => ({
    section: `SEC ${sec.section}`,
    avgAttendance: Number(sec.avgAttendance || 0),
    strength: Number(sec.strength || 0),
  }));

  const overallAttendance = Number(classStats.avgAttendance || 0);
  const overallAttendanceClamped = Math.min(Math.max(overallAttendance, 0), 100);
  const overallBunkPercent = 100 - overallAttendanceClamped;

  const overallAttendancePieData = [
    {
      name: 'Present %',
      value: Number(overallAttendanceClamped.toFixed(1)),
    },
    {
      name: 'Bunk %',
      value: Number(overallBunkPercent.toFixed(1)),
    },
  ];

  const periodChartData = periodStats.map((p, idx) => {
    const present = Number(p.percent || 0);
    const clampedPresent = Math.min(Math.max(present, 0), 100);
    const absent = 100 - clampedPresent;
    const label =
      p.periodNumber != null
        ? `P${p.periodNumber}`
        : p.label || p.time || `P${idx + 1}`;
    return {
      key: `${label}-${p.time || idx}`,
      period: label,
      present: Number(clampedPresent.toFixed(1)),
      absent: Number(absent.toFixed(1)),
    };
  });

  const periodBunkPieData = periodChartData
    .filter((p) => p.absent > 0)
    .map((p) => ({ name: p.period, value: p.absent }));

  // Monthly peak hour analytics (derived from periodStats over the month)
  let monthlyPeakPresent = null;
  let monthlyPeakAbsent = null;
  let monthlyAvgPresent = null;

  if (isMonthlyAnalytics && periodStats && periodStats.length > 0) {
    let sumPresent = 0;
    let countPresent = 0;

    periodStats.forEach((p, idx) => {
      const present = Number(p.percent || 0);
      if (!Number.isFinite(present)) return;
      sumPresent += present;
      countPresent += 1;

      const label =
        p.periodNumber != null
          ? `P${p.periodNumber}`
          : p.label || p.time || `P${idx + 1}`;

      const baseInfo = {
        label,
        time: p.time || p.start_time || '',
        percent: present,
      };

      if (!monthlyPeakPresent || present > monthlyPeakPresent.percent) {
        monthlyPeakPresent = baseInfo;
      }

      const absent = 100 - present;
      if (!monthlyPeakAbsent || absent > monthlyPeakAbsent.absentPercent) {
        monthlyPeakAbsent = {
          ...baseInfo,
          absentPercent: absent,
        };
      }
    });

    if (countPresent > 0) {
      monthlyAvgPresent = sumPresent / countPresent;
    }
  }

  const currentNavItem = navItems.find((item) => item.id === activeTab);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-500 dark:text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex font-sans text-slate-900 dark:text-slate-200 selection:bg-indigo-100 dark:selection:bg-indigo-500/30 overflow-hidden relative transition-colors duration-300">
      {/* subtle background accents - updated to pastel premium colors */}
      <div
        className={`pointer-events-none fixed -top-20 -left-32 h-80 w-80 rounded-full blur-[110px] opacity-20 ${
          isDarkMode ? 'bg-indigo-500' : 'bg-indigo-200'
        }`}
      />
      <div
        className={`pointer-events-none fixed -bottom-24 -right-40 h-80 w-80 rounded-full blur-[110px] opacity-20 ${
          isDarkMode ? 'bg-rose-500' : 'bg-rose-200'
        }`}
      />

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden md:flex fixed top-0 left-0 z-40 h-screen w-64 bg-white/90 dark:bg-slate-950/90 backdrop-blur-lg border-r border-slate-200/80 dark:border-slate-800 flex-col shadow-sm">
        <div className="px-5 py-4 flex items-center gap-3 border-b border-slate-200/80 dark:border-slate-800">
          <div className="h-9 w-9 bg-indigo-50 dark:bg-white/5 rounded-lg flex items-center justify-center border border-indigo-100 dark:border-white/10">
            <img
              src="/logo-small.png"
              alt="Logo"
              className="h-6 w-auto object-contain"
            />
          </div>
          <div className="flex flex-col">
            <span className="font-semibold text-slate-900 dark:text-white tracking-tight text-base leading-tight">
              MIC Admin
            </span>
            <span className="text-[10px] text-indigo-500 dark:text-indigo-400 uppercase tracking-[0.18em] font-semibold">
              {adminDept}
            </span>
          </div>
        </div>

        <div className="px-4 py-4 flex-1 overflow-y-auto">
          <div className="text-[11px] text-slate-500 dark:text-slate-400 uppercase tracking-[0.18em] font-semibold mb-2">
            Navigation
          </div>
          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <NavItem
                key={item.id}
                icon={item.icon}
                label={item.label}
                isActive={activeTab === item.id}
                onClick={() => setActiveTab(item.id)}
              />
            ))}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-200/80 dark:border-slate-800 flex flex-col gap-2">
          <Button
            variant="outline"
            className="w-full justify-start gap-2.5 text-sm border-slate-200 dark:border-slate-700"
            onClick={() => navigate('/faculty-dashboard')}
          >
            <Users className="h-4 w-4" />
            Faculty Dashboard
          </Button>
          <Button
            variant="ghost"
            className="w-full justify-start text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 gap-2.5 text-sm"
            onClick={handleLogout}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </aside>

      {/* MOBILE NAVBAR (Floating Capsule iOS Style) */}
      <div
        className="md:hidden fixed z-50 left-3 right-3 pointer-events-none transition-all duration-300 ease-in-out"
        style={{ bottom: 'calc(1.25rem + env(safe-area-inset-bottom))' }}
      >
        <div className="pointer-events-auto bg-white/80 dark:bg-slate-900/80 backdrop-blur-2xl border border-white/50 dark:border-slate-700/50 shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] dark:shadow-[0_10px_40px_-10px_rgba(0,0,0,0.7)] rounded-full p-1.5 flex justify-between items-center max-w-md mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            // Shorten mobile labels to perfectly fit 6 items in the capsule
            const mobileLabel = item.label.replace(' Analytics', '');
            
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center flex-1 h-12 rounded-full transition-all duration-500 ease-out touch-manipulation ${
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400 scale-105'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                }`}
              >
                {isActive && (
                  <div className="absolute inset-1 bg-indigo-100/60 dark:bg-indigo-500/20 rounded-full -z-10 shadow-inner" />
                )}
                <Icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? '-translate-y-0.5' : ''}`} />
                <span className={`text-[9px] font-bold tracking-wide transition-all duration-300 ${isActive ? 'opacity-100 translate-y-0.5' : 'opacity-70 mt-1'}`}>
                  {mobileLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* MAIN CONTENT */}
      <main className="flex-1 md:ml-64 h-screen relative w-full flex flex-col pb-14 md:pb-0">
        {/* MOBILE HEADER */}
        <div className="w-full sticky top-0 z-30 bg-slate-50/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
          <div className="md:hidden flex items-center justify-between px-4 py-3 mt-8">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 bg-indigo-50 dark:bg-white/5 rounded-lg flex items-center justify-center border border-slate-200 dark:border-slate-700">
                <img
                  src="/logo-small.png"
                  alt="Logo"
                  className="h-6 w-auto object-contain"
                />
              </div>
              <div>
                <span className="font-semibold text-slate-900 dark:text-white text-base leading-tight block">
                  MIC Admin
                </span>
                <span className="text-[10px] text-indigo-500 dark:text-indigo-400 uppercase tracking-[0.18em] font-semibold">
                  {adminDept}
                </span>
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => navigate('/faculty-dashboard')}
                className="p-2 rounded-full border bg-white dark:bg-white/5 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              >
                <Users className="h-4 w-4" />
              </button>
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                title="Refresh Page"
                className="p-2 rounded-full border bg-white dark:bg-white/5 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw
                  className={`h-4 w-4 ${
                    isRefreshing ? 'animate-spin' : ''
                  }`}
                />
              </button>
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full border bg-white dark:bg-white/5 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-amber-400"
              >
                {isDarkMode ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
              <button
                onClick={handleLogout}
                className="p-2 bg-rose-50 text-rose-500 rounded-full hover:bg-rose-100 border border-rose-100"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* DESKTOP HEADER */}
          <header className="hidden md:flex justify-between items-center px-6 py-4">
            <div>
              <h1 className="text-2xl font-semibold text-slate-900 dark:text-white tracking-tight">
                {activeTab === 'overview'
                  ? `${adminDept} Dashboard`
                  : currentNavItem?.label || 'Dashboard'}
              </h1>
              <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
                Managing data for <strong>{adminDept}</strong> Department.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                title="Refresh Page"
                className="p-2.5 rounded-full border bg-white dark:bg-white/5 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw
                  className={`h-4 w-4 ${
                    isRefreshing ? 'animate-spin' : ''
                  }`}
                />
              </button>
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-full border bg-white dark:bg-white/5 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-amber-400 hover:bg-slate-50 dark:hover:bg-white/10"
              >
                {isDarkMode ? (
                  <Sun className="h-4 w-4" />
                ) : (
                  <Moon className="h-4 w-4" />
                )}
              </button>
            </div>
          </header>
        </div>

        <div className="flex-1 overflow-y-auto px-4 md:px-8 py-4 md:py-6 pb-24 md:pb-8 space-y-6">
          {/* 1. OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-xl font-semibold text-slate-900 dark:text-white">
                    Welcome back
                  </CardTitle>
                  <CardDescription className="text-sm">
                    Overview of the {adminDept} department at a glance.
                  </CardDescription>
                </CardHeader>
              </Card>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {stats.map((stat, index) => {
                  const Icon = stat.icon;
                  return (
                    <Card
                      key={index}
                      className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 transition-colors"
                    >
                      <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-[0.18em]">
                          {stat.title}
                        </CardTitle>
                        <div className={`p-1.5 rounded-md ${stat.bg}`}>
                          <Icon className={`h-4 w-4 ${stat.color}`} />
                        </div>
                      </CardHeader>
                      <CardContent>
                        <div className="text-2xl font-semibold text-slate-900 dark:text-white">
                          {stat.value}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          Current academic year
                        </p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          )}

          {/* 2. STUDENTS */}
          {activeTab === 'students' && (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row justify-between gap-3 items-start md:items-center">
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Search students"
                    className="pl-9 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-sm"
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
              </div>
              <DataTable
                headers={['Roll No', 'Name', 'Year', 'Department', 'Actions']}
                rows={filteredStudents.map((s) => [
                  <span className="font-mono text-indigo-500 text-sm" key="id">
                    {s.id}
                  </span>,
                  <span
                    className="font-medium text-slate-900 dark:text-white text-sm"
                    key="name"
                  >
                    {s.name}
                  </span>,
                  `${s.year} Year`,
                  s.dept,
                  <div className="relative" key="actions">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 hover:bg-slate-100 dark:hover:bg-slate-800"
                      onClick={() =>
                        setOpenStudentMenu(
                          openStudentMenu === s.id ? null : s.id,
                        )
                      }
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                    {openStudentMenu === s.id && (
                      <div
                        className="absolute right-0 z-10 mt-1 w-40 origin-top-right rounded-md bg-white dark:bg-slate-900 shadow-md border border-slate-200 dark:border-slate-700"
                        onMouseLeave={() => setOpenStudentMenu(null)}
                      >
                        <button
                          className="text-slate-700 dark:text-slate-200 block w-full px-3 py-2 text-left text-sm hover:bg-slate-50 dark:hover:bg-slate-800"
                          onClick={() => handleViewAttendance(s)}
                        >
                          View attendance
                        </button>
                      </div>
                    )}
                  </div>,
                ])}
                emptyMessage="No students found."
              />
            </div>
          )}

          {/* 3. COURSES */}
          {activeTab === 'courses' && (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row justify-between gap-3 items-start md:items-center">
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    placeholder="Search courses"
                    className="pl-9 bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-sm"
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Button className="gap-2 w-full md:w-auto h-10 text-sm">
                  <Plus className="h-4 w-4" /> Add Course
                </Button>
              </div>
              <DataTable
                headers={['Code', 'Course Name', 'Year', 'Semester', 'Actions']}
                rows={filteredCourses.map((c) => [
                  <span
                    className="font-mono text-violet-500 text-sm"
                    key="code"
                  >
                    {c.code}
                  </span>,
                  <span
                    className="font-medium text-slate-900 dark:text-white text-sm"
                    key="name"
                  >
                    {c.name}
                  </span>,
                  `${c.year} Year`,
                  `Sem ${c.sem}`,
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 rounded-md text-xs border-slate-200 dark:border-slate-700"
                    onClick={() => handleAdminTakeAttendance(c)}
                    key="btn"
                  >
                    Take attendance
                  </Button>,
                ])}
                emptyMessage="No courses found."
              />
            </div>
          )}

          {/* 4. REPORTS */}
          {activeTab === 'reports' && (
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Attendance Reports
                </h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Daily Report */}
                <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start mb-2">
                      <div className="p-2.5 rounded-lg bg-indigo-500/10 ring-1 ring-indigo-500/15">
                        <FileText className="h-6 w-6 text-indigo-400" />
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 uppercase tracking-[0.16em]">
                        Automated
                      </span>
                    </div>
                    <CardTitle className="text-base text-slate-900 dark:text-white">
                      Daily Report
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Generate consolidated attendance for today across active
                      courses in {adminDept}.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                          Year
                        </label>
                        <select
                          className="w-full py-2 px-3 rounded-md text-sm outline-none border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                          value={dailyReportYear}
                          onChange={(e) => setDailyReportYear(e.target.value)}
                        >
                          <option
                            value=""
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            All Years
                          </option>
                          <option
                            value="1"
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            1st Year
                          </option>
                          <option
                            value="2"
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            2nd Year
                          </option>
                          <option
                            value="3"
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            3rd Year
                          </option>
                          <option
                            value="4"
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            4th Year
                          </option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                          Section
                        </label> 
                        <select 
                          className="w-full py-2 px-3 rounded-md text-sm outline-none border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                          value={dailyReportSection}
                          onChange={(e) =>
                            setDailyReportSection(e.target.value)
                          }
                        >
                          <option
                            value=""
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            All Sections
                          </option>
                          {['A', 'B', 'C', 'D', 'E', 'F'].map((sec) => (
                            <option
                              key={sec}
                              value={sec}
                              className={
                                isDarkMode ? 'text-black' : 'text-slate-900'
                              }
                            >
                              {sec}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <Button
                      className="w-full h-10 text-sm gap-2 bg-white dark:bg-slate-950 hover:bg-indigo-50 dark:hover:bg-indigo-600 dark:hover:text-white text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                      onClick={() => handleViewReport('Daily')}
                      disabled={generatingReport}
                    >
                      <FileText className="h-4 w-4" />
                      {generatingReport
                        ? 'Loading...'
                        : "View today's report"}
                    </Button>
                  </CardContent>
                </Card>

                {/* Custom Report */}
                <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <CardHeader className="pb-3">
                    <div className="flex justify-between items-start mb-2">
                      <div className="p-2.5 rounded-lg bg-violet-500/10 ring-1 ring-violet-500/15">
                        <Filter className="h-6 w-6 text-violet-400" />
                      </div>
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded border bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700 uppercase tracking-[0.16em]">
                        Custom
                      </span>
                    </div>
                    <CardTitle className="text-base text-slate-900 dark:text-white">
                      Customised Report
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Select filters to analyze attendance trends over a range.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                          Start Date
                        </label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            type="date"
                            className="w-full pl-9 pr-3 py-2 rounded-md text-sm outline-none border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                            value={customStartDate}
                            onChange={(e) =>
                              setCustomStartDate(e.target.value)
                            }
                          />
                        </div>
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                          End Date
                        </label>
                        <div className="relative">
                          <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                          <input
                            type="date"
                            className="w-full pl-9 pr-3 py-2 rounded-md text-sm outline-none border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                            value={customEndDate}
                            onChange={(e) => setCustomEndDate(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                          Year
                        </label>
                        <select
                          className="w-full py-2 px-3 rounded-md text-sm outline-none border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                          value={reportYear}
                          onChange={(e) => setReportYear(e.target.value)}
                        >
                          <option
                            value=""
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            All Years
                          </option>
                          <option
                            value="1"
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            1st Year
                          </option>
                          <option
                            value="2"
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            2nd Year
                          </option>
                          <option
                            value="3"
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            3rd Year
                          </option>
                          <option
                            value="4"
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            4th Year
                          </option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                          Section
                        </label>
                        <select
                          className="w-full py-2 px-3 rounded-md text-sm outline-none border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                          value={reportSection}
                          onChange={(e) => setReportSection(e.target.value)}
                        >
                          <option
                            value=""
                            className={
                              isDarkMode ? 'text-black' : 'text-slate-900'
                            }
                          >
                            All Sections
                          </option>
                          {['A', 'B', 'C', 'D', 'E', 'F'].map((sec) => (
                            <option
                              key={sec}
                              value={sec}
                              className={
                                isDarkMode ? 'text-black' : 'text-slate-900'
                              }
                            >
                              {sec}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <Button
                      className="w-full h-10 text-sm gap-2 bg-white dark:bg-slate-950 hover:bg-violet-50 dark:hover:bg-violet-600 dark:hover:text-white text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                      onClick={() => handleViewReport('custom')}
                      disabled={generatingReport}
                    >
                      <FileText className="h-4 w-4" />
                      {generatingReport ? 'Loading...' : 'View report'}
                    </Button>
                  </CardContent>
                </Card>
              </div>

              {/* Timetable Upload */}
              <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base">Upload timetable (🚧UNDER CONSTRUCTION🚧)</CardTitle>
                  <CardDescription className="text-xs">
                    Upload a timetable CSV or Excel file to automatically create
                    faculty allocations.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div>
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                        Year
                      </label>
                      <select
                        className="w-full py-2 px-3 rounded-md text-sm outline-none border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                        value={ttYear}
                        onChange={(e) => setTtYear(e.target.value)}
                      >
                        <option value="">Select year</option>
                        <option value="1">1st Year</option>
                        <option value="2">2nd Year</option>
                        <option value="3">3rd Year</option>
                        <option value="4">4th Year</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                        Semester
                      </label>
                      <select
                        className="w-full py-2 px-3 rounded-md text-sm outline-none border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                        value={ttSem}
                        onChange={(e) => setTtSem(e.target.value)}
                      >
                        <option value="">Select sem</option>
                        <option value="1">Sem 1</option>
                        <option value="2">Sem 2</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                        Section
                      </label>
                      <select
                        className="w-full py-2 px-3 rounded-md text-sm outline-none border bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                        value={ttSection}
                        onChange={(e) => setTtSection(e.target.value)}
                      >
                        <option value="">Select section</option>
                        {['A', 'B', 'C', 'D', 'E', 'F'].map((sec) => (
                          <option key={sec} value={sec}>
                            {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-[0.16em] font-semibold">
                      Timetable file (CSV / Excel)
                    </label>
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={(e) =>
                        setTtFile(e.target.files?.[0] || null)
                      }
                      className="w-full text-sm text-slate-700 dark:text-slate-300"
                    />
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      Required columns: day, period, course_code, course_name,
                      faculty_name.
                    </p>
                  </div>
                  <Button
                    className="w-full md:w-auto h-9 text-sm"
                    disabled={
                      !ttFile || !ttYear || !ttSem || !ttSection || isUploadingTt
                    }
                    onClick={handleUploadTimetable}
                  >
                    {isUploadingTt
                      ? 'Processing…'
                      : 'Upload & allocate faculty'}
                  </Button>
                </CardContent>
              </Card>

              {/* Report viewer */}
              {selectedReportHtml && (
                <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base">
                      {selectedReportTitle}
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Rendered below for quick review.
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div
                      className="prose dark:prose-invert max-w-none text-sm"
                      dangerouslySetInnerHTML={{ __html: selectedReportHtml }}
                    />
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {/* 5. ANALYTICS TAB  sketch-style overview */}
          {(activeTab === 'analytics-daily' || activeTab === 'analytics-monthly')
            ? isDepartmentAnalyticsLoading ? (
              <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-500" />
              </div>
            ) : (
              <div className="space-y-6">
                {/* Global Filters & Class analytics */}
                <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <CardHeader className="pb-3 border-b border-slate-100 dark:border-slate-800/60">
                    <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                      <div>
                        <CardTitle className="text-base">
                          {isMonthlyAnalytics ? 'Monthly analytics' : 'Daily analytics'}
                        </CardTitle>
                        <CardDescription className="text-xs mt-1">
                          {isMonthlyAnalytics
                            ? 'Month-wise snapshot of attendance and at-risk students.'
                            : "Today's snapshot of attendance and at-risk students."}
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        {isMonthlyAnalytics ? (
                          <input
                            type="month"
                            className="border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                            value={analyticsMonth}
                            onChange={(e) => setAnalyticsMonth(e.target.value)}
                          />
                        ) : (
                          <div className="px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-900">
                            Today • {new Date().toLocaleDateString()}
                          </div>
                        )}
                        
                        {/* Year Segmented Control */}
                        <div className="flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
                          {['1', '2', '3', '4'].map((y) => (
                            <button
                              key={y}
                              onClick={() => setSelectedYear(y)}
                              className={`px-3 py-1 text-xs font-semibold rounded-sm transition-all ${
                                selectedYear === y 
                                  ? 'bg-white dark:bg-slate-950 text-indigo-600 shadow-sm' 
                                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                              }`}
                            >
                              Yr {y}
                            </button>
                          ))}
                        </div>

                        {/* Section Segmented Control */}
                        <div className="flex p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700 overflow-x-auto max-w-full">
                          <button
                            onClick={() => setSelectedAnalyticsSection(null)}
                            className={`px-3 py-1 text-xs font-semibold rounded-sm transition-all whitespace-nowrap ${
                              !selectedAnalyticsSection 
                                ? 'bg-white dark:bg-slate-950 text-violet-600 shadow-sm' 
                                : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                            }`}
                          >
                            All Sec
                          </button>
                          {['A', 'B', 'C', 'D', 'E', 'F'].map((sec) => (
                            <button
                              key={sec}
                              onClick={() => setSelectedAnalyticsSection(sec)}
                              className={`px-3 py-1 text-xs font-semibold rounded-sm transition-all whitespace-nowrap ${
                                selectedAnalyticsSection === sec 
                                  ? 'bg-white dark:bg-slate-950 text-violet-600 shadow-sm' 
                                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                              }`}
                            >
                              {sec}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                          Total students
                        </p>
                        <p className="mt-1 text-2xl font-semibold">
                          {classStats.totalStudents}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          Enrolled in Year {selectedYear} {selectedAnalyticsSection && `(Sec ${selectedAnalyticsSection})`}
                        </p>
                      </div>
                      <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                          Avg attendance
                        </p>
                        <p className="mt-1 text-2xl font-semibold text-teal-500">
                          {Number(classStats.avgAttendance || 0).toFixed(1)}%
                        </p>
                      </div>
                      <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800">
                        <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                          At-risk students
                        </p>
                        <p className="mt-1 text-2xl font-semibold text-rose-500">
                          {classStats.atRiskCount}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                          &lt; {isMonthlyAnalytics ? '60%' : '75%'} overall attendance (approx)
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Visual analytics (daily / monthly charts) */}
                <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <CardHeader className="pb-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                    <div>
                      <CardTitle className="text-base">
                        Visual analytics
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {isMonthlyAnalytics
                          ? 'Period-wise average attendance and overall bunk percentage for the month.'
                          : 'Section-wise trends and overall bunk percentage for today.'}
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      
                      {/* Dynamic Bar chart */}
                      <div className="h-64 w-full relative">
                        {isDailyAnalytics && sectionChartData.length > 0 ? (
                          <ResponsiveContainer width="99%" height={250}>
                            <BarChart
                              data={sectionChartData}
                              margin={{ top: 8, right: 8, left: -16, bottom: 8 }}
                            >
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke={isDarkMode ? '#1e293b' : '#e2e8f0'}
                                vertical={false}
                              />
                              <XAxis
                                dataKey="section"
                                stroke={isDarkMode ? '#cbd5f5' : '#64748b'}
                                tick={{ fontSize: 11 }}
                              />
                              <YAxis
                                yAxisId="left"
                                stroke={isDarkMode ? '#cbd5f5' : '#64748b'}
                                tick={{ fontSize: 11 }}
                                domain={[0, 100]}
                                tickFormatter={(v) => `${v}%`}
                              />
                              <YAxis
                                yAxisId="right"
                                orientation="right"
                                stroke={isDarkMode ? '#cbd5f5' : '#64748b'}
                                tick={{ fontSize: 11 }}
                              />
                              <Tooltip
                                formatter={(value, name) => {
                                  if (name === "strength") return [value, 'Total Students'];
                                  return [`${value}%`, 'Avg attendance'];
                                }}
                                cursor={{ fill: isDarkMode ? '#020617' : '#f1f5f9', opacity: 0.7 }}
                              />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Bar
                                yAxisId="left"
                                dataKey="avgAttendance"
                                name="Avg attendance (%)"
                                fill="#818cf8"
                                radius={[4, 4, 0, 0]}
                              />
                              <Bar
                                yAxisId="right"
                                dataKey="strength"
                                name="Total Students"
                                fill="#cbd5e1"
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : isMonthlyAnalytics && periodStats.length > 0 ? (
                          <ResponsiveContainer width="99%" height={250}>
                            <BarChart
                              data={periodStats}
                              margin={{ top: 8, right: 8, left: -16, bottom: 8 }}
                            >
                              <CartesianGrid
                                strokeDasharray="3 3"
                                stroke={isDarkMode ? '#1e293b' : '#e2e8f0'}
                                vertical={false}
                              />
                              <XAxis
                                dataKey="label"
                                stroke={isDarkMode ? '#cbd5f5' : '#64748b'}
                                tick={{ fontSize: 11 }}
                              />
                              <YAxis
                                stroke={isDarkMode ? '#cbd5f5' : '#64748b'}
                                tick={{ fontSize: 11 }}
                                domain={[0, 100]}
                                tickFormatter={(v) => `${v}%`}
                              />
                              <Tooltip
                                formatter={(value, name) => [`${value}%`, 'Avg Attendance']}
                                cursor={{ fill: isDarkMode ? '#020617' : '#f1f5f9', opacity: 0.7 }}
                              />
                              <Legend wrapperStyle={{ fontSize: 11 }} />
                              <Bar
                                dataKey="percent"
                                name="Avg Attendance (%)"
                                fill="#a78bfa"
                                radius={[4, 4, 0, 0]}
                              />
                            </BarChart>
                          </ResponsiveContainer>
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-md">
                            No chart data available for the selected filters.
                          </div>
                        )}
                      </div>

                      {/* Pie chart: overall present vs bunk */}
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="99%" height={250}>
                          <PieChart>
                            <Pie
                              data={overallAttendancePieData}
                              dataKey="value"
                              nameKey="name"
                              innerRadius={50}
                              outerRadius={70}
                              paddingAngle={2}
                            >
                              {overallAttendancePieData.map((entry, index) => (
                                <Cell
                                  key={`overall-slice-${index}`}
                                  fill={PIE_COLORS[index % PIE_COLORS.length]}
                                />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value, name) => [`${value}%`, name]} />
                            <Legend
                              layout="vertical"
                              align="right"
                              verticalAlign="middle"
                              wrapperStyle={{ fontSize: 11 }}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400 text-center">
                          Overall bunk percentage is approximately
                          <span className="font-semibold"> {overallBunkPercent.toFixed(1)}%</span>.
                        </p>
                      </div>
                      </div>
                  </CardContent>
                </Card>

                {/* Monthly peak hour summary (only in monthly analytics) */}
                {isMonthlyAnalytics && monthlyPeakPresent && monthlyPeakAbsent && (
                  <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                    <CardHeader className="pb-3 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
                      <div>
                        <CardTitle className="text-base">Peak hours</CardTitle>
                        <CardDescription className="text-xs">
                          Best and worst performing periods across the selected month.
                        </CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                        <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800">
                          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                            Peak attendance period
                          </p>
                          <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                            {monthlyPeakPresent.label}{' '}
                            {monthlyPeakPresent.time && `(${monthlyPeakPresent.time})`}
                          </p>
                          <p className="text-xs text-teal-500 mt-1">
                            {monthlyPeakPresent.percent.toFixed(1)}% present
                          </p>
                        </div>
                        <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800">
                          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                            Peak bunking period
                          </p>
                          <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                            {monthlyPeakAbsent.label}{' '}
                            {monthlyPeakAbsent.time && `(${monthlyPeakAbsent.time})`}
                          </p>
                          <p className="text-xs text-rose-500 mt-1">
                            {monthlyPeakAbsent.absentPercent.toFixed(1)}% absent
                          </p>
                        </div>
                        {monthlyAvgPresent !== null && (
                          <div className="p-3 rounded-md border border-slate-200 dark:border-slate-800">
                            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                              Average period attendance
                            </p>
                            <p className="mt-2 text-2xl font-semibold text-slate-900 dark:text-slate-100">
                              {monthlyAvgPresent.toFixed(1)}%
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                              Across all recorded periods in the month
                            </p>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Section performance - Only shown in Daily */}
                {isDailyAnalytics && (
                  <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                    <CardHeader className="pb-3 flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base">
                          Section performance
                        </CardTitle>
                        <CardDescription className="text-[11px] mt-0.5">
                          Detailed breakdown for active sections today.
                        </CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent>
                      {sectionStats.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {sectionStats.map((sec) => (
                            <button
                              type="button"
                              key={sec.section}
                              onClick={() => setSelectedAnalyticsSection(sec.section)}
                              className={`text-left p-3 rounded-md border transition-colors w-full ${
                                selectedAnalyticsSection === sec.section
                                  ? 'border-indigo-500/70 bg-indigo-50 dark:bg-indigo-500/10'
                                  : 'border-slate-200 dark:border-slate-800 bg-transparent hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              }`}
                            >
                              <div className="flex justify-between items-center mb-1">
                                <p className="text-sm font-semibold">
                                  SEC {sec.section}
                                </p>
                                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                  {sec.trendLabel}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                Attendance
                              </p>
                              <div className="mt-1 flex items-center gap-2">
                                <div className="flex-1 h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      sec.avgAttendance >= 80
                                        ? 'bg-teal-400'
                                        : sec.avgAttendance >= 70
                                        ? 'bg-amber-400'
                                        : 'bg-rose-400'
                                    }`}
                                    style={{ width: `${sec.avgAttendance}%` }}
                                  />
                                </div>
                                <span className="text-xs font-semibold">
                                  {sec.avgAttendance.toFixed(1)}%
                                </span>
                              </div>
                              <div className="mt-2 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                                <span>{sec.strength} strength</span>
                                <span>{sec.lowCount} low attendance</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-slate-500 dark:text-slate-400">
                          No section analytics available for the selected filters.
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Period-wise distribution */}
                <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <CardHeader className="pb-3 flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">
                        Period-wise distribution
                      </CardTitle>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        Tap a period to view absentees. Labels use Period 1, Period 2, etc.
                      </p>
                    </div>
                    {selectedAnalyticsSection && (
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        For section {selectedAnalyticsSection} ({
                          isMonthlyAnalytics ? 'selected month' : 'today'
                        })
                      </span>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {periodStats.map((p) => (
                      <button
                        key={`${p.time}-${p.label}`}
                        type="button"
                        onClick={() => handleViewPeriodAbsentees(p)}
                        className="w-full text-left"
                      >
                        <div className="flex justify-between text-xs mb-1">
                          <span>
                            {p.periodNumber != null ? `Period ${p.periodNumber}` : p.label}{' '}
                            ({p.time})
                          </span>
                          <span>{p.percent.toFixed(1)}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-indigo-400"
                            style={{ width: `${p.percent}%` }}
                          />
                        </div>
                      </button>
                    ))}
                  </CardContent>
                </Card>

                {/* Student clusters (K-Means) */}
                <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                  <CardHeader className="pb-3 flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base">
                        Student clusters (K-Means)
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Automatically groups students into clusters based on overall attendance.
                      </CardDescription>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {kmeansClusters && kmeansClusters.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        {kmeansClusters.map((cl, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-md border border-slate-200 dark:border-slate-800"
                          >
                            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-[0.16em]">
                              {cl.label} cluster
                            </p>
                            <p className="mt-1 text-2xl font-semibold">
                              {cl.centroid.toFixed(1)}%
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                              {cl.size} students
                            </p>
                            {cl.sample && cl.sample.length > 0 && (
                              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                                e.g. {cl.sample.join(', ')}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-sm text-slate-500 dark:text-slate-400">
                        Not enough data to compute clusters yet.
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Bunkers / High Risk Students Card */}
                {(isDailyAnalytics || isMonthlyAnalytics) && (
                  <Card className="bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800">
                    <CardHeader className="pb-3 flex items-center justify-between">
                      <div>
                        <CardTitle className="text-base">
                          {isMonthlyAnalytics ? 'High-Risk Students' : 'Bunkers in class (today)'}
                        </CardTitle>
                        <CardDescription className="text-xs">
                          {isMonthlyAnalytics 
                            ? `Students with >40% bunk rate in Year ${selectedYear}`
                            : `Students who attended the first period but were absent later.`}
                        </CardDescription>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {(!isMonthlyAnalytics && !selectedAnalyticsSection) ? (
                        <div className="text-sm text-slate-500 dark:text-slate-400 py-2">
                          Please select a specific section (A-F) from the top filter bar to view the bunkers list.
                        </div>
                      ) : isBunkersLoading ? (
                        <div className="flex items-center justify-center py-4">
                          <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
                        </div>
                      ) : bunkersList.length > 0 ? (
                        <ul className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                          {bunkersList.map((stu) => (
                            <li
                              key={stu.student_id}
                              className="py-2 flex items-center justify-between"
                            >
                              <div>
                                <p className="font-medium text-slate-900 dark:text-slate-100">
                                  {stu.student_name} {stu.section && <span className="text-xs text-slate-500 font-normal ml-1">(Sec {stu.section})</span>}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  <span className="font-mono">{stu.student_id}</span> • {' '}
                                  {isMonthlyAnalytics 
                                    ? <span className="text-rose-500 font-medium">Bunked: {stu.bunk_pct}% ({stu.periodsAbsent[0]})</span>
                                    : <span className="text-slate-600 dark:text-slate-300">Absent in: {stu.periodsAbsent
                                        .slice()
                                        .sort((a, b) => a - b)
                                        .map((pn) => `P${pn}`)
                                        .join(', ')}</span>
                                  }
                                </p>
                              </div>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <div className="text-sm text-slate-500 dark:text-slate-400">
                          {isMonthlyAnalytics ? 'No high-risk students found for the selected filters.' : 'No bunkers detected for this class so far today.'}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            ) : null}
        </div>

          {/* PERIOD ABSENTEES OVERLAY */}
        {isPeriodModalOpen && selectedPeriodDetail && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <Card className="w-full max-w-lg mx-4 bg-white dark:bg-slate-950 shadow-xl rounded-xl border border-slate-200 dark:border-slate-800 max-h-[80vh] flex flex-col">
              <CardHeader className="flex flex-row items-start justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3">
                <div>
                  <CardTitle className="text-sm text-slate-900 dark:text-white">
                    Absentees – {selectedPeriodDetail.time}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Section {selectedAnalyticsSection || '-'} • Year {selectedYear}
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full h-8 w-8 flex-shrink-0"
                  onClick={() => {
                    setIsPeriodModalOpen(false);
                    setSelectedPeriodDetail(null);
                  }}
                >
                  <X className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                </Button>
              </CardHeader>
              <CardContent className="p-4 overflow-y-auto flex-1">
                {isPeriodLoading ? (
                  <div className="flex justify-center items-center py-8">
                    <Loader2 className="h-5 w-5 animate-spin text-indigo-500" />
                  </div>
                ) : selectedPeriodDetail.absentees &&
                  selectedPeriodDetail.absentees.length > 0 ? (
                  <ul className="space-y-2 text-sm">
                    {selectedPeriodDetail.absentees.map((stu) => (
                      <li
                        key={stu.student_id}
                        className="flex justify-between items-center border-b border-slate-200 dark:border-slate-800 pb-1"
                      >
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {stu.student_name}
                        </span>
                        <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                          {stu.student_id}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-center py-6 text-slate-500 dark:text-slate-400 text-sm">
                    No absentees recorded for this period.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}

          {/* STUDENT ATTENDANCE OVERLAY */}
        {selectedStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
            <Card className="w-full max-w-md mx-4 bg-white dark:bg-slate-950 shadow-xl rounded-xl border border-slate-200 dark:border-slate-800">
              <CardHeader className="flex flex-row items-start justify-between border-b border-slate-200 dark:border-slate-800 px-4 py-3">
                <div>
                  <CardTitle className="text-sm text-slate-900 dark:text-white">
                    Attendance summary
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {selectedStudent.name} ({selectedStudent.id})
                  </CardDescription>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full h-8 w-8 flex-shrink-0"
                  onClick={() => setSelectedStudent(null)}
                >
                  <X className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                </Button>
              </CardHeader>
              <CardContent className="p-5">
                {isAttendanceLoading ? (
                  <div className="flex justify-center items-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-indigo-500" />
                  </div>
                ) : studentAttendanceSummary &&
                  !studentAttendanceSummary.error ? (
                  <div className="space-y-4">
                    <div className="text-center">
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Overall attendance
                      </p>
                      <p
                        className={`text-4xl font-semibold mt-1 ${
                          attendancePercentage >= 75
                            ? 'text-teal-500'
                            : attendancePercentage >= 60
                            ? 'text-amber-500'
                            : 'text-rose-500'
                        }`}
                      >
                        {attendancePercentage.toFixed(1)}%
                      </p>
                      {studentAttendanceSummary.statusLabel && (
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                          Status: {studentAttendanceSummary.statusLabel}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                      <div className="text-center p-3 rounded-md bg-slate-50 dark:bg-slate-900">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Present days
                        </p>
                        <p className="text-xl font-semibold text-teal-500">
                          {studentAttendanceSummary.studentpresentdays}
                        </p>
                      </div>
                      <div className="text-center p-3 rounded-md bg-slate-50 dark:bg-slate-900">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Total working days
                        </p>
                        <p className="text-xl font-semibold text-slate-900 dark:text-white">
                          {studentAttendanceSummary.collegeworkingdays}
                        </p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="text-center p-3 rounded-md bg-slate-50 dark:bg-slate-900">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Classes bunked
                        </p>
                        <p className="text-xl font-semibold text-rose-500">
                          {studentAttendanceSummary.absentDays ??
                            Math.max(
                              0,
                              (studentAttendanceSummary.collegeworkingdays || 0) -
                                (studentAttendanceSummary.studentpresentdays || 0),
                            )}
                        </p>
                      </div>
                      <div className="text-center p-3 rounded-md bg-slate-50 dark:bg-slate-900">
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          To reach 75% (est.)
                        </p>
                        <p className="text-xl font-semibold text-slate-900 dark:text-white">
                          {studentAttendanceSummary.requiredFor75 ?? 0}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-10 text-slate-500 dark:text-slate-400">
                    <List className="h-10 w-10 mx-auto opacity-40 mb-3" />
                    <p className="font-medium text-slate-700 dark:text-slate-300">
                      No records found
                    </p>
                    <p className="mt-1 text-xs">
                      {studentAttendanceSummary?.error ||
                        'No attendance records are available for this student.'}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

const NavItem = ({ icon: Icon, label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm transition-colors ${
      isActive
        ? 'bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-300 border border-indigo-100 dark:border-indigo-500/40'
        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
    }`}
  >
    <Icon
      className={`h-4 w-4 ${
        isActive
          ? 'text-indigo-600 dark:text-indigo-300'
          : 'text-slate-500 dark:text-slate-400'
      }`}
    />
    <span className="font-medium">{label}</span>
  </button>
);

const DataTable = ({ headers, rows, emptyMessage }) => (
  <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 overflow-x-auto">
    <table className="w-full text-left text-xs md:text-sm text-slate-600 dark:text-slate-300 min-w-[600px]">
      <thead className="bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-200 uppercase tracking-[0.16em] text-[10px] md:text-[11px] font-semibold">
        <tr>
          {headers.map((h, i) => (
            <th key={i} className="px-3 py-2">
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
        {rows.length > 0 ? (
          rows.map((row, i) => (
            <tr
              key={i}
              className="hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
            >
              {row.map((cell, j) => (
                <td key={j} className="px-3 py-2 align-middle">
                  {cell}
                </td>
              ))}
            </tr>
          ))
        ) : (
          <tr>
            <td
              colSpan={headers.length}
              className="px-4 py-6 text-center text-sm"
            >
              {emptyMessage}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  </div>
=======
import api from '../api';
import { useTheme } from './ThemeContext';
import { useNetworkStatus } from '../NetworkContext';
import offlineService from './offlineService';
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
    Download, 
    Filter,
    Loader2,
    Sun,
    Moon,
    Calendar,
    List,
    RefreshCw
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { 
    Card, 
    CardContent, 
    CardHeader, 
    CardTitle,
    CardDescription
} from './ui/card';

const AdminDashboard = () => {
    const navigate = useNavigate();
    const [activeTab, setActiveTab] = useState('overview');
    const [isLoading, setIsLoading] = useState(true);
    const { isDarkMode, toggleTheme } = useTheme();
    const { isOnline } = useNetworkStatus();

    // State for Real Data
    const [dashboardData, setDashboardData] = useState({
        stats: { faculty: 0, students: 0, courses: 0 },
        faculty: [],
        allocations: []
    });

    const [adminDept, setAdminDept] = useState("Loading...");
    
    // Initialize with Dummy Data for immediate visualization
    const [facultyList, setFacultyList] = useState([]);
    const [courseList, setCourseList] = useState([]); 
    const [studentList, setStudentList] = useState([]); 
    const [allocationList, setAllocationList] = useState([]); 
    const [openStudentMenu, setOpenStudentMenu] = useState(null);
    const [searchTerm, setSearchTerm] = useState(''); 

    // NEW: Student Attendance Overlay State
    const [selectedStudent, setSelectedStudent] = useState(null);
    const [studentAttendanceSummary, setStudentAttendanceSummary] = useState(null);
    const [isAttendanceLoading, setIsAttendanceLoading] = useState(false);
    const [attendancePercentage, setAttendancePercentage] = useState(0);

    // --- REPORT STATE ---
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');
    const [reportYear, setReportYear] = useState('');     // Custom Report Year
    const [reportSection, setReportSection] = useState(''); // Custom Report Section
    
    // NEW: Daily Report State
    const [dailyReportYear, setDailyReportYear] = useState('');
    const [dailyReportSection, setDailyReportSection] = useState('');
    
    const [generatingReport, setGeneratingReport] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    // Fetch Data on Component Mount
    useEffect(() => {
        const checkAuth = async () => {
            const storedUser = localStorage.getItem('user');
            if (!storedUser) {
                navigate('/login');
                return;
            }
            try {
                const userObj = JSON.parse(storedUser);
                // Check if role is admin
                if (userObj.role !== 'admin') {
                    navigate('/login');
                    return;
                }
                const dept = userObj.department || userObj.Department || "CSE"; 
                setAdminDept(dept);
                
                // Fetch initial data
                await fetchDashboardData(dept);
            } catch (e) {
                console.error("Auth Error", e);
                navigate('/login');
            }
        };
        checkAuth();
    }, [navigate]);

    // This effect handles the app coming back online
    useEffect(() => {
        if (isOnline && adminDept !== "Loading...") {
            fetchDashboardData(adminDept, true); // Force refresh when coming online
        }
    }, [isOnline, adminDept]);

    const fetchDashboardData = async (dept, bypassCache = false) => {
        const cacheKey = `dashboard_data_${dept}`;

        // 1. Load from cache if not bypassing
        if (!bypassCache) {
            const cachedData = offlineService.getCachedData(cacheKey);
            if (cachedData) {
                if (cachedData.stats) setDashboardData(prev => ({ ...prev, stats: cachedData.stats }));
                if (cachedData.facultyList) setFacultyList(cachedData.facultyList);
                if (cachedData.courseList) setCourseList(cachedData.courseList);
                if (cachedData.studentList) setStudentList(cachedData.studentList);
            }
        }

        // 2. If offline, stop here
        if (!isOnline) {
            setIsLoading(false);
            return;
        }

        // 3. Fetch from network
        try {
            const response = await api.get(`/get_dashboard_data.php?dept=${dept}`);
            
            if (response.data.status === 'success') {
                const data = response.data;
                const dataToCache = {};

                if (data.stats) { setDashboardData(prev => ({ ...prev, stats: data.stats })); dataToCache.stats = data.stats; }
                if (data.facultyList) { setFacultyList(data.facultyList); dataToCache.facultyList = data.facultyList; }
                if (data.courseList) { setCourseList(data.courseList); dataToCache.courseList = data.courseList; }
                if (data.studentList) { setStudentList(data.studentList); dataToCache.studentList = data.studentList; }

                // 4. Update cache with fresh data
                // Only cache if there's something to cache
                if (Object.keys(dataToCache).length > 0) {
                    offlineService.setCachedData(cacheKey, dataToCache);
                }
            }
        } catch (error) {
            console.error("API Error:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleViewAttendance = async (student) => {
        setOpenStudentMenu(null); // Close the dropdown menu
        setSelectedStudent(student);
        setIsAttendanceLoading(true);
        setStudentAttendanceSummary(null); // Clear previous data
        setAttendancePercentage(0); // Reset percentage

        try {
            // Use the correct endpoint from the user's request
            const response = await api.get(`/get_attendance_history.php?student_id=${student.id}`);
            
            if (response.data && response.data.status === 'success') {
                const summary = response.data.summary;
                setStudentAttendanceSummary(summary);

                if (summary && summary.college_working_days > 0) {
                    const percentage = (summary.student_present_days / summary.college_working_days) * 100;
                    setAttendancePercentage(percentage);
                }
            } else {
                console.error("Failed to fetch attendance summary:", response.data.message);
                setStudentAttendanceSummary({ error: response.data.message || "Failed to load data." });
            }
        } catch (error) {
            console.error("API Error fetching attendance summary:", error);
            setStudentAttendanceSummary({ error: "An API error occurred." });
        } finally {
            setIsAttendanceLoading(false);
        }
    };

    const handleRefresh = async () => {
        if (isRefreshing) return;
        setIsRefreshing(true);
        await fetchDashboardData(adminDept, true); // Pass true to bypass cache
        setIsRefreshing(false);
    };

    const handleGenerateReport = async (type) => {
        let url = '';
        
        // --- UPDATED LOGIC: Use separate endpoint for Custom reports ---
        if (type === 'custom') {
            if (!customStartDate || !customEndDate) {
                alert("Please select both start and end dates.");
                return;
            }
            // Use generate_custom_report.php
            url = `${process.env.REACT_APP_API_BASE_URL}/generate_custom_report.php?dept=${adminDept}`;
            url += `&start=${customStartDate}&end=${customEndDate}`;
            
            if (reportYear) url += `&year=${reportYear}`;
            if (reportSection) url += `&sec=${reportSection}`;
            
        } else if (type === 'Daily') {
            // Use generate_report.php for Daily
            url = `${process.env.REACT_APP_API_BASE_URL}/generate_report.php?type=${type}&dept=${adminDept}`;
            
            if (dailyReportYear) url += `&year=${dailyReportYear}`;
            if (dailyReportSection) url += `&sec=${dailyReportSection}`;
        }

        setGeneratingReport(true);

        try {
            // Open in new tab for PDF Print View
            window.open(url, '_blank');
            
        } catch (error) {
            console.error("Report Error:", error);
            alert("Failed to generate report.");
        } finally {
            setGeneratingReport(false);
        }
    };

    const handleLogout = () => {
        if (window.confirm("Are you sure you want to logout?")) {
            localStorage.clear();
            navigate('/login');
        }
    };

    // --- FILTERS ---
    const filteredFaculty = facultyList.filter(f => f.name.toLowerCase().includes(searchTerm.toLowerCase()));
    const filteredStudents = studentList.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase())); 
    const filteredCourses = courseList.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));

    const stats = [
        { title: "Dept Faculty", value: dashboardData.stats.faculty || facultyList.length, icon: Users, color: "text-blue-400", bg: "bg-blue-500/10" },
        { title: "Dept Students", value: dashboardData.stats.students || studentList.length, icon: GraduationCap, color: "text-emerald-400", bg: "bg-emerald-500/10" },
        { title: "Active Courses", value: dashboardData.stats.courses || courseList.length, icon: BookOpen, color: "text-purple-400", bg: "bg-purple-500/10" },
    ];

    const navItems = [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'faculty', label: 'Faculty', icon: Users },
        { id: 'students', label: 'Students', icon: GraduationCap },
        { id: 'courses', label: 'Courses', icon: BookOpen },
        { id: 'reports', label: 'Reports', icon: FileText },
    ];

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950">
                <Loader2 className="h-10 w-10 animate-spin text-blue-600 dark:text-blue-500" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex font-sans text-slate-900 dark:text-slate-200 selection:bg-blue-100 dark:selection:bg-blue-500/30 overflow-hidden relative transition-colors duration-300">
            {/* iOS-inspired liquid background */}
            <div style={{ animationDelay: '0s' }} className={`fixed -top-1/4 -left-1/4 w-96 h-96 rounded-full blur-[120px] opacity-30 animate-pulse ${isDarkMode ? 'bg-violet-600' : 'bg-violet-200'}`} />
            <div style={{ animationDelay: '2s' }} className={`fixed -bottom-1/4 -right-1/4 w-96 h-96 rounded-full blur-[120px] opacity-30 animate-pulse ${isDarkMode ? 'bg-sky-600' : 'bg-sky-200'}`} />
            <div style={{ animationDelay: '4s' }} className={`fixed -bottom-1/4 -left-1/3 w-80 h-80 rounded-full blur-[120px] opacity-30 animate-pulse ${isDarkMode ? 'bg-rose-600' : 'bg-rose-200'}`} />
            
            {/* --- DESKTOP SIDEBAR --- */}
            <aside className="hidden md:flex fixed top-0 left-0 z-40 h-screen w-64 bg-white/80 dark:bg-slate-900/90 backdrop-blur-xl border-r border-slate-200 dark:border-white/5 flex-col transition-all duration-300 shadow-xl">
                <div className="p-6 flex items-center gap-4 border-b border-slate-100 dark:border-white/5">
                    <div className="h-10 w-10 bg-blue-50 dark:bg-white/10 rounded-xl flex items-center justify-center border border-blue-100 dark:border-white/10 shadow-sm">
                        <img src="/logo-small.png" alt="Logo" className="h-8 w-auto object-contain" />
                    </div>
                    <div className="flex flex-col">
                        <span className="font-bold text-slate-800 dark:text-white tracking-wide text-lg leading-tight">MIC</span>
                        <span className="text-[10px] text-blue-600 dark:text-blue-400 uppercase tracking-widest font-semibold">Admin Portal</span>
                    </div>
                </div>
                
                <div className="px-6 py-4 flex-1 overflow-y-auto scrollbar-thin">
                    <div className="text-xs text-slate-500 dark:text-slate-400 uppercase tracking-widest font-semibold mb-2">Manage</div>
                    <nav className="space-y-2">
                        {navItems.map((item) => (
                            <NavItem 
                                key={item.id} 
                                icon={item.icon} 
                                label={item.label} 
                                isActive={activeTab === item.id} 
                                onClick={() => setActiveTab(item.id)} 
                                isDarkMode={isDarkMode}
                            />
                        ))}
                    </nav>
                </div>

                <div className="p-6 border-t border-slate-100 dark:border-white/5">
                    <Button variant="ghost" className="w-full justify-start text-red-500 hover:bg-red-500/10 hover:text-red-600 gap-3 transition-colors" onClick={handleLogout}>
                        <LogOut className="h-4 w-4" /> Logout
                    </Button>
                </div>
            </aside>

            {/* --- NAVBAR (Mobile Only) --- */}
            <div className="md:hidden fixed left-0 right-0 z-40 border-t bg-white/80 dark:bg-slate-950/80 backdrop-blur-lg border-slate-200 dark:border-white/10 pb-1" style={{ bottom: 'env(safe-area-inset-bottom)' }}>
                <div className="flex justify-around items-center h-16">
                    {navItems.map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`flex flex-col items-center justify-center gap-1 flex-1 h-full transition-colors duration-200 ${
                                activeTab === item.id 
                                ? 'text-blue-500' 
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                        >
                            <item.icon className="h-6 w-6" />
                            <span className="text-[10px] font-medium text-center">
                                {item.label}
                            </span>
                        </button>
                    ))}
                </div>
            </div>

            {/* --- MAIN CONTENT --- */}
            <main className="flex-1 md:ml-64 h-screen relative w-full flex flex-col pb-14 md:pb-0">
                {/* Mobile Header */}
                <div className="w-full sticky top-0 z-30 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur-md border-b border-slate-200 dark:border-white/10">
                    <div className="md:hidden flex items-center justify-between p-4 pt-4">
                        <div className="flex items-center gap-3">
                            <div className="h-10 w-10 bg-blue-50 dark:bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-sm border border-slate-200 dark:border-white/10 shadow-sm">
                                <img src="/logo-small.png" alt="Logo" className="h-8 w-auto object-contain" />
                            </div>
                            <div>
                                <span className="font-bold text-slate-800 dark:text-white text-lg block leading-tight">MIC Admin</span>
                                <span className="text-xs text-blue-600 dark:text-blue-400 uppercase tracking-widest font-semibold">{adminDept}</span>
                            </div>
                        </div>
                        <div className="flex gap-2">
                        <button onClick={handleRefresh} disabled={isRefreshing} title="Refresh Page" className="p-2 rounded-full transition-colors border bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed">
                            <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                        </button>
                        <button onClick={toggleTheme} className="p-2 rounded-full transition-colors border bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-600 dark:text-yellow-400 shadow-sm">
                            {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                        </button>
                        <button onClick={handleLogout} className="p-2 bg-red-50 text-red-500 rounded-full hover:bg-red-100 transition-colors border border-red-100 shadow-sm">
                            <LogOut className="h-5 w-5" />
                        </button>
                        </div>
                    </div>

                    {/* Desktop Header */}
                    <header className="hidden md:flex justify-between items-center p-4 animate-in fade-in slide-in-from-top-4 duration-700">
                        <div>
                        <h1 className="text-3xl font-bold text-slate-800 dark:text-white tracking-tight">
                            {activeTab === 'overview' && `${adminDept} Dashboard`}
                            {activeTab !== 'overview' && activeTab.charAt(0).toUpperCase() + activeTab.slice(1)}
                        </h1>
                        <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
                            Managing data for <strong>{adminDept}</strong> Department.
                        </p>
                        </div>
                        <div className="flex items-center gap-2">
                        <button 
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                            title="Refresh Page"
                            className="p-3 rounded-full transition-all duration-300 border shadow-sm bg-white dark:bg-white/10 border-slate-200 dark:border-white/20 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                        </button>
                        <button 
                            onClick={toggleTheme}
                            className="p-3 rounded-full transition-all duration-300 border shadow-sm bg-white dark:bg-white/10 border-slate-200 dark:border-white/20 text-slate-600 dark:text-yellow-400 hover:bg-slate-50 dark:hover:bg-white/20"
                        >
                            {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                        </button>
                        </div>
                    </header>
                </div>

                <div className="flex-1 overflow-y-auto p-4 md:p-8 pb-32 md:pb-8">
                    {/* --- CONTENT VIEWS --- */}

                    {/* 1. OVERVIEW */}
                    {activeTab === 'overview' && (
                        <div className="space-y-8 animate-in fade-in slide-in-from-right-8 duration-700 ease-out">
                            {/* Welcome Card */}
                            <Card className="bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 backdrop-blur-md">
                                <CardHeader>
                                    <CardTitle className="text-2xl font-bold text-slate-800 dark:text-white">Welcome back!</CardTitle>
                                    <CardDescription>Here's a quick overview of the {adminDept} department.</CardDescription>
                                </CardHeader>
                            </Card>

                            {/* Stats Grid */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                                {stats.map((stat, index) => (
                                    <Card key={index} className="bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 backdrop-blur-md hover:translate-y-[-2px] transition-transform">
                                        <CardHeader className="flex flex-row items-center justify-between pb-2">
                                            <CardTitle className="text-sm font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                                                {stat.title}
                                            </CardTitle>
                                            <div className={`p-2 rounded-lg ${stat.bg}`}>
                                                <stat.icon className={`h-5 w-5 ${stat.color}`} />
                                            </div>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-3xl font-bold text-slate-800 dark:text-white">{stat.value}</div>
                                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Current Academic Year</p>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* 2. FACULTY MANAGEMENT */}
                    {activeTab === 'faculty' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-700 ease-out">
                         <div className="flex flex-col md:flex-row justify-between gap-4">
                            <div className="relative w-full md:w-72">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400" />
                                <Input 
                                    placeholder="Search faculty..." 
                                    className="pl-10 bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400"
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <Button className="bg-blue-600 hover:bg-blue-500 text-white gap-2 w-full md:w-auto">
                                <Plus className="h-4 w-4" /> Add Faculty
                            </Button>
                        </div>

                        <DataTable 
                            isDarkMode={isDarkMode}
                            headers={['Name', 'Department', 'Status', 'Actions']}
                            rows={filteredFaculty.map(f => [
                                <span className="font-medium text-slate-800 dark:text-white">{f.name}</span>,
                                f.dept || "Unassigned",
                                <span className="text-emerald-400 text-xs bg-emerald-500/10 px-2 py-1 rounded border border-emerald-500/20">Active</span>,
                                <Button variant="ghost" size="icon" className="hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                            ])}
                            emptyMessage="No faculty found."
                        />
                        </div>
                    )}

                    {/* 3. STUDENTS MANAGEMENT (RESTORED) */}
                    {activeTab === 'students' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-700 ease-out">
                         <div className="flex flex-col md:flex-row justify-between gap-4">
                            <div className="relative w-full md:w-72">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400" />
                                <Input 
                                    placeholder="Search students..." 
                                    className="pl-10 bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400"
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>

                        <DataTable 
                            isDarkMode={isDarkMode}
                            headers={['Roll No', 'Name', 'Year', 'Department', 'Actions']}
                            rows={filteredStudents.map(s => [
                                <span className="font-mono text-blue-400">{s.id}</span>,
                                <span className="font-medium text-slate-800 dark:text-white">{s.name}</span>,
                                s.year + " Year",
                                s.dept,
                                <div className="relative">
                                    <Button 
                                        variant="ghost" 
                                        size="icon" 
                                        className="hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white h-8 w-8"
                                        onClick={() => setOpenStudentMenu(openStudentMenu === s.id ? null : s.id)}
                                    >
                                        <MoreVertical className="h-4 w-4" />
                                    </Button>
                                    {openStudentMenu === s.id && (
                                        <div 
                                            className="absolute right-0 z-10 mt-1 w-40 origin-top-right rounded-md bg-white dark:bg-slate-800 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none"
                                            onMouseLeave={() => setOpenStudentMenu(null)}
                                        >
                                            <div className="py-1">
                                                <button 
                                                    className="text-slate-700 dark:text-slate-300 block w-full px-4 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700"
                                                    onClick={() => handleViewAttendance(s)}
                                                >
                                                    View Attendance
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ])}
                            emptyMessage="No students found."
                        />
                        </div>
                    )}

                    {/* 4. COURSES MANAGEMENT (RESTORED) */}
                    {activeTab === 'courses' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-700 ease-out">
                         <div className="flex flex-col md:flex-row justify-between gap-4">
                            <div className="relative w-full md:w-72">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400" />
                                <Input 
                                    placeholder="Search courses..." 
                                    className="pl-10 bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400"
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <Button className="bg-blue-600 hover:bg-blue-500 text-white gap-2 w-full md:w-auto">
                                <Plus className="h-4 w-4" /> Add Course
                            </Button>
                        </div>

                        <DataTable 
                            isDarkMode={isDarkMode}
                            headers={['Code', 'Course Name', 'Year', 'Semester', 'Actions']}
                            rows={filteredCourses.map(c => [
                                <span className="font-mono text-purple-400">{c.code}</span>,
                                <span className="font-medium text-slate-800 dark:text-white">{c.name}</span>,
                                c.year + " Year",
                                "Sem " + c.sem,
                                <Button variant="ghost" size="icon" className="hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-white/10 dark:hover:text-white h-8 w-8"><MoreVertical className="h-4 w-4" /></Button>
                            ])}
                            emptyMessage="No courses found."
                        />
                        </div>
                    )}

                    {/* 6. REPORTS (Updated to Daily & Custom) */}
                    {activeTab === 'reports' && (
                        <div className="space-y-6 animate-in fade-in slide-in-from-right-8 duration-700 ease-out">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-lg font-medium text-slate-800 dark:text-white">Attendance Reports</h3>
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Daily Report Card */}
                            <Card className="bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 backdrop-blur-md hover:border-blue-500/30 transition-all group">
                                <CardHeader>
                                    <div className="flex justify-between items-start">
                                        <div className="p-3 rounded-xl bg-blue-500/10 mb-4 ring-1 ring-blue-500/20">
                                            <FileText className="h-8 w-8 text-blue-400" />
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-1 rounded border bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/5">
                                            Automated
                                        </span>
                                    </div>
                                    <CardTitle className="text-xl group-hover:text-blue-400 transition-colors text-slate-800 dark:text-white">
                                        Daily Report
                                    </CardTitle>
                                    <CardDescription className="text-slate-500 dark:text-slate-400">
                                        Generate a consolidated attendance report for today across all active courses in {adminDept}.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                     {/* Daily Report Filters */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-wide font-semibold">Year</label>
                                            <select 
                                                className="w-full py-2 px-3 rounded-lg text-sm outline-none border transition-all bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:border-white/10 focus:ring-2 focus:ring-blue-500/50"
                                                value={dailyReportYear}
                                                onChange={(e) => setDailyReportYear(e.target.value)}
                                            >
                                                <option value="" className={isDarkMode ? "text-black" : "text-slate-900"}>All Years</option>
                                                <option value="1" className={isDarkMode ? "text-black" : "text-slate-900"}>1st Year</option>
                                                <option value="2" className={isDarkMode ? "text-black" : "text-slate-900"}>2nd Year</option>
                                                <option value="3" className={isDarkMode ? "text-black" : "text-slate-900"}>3rd Year</option>
                                                <option value="4" className={isDarkMode ? "text-black" : "text-slate-900"}>4th Year</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-wide font-semibold">Section</label>
                                            <select 
                                                className="w-full py-2 px-3 rounded-lg text-sm outline-none border transition-all bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:border-white/10 focus:ring-2 focus:ring-blue-500/50"
                                                value={dailyReportSection}
                                                onChange={(e) => setDailyReportSection(e.target.value)}
                                            >
                                                <option value="" className={isDarkMode ? "text-black" : "text-slate-900"}>All Sections</option>
                                                <option value="A" className={isDarkMode ? "text-black" : "text-slate-900"}>A</option>
                                                <option value="B" className={isDarkMode ? "text-black" : "text-slate-900"}>B</option>
                                                <option value="C" className={isDarkMode ? "text-black" : "text-slate-900"}>C</option>
                                                <option value="D" className={isDarkMode ? "text-black" : "text-slate-900"}>D</option>
                                                <option value="E" className={isDarkMode ? "text-black" : "text-slate-900"}>E</option>
                                                <option value="F" className={isDarkMode ? "text-black" : "text-slate-900"}>F</option>
                                            </select>
                                        </div>
                                    </div>
                                    <Button 
                                        className="w-full h-12 text-base border transition-all gap-2 bg-white dark:bg-white/5 hover:bg-blue-50 dark:hover:bg-blue-600 dark:hover:text-white text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10"
                                        onClick={() => handleGenerateReport('Daily')}
                                    >
                                        <Download className="h-5 w-5" /> Download Today's Report
                                    </Button>
                                </CardContent>
                            </Card>

                            {/* Customised Report Card */}
                            <Card className="bg-white dark:bg-white/5 border-slate-200 dark:border-white/10 backdrop-blur-md hover:border-purple-500/30 transition-all group">
                                <CardHeader>
                                    <div className="flex justify-between items-start">
                                        <div className="p-3 rounded-xl bg-purple-500/10 mb-4 ring-1 ring-purple-500/20">
                                            <Filter className="h-8 w-8 text-purple-400" />
                                        </div>
                                        <span className="text-[10px] font-bold px-2 py-1 rounded border bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-white/5">
                                            Custom
                                        </span>
                                    </div>
                                    <CardTitle className="text-xl group-hover:text-purple-400 transition-colors text-slate-800 dark:text-white">
                                        Customised Report
                                    </CardTitle>
                                    <CardDescription className="text-slate-500 dark:text-slate-400">
                                        Select filters to analyze attendance trends.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-wide font-semibold">Start Date</label>
                                            <div className="relative">
                                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400" />
                                                <input 
                                                    type="date" 
                                                    className="w-full pl-9 pr-3 py-2 rounded-lg text-sm outline-none border transition-all bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:border-white/10 focus:ring-2 focus:ring-purple-500/50"
                                                    value={customStartDate}
                                                    onChange={(e) => setCustomStartDate(e.target.value)}
                                                />
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-wide font-semibold">End Date</label>
                                            <div className="relative">
                                                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400" />
                                                <input 
                                                    type="date" 
                                                    className="w-full pl-9 pr-3 py-2 rounded-lg text-sm outline-none border transition-all bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:border-white/10 focus:ring-2 focus:ring-purple-500/50"
                                                    value={customEndDate}
                                                    onChange={(e) => setCustomEndDate(e.target.value)}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* NEW: Additional Filters (Year & Section) */}
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-wide font-semibold">Year</label>
                                            <select 
                                                className="w-full py-2 px-3 rounded-lg text-sm outline-none border transition-all bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:border-white/10 focus:ring-2 focus:ring-purple-500/50"
                                                value={reportYear}
                                                onChange={(e) => setReportYear(e.target.value)}
                                            >
                                                <option value="" className={isDarkMode ? "text-black" : "text-slate-900"}>All Years</option>
                                                <option value="1" className={isDarkMode ? "text-black" : "text-slate-900"}>1st Year</option>
                                                <option value="2" className={isDarkMode ? "text-black" : "text-slate-900"}>2nd Year</option>
                                                <option value="3" className={isDarkMode ? "text-black" : "text-slate-900"}>3rd Year</option>
                                                <option value="4" className={isDarkMode ? "text-black" : "text-slate-900"}>4th Year</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="text-xs text-slate-500 dark:text-slate-400 mb-1 block uppercase tracking-wide font-semibold">Section</label>
                                            <select 
                                                className="w-full py-2 px-3 rounded-lg text-sm outline-none border transition-all bg-white dark:bg-white/10 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 dark:border-white/10 focus:ring-2 focus:ring-purple-500/50"
                                                value={reportSection}
                                                onChange={(e) => setReportSection(e.target.value)}
                                            >
                                                <option value="" className={isDarkMode ? "text-black" : "text-slate-900"}>All Sections</option>
                                                <option value="A" className={isDarkMode ? "text-black" : "text-slate-900"}>A</option>
                                                <option value="B" className={isDarkMode ? "text-black" : "text-slate-900"}>B</option>
                                                <option value="C" className={isDarkMode ? "text-black" : "text-slate-900"}>C</option>
                                                <option value="D" className={isDarkMode ? "text-black" : "text-slate-900"}>D</option>
                                                <option value="E" className={isDarkMode ? "text-black" : "text-slate-900"}>E</option>
                                                <option value="F" className={isDarkMode ? "text-black" : "text-slate-900"}>F</option>
                                            </select>
                                        </div>
                                    </div>

                                    <Button 
                                        className="w-full h-12 text-base border transition-all gap-2 bg-white dark:bg-white/5 hover:bg-purple-50 dark:hover:bg-purple-600 dark:hover:text-white text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10"
                                        onClick={() => handleGenerateReport('custom')}
                                    >
                                        <FileText className="h-5 w-5" /> Generate Report
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>
                        </div>
                    )}
                </div>

                {/* --- STUDENT ATTENDANCE OVERLAY --- */}
                {selectedStudent && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in">
                        <Card className="w-full max-w-md mx-4 bg-white dark:bg-slate-900 animate-in zoom-in-95 shadow-2xl rounded-2xl border border-slate-200 dark:border-white/10">
                            <CardHeader className="flex flex-row items-start justify-between border-b border-slate-200 dark:border-white/10 p-4">
                                <div>
                                    <CardTitle className="text-lg text-slate-800 dark:text-white">Attendance Summary</CardTitle>
                                    <CardDescription>{selectedStudent.name} ({selectedStudent.id})</CardDescription>
                                </div>
                                <Button variant="ghost" size="icon" className="rounded-full h-8 w-8 flex-shrink-0" onClick={() => setSelectedStudent(null)}>
                                    <X className="h-5 w-5 text-slate-500 dark:text-slate-400" />
                                </Button>
                            </CardHeader>
                            <CardContent className="p-6">
                                {isAttendanceLoading ? (
                                    <div className="flex justify-center items-center p-16">
                                        <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
                                    </div>
                                ) : studentAttendanceSummary && !studentAttendanceSummary.error ? (
                                    <div className="space-y-4">
                                        <div className="text-center">
                                            <p className="text-xs text-slate-500 dark:text-slate-400">Overall Attendance</p>
                                            <p className={`text-5xl font-bold ${
                                                attendancePercentage >= 75 ? 'text-emerald-500' :
                                                attendancePercentage >= 50 ? 'text-amber-500' :
                                                'text-red-500'
                                            }`}>
                                                {attendancePercentage.toFixed(1)}%
                                            </p>
                                        </div>
                                        <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-200 dark:border-white/10">
                                            <div className="text-center p-4 rounded-lg bg-slate-50 dark:bg-white/5">
                                                <p className="text-xs text-slate-500 dark:text-slate-400">Present Days</p>
                                                <p className="text-2xl font-bold text-emerald-500">{studentAttendanceSummary.student_present_days}</p>
                                            </div>
                                            <div className="text-center p-4 rounded-lg bg-slate-50 dark:bg-white/5">
                                                <p className="text-xs text-slate-500 dark:text-slate-400">Total Working Days</p>
                                                <p className="text-2xl font-bold text-slate-700 dark:text-white">{studentAttendanceSummary.college_working_days}</p>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center p-16 text-slate-500 dark:text-slate-400">
                                        <div className="mx-auto h-12 w-12 text-slate-400">
                                            <List />
                                        </div>
                                        <p className="mt-4 font-medium text-slate-700 dark:text-slate-300">No Records Found</p>
                                        <p className="mt-1 text-sm">{studentAttendanceSummary?.error || "No attendance records are available for this student."}</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                )}

            </main>
        </div>
    );
};

const NavItem = ({ icon: Icon, label, isActive, onClick, isDarkMode }) => (
    <button onClick={onClick} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group ${isActive ? 'bg-blue-500/10 text-blue-600 border border-blue-500/20' : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/5 hover:text-slate-900 dark:hover:text-white'}`}>
        <Icon className={`h-5 w-5 ${isActive ? 'text-blue-600' : 'group-hover:opacity-80'}`} />
        <span className="font-medium text-sm">{label}</span>
    </button>
);

const DataTable = ({ headers, rows, isDarkMode, emptyMessage }) => (
    <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 backdrop-blur-sm overflow-x-auto">
        <table className="w-full text-left text-sm text-slate-500 dark:text-slate-400 min-w-[600px]">
            <thead className="bg-slate-50 dark:bg-white/5 text-slate-900 dark:text-slate-200 uppercase tracking-wider text-xs font-semibold">
                <tr>{headers.map((h, i) => <th key={i} className="p-4">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y border-slate-200 dark:border-white/10">
                {rows.length > 0 ? rows.map((row, i) => (
                    <tr key={i} className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                        {row.map((cell, j) => <td key={j} className="p-4">{cell}</td>)}
                    </tr>
                )) : (
                    <tr><td colSpan={headers.length} className="p-8 text-center">{emptyMessage}</td></tr>
                )}
            </tbody>
        </table>
    </div>
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec
);

export default AdminDashboard;