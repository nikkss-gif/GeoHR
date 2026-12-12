import React from 'react';

export function AuthLayout({ children }) {
  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center p-5 sm:p-8 bg-background">
      <div className="w-full max-w-[430px] rounded-[28px] border border-border/80 bg-card p-7 sm:p-9 shadow-card animate-page-in">
        {children}
      </div>
    </div>
  );
}
