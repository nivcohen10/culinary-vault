
import React, { useState, useEffect, useMemo } from 'react';
import { supabase } from '../lib/supabase';
import { ChefProfile, Profile } from '../types';
import { useNavigate } from 'react-router-dom';

interface ChefStudioProps {
  user: any;
  refreshUser: () => void;
}

const ChefStudio: React.FC<ChefStudioProps> = ({ user, refreshUser }) => {
  const navigate = useNavigate();
  const [chefInfo, setChefInfo] = useState<ChefProfile | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    const fetchChefProfile = async () => {
      const { data: profile } = await supabase.from('profiles').select('is_master_chef').eq('id', user.id).single();
      
      if (!profile?.is_master_chef) {
        navigate('/');
        return;
      }

      const { data: cData } = await supabase.from('chef_profiles').select('*').eq('user_id', user.id).single();
      if (cData) {
        setChefInfo(cData);
      } else {
        const newChef = { user_id: user.id, bio: '', speciality: '', subscription_price: 0, is_active: false };
        setChefInfo(newChef);
        await supabase.from('chef_profiles').insert([newChef]);
      }
      setIsLoading(false);
    };
    fetchChefProfile();
  }, [user?.id, navigate]);

  const checklist = useMemo(() => {
    if (!chefInfo) return [];
    return [
      { id: 'speciality', label: 'Culinary Speciality', completed: !!chefInfo.speciality?.trim() },
      { id: 'bio', label: 'Professional Bio', completed: (chefInfo.bio?.trim().length || 0) >= 20 },
      { id: 'price', label: 'Set Access Fee', completed: (chefInfo.subscription_price || 0) > 0 },
    ];
  }, [chefInfo]);

  const isReadyToLive = checklist.every(item => item.completed);
  const completionPercentage = Math.round((checklist.filter(i => i.completed).length / checklist.length) * 100);

  const handleUpdateChefProfile = async (updates: Partial<ChefProfile>) => {
    if (!user?.id) return;
    setIsSaving(true);
    try {
      const { error } = await supabase.from('chef_profiles').update(updates).eq('user_id', user.id);
      if (error) throw error;
      setChefInfo(prev => prev ? { ...prev, ...updates } : null);
      refreshUser();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return (
    <div className="flex justify-center py-24">
      <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
    </div>
  );

  if (!chefInfo) return null;

  return (
    <div className="max-w-7xl mx-auto py-12 px-4 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        
        {/* Left Column: Form and Setup */}
        <div className="lg:col-span-8 space-y-10">
          <div className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">Chef Studio</h1>
              <p className="text-slate-500 text-lg font-light italic">Refine your public profile and marketplace presence.</p>
            </div>
            
            <div className="flex gap-3">
              {chefInfo.is_active ? (
                <button 
                  disabled={isSaving}
                  onClick={() => handleUpdateChefProfile({ is_active: false })}
                  className="flex items-center justify-center gap-3 px-10 py-5 rounded-2xl text-sm font-bold uppercase tracking-widest transition-all bg-red-500 text-white hover:bg-red-600 shadow-xl shadow-red-500/20"
                >
                  {isSaving ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div> : 'Deactivate'}
                </button>
              ) : (
                <button 
                  disabled={!isReadyToLive || isSaving}
                  onClick={() => handleUpdateChefProfile({ is_active: true })}
                  className={`flex items-center justify-center gap-3 px-10 py-5 rounded-2xl text-sm font-bold uppercase tracking-widest transition-all shadow-xl ${
                    isReadyToLive 
                      ? 'bg-emerald-500 text-white hover:bg-emerald-600 shadow-emerald-500/20' 
                      : 'bg-slate-100 text-slate-300 cursor-not-allowed border border-slate-200'
                  }`}
                >
                  {isSaving ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div> : 'Activate'}
                </button>
              )}
            </div>
          </div>

          <section className="bg-white rounded-[2.5rem] p-12 border border-slate-200 shadow-sm space-y-10">
            {/* Step 1: Speciality */}
            <div className="group">
              <div className="flex justify-between items-center mb-4">
                 <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                   <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px]">1</span>
                   Culinary Speciality
                 </label>
                 {checklist[0].completed ? <span className="text-emerald-500 text-[10px] font-bold uppercase">Ready</span> : <span className="text-amber-500 text-[10px] font-bold uppercase">Required</span>}
              </div>
              <input 
                type="text" 
                value={chefInfo.speciality || ''} 
                onChange={e => setChefInfo({...chefInfo, speciality: e.target.value})}
                onBlur={() => handleUpdateChefProfile({ speciality: chefInfo.speciality })}
                placeholder="e.g. Modern Italian Pastry or Vegan Fermentation" 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 text-slate-900 font-medium focus:ring-4 focus:ring-amber-500/10 transition-all outline-none border-b-2 focus:border-b-amber-500"
              />
            </div>

            {/* Step 2: Bio */}
            <div className="group">
              <div className="flex justify-between items-center mb-4">
                 <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                   <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px]">2</span>
                   Professional Bio
                 </label>
                 {checklist[1].completed ? <span className="text-emerald-500 text-[10px] font-bold uppercase">Ready</span> : <span className="text-amber-500 text-[10px] font-bold uppercase">Min 20 Characters Needed</span>}
              </div>
              <textarea 
                value={chefInfo.bio || ''} 
                onChange={e => setChefInfo({...chefInfo, bio: e.target.value})}
                onBlur={() => handleUpdateChefProfile({ bio: chefInfo.bio })}
                placeholder="Share your culinary philosophy, training, and what makes your vault unique..." 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-5 text-slate-900 font-medium h-48 focus:ring-4 focus:ring-amber-500/10 transition-all leading-relaxed outline-none border-b-2 focus:border-b-amber-500"
              />
            </div>

            {/* Step 3: Fee */}
            <div className="group">
              <div className="flex justify-between items-center mb-4">
                 <label className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2">
                   <span className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px]">3</span>
                   Set Access Fee
                 </label>
                 {checklist[2].completed ? <span className="text-emerald-500 text-[10px] font-bold uppercase">Ready</span> : <span className="text-amber-500 text-[10px] font-bold uppercase">Must be > $0</span>}
              </div>
              <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 flex items-center gap-6 group-focus-within:border-amber-200 transition-all">
                <span className="text-4xl font-serif font-bold text-slate-300">$</span>
                <input 
                  type="number" 
                  value={chefInfo.subscription_price || 0} 
                  min="1"
                  onChange={e => setChefInfo({...chefInfo, subscription_price: parseFloat(e.target.value)})}
                  onBlur={() => handleUpdateChefProfile({ subscription_price: chefInfo.subscription_price })}
                  className="flex-1 bg-transparent text-5xl font-serif font-bold text-slate-900 focus:outline-none"
                />
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Preview and Status */}
        <div className="lg:col-span-4 space-y-10">
          <section className="bg-slate-900 text-white rounded-[2.5rem] p-10 shadow-2xl relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="text-xs font-bold uppercase tracking-[0.2em] mb-10 text-slate-400">Launch Progress</h3>
              
              <div className="mb-10">
                <div className="flex justify-between items-end mb-3">
                  <span className="text-4xl font-serif font-bold">{completionPercentage}%</span>
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${isReadyToLive ? 'text-emerald-400' : 'text-slate-500'}`}>
                    {isReadyToLive ? 'Ready to Go Live' : 'Building...'}
                  </span>
                </div>
                <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                  <div className={`h-full transition-all duration-1000 ease-out ${isReadyToLive ? 'bg-emerald-500' : 'bg-amber-500'}`} style={{ width: `${completionPercentage}%` }}></div>
                </div>
              </div>

              <div className="space-y-6">
                {checklist.map(item => (
                  <div key={item.id} className="flex items-center gap-4">
                    <div className={`w-6 h-6 rounded-full flex items-center justify-center border-2 transition-all duration-500 ${item.completed ? 'bg-emerald-500 border-emerald-500 scale-110' : 'border-white/20'}`}>
                      {item.completed && <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={4} d="M5 13l4 4L19 7" /></svg>}
                    </div>
                    <span className={`text-sm font-bold tracking-tight ${item.completed ? 'text-white' : 'text-slate-500'}`}>{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className={`absolute -bottom-24 -right-24 w-64 h-64 rounded-full blur-3xl transition-colors duration-1000 ${isReadyToLive ? 'bg-emerald-500/20' : 'bg-amber-500/10'}`}></div>
          </section>

          <div className="space-y-6">
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] px-4">Marketplace Preview</h3>
            <div className={`transition-all duration-700 ${!chefInfo.is_active ? 'grayscale opacity-60 scale-[0.98]' : 'scale-100'}`}>
              <div className="bg-white border border-slate-200 rounded-[3rem] p-10 flex flex-col items-center text-center shadow-2xl relative overflow-hidden group">
                {!chefInfo.is_active && (
                  <div className="absolute top-6 right-6 z-20">
                     <span className="px-3 py-1 bg-slate-900 text-white text-[8px] font-bold uppercase tracking-widest rounded-full">Inactive</span>
                  </div>
                )}
                
                <div className="w-28 h-28 rounded-full overflow-hidden border-4 border-amber-50 shadow-2xl mb-8 relative">
                  {user?.user_metadata?.avatar_url ? (
                    <img src={user.user_metadata.avatar_url} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full bg-amber-50 flex items-center justify-center text-amber-500 font-serif text-4xl">
                      {user?.user_metadata?.full_name?.[0] || 'C'}
                    </div>
                  )}
                  <div className="absolute -bottom-1 -right-1 bg-amber-500 text-white p-1.5 rounded-full border-4 border-white shadow-sm">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                  </div>
                </div>

                <h3 className="text-2xl font-serif font-bold text-slate-900 mb-1">{user?.user_metadata?.full_name || 'Anonymous Chef'}</h3>
                <p className="text-amber-600 text-[11px] font-bold uppercase tracking-widest mb-6">
                  {chefInfo.speciality || 'Culinary Specialist'}
                </p>
                <p className="text-slate-500 text-sm mb-10 leading-relaxed italic line-clamp-3 px-2">
                  "{chefInfo.bio || 'Your brand story will appear here to entice students...'}"
                </p>
                
                <button className="w-full py-5 rounded-2xl font-bold text-xs uppercase tracking-widest bg-amber-500 text-white shadow-2xl shadow-amber-500/20">
                  Unlock Vault (${chefInfo.subscription_price || 0})
                </button>
              </div>
            </div>
            {!chefInfo.is_active && (
              <p className="text-[10px] text-slate-400 font-medium text-center px-8 italic">
                Activate your profile to restore color and visibility in the Global Marketplace.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChefStudio;
