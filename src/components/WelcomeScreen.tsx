import React from 'react';
import { Button } from '@/components/ui/button';

const BRAND_LOGO_URL = '/favicon.jpg';

interface WelcomeScreenProps {
  onEnter: () => void;
}

const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ onEnter }) => {
  return (
    <div className="min-h-screen gradient-primary flex flex-col items-center justify-center text-primary-foreground p-5 relative overflow-hidden">
      <div className="absolute inset-0 opacity-5">
        <div className="absolute inset-0" style={{
          backgroundImage: `url(${BRAND_LOGO_URL})`,
          backgroundSize: '200px',
          backgroundRepeat: 'repeat',
          transform: 'rotate(-15deg) scale(1.5)',
        }} />
      </div>
      
      <div className="relative z-10 text-center">
        <img 
          src={BRAND_LOGO_URL} 
          alt="Fly Connect Global" 
          className="w-32 h-32 mx-auto mb-8 rounded-full shadow-2xl animate-fly-in"
        />
        <h1 className="text-4xl md:text-5xl font-bold mb-5 animate-fly-in">
          Fly Connect Global CRM
        </h1>
        <p className="text-lg md:text-xl max-w-xl mx-auto mb-8 opacity-90 animate-fade-in">
          Streamline your operations with our comprehensive Customer Relationship Management system
        </p>
        <Button 
          onClick={onEnter}
          size="lg"
          className="bg-primary-foreground text-primary hover:bg-primary-foreground/90 text-lg px-10 py-6 animate-bounce-in"
        >
          Enter
        </Button>
      </div>
    </div>
  );
};

export default WelcomeScreen;
