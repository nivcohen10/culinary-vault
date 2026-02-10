
import React, { useState, useMemo } from 'react';
import { supabase } from '../lib/supabase';

const Login: React.FC = () => {
  const [copiedType, setCopiedType] = useState<string | null>(null);

  const urls = useMemo(() => {
    const cleanUrl = window.location.href.split('#')[0].replace(/\/$/, '');
    const origin = window.location.origin;
    return {
      redirect: cleanUrl,
      origin: origin
    };
  }, []);

  const handleLogin = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: urls.redirect,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      }
    });
    
    if (error) {
      console.error("Login Error:", error);
      alert(`Login failed: ${error.message}`);
    }
  };

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
    setCopiedType(type);
    setTimeout(() => setCopiedType(null), 2000);
  };

  const isPreview = window.location.hostname.includes('webcontainer.io') || 
                    window.location.hostname.includes('localhost') ||
                    window.location.hostname.includes('stackblitz');

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-6">
        <div className="bg-white rounded-[2.5rem] shadow-2xl p-10 text-center border border-slate-100">
          <div className="w-16 h-16 bg-emerald-600 rounded-2xl flex items-center justify-center text-white text-3xl font-bold mx-auto mb-6 shadow-lg shadow-emerald-600/20">C</div>
          <h1 className="text-3xl font-serif font-bold text-slate-900 mb-2 tracking-tight">Culinary Vault</h1>
          <p className="text-slate-500 mb-10 font-medium leading-relaxed">A professional-grade private recipe archive. Sign in to access your secure cloud vault.</p>
          
          <div className="flex justify-center">
            <button 
              onClick={handleLogin} 
              className="flex items-center justify-center gap-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 px-8 py-3 rounded-full transition-all shadow-sm group"
            >
              <img 
                src="https://www.gstatic.com/images/branding/product/1x/gsa_512dp.png" 
                className="w-5 h-5 group-hover:scale-110 transition-transform" 
                alt="Google" 
              />
              <span className="text-sm font-semibold text-slate-700">Sign in with Google</span>
            </button>
          </div>
        </div>

        {isPreview && (
          <div className="bg-amber-50 rounded-3xl border border-amber-100 p-6 shadow-sm animate-in fade-in slide-in-from-bottom-2 duration-700">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-6 h-6 bg-amber-500 rounded-full flex items-center justify-center text-white">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
              </div>
              <h4 className="text-xs font-bold text-amber-800 uppercase tracking-widest">Database Setup</h4>
            </div>
            
            <p className="text-[11px] text-amber-900 mb-4 leading-relaxed font-medium">
              Ensure your Supabase project allows redirects to this URL:
            </p>

            <div className="space-y-3">
              <div>
                <button 
                  onClick={() => copyToClipboard(urls.redirect, 'redirect')}
                  className="w-full flex items-center justify-between bg-white border border-amber-200 px-3 py-2 rounded-xl text-[10px] font-mono text-amber-900 hover:bg-amber-100 transition-colors"
                >
                  <span className="truncate mr-2">{urls.redirect}</span>
                  <span className="flex-shrink-0 font-sans font-bold text-amber-600 uppercase">
                    {copiedType === 'redirect' ? 'Copied!' : 'Copy'}
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Login;
