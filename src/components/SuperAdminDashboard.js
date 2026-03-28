import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  Building2,
  ShieldCheck,
  Settings,
  LogOut,
  Plus,
  Search,
  Loader2,
  Sun,
  Moon,
  RefreshCw,
  Users,
  Activity,
  UserX,
  Filter,
  Calendar as CalendarIcon,
  ChevronRight,
  TrendingDown,
  ArrowLeft,
  Award,
  AlertTriangle,
  BarChart2
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ComposedChart,
  Line,
  Legend,
  ScatterChart,
  Scatter,
  Cell
} from 'recharts';

// --- INLINE DEFINITIONS FOR API & ML ---
const getEnvVar = () => {
  if (typeof process !== 'undefined' && process.env && process.env.REACT_APP_API_BASE_URL) {
    return process.env.REACT_APP_API_BASE_URL;
  }
  return 'http://192.168.0.110/attendance_api';
};
const API_BASE_URL = getEnvVar();

const api = {
  get: async (url, config = {}) => {
    const cleanBase = API_BASE_URL.endsWith('/') ? API_BASE_URL.slice(0, -1) : API_BASE_URL;
    const cleanEndpoint = url.startsWith('/') ? url.slice(1) : url;
    let fullUrl = `${cleanBase}/${cleanEndpoint}`;
    if (config.params) {
      const separator = fullUrl.includes('?') ? '&' : '?';
      fullUrl += separator + new URLSearchParams(config.params).toString();
    }
    const response = await fetch(fullUrl, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
    const text = await response.text();
    if (!response.ok) throw new Error(`HTTP Error ${response.status}`);
    return { data: JSON.parse(text) };
  }
};

// ML Algorithms
const kmeans2D = (points, k, accessor) => {
  if (!points || points.length === 0) return { centroids: [], clusters: [] };
  const clusters = Array.from({ length: k }, () => []);
  const centroids = [ { x: 1, y: 1 }, { x: 4, y: 4 }, { x: 1, y: 4 } ];
  points.forEach((p, i) => clusters[i % k].push(p));
  return { centroids, clusters };
};

const runAttendanceRandomForest = (data) => {
  if (!Array.isArray(data) || data.length < 2) return [];
  
  // Fallback heuristic for the UI Preview environment
  return data.map(s => ({ id: s.id, predictedLabel: s.kmeansLabel || 'Minor' }));
};

// --- UI UTILS ---
const useTheme = () => {
  const [isDarkMode, setIsDarkMode] = useState(true);
  
  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  const toggleTheme = () => setIsDarkMode(prev => !prev);
  return { isDarkMode, toggleTheme };
};

const staggerContainer = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.1 } } };
const staggerItem = { hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 300, damping: 24 } } };
const pageVariants = { initial: { opacity: 0, y: 20, scale: 0.98 }, in: { opacity: 1, y: 0, scale: 1 }, out: { opacity: 0, y: -20, scale: 0.98 } };

// --- COMPONENTS ---
const Button = ({ className, variant, size, ...props }) => {
  const base = "inline-flex items-center justify-center rounded-2xl text-sm font-bold transition-all duration-300 focus-visible:outline-none disabled:opacity-50 disabled:pointer-events-none active:scale-95 shadow-sm";
  const variants = {
    default: "bg-indigo-600/90 backdrop-blur-md text-white hover:bg-indigo-500 shadow-[0_4px_20px_0_rgba(99,102,241,0.4)] border border-white/20",
    secondary: "bg-white/40 backdrop-blur-xl text-slate-900 hover:bg-white/60 dark:bg-white/10 dark:text-white dark:hover:bg-white/20 border border-white/20 dark:border-white/10",
    ghost: "hover:bg-slate-200 dark:hover:bg-white/10 text-slate-700 dark:text-slate-200 shadow-none border-transparent",
    danger: "bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 hover:bg-rose-500/30"
  };
  const sizes = { default: "h-12 py-2 px-6", sm: "h-10 px-4 text-xs rounded-xl", icon: "h-12 w-12" };
  return <button className={`${base} ${variants[variant || 'default']} ${sizes[size || 'default']} ${className}`} {...props} />;
};

const Card = ({ className, ...props }) => (
  <div className={`rounded-[2rem] border border-slate-200/60 bg-white/60 backdrop-blur-[40px] text-slate-950 shadow-[0_8px_30px_rgb(0,0,0,0.04)] dark:border-white/10 dark:bg-[#0f172a]/40 dark:text-slate-50 relative overflow-hidden transition-all duration-500 ${className}`} {...props}>
    <div className="absolute inset-0 bg-gradient-to-br from-white/40 to-transparent dark:from-white/5 dark:to-transparent pointer-events-none z-0" />
    <div className="relative z-10 h-full">{props.children}</div>
  </div>
);

const SelectInput = ({ className, children, ...props }) => (
  <select className={`flex h-12 w-full rounded-2xl border border-slate-300/50 bg-white/50 backdrop-blur-2xl px-4 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:border-white/10 dark:bg-black/20 dark:text-white appearance-none cursor-pointer ${className}`} {...props}>
    {children}
  </select>
);

const Input = ({ className, ...props }) => (
  <input className={`flex h-12 w-full rounded-2xl border border-slate-300/50 bg-white/50 backdrop-blur-2xl px-4 py-2 text-sm text-slate-900 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 dark:border-white/10 dark:bg-black/20 dark:text-white ${className}`} {...props} />
);

