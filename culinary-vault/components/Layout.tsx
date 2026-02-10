
import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { APP_VERSION } from '../constants';
import { supabase } from '../lib/supabase';

interface LayoutProps {
  children: React.ReactNode;
  user?: any;
  onLogout: () => Promise<void>;
}

const UserMenu: React.FC<{ user: any; onLogout: () => Promise<void> }> = ({ user, onLogout }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [isMasterChef, setIsMasterChef] = useState(false);
  const [isChefActive, setIsChefActive] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!user) return;
    const checkUserRole = async () => {
      const { data } = await supabase.from('profiles').select('is_master_chef, chef_info:chef_profiles(is_active)').eq('id', user.id).single();
      setIsMasterChef(!!data?.is_master_chef);
      setIsChefActive(!!(data?.chef_info as any)?.[0]?.is_active);
    };
    const checkRequests = async () => {
      const { count } = await supabase
        .from('connections')
        .select('*', { count: 'exact', head: true })
        .eq('receiver_id', user.id)
        .eq('status', 'pending');
      setPendingCount(count || 0);
    };
    checkUserRole();
    checkRequests();
    const interval = setInterval(checkRequests, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const avatarUrl = user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const fullName = user?.user_metadata?.full_name || 'Chef';
  const email = user?.email;

  return (
    <div className="relative" ref={menuRef}>
      <button 
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1 rounded-full hover:bg-slate-100 transition-all focus:outline-none relative"
      >
        <div className="w-9 h-9 rounded-full overflow-hidden border-2 border-emerald-100 shadow-sm bg-slate-50 flex items-center justify-center">
          {avatarUrl ? (
            <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
          ) : (
            <span className="text-emerald-700 font-bold text-sm">{fullName.charAt(0)}</span>
          )}
        </div>
        {pendingCount > 0 && (
          <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white animate-pulse">
            {pendingCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-3 w-72 bg-white border border-slate-200 rounded-[2rem] shadow-2xl py-6 z-50 animate-in fade-in zoom-in-95 duration-200">
          <div className="px-8 pb-4 mb-4 border-b border-slate-50">
            <p className="text-sm font-bold text-slate-900 truncate">{fullName}</p>
            <p className="text-[11px] text-slate-400 font-medium truncate">{email}</p>
          </div>
          
          <div className="px-4 space-y-1">
            {isMasterChef && (
              <Link 
                to="/chef-studio"
                onClick={() => setIsOpen(false)}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-amber-600 hover:bg-amber-50 rounded-2xl transition-all group"
              >
                <div className="flex items-center gap-3">
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                  Chef Studio
                </div>
                <div className={`w-2 h-2 rounded-full ${isChefActive ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-300'}`}></div>
              </Link>
            )}
            <Link 
              to="/marketplace"
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-amber-700 hover:bg-amber-50 rounded-2xl transition-all group"
            >
              <div className="flex items-center gap-3 text-amber-600">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z" /></svg>
                Marketplace
              </div>
            </Link>
            <Link 
              to="/chef-table"
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center justify-between px-4 py-3 text-sm font-semibold text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-2xl transition-all group"
            >
              <div className="flex items-center gap-3">
                <svg className="w-4 h-4 opacity-50 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                The Chef's Table
              </div>
              {pendingCount > 0 && (
                <span className="bg-red-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                  {pendingCount}
                </span>
              )}
            </Link>
            <Link 
              to="/settings"
              onClick={() => setIsOpen(false)}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 rounded-2xl transition-all group"
            >
              <svg className="w-4 h-4 opacity-50 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              </svg>
              Vault Settings
            </Link>
            <button 
              onClick={() => { setIsOpen(false); onLogout(); }}
              className="w-full flex items-center gap-3 px-4 py-3 text-sm font-semibold text-red-500 hover:bg-red-50 rounded-2xl transition-all group"
            >
              <svg className="w-4 h-4 opacity-70 group-hover:opacity-100" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const Layout: React.FC<LayoutProps> = ({ children, user, onLogout }) => {
  const location = useLocation();

  return (
    <div className="min-h-screen flex flex-col">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center text-white font-bold shadow-sm">C</div>
              <h1 className="text-xl font-serif font-bold text-slate-900 tracking-tight">Culinary Vault</h1>
            </Link>
            <nav className="flex items-center gap-1 sm:gap-4">
              <Link to="/" className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${location.pathname === '/' ? 'text-emerald-600 bg-emerald-50' : 'text-slate-600 hover:text-emerald-600 hover:bg-slate-50'}`}>Vault</Link>
              <Link to="/add" className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${location.pathname === '/add' ? 'text-emerald-600 bg-emerald-50' : 'text-slate-600 hover:text-emerald-600 hover:bg-slate-50'}`}>Create</Link>
              {user && <UserMenu user={user} onLogout={onLogout} />}
            </nav>
          </div>
        </div>
      </header>
      <main className="flex-grow max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">{children}</main>
      <footer className="bg-white border-t border-slate-100 py-8 text-slate-400 text-[11px] font-medium text-center">&copy; {new Date().getFullYear()} Culinary Vault. v{APP_VERSION}</footer>
    </div>
  );
};

export default Layout;
