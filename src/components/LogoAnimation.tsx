import React, { useEffect, useState } from 'react';

const BRAND_LOGO_URL = '/favicon.jpg';

interface LogoAnimationProps {
  onComplete: () => void;
}

const LogoAnimation: React.FC<LogoAnimationProps> = ({ onComplete }) => {
  const [isVisible, setIsVisible] = useState(true);
  const [isFadingOut, setIsFadingOut] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsFadingOut(true);
      setTimeout(() => {
        setIsVisible(false);
        onComplete();
      }, 500);
    }, 3000);

    return () => clearTimeout(timer);
  }, [onComplete]);

  if (!isVisible) return null;

  return (
    <div 
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center gradient-primary transition-opacity duration-500 ${isFadingOut ? 'opacity-0' : 'opacity-100'}`}
    >
      <div className="w-36 h-36 bg-primary-foreground rounded-full flex items-center justify-center mb-5 animate-pulse-slow overflow-hidden">
        <img
          src={BRAND_LOGO_URL}
          alt="Fly Connect Global company logo"
          className="w-28 h-28 object-contain"
          loading="eager"
          onError={(e) => {
            console.error('Logo failed to load');
            e.currentTarget.src = '/favicon.jpg';
          }}
        />
      </div>
      <h1 className="text-primary-foreground text-3xl font-bold animate-fade-in">
        Fly Connect Global
      </h1>
    </div>
  );
};

export default LogoAnimation;