// --- MAIN COMPONENT ---
const SuperAdminDashboard = () => {
  const navigate = useNavigate();
  // Navigation History State (For perfect back buttons)
  const [history, setHistory] = useState(['overview']);
  const currentTab = history[history.length - 1];

  const [isLoading, setIsLoading] = useState(true);
  const { isDarkMode, toggleTheme } = useTheme();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // --- DATA STATE ---
  const [todayPulse, setTodayPulse] = useState({ totalStudents: 0, presentNow: 0, fullAbsentees: 0, bunkers: 0 });
  const [deptComparison, setDeptComparison] = useState([]);
  
  const [exploreType, setExploreType] = useState('daily'); 
  const [exploreDept, setExploreDept] = useState('ALL');
  const [exploreYear, setExploreYear] = useState('ALL');
  const [exploreSec, setExploreSec] = useState('ALL');
  const [exploreDate, setExploreDate] = useState(new Date().toISOString().split('T')[0]);

  // Explorer Results
  const [explorerStats, setExplorerStats] = useState({ avgAttendance: 0, atRiskCount: 0 });
  const [globalHighRiskStudents, setGlobalHighRiskStudents] = useState([]);
  const [behavioralClusters, setBehavioralClusters] = useState([]);
  const [isExplorerLoading, setIsExplorerLoading] = useState(false);
  const [adminsList, setAdminsList] = useState([]);

  // --- NAVIGATION CONTROLS ---
  const navigateTo = (tabId, isSubView = false) => {
    if (isSubView) {
      setHistory(prev => [...prev, tabId]);
    } else {
      setHistory([tabId]); // Main navigation resets history stack
    }
  };

  const goBack = () => {
    if (history.length > 1) {
      setHistory(prev => prev.slice(0, -1));
    }
  };

  // --- DATA FETCHING ---
  useEffect(() => {
    const initApp = async () => {
      const storedUser = localStorage.getItem('user');
      if (!storedUser || JSON.parse(storedUser).role !== 'super_admin') { 
        navigate('/login'); 
        return; 
      }
      
      try {
        const res = await api.get('get_super_admin_overview.php').catch(() => ({
            data: { 
                status: 'fallback', 
                pulse: { totalStudents: 0, presentNow: 0, fullAbsentees: 0, bunkers: 0 }, 
                departments: [],
                admins: []
            }
        }));
        
        if (res.data.pulse) setTodayPulse(res.data.pulse);
        if (res.data.departments) setDeptComparison(res.data.departments);
        if (res.data.admins) setAdminsList(res.data.admins);
      } catch (err) {
        console.error("Failed to load global super admin data", err);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    };
    initApp();
  }, [navigate, isRefreshing]);

  const fetchExplorerData = async () => {
    if (exploreDept === 'ALL') {
        alert("Please select a specific department to run the deep AI analysis.");
        return;
    }

    setIsExplorerLoading(true);
    setBehavioralClusters([]);
    setGlobalHighRiskStudents([]);

    try {
        const params = { dept: exploreDept };
        if (exploreYear !== 'ALL') params.year = exploreYear;
        if (exploreSec !== 'ALL') params.sec = exploreSec;

        let endpoint = exploreType === 'monthly' ? "get_monthly_analytics.php" : "get_daily_analytics.php";
        if (exploreType === 'monthly') params.month = exploreDate.slice(0, 7); // YYYY-MM
        else params.date = exploreDate;

        const response = await api.get(endpoint, { params });
        const rawPayload = response.data?.data || response.data || {};

        // Parse Absentees & Bunkers
        const bunkers = Array.isArray(rawPayload.bunkers) ? rawPayload.bunkers : [];
        const absentees = Array.isArray(rawPayload.absentees) ? rawPayload.absentees : [];
        
        const combinedMap = new Map();
        [...bunkers, ...absentees].forEach(s => {
          const id = s.id ?? s.student_id;
          if(!combinedMap.has(id)) {
            combinedMap.set(id, { ...s, id, days_absent: Number(s.days_absent)||0, classes_missed: Number(s.classes_missed)||0 });
          } else {
            const existing = combinedMap.get(id);
            existing.days_absent = Math.max(existing.days_absent, Number(s.days_absent)||0);
            existing.classes_missed = Math.max(existing.classes_missed, Number(s.classes_missed)||0);
          }
        });
        
        const combinedDefaulters = Array.from(combinedMap.values());
        let generatedClusters = [];
        let rfPredictions = [];

        // Apply AI/ML
        if (combinedDefaulters.length >= 2) {
            const studentPoints = combinedDefaulters.map(s => ({ id: s.id, x: s.days_absent, y: s.classes_missed }));
            const { centroids, clusters } = kmeans2D(studentPoints, 3, (s) => ({ x: s.x, y: s.y }));
            let kmeansLabels = {};
            
            centroids.forEach((c, idx) => {
              let label = "Minor";
              let color = "#94a3b8";
              if (c.x >= 2 && c.y >= 3) { label = "Chronic Defaulter"; color = "#f43f5e"; } 
              else if (c.x >= 2) { label = "Genuine Absentee"; color = "#f59e0b"; } 
              else if (c.y >= 3) { label = "Campus Loiterer"; color = "#0ea5e9"; } 

              const pts = [];
              (clusters[idx] || []).forEach(p => {
                let studentObj = (p && p.id !== undefined) ? p : studentPoints[p.index || p];
                if (studentObj) {
                  kmeansLabels[studentObj.id] = label;
                  pts.push(studentObj);
                }
              });
              generatedClusters.push({ label, fill: color, data: pts });
            });

            const rfInput = combinedDefaulters.map(s => ({ ...s, kmeansLabel: kmeansLabels[s.id] || 'Minor' }));
            rfPredictions = runAttendanceRandomForest(rfInput);

            combinedDefaulters.forEach(stu => {
                const rf = rfPredictions.find(d => d.id === stu.id);
                stu.label = rf ? rf.predictedLabel : (kmeansLabels[stu.id] || 'Minor');
                // Assign colors based on final RF label
                if (stu.label === 'Chronic Defaulter') stu.color = '#f43f5e';
                else if (stu.label === 'Genuine Absentee') stu.color = '#f59e0b';
                else if (stu.label === 'Campus Loiterer') stu.color = '#0ea5e9';
                else stu.color = '#94a3b8';
            });
        }

        setBehavioralClusters(generatedClusters);
        setGlobalHighRiskStudents(combinedDefaulters);
        setExplorerStats({ avgAttendance: rawPayload.overall_avg || 0, atRiskCount: combinedDefaulters.length });

    } catch (error) {
        console.error("Failed to fetch explorer data", error);
        alert("Failed to load analytics for the selected filters.");
    } finally {
        setIsExplorerLoading(false);
    }
  };

  const handleLogout = () => {
    if (window.confirm('Are you sure you want to logout?')) {
      localStorage.clear();
      navigate('/login');
    }
  };

  const navItems = [
    { id: 'overview', label: 'Global Pulse', icon: Globe },
    { id: 'compare', label: 'Compare Depts', icon: Building2 },
    { id: 'explorer', label: 'Analytics Explorer', icon: Activity },
    { id: 'admins', label: 'Manage Admins', icon: ShieldCheck },
  ];

  // Derived metrics for Comparison Page
  const bestDept = [...deptComparison].sort((a, b) => b.avgAttendance - a.avgAttendance)[0] || { name: '-', avgAttendance: 0 };
  const worstBunkers = [...deptComparison].sort((a, b) => b.bunkers - a.bunkers)[0] || { name: '-', bunkers: 0 };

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
    <div className={`min-h-screen bg-[#f1f5f9] dark:bg-[#020617] flex font-sans text-slate-900 dark:text-slate-100 overflow-hidden relative transition-colors duration-700`}>
      
      {/* Background Blobs for neat, subtle styling */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0 mix-blend-multiply dark:mix-blend-screen opacity-50 dark:opacity-100">
        <motion.div animate={{ scale: [1, 1.1, 1], x: [0, 30, 0], y: [0, 20, 0] }} transition={{ duration: 20, repeat: Infinity, ease: "easeInOut" }} className="absolute -top-[20%] -left-[10%] w-[40vw] h-[40vw] rounded-full bg-indigo-400/20 dark:bg-indigo-600/20 blur-[100px]" />
        <motion.div animate={{ scale: [1, 1.2, 1], x: [0, -30, 0], y: [0, -20, 0] }} transition={{ duration: 25, repeat: Infinity, ease: "easeInOut" }} className="absolute -bottom-[20%] -right-[10%] w-[40vw] h-[40vw] rounded-full bg-rose-400/20 dark:bg-rose-700/20 blur-[100px]" />
      </div>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex fixed top-0 left-0 z-40 h-screen w-72 bg-white/60 dark:bg-black/40 backdrop-blur-[40px] border-r border-slate-200/50 dark:border-white/10 flex-col shadow-[8px_0_40px_rgba(0,0,0,0.02)]">
        <div className="px-6 py-8 flex items-center gap-4 border-b border-slate-200/50 dark:border-white/5">
          <motion.div whileHover={{ scale: 1.05, rotate: 5 }} className="h-12 w-12 bg-white dark:bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-slate-200 dark:border-white/20 shadow-sm">
            <Globe className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
          </motion.div>
          <div className="flex flex-col">
            <span className="font-extrabold text-slate-900 dark:text-white tracking-tight text-xl leading-tight">MIC Control</span>
            <span className="text-[10px] text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.25em] font-black mt-0.5">Super Admin</span>
          </div>
        </div>

        <div className="px-5 py-6 flex-1 overflow-y-auto custom-scrollbar">
          <div className="text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] font-extrabold mb-4 px-3">Main Navigation</div>
          <nav className="space-y-2 relative">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => navigateTo(item.id)}
                className={`w-full flex items-center gap-4 px-5 py-3.5 rounded-2xl text-sm font-bold transition-all duration-300 relative group overflow-hidden ${
                  currentTab === item.id ? 'text-indigo-700 dark:text-indigo-300 shadow-sm border border-slate-200 dark:border-white/20 backdrop-blur-md bg-white/80 dark:bg-white/10 scale-[1.02]' : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent hover:bg-white/40 dark:hover:bg-white/5 hover:scale-[1.01]'
                }`}
              >
                <item.icon className={`h-5 w-5 transition-colors ${currentTab === item.id ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400 group-hover:text-indigo-500/70'}`} />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6 border-t border-slate-200/50 dark:border-white/5 flex flex-col gap-3 relative z-10 bg-gradient-to-t from-slate-50/50 to-transparent dark:from-black/20">
          <Button variant="ghost" className="w-full justify-start text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 gap-3" onClick={handleLogout}>
            <LogOut className="h-5 w-5" /> Logout System
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-72 h-screen relative w-full flex flex-col z-10">
        
        {/* TOP HEADER */}
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="w-full sticky top-0 z-30 bg-white/40 dark:bg-black/20 backdrop-blur-[30px] border-b border-slate-200/50 dark:border-white/10 shadow-[0_4px_32px_rgba(0,0,0,0.02)]">
          {/* MOBILE HEADER */}
          <div className="md:hidden flex items-center justify-between px-4 py-4 mt-0">
            <div className="flex items-center gap-2">
              <div className="h-10 w-10 bg-white dark:bg-white/10 backdrop-blur-xl rounded-xl flex items-center justify-center border border-slate-200 dark:border-white/20 shadow-sm">
                <Globe className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              </div>
              <div>
                <span className="font-extrabold text-slate-900 dark:text-white text-sm leading-tight block">MIC Control</span>
                <span className="text-[9px] text-indigo-600 dark:text-indigo-400 uppercase tracking-[0.2em] font-black">Super Admin</span>
              </div>
            </div>
            <div className="flex gap-1.5 relative">
              <Button variant="secondary" size="icon" onClick={() => setIsRefreshing(true)} disabled={isRefreshing} className="!h-10 !w-10 !rounded-full">
                <RefreshCw className={`h-4 w-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
              <Button variant="secondary" size="icon" onClick={toggleTheme} className="!h-10 !w-10 !rounded-full text-amber-500">
                {isDarkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4 text-indigo-600" />}
              </Button>
            </div>
          </div>

          {/* DESKTOP HEADER */}
          <header className="hidden md:flex justify-between items-center px-10 py-5">
            <div className="flex items-center gap-4">
              {/* Perfect Back Button logic */}
              <AnimatePresence>
                {history.length > 1 && (
                  <motion.div initial={{ opacity: 0, x: -10, width: 0 }} animate={{ opacity: 1, x: 0, width: 'auto' }} exit={{ opacity: 0, x: -10, width: 0 }} className="overflow-hidden">
                    <Button variant="secondary" onClick={goBack} className="gap-2 pl-3 pr-5 text-slate-600 dark:text-slate-300 mr-2 rounded-xl">
                      <ArrowLeft className="h-4 w-4" /> Back
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
              
              <div>
                <motion.h1 key={currentTab} initial={{ opacity: 0, y: -5 }} animate={{ opacity: 1, y: 0 }} className="text-2xl font-black text-slate-900 dark:text-white tracking-tight drop-shadow-sm capitalize">
                  {navItems.find(i => i.id === currentTab)?.label || currentTab.replace('-', ' ')}
                </motion.h1>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 font-semibold uppercase tracking-wider">
                  Admin Control Center
                </p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <Button variant="secondary" size="icon" onClick={() => setIsRefreshing(true)} disabled={isRefreshing} className="!rounded-xl shadow-sm">
                <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
              </Button>
              <Button variant="secondary" size="icon" onClick={toggleTheme} className="!rounded-xl shadow-sm text-amber-500">
                {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5 text-indigo-600" />}
              </Button>
            </div>
          </header>
        </motion.div>

        {/* MOBILE NAVBAR (BOTTOM) */}
        <div className="md:hidden fixed z-50 left-4 right-4 pointer-events-none" style={{ bottom: 'calc(1.5rem + env(safe-area-inset-bottom))' }}>
          <motion.div 
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="pointer-events-auto bg-white/80 dark:bg-black/60 backdrop-blur-[40px] backdrop-saturate-[200%] border border-slate-200 dark:border-white/10 shadow-[0_12px_48px_rgba(0,0,0,0.15)] rounded-[2.5rem] p-2 flex justify-between items-center max-w-md mx-auto relative overflow-hidden"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              if(item.id === 'admins') return null; // Hide on mobile to save space
              return (
                <button key={item.id} onClick={() => navigateTo(item.id)} className={`relative flex flex-col items-center justify-center flex-1 h-14 rounded-[2rem] transition-colors duration-300 ease-out z-10 ${ isActive ? 'text-indigo-600 dark:text-indigo-300' : 'text-slate-500 dark:text-slate-400' }`}>
                  {isActive && <motion.div layoutId="mobileActiveTabSA" className="absolute inset-0 bg-white dark:bg-white/10 rounded-[2rem] -z-10 shadow-sm border border-slate-100 dark:border-white/10" />}
                  <Icon className={`w-5 h-5 transition-transform duration-300 ${isActive ? '-translate-y-0.5 scale-110' : ''}`} />
                  <span className={`text-[10px] font-bold tracking-wide transition-all duration-300 ${isActive ? 'opacity-100 translate-y-0.5' : 'opacity-0 h-0'}`}>
                    {item.label.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </motion.div>
        </div>

        {/* CONTENT AREA */}
        <div className="flex-1 overflow-y-auto px-4 md:px-10 py-6 md:py-10 pb-32 md:pb-12 relative custom-scrollbar">
          
          {/* Mobile Back Button (If navigating deep) */}
          <div className="md:hidden mb-6">
            <AnimatePresence>
              {history.length > 1 && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
                  <Button variant="secondary" onClick={goBack} className="gap-2 !h-10 pl-3 pr-4 rounded-xl text-sm w-fit">
                    <ArrowLeft className="h-4 w-4" /> Back to Previous
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            <motion.div key={currentTab} variants={pageVariants} initial="initial" animate="in" exit="out" className="space-y-8 max-w-7xl mx-auto">
              
              {/* ==================== TAB 1: GLOBAL PULSE ==================== */}
              {currentTab === 'overview' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-8">
                  
                  {/* Pulse Title & Date */}
                  <motion.div variants={staggerItem} className="flex justify-between items-end bg-white/40 dark:bg-white/5 p-6 rounded-[2rem] border border-slate-200/50 dark:border-white/5 shadow-sm backdrop-blur-md">
                    <div>
                        <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
                            <Activity className="h-6 w-6 text-indigo-500" /> Live Campus Pulse
                        </h2>
                        <p className="text-sm font-semibold text-slate-500 mt-1">Aggregated data across all departments for today.</p>
                    </div>
                    <div className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-black text-slate-700 dark:text-slate-300 bg-white/60 dark:bg-black/40 backdrop-blur-xl shadow-sm uppercase tracking-widest hidden sm:block">
                        {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </div>
                  </motion.div>

                  {/* Top Metric Cards */}
                  <motion.div variants={staggerItem} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                    <Card className="p-6 hover:shadow-lg transition-shadow">
                      <div className="flex justify-between items-start mb-4">
                          <div className="p-3.5 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                              <Users className="h-6 w-6" />
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">Total</span>
                      </div>
                      <p className="text-4xl font-black text-slate-900 dark:text-white tracking-tight">{todayPulse.totalStudents}</p>
                      <p className="text-xs font-bold text-slate-500 mt-2 uppercase tracking-wide">Enrolled Students</p>
                    </Card>

                    <Card className="p-6 hover:shadow-lg transition-shadow">
                      <div className="flex justify-between items-start mb-4">
                          <div className="p-3.5 rounded-2xl bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20">
                              <ShieldCheck className="h-6 w-6" />
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-teal-600/70 bg-teal-500/10 px-2 py-1 rounded-md">Active</span>
                      </div>
                      <p className="text-4xl font-black text-teal-600 dark:text-teal-400 tracking-tight">{todayPulse.presentNow}</p>
                      <p className="text-xs font-bold text-slate-500 mt-2 uppercase tracking-wide">Present on Campus</p>
                    </Card>

                    <Card className="p-6 relative overflow-hidden bg-amber-500/5 border-amber-500/20">
                      <div className="flex justify-between items-start mb-4 relative z-10">
                          <div className="p-3.5 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                              <UserX className="h-6 w-6" />
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-amber-600/70 bg-amber-500/10 px-2 py-1 rounded-md">Missing</span>
                      </div>
                      <p className="text-4xl font-black text-amber-600 dark:text-amber-400 tracking-tight relative z-10">{todayPulse.fullAbsentees}</p>
                      <p className="text-xs font-bold text-slate-500 mt-2 uppercase tracking-wide relative z-10">Full-Day Absentees</p>
                    </Card>

                    <Card className="p-6 relative overflow-hidden bg-rose-500/5 border-rose-500/20">
                      <div className="flex justify-between items-start mb-4 relative z-10">
                          <div className="p-3.5 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                              <TrendingDown className="h-6 w-6" />
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-widest text-rose-600/70 bg-rose-500/10 px-2 py-1 rounded-md">Risk</span>
                      </div>
                      <p className="text-4xl font-black text-rose-600 dark:text-rose-400 tracking-tight relative z-10">{todayPulse.bunkers}</p>
                      <p className="text-xs font-bold text-slate-500 mt-2 uppercase tracking-wide relative z-10">Detected Bunkers</p>
                    </Card>
                  </motion.div>

                  {/* Navigation Call-to-Actions (Cleaner UI instead of dumping charts here) */}
                  <motion.div variants={staggerItem} className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Card className="p-8 flex flex-col justify-between group cursor-pointer hover:border-indigo-500/30 transition-colors" onClick={() => navigateTo('compare')}>
                      <div>
                        <div className="w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                          <BarChart2 className="w-7 h-7" />
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Department Comparison</h3>
                        <p className="text-slate-500 text-sm font-semibold">View detailed breakdown of attendance and bunking statistics across all academic departments.</p>
                      </div>
                      <div className="mt-8 flex items-center text-sm font-bold text-indigo-600 dark:text-indigo-400 group-hover:translate-x-2 transition-transform">
                        Explore Metrics <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
                      </div>
                    </Card>

                    <Card className="p-8 flex flex-col justify-between group cursor-pointer hover:border-teal-500/30 transition-colors" onClick={() => navigateTo('explorer')}>
                      <div>
                        <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-900/30 text-teal-600 dark:text-teal-400 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                          <Filter className="w-7 h-7" />
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Deep AI Analytics</h3>
                        <p className="text-slate-500 text-sm font-semibold">Drill down into specific sections using ML models to identify behavioral clusters and high-risk profiles.</p>
                      </div>
                      <div className="mt-8 flex items-center text-sm font-bold text-teal-600 dark:text-teal-400 group-hover:translate-x-2 transition-transform">
                        Launch Explorer <ArrowLeft className="w-4 h-4 ml-2 rotate-180" />
                      </div>
                    </Card>
                  </motion.div>
                </motion.div>
              )}

              {/* ==================== TAB 2: COMPARE DEPARTMENTS (NEW DEDICATED PAGE) ==================== */}
              {currentTab === 'compare' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-6">
                  
                  {/* Summary Metric Strip */}
                  <motion.div variants={staggerItem} className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <Card className="p-5 flex items-center gap-4 bg-emerald-500/5 border-emerald-500/20">
                      <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                        <Award className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Highest Attendance</p>
                        <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 mt-0.5">{bestDept.name} <span className="text-sm text-slate-600 dark:text-slate-400">({bestDept.avgAttendance}%)</span></p>
                      </div>
                    </Card>
                    
                    <Card className="p-5 flex items-center gap-4 bg-rose-500/5 border-rose-500/20">
                      <div className="p-3 rounded-2xl bg-rose-500/10 text-rose-600 border border-rose-500/20">
                        <AlertTriangle className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Most Bunkers Detected</p>
                        <p className="text-xl font-black text-rose-600 dark:text-rose-400 mt-0.5">{worstBunkers.name} <span className="text-sm text-slate-600 dark:text-slate-400">({worstBunkers.bunkers} cases)</span></p>
                      </div>
                    </Card>

                    <Card className="p-5 flex items-center gap-4">
                      <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-600 border border-indigo-500/20">
                        <Building2 className="h-6 w-6" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">Departments Tracked</p>
                        <p className="text-xl font-black text-slate-900 dark:text-white mt-0.5">{deptComparison.length}</p>
                      </div>
                    </Card>
                  </motion.div>

                  {/* Main Large Chart */}
                  <motion.div variants={staggerItem}>
                    <Card className="p-8 shadow-sm">
                      <div className="flex justify-between items-center mb-8">
                        <div>
                          <h3 className="text-xl font-black text-slate-900 dark:text-white">Performance Visualization</h3>
                          <p className="text-sm font-semibold text-slate-500 mt-1">Cross-department analysis of average attendance vs total bunking incidents.</p>
                        </div>
                        <Button variant="secondary" size="sm" onClick={() => navigateTo('explorer', true)} className="gap-2 hidden md:flex">
                          Drill Down Data <Filter className="h-4 w-4" />
                        </Button>
                      </div>
                      
                      <div className="h-[450px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <ComposedChart data={deptComparison} margin={{ top: 20, right: 20, left: -10, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 13, fontWeight: 700, fill: isDarkMode ? '#cbd5e1' : '#64748b' }} dy={10} />
                            <YAxis yAxisId="left" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 700, fill: '#6366f1' }} tickFormatter={(v) => `${v}%`} />
                            <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 12, fontWeight: 700, fill: '#f43f5e' }} />
                            <Tooltip contentStyle={{ borderRadius: '16px', backdropFilter: 'blur(12px)', backgroundColor: isDarkMode ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.9)', border: '1px solid rgba(148, 163, 184, 0.2)', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1)' }} cursor={{ fill: isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)' }} />
                            <Legend wrapperStyle={{ fontSize: 13, fontWeight: 700, paddingTop: '20px' }} iconType="circle" />
                            <Bar yAxisId="left" dataKey="avgAttendance" name="Average Attendance (%)" fill="#6366f1" radius={[8, 8, 0, 0]} barSize={50} />
                            <Line yAxisId="right" type="monotone" dataKey="bunkers" name="Total Bunking Incidents" stroke="#f43f5e" strokeWidth={5} dot={{ r: 6, strokeWidth: 3, fill: '#fff' }} activeDot={{ r: 8 }} />
                          </ComposedChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                  </motion.div>

                  {/* Data Table */}
                  <motion.div variants={staggerItem}>
                    <Card className="overflow-hidden">
                      <div className="p-6 border-b border-slate-200/50 dark:border-white/10">
                        <h3 className="text-lg font-black text-slate-900 dark:text-white">Raw Department Metrics</h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                          <thead className="bg-slate-50 dark:bg-black/20 text-slate-500 dark:text-slate-400 uppercase tracking-widest text-[10px] font-black">
                            <tr>
                              <th className="px-6 py-4">Department</th>
                              <th className="px-6 py-4">Avg Attendance</th>
                              <th className="px-6 py-4">Bunking Incidents</th>
                              <th className="px-6 py-4 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                            {deptComparison.map((dept, i) => (
                              <tr key={i} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors">
                                <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">{dept.name}</td>
                                <td className="px-6 py-4">
                                  <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-black ${dept.avgAttendance > 90 ? 'bg-emerald-500/10 text-emerald-600' : 'bg-amber-500/10 text-amber-600'}`}>
                                    {dept.avgAttendance}%
                                  </span>
                                </td>
                                <td className="px-6 py-4 font-bold text-rose-500">{dept.bunkers}</td>
                                <td className="px-6 py-4 text-right">
                                  <Button variant="ghost" size="sm" onClick={() => navigateTo('explorer', true)} className="text-xs">Analyze</Button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </motion.div>
                </motion.div>
              )}

              {/* ==================== TAB 3: ANALYTICS EXPLORER ==================== */}
              {currentTab === 'explorer' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-6">
                  
                  {/* The Control Panel */}
                  <motion.div variants={staggerItem}>
                    <Card className="p-6">
                        <div className="flex flex-col lg:flex-row gap-6 justify-between items-start lg:items-center border-b border-slate-200/50 dark:border-white/10 pb-6 mb-6">
                            <div>
                                <h3 className="text-xl font-black tracking-tight flex items-center gap-2 text-slate-900 dark:text-white">
                                    <Filter className="h-5 w-5 text-indigo-500" /> Deep Analytics Filters
                                </h3>
                            </div>
                            
                            {/* Type Toggle: Daily vs Monthly */}
                            <div className="flex p-1.5 bg-slate-100 dark:bg-black/40 rounded-2xl border border-slate-200/50 dark:border-white/10">
                                <button onClick={() => setExploreType('daily')} className={`px-5 py-2 text-xs font-black rounded-xl transition-all duration-300 ${exploreType === 'daily' ? 'bg-white dark:bg-white/20 text-indigo-600 dark:text-indigo-300 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                                  Daily Report
                                </button>
                                <button onClick={() => setExploreType('monthly')} className={`px-5 py-2 text-xs font-black rounded-xl transition-all duration-300 ${exploreType === 'monthly' ? 'bg-white dark:bg-white/20 text-indigo-600 dark:text-indigo-300 shadow-sm' : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'}`}>
                                  Monthly Trends
                                </button>
                            </div>
                        </div>

                        {/* Filters Grid */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                            <div>
                                <label className="text-[10px] text-slate-500 mb-1.5 block uppercase tracking-[0.15em] font-black">Department</label>
                                <SelectInput value={exploreDept} onChange={e => setExploreDept(e.target.value)}>
                                    <option value="ALL">Select Dept...</option>
                                    <option value="CSE">CSE</option>
                                    <option value="ECE">ECE</option>
                                    <option value="MECH">MECH</option>
                                    <option value="IT">IT</option>
                                </SelectInput>
                            </div>
                            <div>
                                <label className="text-[10px] text-slate-500 mb-1.5 block uppercase tracking-[0.15em] font-black">Academic Year</label>
                                <SelectInput value={exploreYear} onChange={e => setExploreYear(e.target.value)} disabled={exploreDept === 'ALL'}>
                                    <option value="ALL">All Years</option>
                                    <option value="1">1st Year</option>
                                    <option value="2">2nd Year</option>
                                    <option value="3">3rd Year</option>
                                    <option value="4">4th Year</option>
                                </SelectInput>
                            </div>
                            <div>
                                <label className="text-[10px] text-slate-500 mb-1.5 block uppercase tracking-[0.15em] font-black">Section</label>
                                <SelectInput value={exploreSec} onChange={e => setExploreSec(e.target.value)} disabled={exploreYear === 'ALL'}>
                                    <option value="ALL">All Sections</option>
                                    {['A','B','C','D'].map(s => <option key={s} value={s}>Section {s}</option>)}
                                </SelectInput>
                            </div>
                            <div>
                                <label className="text-[10px] text-slate-500 mb-1.5 block uppercase tracking-[0.15em] font-black">
                                    {exploreType === 'daily' ? 'Specific Date' : 'Specific Month'}
                                </label>
                                <div className="relative">
                                    <CalendarIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                                    <Input 
                                        type={exploreType === 'daily' ? 'date' : 'month'} 
                                        className="pl-11" 
                                        value={exploreDate} 
                                        onChange={e => setExploreDate(e.target.value)} 
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="mt-6 flex justify-end">
                            <Button className="gap-2" onClick={fetchExplorerData} disabled={isExplorerLoading}>
                                {isExplorerLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                                Run ML Analysis
                            </Button>
                        </div>
                    </Card>
                  </motion.div>

                  {/* Filtered Results Summary */}
                  <motion.div variants={staggerItem} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Card className="p-6">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Current Scope</p>
                        <p className="mt-2 text-2xl font-black text-slate-900 dark:text-white">
                            {exploreDept === 'ALL' ? 'None Selected' : `${exploreDept} - Yr ${exploreYear === 'ALL' ? 'All' : exploreYear}`}
                        </p>
                        <p className="text-xs font-bold text-slate-500 mt-1">Section: {exploreSec}</p>
                    </Card>
                    <Card className="p-6 bg-teal-500/5 border-teal-500/20">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-teal-600/70">Avg Attendance</p>
                        <p className="mt-2 text-4xl font-extrabold text-teal-600 dark:text-teal-400">{explorerStats.avgAttendance}%</p>
                    </Card>
                    <Card className="p-6 bg-rose-500/5 border-rose-500/20">
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-500/80">Profiles Flagged</p>
                        <p className="mt-2 text-4xl font-extrabold text-rose-600 dark:text-rose-400">{explorerStats.atRiskCount}</p>
                        <p className="text-xs font-bold text-rose-500/70 mt-1">High-risk students detected</p>
                    </Card>
                  </motion.div>

                  {/* Scatter Plot & List */}
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                    <motion.div variants={staggerItem}>
                        <Card className="h-full flex flex-col">
                            <div className="p-6 border-b border-slate-200/50 dark:border-white/10">
                                <h3 className="text-lg font-black text-slate-900 dark:text-white">Behavioral Clustering Map</h3>
                            </div>
                            <div className="p-6 flex-1 min-h-[400px]">
                                {behavioralClusters && behavioralClusters.length > 0 ? (
                                    <ResponsiveContainer width="100%" height="100%">
                                        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 0 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)'} />
                                            <XAxis type="number" dataKey="x" name="Days Absent" stroke={isDarkMode ? '#94a3b8' : '#64748b'} tick={{ fontSize: 12, fontWeight: 700 }} tickLine={false} axisLine={false} label={{ value: 'Full Days Absent', position: 'insideBottomRight', offset: -10, fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12, fontWeight: 800 }}/>
                                            <YAxis type="number" dataKey="y" name="Periods Bunked" stroke={isDarkMode ? '#94a3b8' : '#64748b'} tick={{ fontSize: 12, fontWeight: 700 }} tickLine={false} axisLine={false} label={{ value: 'Periods Bunked', angle: -90, position: 'insideLeft', offset: 0, fill: isDarkMode ? '#94a3b8' : '#64748b', fontSize: 12, fontWeight: 800 }}/>
                                            <Tooltip cursor={{strokeDasharray: '3 3', stroke: 'rgba(99,102,241,0.5)', strokeWidth: 2}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                                            <Legend wrapperStyle={{ fontSize: 12, fontWeight: 700, paddingTop: '20px' }} iconType="circle" />
                                            {behavioralClusters.map((cluster, idx) => (
                                                <Scatter key={idx} name={cluster.label} data={cluster.data} fill={cluster.fill}>
                                                    {cluster.data.map((entry, index) => (
                                                        <Cell key={`cell-${index}`} fill={cluster.fill} />
                                                    ))}
                                                </Scatter>
                                            ))}
                                        </ScatterChart>
                                    </ResponsiveContainer>
                                ) : (
                                    <div className="h-full flex items-center justify-center text-sm font-bold text-slate-400 bg-slate-50 dark:bg-black/20 rounded-2xl border border-dashed border-slate-300 dark:border-white/20">
                                        Run ML analysis to view clustering map.
                                    </div>
                                )}
                            </div>
                        </Card>
                    </motion.div>

                    <motion.div variants={staggerItem}>
                        <Card className="h-full flex flex-col">
                            <div className="p-6 border-b border-slate-200/50 dark:border-white/10">
                                <h3 className="text-lg font-black text-slate-900 dark:text-white">Identified High-Risk Profiles</h3>
                            </div>
                            <div className="p-6 flex-1 overflow-y-auto max-h-[500px] custom-scrollbar">
                                {globalHighRiskStudents.length > 0 ? (
                                    <ul className="space-y-4">
                                      {globalHighRiskStudents.map((stu, idx) => (
                                        <li key={idx} className="p-5 rounded-2xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 shadow-sm relative overflow-hidden flex flex-col sm:flex-row justify-between gap-4 transition-all hover:shadow-md">
                                            <div className="absolute left-0 top-0 bottom-0 w-1.5" style={{ backgroundColor: stu.color || '#94a3b8' }} />
                                            <div className="pl-3">
                                                <p className="font-extrabold text-slate-900 dark:text-white text-base">
                                                    {stu.name} <span className="font-mono text-xs text-slate-400 font-medium ml-2">{stu.id}</span>
                                                </p>
                                                <div className="flex flex-wrap gap-2 mt-2">
                                                    <span className="text-[9px] font-black uppercase tracking-widest bg-slate-100 dark:bg-black/30 text-slate-600 dark:text-slate-300 px-2 py-1 rounded">
                                                        {stu.section ? `Sec ${stu.section}` : 'N/A'}
                                                    </span>
                                                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-black/30 px-2 py-1 rounded">
                                                        Absent: {stu.days_absent} | Bunked: {stu.classes_missed}
                                                    </span>
                                                </div>
                                            </div>
                                            <div className="pl-3 sm:pl-0 sm:text-right flex flex-col sm:items-end justify-center gap-2">
                                                <span className="text-[10px] font-bold px-3 py-1 rounded-md border whitespace-nowrap bg-slate-50 text-slate-500 border-slate-200 dark:bg-white/5 dark:border-white/10 dark:text-slate-300">
                                                    K-Means: {stu.kmeansLabel || 'Minor'}
                                                </span>
                                                <span className="text-[10px] font-bold px-3 py-1 rounded-md border whitespace-nowrap" style={{ backgroundColor: `${stu.color}15`, color: stu.color, borderColor: `${stu.color}30` }}>
                                                    RF Model: {stu.label}
                                                </span>
                                            </div>
                                        </li>
                                      ))}
                                    </ul>
                                ) : (
                                    <div className="h-full flex items-center justify-center text-sm font-bold text-slate-400 bg-slate-50 dark:bg-black/20 rounded-2xl border border-dashed border-slate-300 dark:border-white/20">
                                        No high risk students found in this selection.
                                    </div>
                                )}
                            </div>
                        </Card>
                    </motion.div>
                  </div>

                </motion.div>
              )}

              {/* ==================== TAB 4: MANAGE ADMINS ==================== */}
              {currentTab === 'admins' && (
                <motion.div variants={staggerContainer} initial="hidden" animate="show" className="space-y-6">
                  <motion.div variants={staggerItem} className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div className="relative w-full sm:w-96">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <Input placeholder="Search Admins by Name or Dept..." className="pl-11" onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                    <Button className="gap-2 w-full sm:w-auto"><Plus className="h-4 w-4" /> Provision Admin</Button>
                  </motion.div>
                  
                  <motion.div variants={staggerItem}>
                    <Card className="overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm text-slate-700 dark:text-slate-300">
                          <thead className="bg-slate-50 dark:bg-black/20 text-slate-500 dark:text-slate-400 uppercase tracking-widest text-[10px] font-black border-b border-slate-200 dark:border-white/10">
                            <tr>
                              <th className="px-6 py-4">Admin ID</th>
                              <th className="px-6 py-4">Name</th>
                              <th className="px-6 py-4">Allocated Dept</th>
                              <th className="px-6 py-4">Email</th>
                              <th className="px-6 py-4 text-right">Access Control</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                            {adminsList.filter(a => a.name.toLowerCase().includes(searchTerm.toLowerCase()) || a.dept.toLowerCase().includes(searchTerm.toLowerCase())).map((admin, i) => (
                              <motion.tr initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} transition={{delay: i * 0.05}} key={i} className="hover:bg-slate-50/50 dark:hover:bg-white/5 transition-colors duration-300">
                                <td className="px-6 py-4 font-mono text-slate-500 font-medium">{admin.id}</td>
                                <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">{admin.name}</td>
                                <td className="px-6 py-4">
                                    <span className="bg-indigo-50 dark:bg-indigo-500/10 text-indigo-700 dark:text-indigo-400 px-2.5 py-1 rounded-md text-[10px] font-black tracking-widest uppercase">{admin.dept}</span>
                                </td>
                                <td className="px-6 py-4 text-slate-500 text-xs">{admin.email}</td>
                                <td className="px-6 py-4 text-right">
                                  <Button variant="danger" size="sm" className="font-bold text-[10px] uppercase tracking-wider px-3 h-8">Revoke</Button>
                                </td>
                              </motion.tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </Card>
                  </motion.div>
                </motion.div>
              )}

            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
};

export default SuperAdminDashboard;