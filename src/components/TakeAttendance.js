import React, { useState, useEffect } from 'react';
import { useNetworkStatus } from '../NetworkContext';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../api';
import offlineService from './offlineService';
import { useTheme } from './ThemeContext';
import { 
<<<<<<< HEAD
  ArrowLeft, 
  Save, 
  CheckCircle2, 
  XCircle, 
  Search, 
  Calendar,
  Sun,
  Moon,
  Users,
  RefreshCw
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader } from './ui/card';

const TakeAttendance = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { course, slot } = location.state || {}; 

  const [students, setStudents] = useState([]);
  const [attendance, setAttendance] = useState({}); 
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [runtimeError, setRuntimeError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const { isOnline } = useNetworkStatus();
  const { isDarkMode, toggleTheme } = useTheme();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [showMetaModal, setShowMetaModal] = useState(false);
  const [hours, setHours] = useState('1');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('10:00');

  useEffect(() => {
    if (!course) {
      navigate('/faculty-dashboard');
      return;
    }

    const initialize = async () => {
      const tempLogKey = `temp-log_${course.course_code}_${date}`;
      const existingLogItem = localStorage.getItem(tempLogKey);
      let logData = null;

      if (existingLogItem) {
        try {
          logData = JSON.parse(existingLogItem);
          const submissionTime = new Date(logData.submissionTime).getTime();
          if (new Date().getTime() - submissionTime > 15 * 60 * 1000) {
            localStorage.removeItem(tempLogKey);
            logData = null;
          }
        } catch (e) {
          console.error('Failed to parse temporary log:', e);
          logData = null;
        }
      }

      await fetchStudents();

      if (logData) {
        const loggedAttendance = {};
        if (logData.records && Array.isArray(logData.records)) {
          logData.records.forEach((rec) => {
            loggedAttendance[rec.id] = rec.status;
          });
          setAttendance(loggedAttendance);
        }
      }
    };

    initialize();
  }, [course, navigate, date]);

  // Prefill start and end time (and hours) dynamically.
  // Priority:
  // 1) Use the specific slot passed from the Courses tab (if available).
  // 2) Otherwise, infer from this course's timetable slots for the selected date.
  useEffect(() => {
    const computeHoursFromTimes = (start, end) => {
      if (!start || !end) return null;
      const [sh, sm] = start.split(':').map((n) => parseInt(n, 10));
      const [eh, em] = end.split(':').map((n) => parseInt(n, 10));
      if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return null;
      const diffMinutes = eh * 60 + em - (sh * 60 + sm);
      if (diffMinutes <= 0) return null;
      return diffMinutes / 60;
    };

    try {
      // 1) If a specific slot was chosen (from Courses tab), prefer that.
      if (slot && slot.start_time && slot.end_time) {
        setStartTime(slot.start_time);
        setEndTime(slot.end_time);
        const h = computeHoursFromTimes(slot.start_time, slot.end_time);
        if (h) {
          setHours(String(Math.max(1, Math.round(h))));
        }
        return;
      }

      // 2) Otherwise, infer from course.slots based on selected date.
      if (!course || !Array.isArray(course.slots) || course.slots.length === 0) {
        return;
      }
      const jsDate = new Date(date);
      if (Number.isNaN(jsDate.getTime())) return;

      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const dayName = dayNames[jsDate.getDay()];

      const todaysSlots = course.slots.filter((s) => s.day === dayName);
      if (!todaysSlots.length) return;

      // Pick the earliest slot in the day.
      const sorted = [...todaysSlots].sort((a, b) =>
        (a.start_time || '').localeCompare(b.start_time || ''),
      );
      const first = sorted[0];
      if (first.start_time && first.end_time) {
        setStartTime(first.start_time);
        setEndTime(first.end_time);
        const h = computeHoursFromTimes(first.start_time, first.end_time);
        if (h) {
          setHours(String(Math.max(1, Math.round(h))));
        }
      }
    } catch (e) {
      console.error('Failed to prefill time from timetable slots', e);
    }
  }, [course, slot, date]);

  useEffect(() => {
    const onError = (event) => {
      try {
        const message =
          event?.message || (event && String(event)) || 'Unknown error';
        console.error('Runtime error captured:', event);
        setRuntimeError(message);
      } catch (e) {
        console.error('Error handling onError', e);
      }
    };

    const onRejection = (event) => {
      try {
        const reason = event?.reason;
        console.error('Unhandled rejection captured:', reason);
        setRuntimeError(reason?.message || String(reason));
      } catch (e) {
        console.error('Error handling onRejection', e);
      }
    };

    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    await fetchStudents();
    setIsRefreshing(false);
  };

  const fetchStudents = async () => {
    setLoading(true);
    const cacheKey = `students_${course.year}_${course.department || course.branch}_${course.sem || 'misc'}_${course.section || 'all'}`;

    const cachedStudents = offlineService.getCachedData(cacheKey);
    if (cachedStudents) {
      setStudents(cachedStudents);
      const initialAttendance = {};
      cachedStudents.forEach((s) => {
        initialAttendance[s.rollno] = 'Present';
      });
      setAttendance(initialAttendance);
    }

    // Always attempt to fetch from the backend, even if the browser reports
    // offline. This avoids false "no internet connection" style errors when
    // the app is being served over a local network or from localhost.
    try {
      const params = {
        dept: course.department || course.branch,
        year: course.year,
      };
      if (course.sem) params.sem = course.sem;
      if (course.section) params.section = course.section;

      const response = await api.get(`/get_class_students.php`, { params });
      if (response.data.status === 'success') {
        const mappedStudents = response.data.students.map((s) => ({
          rollno: s.id,
          student_name: s.name,
        }));

        setStudents(mappedStudents);

        const initialAttendance = {};
        mappedStudents.forEach((s) => {
          initialAttendance[s.rollno] = 'Present';
        });
        setAttendance(initialAttendance);

        offlineService.setCachedData(cacheKey, mappedStudents);
      } else {
        console.error('Failed to load students:', response.data.message);
        setRuntimeError(
          response.data.message ||
            'Failed to load student list. The specified class may not exist.',
        );
        if (!cachedStudents) setStudents([]);
      }
    } catch (error) {
      console.error('Error fetching students:', error);
      if (!cachedStudents) {
        setStudents([]);
        setRuntimeError(
          'Failed to fetch student list. Please check your connection and try again.',
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const toggleStatus = (rollno) => {
    if (!rollno) return;
    setAttendance((prev) => ({
      ...prev,
      [rollno]: prev[rollno] === 'Present' ? 'Absent' : 'Present',
    }));
  };

  const markAll = (status) => {
    const newAttendance = {};
    students.forEach((s) => {
      const name = s.student_name || '';
      const roll = s.rollno || '';
      if (
        name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        roll.toLowerCase().includes(searchTerm.toLowerCase())
      ) {
        newAttendance[s.rollno] = status;
      } else {
        newAttendance[s.rollno] = attendance[s.rollno];
      }
    });
    setAttendance((prev) => ({ ...prev, ...newAttendance }));
  };

  const handleSubmitClick = () => {
    if (!students.length) {
      alert('No students to submit.');
      return;
    }
    setShowMetaModal(true);
  };

  const handleConfirmAndSubmit = () => {
    if (!hours || !startTime || !endTime) {
      alert('Please fill hours, start time, and end time.');
      return;
    }
    setShowMetaModal(false);
    handleSubmit();
  };

  const handleSubmit = async () => {
    if (!window.confirm(`Submit attendance for ${date}?`)) return;

    setSubmitting(true);
    try {
      const stored = localStorage.getItem('user');
      let user = null;
      if (stored) {
        try {
          user = JSON.parse(stored);
        } catch (e) {
          console.error('Failed to parse user from localStorage', e);
        }
      }

      if (!user || !user.id) {
        alert('No logged-in user found. Please login again.');
        setSubmitting(false);
        return;
      }

      const richRecords = students.map((student) => ({
        id: student.rollno,
        name: student.student_name,
        status: attendance[student.rollno] || 'Absent',
      }));

      const payload = {
        course_code: course.course_code,
        faculty_id: user.id,
        date: date,
        records: richRecords,
        department: course.department || course.branch,
        year: course.year,
        sem: course.sem,
        section: course.section || '',
        hours,
        start_time: startTime,
        end_time: endTime,
      };

      const saveTemporaryLog = () => {
        const logKey = `temp-log_${course.course_code}_${date}`;
        const logData = {
          records: richRecords,
          submissionTime: new Date().toISOString(),
        };
        localStorage.setItem(logKey, JSON.stringify(logData));
        setTimeout(() => {
          localStorage.removeItem(logKey);
        }, 15 * 60 * 1000);
      };

      try {
        const response = await api.post('/save_attendance.php', payload);
        if (
          response?.data?.status === 'success' ||
          response?.data?.status === 'partial'
        ) {
          saveTemporaryLog();

          const hasOverlapWarning = !!response?.data?.overlap_warning;

          if (
            response?.data?.status === 'partial' &&
            response?.data?.locked_records
          ) {
            const lockedCount = Object.keys(
              response.data.locked_records,
            ).length;
            let msg = `Submitted. ${response.data.processed_count} records saved. ${lockedCount} were locked but can be updated for the next 15 mins.`;
            if (hasOverlapWarning) {
              msg += '\n\nWarning: Another session already exists for this class and time window. Please review your history to avoid duplicate logs.';
            }
            alert(msg);
          } else {
            let msg = 'Attendance submitted successfully!';
            if (hasOverlapWarning) {
              msg += '\n\nWarning: Another session already exists for this class and time window. Please review your history to avoid duplicate logs.';
            }
            alert(msg);
          }

          navigate('/faculty-dashboard');
        } else {
          console.error('Submit returned non-success:', response?.data);
          setRuntimeError(
            JSON.stringify(response?.data || 'Unknown server error.'),
          );
          alert(
            'Error: ' +
              (response?.data?.message || 'Unknown server error.'),
          );
        }
      } catch (err) {
        console.error('API request failed:', err);
        const isNetworkError =
          !err.response ||
          err.message?.includes('Network') ||
          err.code === 'ERR_NETWORK';

        if (!isOnline || isNetworkError) {
          try {
            offlineService.addToSyncQueue({
              endpoint: '/save_attendance.php',
              payload: payload,
              type: 'attendance_submission',
            });
            saveTemporaryLog();
            alert(
              'You are offline. Attendance saved locally and will sync automatically when you reconnect.',
            );
            navigate('/faculty-dashboard');
          } catch (queueErr) {
            console.error('Failed to queue attendance:', queueErr);
            setRuntimeError('Failed to save offline data. Please try again.');
          }
        } else {
          const errorMsg =
            err.response?.data?.message ||
            `Server Error (${err.response?.status})`;
          setRuntimeError(
            JSON.stringify(
              err.response?.data || 'Server error details unavailable.',
            ),
          );
          alert(`Submission Failed:\n\n${errorMsg}`);
        }
      }
    } catch (error) {
      console.error('Submission error:', error);
      alert('A critical error occurred. Please try again.');
      setRuntimeError(error?.message || String(error));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredStudents = students.filter((s) => {
    const name = s.student_name || '';
    const roll = s.rollno || '';
    return (
      name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      roll.toLowerCase().includes(searchTerm.toLowerCase())
    );
  });

  if (runtimeError) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center p-4 ${
          isDarkMode ? 'bg-black text-slate-100' : 'bg-slate-50 text-slate-700'
        }`}
      >
        <div
          className={`max-w-xl w-full p-6 rounded-2xl border shadow-lg backdrop-blur-xl
          ${
            isDarkMode
              ? 'bg-white/8 border-white/25'
              : 'bg-white border-slate-200'
          }`}
        >
          <h2 className="text-lg font-semibold mb-2">An error occurred</h2>
          <pre className="text-sm whitespace-pre-wrap text-slate-500 dark:text-slate-400 mb-4">
            {String(runtimeError)}
          </pre>
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setRuntimeError(null)}>
              Dismiss
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${
          isDarkMode ? 'bg-black text-slate-100' : 'bg-slate-50 text-slate-700'
        }`}
      >
        Loading Class List...
      </div>
    );
  }

  const presentCount = Object.values(attendance).filter(
    (v) => v === 'Present',
  ).length;
  const absentCount = Object.values(attendance).filter(
    (v) => v === 'Absent',
  ).length;

  return (
    <div
      className={`min-h-screen font-sans transition-colors duration-300 relative
      ${
        isDarkMode
          ? 'bg-gradient-to-br from-black via-slate-950 to-slate-900 text-slate-100'
          : 'bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200 text-slate-900'
      }`}
      style={{
        paddingTop: 0,
        paddingLeft: 'env(safe-area-inset-left)',
        paddingRight: 'env(safe-area-inset-right)',
        paddingBottom: 'max(6rem, env(safe-area-inset-bottom) + 3.5rem)',
      }}
    >
      {/* background glows */}
      <div className="pointer-events-none fixed -top-32 -left-16 w-80 h-80 rounded-full bg-blue-500/25 blur-[120px]" />
      <div className="pointer-events-none fixed -bottom-40 -right-10 w-96 h-96 rounded-full bg-indigo-500/20 blur-[140px]" />
      <div className="pointer-events-none fixed -bottom-32 -left-1/3 w-80 h-80 rounded-full bg-rose-500/20 blur-[130px]" />

      {/* transparent sticky header */}
      <div className="sticky top-0 z-30 mt-8">
        <div className="w-full px-3 sm:px-4 pt-2 pb-3">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
            {/* left */}
            <div className="flex items-center gap-3 min-w-0">
              <Button
                variant="ghost"
                onClick={() => navigate(-1)}
                className={`shrink-0 rounded-full border shadow-sm
                  ${
                    isDarkMode
                      ? 'bg-black/60 border-white/30 text-slate-200 hover:bg-black/80'
                      : 'bg-white/90 border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold leading-tight truncate">
                  Mark Attendance
                </h1>
                <div className="flex items-center gap-2 mt-1 min-w-0">
                  <span
                    className={`text-[11px] font-mono px-1.5 py-0.5 rounded border shrink-0
                    ${
                      isDarkMode
                        ? 'border-white/30 bg-black/60 text-slate-100'
                        : 'border-slate-200 bg-slate-100 text-slate-700'
                    }`}
                  >
                    {course?.course_code}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {course?.course_name}
                  </span>
                </div>
              </div>
            </div>

            {/* right */}
            <div className="flex items-center gap-2 shrink-0">
              <div
                className={`
                  hidden sm:flex items-center gap-2 rounded-2xl px-3 py-1.5 border
                  ${
                    isDarkMode
                      ? 'bg-white/5 border-white/25'
                      : 'bg-white/80 border-slate-200'
                  }
                `}
              >
                <Calendar className="h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-transparent border-none text-xs sm:text-sm focus:outline-none text-slate-800 dark:text-white w-[92px] sm:w-[110px]"
                />
              </div>
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                title="Refresh"
                className={`p-2 rounded-full border shadow-sm disabled:opacity-50 disabled:cursor-not-allowed
                ${
                  isDarkMode
                    ? 'bg-black/70 border-white/30 text-slate-100'
                    : 'bg-white/90 border-slate-200 text-slate-600'
                }`}
              >
                <RefreshCw
                  className={`h-6 w-6 ${
                    isRefreshing ? 'animate-spin' : ''
                  }`}
                />
              </button>
              <button
                onClick={toggleTheme}
                className={`p-2 rounded-full border shadow-sm
                ${
                  isDarkMode
                    ? 'bg-black/70 border-white/30 text-amber-300'
                    : 'bg-white/90 border-slate-200 text-amber-500'
                }`}
              >
                {isDarkMode ? (
                  <Sun className="h-6 w-6" />
                ) : (
                  <Moon className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* body; extra bottom padding so last cards are above the fixed bar */}
      <div className="max-w-5xl mx-auto px-4 mt-4 pb-32 space-y-6" style={{overflow:"hidden"}}>
        <Card
          className={`backdrop-blur-xl rounded-2xl shadow-lg
          ${
            isDarkMode
              ? 'bg-white/6 border-white/25'
              : 'bg-white/95 border-slate-200'
          }`}
        >
          <CardHeader className="p-4 border-b border-white/20 dark:border-white/20">
            <div className="flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="relative w-full md:flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400" />
                <Input
                  placeholder="Search by name or roll number..."
                  className={`pl-10 rounded-xl
                  ${
                    isDarkMode
                      ? 'bg-black/50 border-white/30 text-slate-100 placeholder:text-slate-500'
                      : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400'
                  }`}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <div className="flex gap-2 w-full md:w-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => markAll('Present')}
                  className={`flex-1 rounded-xl
                  ${
                    isDarkMode
                      ? 'text-emerald-300 border-emerald-400/70 bg-emerald-500/5 hover:bg-emerald-500/15'
                      : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                  }`}
                >
                  Mark All Present
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => markAll('Absent')}
                  className={`flex-1 rounded-xl
                  ${
                    isDarkMode
                      ? 'text-red-300 border-red-400/70 bg-red-500/5 hover:bg-red-500/15'
                      : 'text-red-600 border-red-200 hover:bg-red-50'
                  }`}
                >
                  Mark All Absent
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-4 flex justify-center gap-6 text-center">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              <div>
                <span className="text-2xl font-bold">{presentCount}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                  Present
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-500" />
              <div>
                <span className="text-2xl font-bold">{absentCount}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                  Absent
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-blue-500" />
              <div>
                <span className="text-2xl font-bold">{students.length}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">
                  Total
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredStudents.length > 0 ? (
            filteredStudents.map((student) => {
              const isPresent = attendance[student.rollno] === 'Present';
              return (
                <div
                  key={student.rollno}
                  onClick={() => toggleStatus(student.rollno)}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all duration-200 group backdrop-blur-xl
                  ${
                    isPresent
                      ? isDarkMode
                        ? 'bg-white/5 border-white/25 hover:border-emerald-400/70 hover:bg-white/10'
                        : 'bg-white/80 border-slate-200 hover	border-emerald-500/60'
                      : isDarkMode
                        ? 'bg-red-500/15 border-red-400/70'
                        : 'bg-red-500/10 border-red-400/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div
                        className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm
                        ${
                          isPresent
                            ? isDarkMode
                              ? 'bg-black/60 text-slate-200'
                              : 'bg-slate-100 text-slate-700'
                            : 'bg-red-500/20 text-red-500'
                        }`}
                      >
                        {student.student_name.charAt(0)}
                      </div>
                      <div className="flex-1">
                        <p className="font-bold text-sm line-clamp-1">
                          {student.student_name}
                        </p>
                        <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                          {student.rollno}
                        </p>
                      </div>
                    </div>
                    <div
                      className={`h-3 w-3 rounded-full transition-colors
                      ${isPresent ? 'bg-emerald-500' : 'bg-red-500'}`}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <div
              className={`col-span-full text-center py-20 rounded-2xl border-2 border-dashed backdrop-blur-xl
              ${
                isDarkMode
                  ? 'text-slate-300/80 border-white/25 bg-white/4'
                  : 'text-slate-500 border-slate-200 bg-white/90'
              }`}
            >
              <Search className="h-12 w-12 mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-medium">No Students Found</h3>
              <p>Your search for "{searchTerm}" did not match any students.</p>
            </div>
          )}
        </div>
      </div>

      {/* fixed bottom action bar */}
      <div
        className="fixed left-0 right-0 z-40"
        style={{ bottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="max-w-5xl mx-auto p-4">
          <div
            className={`rounded-2xl p-3 flex justify-between items-center shadow-2xl backdrop-blur-2xl border
            ${
              isDarkMode
                ? 'bg-black/40 border-white/25'
                : 'bg-white/70 border-slate-200'
            }`}
          >
            <div className="text-sm text-neutral-500 dark:text-neutral-400 hidden sm:block">
              <span className="font-bold text-neutral-800 dark:text-neutral-200">
                {presentCount}
              </span>{' '}
              Present,{' '}
              <span className="font-bold text-neutral-800 dark:text-neutral-200">
                {absentCount}
              </span>{' '}
              Absent
            </div>
            <Button
              size="lg"
              className={`w-full sm:w-auto text-white shadow-lg gap-2 px-6 rounded-xl font-semibold active:scale-95
              ${
                isDarkMode
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
                  : 'bg-gradient-to-r from-sky-500 to-indigo-500'
              }`}
              onClick={handleSubmitClick}
              disabled={submitting}
            >
              {submitting ? (
                'Saving...'
              ) : (
                <>
                  <Save className="h-4 w-4" /> Submit Attendance
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* popup with equal-width inputs */}
      {showMetaModal && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/40 backdrop-blur-sm overflow-x-hidden">
          <div
            className={`w-full max-w-md mx-auto md:max-h-[80vh] rounded-t-3xl md:rounded-3xl border shadow-2xl overflow-hidden
            ${
              isDarkMode
                ? 'bg-slate-950/95 border-white/15'
                : 'bg-white border-slate-200'
            }`}
          >
            <div className="p-4 md:p-5 border-b border-white/10">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Session details</h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Set hours and time for this attendance.
                  </p>
                </div>
                <button
                  onClick={() => setShowMetaModal(false)}
                  className={`text-xs px-2 py-1 rounded-full border
                  ${
                    isDarkMode
                      ? 'border-white/20 text-slate-200 hover:bg-white/10'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Close
                </button>
              </div>
            </div>

            <div className="p-4 md:p-5 space-y-4 text-sm overflow-y-auto overflow-x-hidden">
              {/* three equal-width fields in one row at md+ */}
              <div className="flex flex-col gap-3 md:flex-row md:gap-3">
                {/* Number of hours */}
                <div className="flex flex-col gap-1 flex-1">
                  <label className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Number of hours
                  </label>
                  <select
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                    className={`block w-full box-border rounded-xl border px-3 py-2 bg-transparent text-sm
                    ${
                      isDarkMode
                        ? 'border-white/25 bg-black/40 text-slate-100'
                        : 'border-slate-300 bg-white text-slate-800'
                    }`}
                  >
                    <option value="1">1 hour</option>
                    <option value="2">2 hours</option>
                    <option value="3">3 hours</option>
                    <option value="4">4 hours</option>
                  </select>
                </div>

                {/* Start time */}
                <div className="flex flex-col gap-1 flex-1">
                  <label className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Start time
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className={`block w-auto box-border rounded-xl border px-3 py-2 bg-transparent text-sm
                    ${
                      isDarkMode
                        ? 'border-white/25 bg-black/40 text-slate-100'
                        : 'border-slate-300 bg-white text-slate-800'
                    }`}
                  />
                </div>

                {/* End time */}
                <div className="flex flex-col gap-1 flex-1">
                  <label className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    End time
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className={`block w-auto box-border rounded-xl border px-3 py-2 bg-transparent text-sm
                    ${
                      isDarkMode
                        ? 'border-white/25 bg-black/40 text-slate-100'
                        : 'border-slate-300 bg-white text-slate-800'
                    }`}
                  />
                </div>
              </div>

              <Button
                className={`w-full mt-1 rounded-xl text-sm font-semibold shadow-md
                ${
                  isDarkMode
                    ? 'bg-blue-500 hover:bg-blue-400 text-black'
                    : 'bg-sky-600 hover:bg-sky-500 text-white'
                }`}
                onClick={handleConfirmAndSubmit}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
=======
    ArrowLeft, 
    Save, 
    CheckCircle2, 
    XCircle, 
    Search, 
    Calendar,
    Sun,
    Moon,
    User,
    Users,
    RefreshCw
} from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

const TakeAttendance = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const { course } = location.state || {}; 

    const [students, setStudents] = useState([]);
    const [attendance, setAttendance] = useState({}); 
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [runtimeError, setRuntimeError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const { isOnline } = useNetworkStatus();
    const { isDarkMode, toggleTheme } = useTheme();
    const [isRefreshing, setIsRefreshing] = useState(false);

    useEffect(() => {
        if (!course) {
            navigate('/faculty-dashboard');
            return;
        }
        fetchStudents();
    }, [course, navigate]);

    // Capture runtime errors/unhandled rejections so silent errors become visible in-app
    useEffect(() => {
        const onError = (event) => {
            try {
                const message = event?.message || (event && String(event)) || 'Unknown error';
                console.error('Runtime error captured:', event);
                setRuntimeError(message);
            } catch (e) {
                console.error('Error handling onError', e);
            }
        };

        const onRejection = (event) => {
            try {
                const reason = event?.reason;
                console.error('Unhandled rejection captured:', reason);
                setRuntimeError(reason?.message || String(reason));
            } catch (e) {
                console.error('Error handling onRejection', e);
            }
        };

        window.addEventListener('error', onError);
        window.addEventListener('unhandledrejection', onRejection);
        return () => {
            window.removeEventListener('error', onError);
            window.removeEventListener('unhandledrejection', onRejection);
        };
    }, []);

    // Network status provided by NetworkContext (no local listeners needed)

    const handleRefresh = async () => {
        if (isRefreshing) return;
        setIsRefreshing(true);
        await fetchStudents();
        setIsRefreshing(false);
    };

    const fetchStudents = async () => {
        setLoading(true);
        const cacheKey = `students_${course.course_code}_${course.year}_${course.sem}_${course.section || 'A'}`;

        // 1. Load from cache for instant UI
        const cachedStudents = offlineService.getCachedData(cacheKey);
        if (cachedStudents) {
            setStudents(cachedStudents);
            const initialAttendance = {};
            cachedStudents.forEach(s => {
                initialAttendance[s.rollno] = 'Present';
            });
            setAttendance(initialAttendance);
        }

        // 2. If offline, stop here. The cached data is all we can show.
        if (!isOnline) {
            setLoading(false);
            if (!cachedStudents) {
                setRuntimeError("You are offline and this class list hasn't been cached. Please connect to the internet to load it for the first time.");
            }
            return;
        }

        // 3. Fetch from network
        try {
            const response = await api.get(`/get_class_students.php?dept=${course.department || course.branch}&year=${course.year}&sem=${course.sem}&sec=${course.section || ''}`);
            
            if (response.data.status === 'success') {
                const mappedStudents = response.data.students.map(s => ({
                    rollno: s.id,
                    student_name: s.name
                }));

                setStudents(mappedStudents);

                const initialAttendance = {};
                mappedStudents.forEach(s => {
                    initialAttendance[s.rollno] = 'Present';
                });
                setAttendance(initialAttendance);

                // 4. Update cache with fresh data
                offlineService.setCachedData(cacheKey, mappedStudents);
            } else {
                console.error("Failed to load students:", response.data.message);
                if (!cachedStudents) setStudents([]); // Only clear if no cache
            }
        } catch (error) {
            console.error("Error fetching students:", error);
            if (!cachedStudents) {
                setRuntimeError("Failed to fetch student list. Please check your connection and try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    const toggleStatus = (rollno) => {
        if (!rollno) {
            console.warn('toggleStatus called with invalid rollno:', rollno);
            return;
        }

        setAttendance(prev => ({
            ...prev,
            [rollno]: prev[rollno] === 'Present' ? 'Absent' : 'Present'
        }));
    };

    const markAll = (status) => {
        const newAttendance = {};
        students.forEach(s => {
            // Check against search term before bulk marking
            const name = s.student_name || "";
            const roll = s.rollno || "";
            
            if (name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                roll.toLowerCase().includes(searchTerm.toLowerCase())) {
                newAttendance[s.rollno] = status;
            } else {
                newAttendance[s.rollno] = attendance[s.rollno];
            }
        });
        setAttendance(prev => ({ ...prev, ...newAttendance }));
    };

    const handleSubmit = async () => {
        if (!window.confirm(`Submit attendance for ${date}? This cannot be undone.`)) return;

        setSubmitting(true);
        try {
            const stored = localStorage.getItem('user');
            let user = null;
            if (stored) {
                try {
                    user = JSON.parse(stored);
                } catch (e) {
                    console.error('Failed to parse user from localStorage', e);
                }
            }

            if (!user || !user.id) {
                alert('No logged-in user found. Please login again.');
                setSubmitting(false);
                return;
            }

            // Build rich records array with Names
            const richRecords = students.map(student => ({
                id: student.rollno,
                name: student.student_name,
                status: attendance[student.rollno] || 'Absent' // Default to Absent if missing
            }));

            const payload = {
                course_code: course.course_code,
                faculty_id: user.id,
                date: date,
                records: richRecords,
                department: course.department || course.branch,
                year: course.year,
                sem: course.sem,
                section: course.section || 'A'
            };

            console.log('Submitting attendance payload:', payload);

            let response;
            
            try {
                response = await api.post('/save_attendance.php', payload);
                console.log('Submit response:', response);
                
                if (response?.data?.status === 'success' || response?.data?.status === 'partial') {
                    // Handle locked records if present (partial success)
                    if (response?.data?.status === 'partial' && response?.data?.locked_records) {
                        const lockedStudents = Object.keys(response.data.locked_records);
                        const totalLocked = lockedStudents.length;
                        const processed = response.data.processed_count || 0;
                        
                        alert(
                            `✅ Submitted Successfully!\n\n` +
                            `📊 ${processed} records saved\n` +
                            `⏱️ ${totalLocked} record${totalLocked > 1 ? 's' : ''} temporarily locked\n\n` +
                            `(Locked records can be updated within 15 minutes of original submission)`
                        );
                        console.warn('Locked records:', response.data.locked_records);
                    } else {
                        alert('Attendance submitted successfully!');
                    }
                    
                    navigate('/faculty-dashboard');
                } else {
                    console.error('Submit returned non-success:', response?.data);
                    setRuntimeError(JSON.stringify(response?.data || response, null, 2));
                    alert('Error: ' + (response?.data?.message || 'Unknown server error.'));
                }
            } catch (err) {
                console.error('API request failed:', err);
                
                // ========================================
                // INTELLIGENT ERROR HANDLING
                // ========================================
                
                // Check if this is a network error vs server error
                const isNetworkError = !err.response || 
                                      err.message?.includes('Network') || 
                                      err.code === 'ERR_NETWORK' ||
                                      err.code === 'ECONNABORTED';
                
                const isServerError = err.response?.status >= 400;
                const statusCode = err.response?.status;
                
                if (!isOnline || isNetworkError) {
                    // ========================================
                    // NETWORK ERROR: Queue for offline sync
                    // ========================================
                    console.warn('🔴 Network error detected. Queuing attendance for later sync...');
                    
                    try {
                        // Queue the attendance submission
                        const queueId = offlineService.addToSyncQueue({
                            endpoint: '/save_attendance.php',
                            payload: payload,
                            type: 'attendance_submission',
                            courseCode: course.course_code,
                            submissionDate: date
                        });
                        
                        alert(
                            '📴 You are offline!\n\n' +
                            'Your attendance has been saved locally and will be submitted automatically when you reconnect.\n\n' +
                            `Queue ID: ${queueId.substring(0, 8)}...`
                        );
                        
                        console.log('✅ Attendance queued successfully:', queueId);
                        navigate('/faculty-dashboard');
                    } catch (queueErr) {
                        console.error('Failed to queue attendance:', queueErr);
                        setRuntimeError('Failed to save offline. Please try again.');
                    }
                } else if (isServerError) {
                    // ========================================
                    // SERVER ERROR: Show error, don't queue
                    // ========================================
                    const errorMsg = err.response?.data?.message || `Server Error (${statusCode})`;
                    
                    console.error(`Server returned ${statusCode}: ${errorMsg}`);
                    setRuntimeError(JSON.stringify(err.response?.data || err.response, null, 2));
                    alert(`❌ Submission Failed:\n\n${errorMsg}\n\nPlease check your data and try again.`);
                } else {
                    // ========================================
                    // UNKNOWN ERROR: Show error message
                    // ========================================
                    const serverPayload = err?.response?.data || err?.response || err;
                    setRuntimeError(typeof serverPayload === 'string' ? serverPayload : JSON.stringify(serverPayload, null, 2));
                    alert('Failed to submit attendance. Network or server error. See overlay for details.');
                }
                
                setSubmitting(false);
                return;
            }
        } catch (error) {
            console.error('Submission error:', error);
            alert('Failed to submit attendance. Please try again.');
            setRuntimeError(error?.message || String(error));
        } finally {
            setSubmitting(false);
        }
    };

    // Robust filter logic with null checks
    const filteredStudents = students.filter(s => {
        const name = s.student_name || ""; // Default to empty string if undefined
        const roll = s.rollno || "";       // Default to empty string if undefined
        return name.toLowerCase().includes(searchTerm.toLowerCase()) || 
               roll.toLowerCase().includes(searchTerm.toLowerCase());
    });

    if (runtimeError) return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-500 dark:text-slate-400 p-4">
            <div className="max-w-xl w-full p-6 rounded-lg border bg-white dark:bg-white/5 border-slate-200 dark:border-white/10">
                <h2 className="text-lg font-semibold text-slate-800 dark:text-white mb-2">An error occurred</h2>
                <pre className="text-sm whitespace-pre-wrap text-slate-500 dark:text-slate-400 mb-4">{String(runtimeError)}</pre>
                <div className="flex gap-2 justify-end">
                    <Button variant="outline" onClick={() => setRuntimeError(null)}>Dismiss</Button>
                </div>
            </div>
        </div>
    );

    if (loading) return <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center text-slate-500 dark:text-slate-400">Loading Class List...</div>;

    const presentCount = Object.values(attendance).filter(v => v === 'Present').length;
    const absentCount = Object.values(attendance).filter(v => v === 'Absent').length;

    return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans text-slate-900 dark:text-slate-200 pb-32 transition-colors duration-300 relative">
            {/* iOS-inspired liquid background */}
            <div style={{ animationDelay: '0s' }} className={`fixed -top-1/4 -left-1/4 w-96 h-96 rounded-full blur-[120px] opacity-30 animate-pulse ${isDarkMode ? 'bg-violet-600' : 'bg-violet-200'}`} />
            <div style={{ animationDelay: '2s' }} className={`fixed -bottom-1/4 -right-1/4 w-96 h-96 rounded-full blur-[120px] opacity-30 animate-pulse ${isDarkMode ? 'bg-sky-600' : 'bg-sky-200'}`} />
            <div style={{ animationDelay: '4s' }} className={`fixed -bottom-1/4 -left-1/3 w-80 h-80 rounded-full blur-[120px] opacity-30 animate-pulse ${isDarkMode ? 'bg-rose-600' : 'bg-rose-200'}`} />

            {/* Sticky Header */}
            <div className="sticky top-0 z-30 backdrop-blur-md border-b bg-white/95 dark:bg-slate-900/95 border-slate-200 dark:border-white/5 transition-colors duration-300 pt-8">
                <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" onClick={() => navigate(-1)} className="text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-white/10 -ml-2">
                            <ArrowLeft className="h-5 w-5" />
                        </Button>
                        <div>
                            <h1 className="text-lg font-bold text-slate-800 dark:text-white leading-tight">Mark Attendance</h1>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-mono px-1.5 py-0.5 rounded border border-slate-200 dark:border-white/10 bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300">
                                    {course?.course_code}
                                </span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[150px] sm:max-w-xs">{course?.course_name}</span>
                            </div>
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        <div className="hidden sm:flex items-center gap-2 bg-white/5 border border-white/10 rounded-lg px-3 py-1.5">
                            <Calendar className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                            <input 
                                type="date" 
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                className="bg-transparent border-none text-sm focus:outline-none text-slate-800 dark:text-white w-[110px]"
                            />
                        </div>
                        <button
                            onClick={handleRefresh}
                            disabled={isRefreshing}
                            title="Refresh Page"
                            className="p-2 rounded-full transition-all duration-300 border shadow-sm bg-white dark:bg-white/10 border-slate-200 dark:border-white/20 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-white/20 disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <RefreshCw className={`h-5 w-5 ${isRefreshing ? 'animate-spin' : ''}`} />
                        </button>
                        <button 
                            onClick={toggleTheme}
                            className="p-2 rounded-full transition-all duration-300 border shadow-sm bg-white dark:bg-white/10 border-slate-200 dark:border-white/20 text-slate-600 dark:text-yellow-400 hover:bg-slate-50 dark:hover:bg-white/20"
                        >
                            {isDarkMode ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                        </button>
                    </div>
                </div>
            </div>

            <div className="max-w-5xl mx-auto p-4 space-y-6">
                {/* Control Panel */}
                <Card className="bg-white/70 dark:bg-white/10 backdrop-blur-xl border-slate-200 dark:border-white/10 shadow-sm">
                    <CardHeader className="p-4 border-b border-slate-200 dark:border-white/10">
                        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                            <div className="relative w-full md:flex-1">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500 dark:text-slate-400" />
                                <Input 
                                    placeholder="Search by name or roll number..." 
                                    className="pl-10 bg-white/0 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder-slate-400 rounded-lg"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <div className="flex gap-2 w-full md:w-auto">
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => markAll('Present')}
                                    className="flex-1 text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:bg-emerald-500/5 dark:border-emerald-500/20 dark:hover:bg-emerald-500/10 dark:text-emerald-400"
                                >
                                    Mark All Present
                                </Button>
                                <Button 
                                    variant="outline" 
                                    size="sm" 
                                    onClick={() => markAll('Absent')}
                                    className="flex-1 text-red-600 border-red-200 hover:bg-red-50 dark:bg-red-500/5 dark:border-red-500/20 dark:hover:bg-red-500/10 dark:text-red-400"
                                >
                                    Mark All Absent
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-4 flex justify-center gap-6 text-center">
                        <div className="flex items-center gap-2">
                            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                            <div>
                                <span className="text-2xl font-bold text-slate-800 dark:text-white">{presentCount}</span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">Present</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <XCircle className="h-5 w-5 text-red-500" />
                            <div>
                                <span className="text-2xl font-bold text-slate-800 dark:text-white">{absentCount}</span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">Absent</span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-blue-500" />
                            <div>
                                <span className="text-2xl font-bold text-slate-800 dark:text-white">{students.length}</span>
                                <span className="text-xs text-slate-500 dark:text-slate-400 ml-1">Total</span>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Student List Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredStudents.length > 0 ? (
                        filteredStudents.map((student) => {
                            const isPresent = attendance[student.rollno] === 'Present';
                            return (
                                <div 
                                    key={student.rollno}
                                    onClick={() => toggleStatus(student.rollno)}
                                    className={`p-4 rounded-2xl border cursor-pointer transition-all duration-200 group ${
                                        isPresent 
                                        ? 'bg-white/60 dark:bg-white/5 border-slate-200 dark:border-white/10 hover:border-emerald-500/50 hover:shadow-lg'
                                        : 'bg-red-500/10 dark:bg-red-500/10 border-red-500/20 dark:border-red-500/30'
                                    }`}
                                >
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={`h-10 w-10 rounded-full flex items-center justify-center font-bold text-sm ${
                                                isPresent 
                                                ? 'bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300' 
                                                : 'bg-red-500/20 text-red-500'
                                            }`}>
                                                {student.student_name.charAt(0)}
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-bold text-sm text-slate-800 dark:text-white line-clamp-1">{student.student_name}</p>
                                                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{student.rollno}</p>
                                            </div>
                                        </div>
                                        <div className={`h-3 w-3 rounded-full transition-colors ${isPresent ? 'bg-emerald-500' : 'bg-red-500'}`} />
                                    </div>
                                </div>
                            );
                        })
                    ) : (
                        <div className="col-span-full text-center py-20 text-slate-500 dark:text-slate-400 border-2 border-dashed border-slate-200 dark:border-white/10 rounded-2xl">
                            <Search className="h-12 w-12 mx-auto mb-4 opacity-30" />
                            <h3 className="text-lg font-medium text-slate-800 dark:text-white">No Students Found</h3>
                            <p>Your search for "{searchTerm}" did not match any students.</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Floating Action Bar */}
            <div className="fixed left-0 right-0 z-40" style={{ bottom: 'env(safe-area-inset-bottom)' }}>
                <div className="max-w-5xl mx-auto p-4">
                    <div className="bg-white/50 dark:bg-black/30 backdrop-blur-2xl border border-slate-900/10 dark:border-white/10 rounded-2xl p-3 flex justify-between items-center shadow-2xl shadow-black/20">
                        <div className="text-sm text-neutral-500 dark:text-neutral-400 hidden sm:block">
                            <span className="font-bold text-neutral-800 dark:text-neutral-200">{presentCount}</span> Present, <span className="font-bold text-neutral-800 dark:text-neutral-200">{absentCount}</span> Absent
                        </div>
                        <Button 
                            size="lg" 
                            className={`w-full sm:w-auto text-white shadow-lg shadow-indigo-500/20 gap-2 px-6 rounded-xl transition-all active:scale-95 font-semibold ${isDarkMode ? 'bg-gradient-to-r from-blue-600 to-indigo-600' : 'bg-gradient-to-r from-sky-500 to-indigo-500'}`}
                            onClick={handleSubmit}
                            disabled={submitting}
                        >
                            {submitting ? (
                                "Saving..."
                            ) : (
                                <><Save className="h-4 w-4" /> Submit Attendance</>
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
>>>>>>> 3868989eaab8195f82dab55746bbd75330cd47ec
};

export default TakeAttendance;