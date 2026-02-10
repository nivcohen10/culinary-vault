
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { Profile, Subscription } from '../types';

interface MarketplaceProps {
  user: any;
  masterChefs: Profile[];
  subscriptions: Subscription[];
  refreshData: () => void;
}

const Marketplace: React.FC<MarketplaceProps> = ({ user, masterChefs, subscriptions, refreshData }) => {
  const navigate = useNavigate();
  const [isPurchasing, setIsPurchasing] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Derive ownership directly from the subscription array passed from App.tsx
  const subscribedChefIds = useMemo(() => subscriptions.map(s => s.chef_id), [subscriptions]);
  
  // Filter for active master chefs, excluding the current user themselves
  const activeMasterChefs = useMemo(() => 
    masterChefs.filter(chef => chef.chef_info?.is_active && chef.id !== user?.id), 
  [masterChefs, user?.id]);

  const handlePurchase = async (chefId: string) => {
    if (!user?.id) return;
    
    // REDUNDANT GUARD: Immediately reject if we already have a record of this subscription
    if (subscribedChefIds.includes(chefId)) {
      setMessage({ text: "Access already granted for this vault.", type: 'success' });
      return;
    }

    setIsPurchasing(chefId);
    try {
      // Simulate professional payment processing delay
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const { error } = await supabase.from('subscriptions').insert({ user_id: user.id, chef_id: chefId });
      
      if (error) {
        // If the error is a duplicate key error (PGRST 23505), treat as success
        if (error.code === '23505') {
           setMessage({ text: "Vault access verified.", type: 'success' });
        } else {
           throw error;
        }
      } else {
        setMessage({ text: "Transaction successful. The vault is now yours!", type: 'success' });
      }
      
      // Refresh the global state in App.tsx
      refreshData();
      
      // Auto-redirect to the unlocked collection
      setTimeout(() => {
        navigate('/?tab=master');
      }, 2000);
      
    } catch (err: any) {
      console.error("Purchase error:", err);
      setMessage({ text: "Connection error. Please try again later.", type: 'error' });
    } finally {
      setIsPurchasing(null);
    }
  };

  return (
    <div className="max-w-6xl mx-auto py-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="mb-12">
        <h1 className="text-4xl font-serif font-bold text-slate-900 mb-2">Global Marketplace</h1>
        <p className="text-slate-500 font-medium">Discover elite culinary masters and unlock their private archives.</p>
      </div>

      {message && (
        <div className={`mb-8 p-6 rounded-3xl flex items-center gap-4 animate-in slide-in-from-top-4 ${message.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' : 'bg-red-50 text-red-800 border border-red-100'}`}>
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${message.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'} text-white shadow-lg`}>
            {message.type === 'success' ? (
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
            ) : '!'}
          </div>
          <div>
            <p className="font-bold text-sm uppercase tracking-widest">{message.text}</p>
            {message.type === 'success' && <p className="text-[10px] font-bold opacity-70 uppercase mt-0.5">Refreshing vault access...</p>}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {activeMasterChefs.length > 0 ? activeMasterChefs.map(chef => {
          const isSubscribed = subscribedChefIds.includes(chef.id);
          const chefInfo = chef.chef_info;
          
          return (
            <div 
              key={chef.id} 
              className={`bg-white border rounded-[2.5rem] p-10 flex flex-col items-center text-center group transition-all duration-500 relative overflow-hidden ${
                isSubscribed 
                  ? 'border-emerald-200 bg-emerald-50/20 shadow-xl ring-4 ring-emerald-500/5' 
                  : 'border-slate-200 hover:shadow-2xl border-b-4 border-b-amber-500/20 shadow-sm'
              }`}
            >
              {isSubscribed && (
                <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/10 rounded-bl-[4rem] flex items-center justify-center p-4">
                  <div className="bg-emerald-500 text-white p-1 rounded-full shadow-lg">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                  </div>
                </div>
              )}

              <div className={`w-28 h-28 rounded-full overflow-hidden border-4 shadow-xl mb-8 relative transition-transform duration-500 group-hover:scale-110 ${isSubscribed ? 'border-emerald-200 ring-4 ring-emerald-500/5' : 'border-amber-50'}`}>
                {chef.avatar_url ? (
                  <img src={chef.avatar_url} className="w-full h-full object-cover" alt={chef.full_name} />
                ) : (
                  <div className={`w-full h-full flex items-center justify-center font-serif text-4xl ${isSubscribed ? 'bg-emerald-100 text-emerald-600' : 'bg-amber-50 text-amber-500'}`}>
                    {chef.full_name[0]}
                  </div>
                )}
                <div className={`absolute -bottom-1 -right-1 p-1.5 rounded-full border-2 border-white shadow-sm ${isSubscribed ? 'bg-emerald-500' : 'bg-amber-500'} text-white`}>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                </div>
              </div>

              <h3 className="text-2xl font-serif font-bold text-slate-900 mb-1">{chef.full_name}</h3>
              <p className={`text-[11px] font-bold uppercase tracking-widest mb-6 ${isSubscribed ? 'text-emerald-600' : 'text-amber-600'}`}>
                {isSubscribed ? 'Vault Owned' : (chefInfo?.speciality || 'Professional Chef')}
              </p>
              <p className="text-slate-500 text-sm mb-10 leading-relaxed italic line-clamp-3 px-4">"{chefInfo?.bio || 'Sharing exclusive culinary techniques with serious students.'}"</p>
              
              <button 
                disabled={isSubscribed || isPurchasing === chef.id}
                onClick={() => handlePurchase(chef.id)}
                className={`w-full py-5 rounded-2xl font-bold text-xs uppercase tracking-widest transition-all duration-300 transform active:scale-95 ${
                  isSubscribed 
                    ? 'bg-emerald-600 text-white shadow-lg cursor-default scale-[1.02]' 
                    : 'bg-amber-500 text-white hover:bg-slate-900 shadow-xl shadow-amber-500/20'
                }`}
              >
                {isSubscribed ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                    Vault Unlocked
                  </span>
                ) : isPurchasing === chef.id ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto"></div>
                ) : `Unlock Vault ($${chefInfo?.subscription_price || 0})`}
              </button>
            </div>
          );
        }) : (
          <div className="col-span-full py-24 text-center">
             <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6 text-slate-200">
                <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>
             </div>
             <p className="text-slate-400 font-medium">No other verified chefs are currently live in the Marketplace.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Marketplace;
