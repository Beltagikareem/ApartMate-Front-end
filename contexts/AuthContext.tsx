import React from 'react';

export interface AuthContextType {
  signIn: (data: any) => Promise<void>;
  signOut: () => void;
  signUp: (data: any) => Promise<void>;
  completeOnboarding: () => Promise<void>;
}

export const AuthContext = React.createContext<AuthContextType | null>(null);
