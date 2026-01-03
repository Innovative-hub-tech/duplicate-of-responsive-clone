import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useApp } from '@/context/AppContext';
import { Bell, Moon, Sun, LogOut } from 'lucide-react';

const BRAND_LOGO_URL = '/favicon.jpg';

const Header: React.FC = () => {
  const { currentUser, isDarkMode, toggleTheme, logout, getUserNotifications, markNotificationRead, setCurrentModule } = useApp();
  const [showNotifications, setShowNotifications] = useState(false);

  const notifications = getUserNotifications();
  const unreadCount = notifications.filter(n => !n.read).length;
  const hasNotifications = notifications.length > 0;

  const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const handleNotificationClick = (notification: typeof notifications[0]) => {
    markNotificationRead(notification.id);
    if (notification.targetModule) setCurrentModule(notification.targetModule);
    setShowNotifications(false);
  };

  return (
    <header className="bg-card shadow-md sticky top-0 z-50">
      <div className="container mx-auto px-5 py-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={BRAND_LOGO_URL}
              alt="Fly Connect Global company logo"
              className="w-10 h-10 rounded-full"
              loading="eager"
              onError={(e) => {
                e.currentTarget.src = '/favicon.jpg';
              }}
            />
            <span className="text-xl font-bold text-primary hidden sm:inline">Fly Connect Global CRM</span>
          </div>
          <div className="flex items-center gap-3 flex-wrap">
            <Button variant="ghost" size="icon" onClick={toggleTheme} className="text-foreground">
              {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            {hasNotifications && (
              <div className="relative">
                <Button variant="ghost" size="icon" onClick={() => setShowNotifications(!showNotifications)} className="relative text-foreground">
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && <span className="absolute -top-1 -right-1 bg-destructive text-destructive-foreground text-xs w-5 h-5 rounded-full flex items-center justify-center">{unreadCount}</span>}
                </Button>
                {showNotifications && (
                  <div className="fixed sm:absolute right-2 left-2 sm:left-auto sm:right-0 top-16 sm:top-full sm:mt-2 sm:w-80 bg-card rounded-lg shadow-lg border border-border z-50 max-h-[70vh] sm:max-h-96 overflow-y-auto">
                    <div className="p-3 sm:p-4 border-b border-border flex items-center justify-between sticky top-0 bg-card">
                      <h3 className="font-semibold text-primary text-sm sm:text-base">Notifications</h3>
                      <Button variant="ghost" size="sm" onClick={() => setShowNotifications(false)} className="h-8 w-8 p-0">✕</Button>
                    </div>
                    <div>
                      {notifications.map((notification) => (
                        <div key={notification.id} className={`p-3 sm:p-4 border-b border-border cursor-pointer hover:bg-muted transition-colors ${!notification.read ? 'bg-primary/5' : ''}`} onClick={() => handleNotificationClick(notification)}>
                          <p className="text-xs text-muted-foreground mb-1 capitalize">{notification.type}</p>
                          <p className="text-sm break-words">{notification.message}</p>
                          <p className="text-xs text-muted-foreground mt-1">{new Date(notification.timestamp).toLocaleTimeString()}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold overflow-hidden">
                {currentUser?.avatar ? <img src={currentUser.avatar} alt="" className="w-full h-full object-cover" /> : getInitials(currentUser?.name || 'U')}
              </div>
              <div className="hidden md:block">
                <div className="font-medium">{currentUser?.name}</div>
                <div className="text-xs text-muted-foreground">{currentUser?.department}</div>
              </div>
            </div>
            <Button variant="outline" size="sm" onClick={logout}>
              <LogOut className="w-4 h-4 mr-2" /><span className="hidden sm:inline">Logout</span>
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
