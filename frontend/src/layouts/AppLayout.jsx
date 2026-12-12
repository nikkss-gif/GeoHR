import React, { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';
import { Sidebar } from '@/components/layout/Sidebar';
import { Topbar } from '@/components/layout/Topbar';
import { useCompany } from '@/contexts/CompanyContext';

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const location = useLocation();
  const { company } = useCompany();
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
    setShowScrollTop(false);
  }, [location.pathname]);

  const handleScroll = (e) => {
    setShowScrollTop(e.currentTarget.scrollTop > 260);
  };

  const scrollToTop = () => {
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-background text-foreground">
      <Topbar onOpenMobileMenu={() => setMobileOpen(true)} />
      <div className="flex flex-1 min-h-0 overflow-hidden relative">
        <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain scroll-smooth-container"
        >
          <main
            key={`${company?.id || 'default'}-${location.pathname}`}
            className="px-4 py-5 pb-10 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto animate-page-in"
          >
            <Outlet />
          </main>
        </div>

        {/* Smooth Scroll-to-Top Floating Pill */}
        <button
          type="button"
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className={`fixed bottom-5 right-5 z-40 flex h-10 w-10 items-center justify-center rounded-full bg-[#0C7C49] text-white shadow-elevated transition-all duration-200 hover:bg-[#0A683D] hover:-translate-y-0.5 ${
            showScrollTop ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
          }`}
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
