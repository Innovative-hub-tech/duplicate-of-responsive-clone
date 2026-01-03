import React from 'react';
import { Loader2 } from 'lucide-react';

const FirebaseLoadingSpinner: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="text-muted-foreground text-lg">Initializing...</p>
      </div>
    </div>
  );
};

export default FirebaseLoadingSpinner;
