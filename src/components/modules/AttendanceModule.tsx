import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/context/AppContext';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Coffee, Play, Square } from 'lucide-react';

const AttendanceModule: React.FC = () => {
  const { currentUser, updateAttendanceState, getAttendanceState, addNotification, users, attendanceStates } = useApp();
  const { toast } = useToast();
  const [currentTime, setCurrentTime] = useState(new Date());
  
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'global_admin';
  const isHR = currentUser?.department === 'HR';

  // Get persisted attendance state
  const attendanceState = getAttendanceState();
  const clockInTime = attendanceState?.clockInTime ? new Date(attendanceState.clockInTime) : null;
  const clockOutTime = attendanceState?.clockOutTime ? new Date(attendanceState.clockOutTime) : null;
  const breakStartTime = attendanceState?.breakStartTime ? new Date(attendanceState.breakStartTime) : null;
  const breakEndTime = attendanceState?.breakEndTime ? new Date(attendanceState.breakEndTime) : null;
  const isOnBreak = attendanceState?.isOnBreak || false;

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
      
      // Auto clock out after 24 hours
      if (clockInTime && !clockOutTime) {
        const hoursWorked = (new Date().getTime() - clockInTime.getTime()) / (1000 * 60 * 60);
        if (hoursWorked >= 24) {
          handleClockOut();
        }
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [clockInTime, clockOutTime]);

  // Check if already clocked in today
  const hasAlreadyClockedInToday = () => {
    if (!clockInTime) return false;
    const today = new Date();
    const clockInDate = new Date(clockInTime);
    return clockInDate.toDateString() === today.toDateString() && !clockOutTime;
  };

  const handleClockIn = () => {
    // Prevent multiple clock-ins in a day without clocking out first
    if (hasAlreadyClockedInToday()) {
      toast({ title: 'Already Clocked In', description: 'You have already clocked in today. Clock out first to clock in again.', variant: 'destructive' });
      return;
    }
    
    const now = new Date();
    updateAttendanceState({ clockInTime: now, clockOutTime: undefined, breakStartTime: undefined, breakEndTime: undefined, isOnBreak: false });
    addNotification({
      type: 'system',
      message: `You clocked in at ${now.toLocaleTimeString()}`,
      read: false,
      userId: currentUser?.id,
    });
    toast({ title: 'Clocked In', description: `You clocked in at ${now.toLocaleTimeString()}` });
  };

  const handleClockOut = () => {
    if (!clockInTime) {
      toast({ title: 'Error', description: 'You need to clock in first', variant: 'destructive' });
      return;
    }
    if (isOnBreak) {
      toast({ title: 'Error', description: 'Please end your break first', variant: 'destructive' });
      return;
    }
    const now = new Date();
    updateAttendanceState({ clockOutTime: now, isOnBreak: false });
    addNotification({
      type: 'system',
      message: `You clocked out at ${now.toLocaleTimeString()}`,
      read: false,
      userId: currentUser?.id,
    });
    toast({ title: 'Clocked Out', description: `You clocked out at ${now.toLocaleTimeString()}` });
  };

  const handleBreakStart = () => {
    if (!clockInTime) {
      toast({ title: 'Error', description: 'You need to clock in first', variant: 'destructive' });
      return;
    }
    if (clockOutTime) {
      toast({ title: 'Error', description: 'You have already clocked out', variant: 'destructive' });
      return;
    }
    const now = new Date();
    updateAttendanceState({ breakStartTime: now, isOnBreak: true });
    addNotification({
      type: 'system',
      message: `Break started at ${now.toLocaleTimeString()}`,
      read: false,
      userId: currentUser?.id,
    });
    toast({ title: 'Break Started', description: `Break started at ${now.toLocaleTimeString()}` });
  };

  const handleBreakEnd = () => {
    if (!isOnBreak) return;
    const now = new Date();
    updateAttendanceState({ breakEndTime: now, isOnBreak: false });
    addNotification({
      type: 'system',
      message: `Break ended at ${now.toLocaleTimeString()}`,
      read: false,
      userId: currentUser?.id,
    });
    toast({ title: 'Break Ended', description: `Break ended at ${now.toLocaleTimeString()}` });
  };

  const calculateWorkHours = () => {
    if (!clockInTime) return '0:00';
    const endTime = clockOutTime || currentTime;
    let workTime = endTime.getTime() - clockInTime.getTime();
    
    // Subtract break time if applicable
    if (breakStartTime) {
      const breakEnd = breakEndTime || (isOnBreak ? currentTime : breakStartTime);
      const breakTime = breakEnd.getTime() - breakStartTime.getTime();
      workTime -= breakTime;
    }
    
    const hours = Math.floor(workTime / (1000 * 60 * 60));
    const minutes = Math.floor((workTime % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}:${minutes.toString().padStart(2, '0')}`;
  };

  const calculateBreakDuration = () => {
    if (!breakStartTime) return '0:00';
    const endTime = breakEndTime || (isOnBreak ? currentTime : breakStartTime);
    const diff = endTime.getTime() - breakStartTime.getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    return `${minutes} min`;
  };

  // Get elapsed time since clock in (for display)
  const getElapsedTime = () => {
    if (!clockInTime || clockOutTime) return null;
    const diff = currentTime.getTime() - clockInTime.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  // Get the current week's attendance data for the user
  const weeklyAttendanceData = useMemo(() => {
    if (!currentUser) return [];
    
    const today = new Date();
    const dayOfWeek = today.getDay();
    // Monday = 1, Sunday = 0; get Monday of current week
    const monday = new Date(today);
    monday.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
    monday.setHours(0, 0, 0, 0);
    
    const weekDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    
    return weekDays.map((dayName, idx) => {
      const dayDate = new Date(monday);
      dayDate.setDate(monday.getDate() + idx);
      const dateStr = dayDate.toISOString().split('T')[0];
      
      // Find attendance record for this date
      const record = attendanceStates.find(
        a => a.userId === currentUser.id && a.date === dateStr
      );
      
      if (!record) {
        return {
          day: dayName,
          clockIn: '-',
          breakStart: '-',
          breakEnd: '-',
          clockOut: '-',
          hours: '-',
        };
      }
      
      const clockIn = record.clockInTime ? new Date(record.clockInTime) : null;
      const clockOut = record.clockOutTime ? new Date(record.clockOutTime) : null;
      const breakStart = record.breakStartTime ? new Date(record.breakStartTime) : null;
      const breakEnd = record.breakEndTime ? new Date(record.breakEndTime) : null;
      
      // Calculate work hours for the day
      let workHours = '-';
      if (clockIn && clockOut) {
        let workTime = clockOut.getTime() - clockIn.getTime();
        if (breakStart && breakEnd) {
          workTime -= (breakEnd.getTime() - breakStart.getTime());
        }
        const hrs = Math.floor(workTime / (1000 * 60 * 60));
        const mins = Math.floor((workTime % (1000 * 60 * 60)) / (1000 * 60));
        workHours = `${hrs}:${mins.toString().padStart(2, '0')}`;
      }
      
      return {
        day: dayName,
        clockIn: clockIn ? clockIn.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
        breakStart: breakStart ? breakStart.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
        breakEnd: breakEnd ? breakEnd.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
        clockOut: clockOut ? clockOut.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-',
        hours: workHours,
      };
    });
  }, [currentUser, attendanceStates]);

  return (
    <div className="space-y-6">
      <div className="module-card">
        <h2 className="text-2xl font-bold text-primary mb-6">Attendance</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          <div className="dashboard-card text-center">
            <h3 className="text-sm text-muted-foreground mb-2">Current Time</h3>
            <div className="text-3xl font-bold text-primary">
              {currentTime.toLocaleTimeString()}
            </div>
            <div className="text-sm text-muted-foreground">
              {currentTime.toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </div>
          </div>

          <div className="dashboard-card text-center">
            <h3 className="text-sm text-muted-foreground mb-2">Clock In</h3>
            <div className="text-3xl font-bold text-success mb-3">
              {clockInTime ? clockInTime.toLocaleTimeString() : '--:--'}
            </div>
            <Button 
              onClick={handleClockIn}
              disabled={!!clockInTime && !clockOutTime}
              className="w-full bg-success hover:bg-success/90"
            >
              <Play className="w-4 h-4 mr-2" />
              {clockInTime && !clockOutTime ? 'Clocked In' : 'Clock In'}
            </Button>
          </div>

          <div className="dashboard-card text-center">
            <h3 className="text-sm text-muted-foreground mb-2">Break</h3>
            <div className="text-3xl font-bold text-warning mb-3">
              {breakStartTime ? calculateBreakDuration() : '--:--'}
            </div>
            {!isOnBreak ? (
              <Button 
                onClick={handleBreakStart}
                disabled={!clockInTime || !!clockOutTime}
                className="w-full bg-warning hover:bg-warning/90"
              >
                <Coffee className="w-4 h-4 mr-2" />
                Start Break
              </Button>
            ) : (
              <Button 
                onClick={handleBreakEnd}
                className="w-full bg-info hover:bg-info/90"
              >
                <Square className="w-4 h-4 mr-2" />
                End Break
              </Button>
            )}
          </div>

          <div className="dashboard-card text-center">
            <h3 className="text-sm text-muted-foreground mb-2">Clock Out</h3>
            <div className="text-3xl font-bold text-destructive mb-3">
              {clockOutTime ? clockOutTime.toLocaleTimeString() : '--:--'}
            </div>
            <Button 
              onClick={handleClockOut}
              disabled={!!clockOutTime || !clockInTime || isOnBreak}
              variant="destructive"
              className="w-full"
            >
              {clockOutTime ? 'Clocked Out' : 'Clock Out'}
            </Button>
          </div>
        </div>

        {/* Live timer when clocked in */}
        {clockInTime && !clockOutTime && (
          <div className="bg-info/10 border border-info rounded-lg p-4 mb-6 text-center">
            <h3 className="font-semibold text-info mb-2">Time Since Clock In</h3>
            <div className="text-4xl font-mono font-bold text-info">{getElapsedTime()}</div>
            <p className="text-sm text-muted-foreground mt-2">Work Hours: {calculateWorkHours()}</p>
          </div>
        )}

        {clockInTime && clockOutTime && (
          <div className="bg-success/10 border border-success rounded-lg p-4 mb-6 text-center">
            <h3 className="font-semibold text-success mb-2">Today's Summary</h3>
            <div className="text-2xl font-bold">{calculateWorkHours()} hours worked</div>
            {breakStartTime && breakEndTime && (
              <div className="text-sm text-muted-foreground mt-1">
                Break: {calculateBreakDuration()}
              </div>
            )}
          </div>
        )}

        {isOnBreak && (
          <div className="bg-warning/10 border border-warning rounded-lg p-4 mb-6 text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Coffee className="w-5 h-5 text-warning" />
              <span className="font-semibold text-warning">Currently on Break</span>
            </div>
            <div className="text-sm text-muted-foreground">
              Started at {breakStartTime?.toLocaleTimeString()} • Duration: {calculateBreakDuration()}
            </div>
          </div>
        )}
      </div>

      <div className="module-card">
        <h3 className="font-semibold text-primary mb-4">Weekly Attendance</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted">
                <th className="p-3 text-left text-primary font-semibold">Day</th>
                <th className="p-3 text-left text-primary font-semibold">Clock In</th>
                <th className="p-3 text-left text-primary font-semibold">Break Start</th>
                <th className="p-3 text-left text-primary font-semibold">Break End</th>
                <th className="p-3 text-left text-primary font-semibold">Clock Out</th>
                <th className="p-3 text-left text-primary font-semibold">Work Hours</th>
              </tr>
            </thead>
            <tbody>
              {weeklyAttendanceData.map((record, idx) => (
                <tr key={idx} className="border-b border-border hover:bg-muted/50 transition-colors">
                  <td className="p-3 font-medium">{record.day}</td>
                  <td className="p-3">{record.clockIn}</td>
                  <td className="p-3">{record.breakStart}</td>
                  <td className="p-3">{record.breakEnd}</td>
                  <td className="p-3">{record.clockOut}</td>
                  <td className="p-3">{record.hours}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin/HR can see all staff attendance */}
      {(isAdmin || isHR) && (
        <div className="module-card">
          <h3 className="font-semibold text-primary mb-4">Monthly Overview - All Staff</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
            <div className="dashboard-card text-center">
              <div className="text-2xl font-bold text-primary">22</div>
              <div className="text-sm text-muted-foreground">Working Days</div>
            </div>
            <div className="dashboard-card text-center">
              <div className="text-2xl font-bold text-success">{users.filter(u => u.status === 'active').length}</div>
              <div className="text-sm text-muted-foreground">Active Staff</div>
            </div>
            <div className="dashboard-card text-center">
              <div className="text-2xl font-bold text-warning">0</div>
              <div className="text-sm text-muted-foreground">On Leave</div>
            </div>
            <div className="dashboard-card text-center">
              <div className="text-2xl font-bold text-info">0%</div>
              <div className="text-sm text-muted-foreground">Avg Attendance</div>
            </div>
          </div>
        </div>
      )}

      {!isAdmin && !isHR && (
        <div className="module-card">
          <h3 className="font-semibold text-primary mb-4">Monthly Overview</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="dashboard-card text-center">
              <div className="text-2xl font-bold text-primary">22</div>
              <div className="text-sm text-muted-foreground">Working Days</div>
            </div>
          <div className="dashboard-card text-center">
              <div className="text-2xl font-bold text-success">0</div>
              <div className="text-sm text-muted-foreground">Days Present</div>
            </div>
            <div className="dashboard-card text-center">
              <div className="text-2xl font-bold text-warning">0</div>
              <div className="text-sm text-muted-foreground">Days Late</div>
            </div>
            <div className="dashboard-card text-center">
              <div className="text-2xl font-bold text-destructive">0</div>
              <div className="text-sm text-muted-foreground">Days Absent</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceModule;