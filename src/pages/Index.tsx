import React, { useState, useEffect } from 'react';
import { useApp } from '@/context/AppContext';
import LogoAnimation from '@/components/LogoAnimation';
import WelcomeScreen from '@/components/WelcomeScreen';
import AuthScreen from '@/components/AuthScreen';
import MainApp from '@/components/MainApp';
import FirebaseLoadingSpinner from '@/components/FirebaseLoadingSpinner';

type AppScreen = 'loading' | 'welcome' | 'auth' | 'app';

const Index: React.FC = () => {
  const [currentScreen, setCurrentScreen] = useState<AppScreen>('loading');
  const { isAuthenticated, loading } = useApp();

  useEffect(() => {
    if (isAuthenticated && currentScreen !== 'loading') {
      setCurrentScreen('app');
    } else if (!isAuthenticated && currentScreen === 'app') {
      // When user logs out, return to auth screen immediately
      setCurrentScreen('auth');
    }
  }, [isAuthenticated, currentScreen]);

  const handleLogoComplete = () => {
    setCurrentScreen('welcome');
  };

  const handleEnter = () => {
    setCurrentScreen('auth');
  };

  // Show loading spinner while Firebase is initializing
  if (loading && currentScreen === 'loading') {
    return <FirebaseLoadingSpinner />;
  }

  if (currentScreen === 'loading') {
    return <LogoAnimation onComplete={handleLogoComplete} />;
  }

  if (currentScreen === 'welcome') {
    return <WelcomeScreen onEnter={handleEnter} />;
  }

  if (!isAuthenticated) {
    return <AuthScreen />;
  }

  return <MainApp />;
};

export default Index;
