
import React, { useState, useEffect } from 'react';
import { supabase, purgeUserStorage } from '../lib/supabase';

interface SettingsProps {
  user: any;
  refreshUser: () => void;
}

const Settings: React.FC<SettingsProps> = ({ user, refreshUser }) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (!user?.id) return;
    const fetchProfile = async () => {
      const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single();
      if (data) setProfile(data);
    };
    fetchProfile();
  }, [user?.id]);

  const handleWipeAccount = async () => {
    if (!user?.id) return;
    if (!window.confirm("CRITICAL: This will permanently delete your entire culinary vault.")) return;
    setIsDeleting(true);
    try {
      await purgeUserStorage(user.id);
      await supabase.from('connections').delete().or(`requester_id.eq.${user.id},receiver_id.eq.${user.id}`);
      await supabase.from('recipes').delete().eq('user_id', user.id);
      await supabase.from('profiles').delete().eq('id', user.id);
      await supabase.auth.signOut();
      window.location.href = '/';
    } catch (err: any) {
      setIsDeleting(false);
    }
  };

  if (!profile) return null;

  return (
    <div className="max-w-2xl mx-auto py-12 animate-in fade-in duration-500">
      <h1 className="text-3xl font-serif font-bold text-slate-900 mb-8">Vault Settings</h1>
      
      <div className="space-y-12">
        <section className="bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100 shadow-inner">
          <h2 className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">Vault Privacy</h2>
          <div className="space-y-4">
             <div className="flex justify-between items-center py-4 border-b border-slate-200">
               <div>
                 <p className="text-sm font-bold text-slate-800">Email Discovery</p>
                 <p className="text-[10px] text-slate-400 font-medium mt-1">Allow others to find your vault via email invite.</p>
               </div>
               <div className="w-10 h-6 bg-emerald-500 rounded-full relative cursor-pointer shadow-inner shadow-emerald-700/20">
                 <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow-sm"></div>
               </div>
             </div>
          </div>
        </section>

        <section className="bg-red-50/30 p-8 rounded-[2.5rem] border border-red-100 space-y-6">
          <h2 className="text-sm font-bold text-red-800 uppercase tracking-widest">Permanent Actions</h2>
          <p className="text-xs text-slate-500 font-medium leading-relaxed italic">Deactivating your vault will purge all recipes, images, and culinary connections from our archives. This action is irreversible.</p>
          <button 
            onClick={handleWipeAccount}
            disabled={isDeleting}
            className={`w-full py-4 rounded-2xl text-xs font-bold uppercase tracking-widest transition-all ${isDeleting ? 'bg-red-100 text-red-400' : 'bg-white border border-red-200 text-red-600 hover:bg-red-600 hover:text-white shadow-sm'}`}
          >
            {isDeleting ? 'Purging Archives...' : 'Wipe My Culinary Vault'}
          </button>
        </section>
      </div>
    </div>
  );
};

export default Settings;
