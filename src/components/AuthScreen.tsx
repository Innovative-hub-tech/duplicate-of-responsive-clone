import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useApp } from '@/context/AppContext';
import { useToast } from '@/hooks/use-toast';
import { User } from '@/types/crm';

const BRAND_LOGO_URL = '/favicon.jpg';

const AuthScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });

  // Password change state
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [pendingUser, setPendingUser] = useState<User | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const { login, register, updatePassword, users, currentUser } = useApp();
  const { toast } = useToast();

  const isFirstUser = users.length === 0;

  // Check if there's a logged-in user who needs password change
  useEffect(() => {
    if (currentUser && currentUser.needsPasswordChange) {
      setPendingUser(currentUser);
      setShowPasswordChange(true);
    }
  }, [currentUser]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const result = await login(loginEmail, loginPassword);
      
      if (result.success) {
        if (result.needsPasswordChange && result.user) {
          setPendingUser(result.user);
          setShowPasswordChange(true);
          toast({ 
            title: 'Password Change Required', 
            description: 'Please change your password before continuing.' 
          });
        } else {
          toast({ title: 'Success', description: 'Logged in successfully!' });
        }
      } else {
        toast({ title: 'Error', description: result.error || 'Invalid email or password', variant: 'destructive' });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Login failed', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (newPassword !== confirmNewPassword) {
      toast({ title: 'Error', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }

    if (newPassword.length < 6) {
      toast({ title: 'Error', description: 'Password must be at least 6 characters', variant: 'destructive' });
      return;
    }

    setIsLoading(true);
    try {
      if (pendingUser && await updatePassword(pendingUser.id, newPassword)) {
        toast({ 
          title: 'Password Updated', 
          description: 'Your password has been changed successfully. You are now logged in!' 
        });
        setShowPasswordChange(false);
        setPendingUser(null);
        setNewPassword('');
        setConfirmNewPassword('');
      } else {
        toast({ title: 'Error', description: 'Failed to update password', variant: 'destructive' });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Failed to update password', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isFirstUser) {
      toast({ 
        title: 'Registration Restricted', 
        description: 'Only Admin and HR can register new users. Please contact your administrator.', 
        variant: 'destructive' 
      });
      return;
    }

    if (registerData.password !== registerData.confirmPassword) {
      toast({ title: 'Error', description: 'Passwords do not match', variant: 'destructive' });
      return;
    }

    setIsLoading(true);
    try {
      if (await register(registerData, registerData.password)) {
        toast({ 
          title: 'Success', 
          description: 'You are now the Global Admin! You can add other users through HR Management.' 
        });
      } else {
        toast({ title: 'Error', description: 'Registration failed', variant: 'destructive' });
      }
    } catch (error: any) {
      toast({ title: 'Error', description: error.message || 'Registration failed', variant: 'destructive' });
    } finally {
      setIsLoading(false);
    }
  };

  // Password change modal/screen
  if (showPasswordChange && pendingUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-5 relative">
        <div className="logo-bg" />
        
        <div className="w-full max-w-md bg-card rounded-lg shadow-lg p-8 animate-slide-in relative z-10">
          <div className="text-center mb-6">
            <img src={BRAND_LOGO_URL} alt="Fly Connect Global" className="w-20 h-20 mx-auto mb-4 rounded-full" />
            <h2 className="text-2xl font-bold text-primary">Change Your Password</h2>
            <p className="text-muted-foreground mt-2">
              Welcome, {pendingUser.name}! Please set a new password to continue.
            </p>
          </div>

          <div className="bg-warning/10 border border-warning/20 rounded-lg p-3 mb-6">
            <p className="text-sm text-warning font-medium">
              Your account was created by HR. For security, you must change your password before accessing the system.
            </p>
          </div>

          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="new-password">New Password</Label>
              <Input
                id="new-password"
                type="password"
                placeholder="Enter new password (min 6 characters)"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-new-password">Confirm New Password</Label>
              <Input
                id="confirm-new-password"
                type="password"
                placeholder="Confirm your new password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Updating...' : 'Change Password & Continue'}
            </Button>
          </form>

          <p className="text-xs text-muted-foreground text-center mt-4">
            After changing your password, you'll be logged in automatically.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-5 relative">
      <div className="logo-bg" />
      
      <div className="w-full max-w-md bg-card rounded-lg shadow-lg p-8 animate-slide-in relative z-10">
        <div className="text-center mb-6">
          <img src={BRAND_LOGO_URL} alt="Fly Connect Global" className="w-20 h-20 mx-auto mb-4 rounded-full" />
          <h2 className="text-2xl font-bold text-primary">Fly Connect Global</h2>
        </div>

        <div className="flex border-b border-border mb-6">
          <button
            className={`flex-1 py-3 text-center font-medium transition-colors ${
              activeTab === 'login'
                ? 'text-primary border-b-2 border-primary'
                : 'text-muted-foreground hover:text-foreground'
            }`}
            onClick={() => setActiveTab('login')}
          >
            Login
          </button>
          {isFirstUser && (
            <button
              className={`flex-1 py-3 text-center font-medium transition-colors ${
                activeTab === 'register'
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
              onClick={() => setActiveTab('register')}
            >
              Setup Admin
            </button>
          )}
        </div>

        {activeTab === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="login-email">Email</Label>
              <Input
                id="login-email"
                type="email"
                placeholder="Enter your email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="login-password">Password</Label>
              <Input
                id="login-password"
                type="password"
                placeholder="Enter your password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Logging in...' : 'Login'}
            </Button>
            {!isFirstUser && (
              <p className="text-sm text-muted-foreground text-center mt-4">
                Contact HR or Admin to receive your login credentials
              </p>
            )}
            {isFirstUser && (
              <p className="text-sm text-warning text-center mt-4">
                No users found. Click "Setup Admin" to create the first admin account.
              </p>
            )}
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4">
            <div className="bg-primary/10 border border-primary/20 rounded-lg p-3 mb-4">
              <p className="text-sm text-primary font-medium">
                You will become the Global Admin with full system access.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="full-name">Full Name</Label>
              <Input
                id="full-name"
                placeholder="Enter your full name"
                value={registerData.name}
                onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="register-email">Email</Label>
              <Input
                id="register-email"
                type="email"
                placeholder="Enter your email"
                value={registerData.email}
                onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone (WhatsApp)</Label>
              <Input
                id="phone"
                type="tel"
                placeholder="Enter your phone number"
                value={registerData.phone}
                onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="register-password">Password</Label>
              <Input
                id="register-password"
                type="password"
                placeholder="Create a password"
                value={registerData.password}
                onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">Confirm Password</Label>
              <Input
                id="confirm-password"
                type="password"
                placeholder="Confirm your password"
                value={registerData.confirmPassword}
                onChange={(e) => setRegisterData({ ...registerData, confirmPassword: e.target.value })}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create Admin Account'}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
};

export default AuthScreen;
