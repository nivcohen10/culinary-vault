
import React, { useState, useMemo } from 'react';
import RecipeCard from '../components/RecipeCard';
import { Recipe, Subscription, Profile } from '../types';
import { useSearchParams, Link } from 'react-router-dom';

interface DashboardProps {
  recipes: Recipe[];
  categories: string[];
  user?: any;
  subscriptions: Subscription[];
  masterChefs: Profile[];
  currentUserProfile?: Profile | null;
}

const Dashboard: React.FC<DashboardProps> = ({ recipes, categories, user, subscriptions, masterChefs, currentUserProfile }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [selectedChefId, setSelectedChefId] = useState<string | null>(null);
  
  const activeTab = (searchParams.get('tab') as 'mine' | 'friends' | 'master') || 'mine';
  
  // Get IDs of all chefs the current user is subscribed to
  const subscribedChefIds = useMemo(() => subscriptions.map(s => s.chef_id), [subscriptions]);
  
  // Filter masterChefs list to only show those the user is subscribed to for the filter bar
  const subscribedMasterChefs = useMemo(() => {
    return masterChefs.filter(chef => subscribedChefIds.includes(chef.id));
  }, [masterChefs, subscribedChefIds]);

  // 1. Filter recipes by Tab and Search Query ONLY to determine available categories
  const baseFilteredRecipes = useMemo(() => {
    if (!user?.id) return [];
    
    return recipes.filter(r => {
      const isMasterChefRecipe = masterChefs.some(m => m.id === r.userId);
      const isSubscribedRecipe = subscribedChefIds.includes(r.userId || '');

      // Tab Filtering Logic
      if (activeTab === 'mine') {
        if (r.userId !== user.id) return false;
      } else if (activeTab === 'friends') {
        // Friends are people who aren't me AND aren't Master Chefs
        if (r.userId === user.id || isMasterChefRecipe) return false;
      } else if (activeTab === 'master') {
        // Master Collection strictly only shows recipes user is SUBSCRIBED to
        // Remove teaser/promotion cards entirely as requested
        if (!isSubscribedRecipe) return false;

        // Apply Chef-Specific Filter if active
        if (selectedChefId && r.userId !== selectedChefId) return false;
      }

      const searchLower = searchQuery.toLowerCase();
      const matchesSearch = !searchQuery || 
                           r.name.toLowerCase().includes(searchLower) || 
                           r.description?.toLowerCase().includes(searchLower);
      
      return matchesSearch;
    });
  }, [recipes, searchQuery, activeTab, user?.id, masterChefs, subscribedChefIds, selectedChefId]);

  // 2. Derive available categories and their counts from the base filtered list
  const availableCategories = useMemo(() => {
    const counts: Record<string, number> = {};
    baseFilteredRecipes.forEach(r => {
      r.tags.forEach(tag => {
        counts[tag] = (counts[tag] || 0) + 1;
      });
    });
    
    return Object.entries(counts)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);
  }, [baseFilteredRecipes]);

  // 3. Final filtered list including the selected category
  const finalFilteredRecipes = useMemo(() => {
    if (!selectedCategory) return baseFilteredRecipes;
    return baseFilteredRecipes.filter(r => r.tags.includes(selectedCategory));
  }, [baseFilteredRecipes, selectedCategory]);

  // Tab counts
  const counts = useMemo(() => {
    if (!user?.id) return { mine: 0, friends: 0, master: 0 };
    return {
      mine: recipes.filter(r => r.userId === user.id).length,
      friends: recipes.filter(r => r.userId !== user.id && !masterChefs.some(m => m.id === r.userId)).length,
      master: recipes.filter(r => subscribedChefIds.includes(r.userId || '')).length
    };
  }, [recipes, user?.id, masterChefs, subscribedChefIds]);

  const isInactiveChef = currentUserProfile?.is_master_chef && !currentUserProfile?.chef_info?.is_active;

  return (
    <div className="space-y-8 animate-in fade-in duration-700 pb-20">
      {/* Pro Chef Readiness Banner */}
      {isInactiveChef && (
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 flex flex-col md:flex-row justify-between items-center gap-4 shadow-sm animate-in slide-in-from-top-4 duration-500">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-100 rounded-full flex items-center justify-center text-amber-600">
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" /></svg>
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900 uppercase tracking-widest">Master Profile Offline</p>
              <p className="text-xs text-amber-700 font-medium">Your storefront is currently hidden. Complete your studio setup to go live.</p>
            </div>
          </div>
          <Link to="/chef-studio" className="bg-amber-600 text-white px-6 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-slate-900 transition-all shadow-lg shadow-amber-600/20">
            Open Chef Studio
          </Link>
        </div>
      )}

      <div className="bg-emerald-900 rounded-[3rem] p-8 md:p-12 text-white relative overflow-hidden shadow-2xl">
        <div className="relative z-10 max-w-2xl">
          <h1 className="text-4xl md:text-5xl font-serif font-bold mb-4">
            Welcome, {user?.user_metadata?.full_name?.split(' ')[0] || 'Chef'}
          </h1>
          <p className="text-emerald-100 text-lg mb-8 opacity-90 font-light">
            {activeTab === 'mine' && "Managing your private culinary archives."}
            {activeTab === 'friends' && "Browsing techniques shared by your circle."}
            {activeTab === 'master' && "Accessing your exclusive Master Chef subscriptions."}
          </p>
          <div className="relative">
            <input 
              type="text"
              placeholder="Search recipes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-emerald-200/50 focus:outline-none"
            />
            <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2 text-emerald-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl"></div>
      </div>

      <div className="flex flex-col md:flex-row gap-8">
        <aside className="w-full md:w-64 space-y-8">
          <div className="bg-white border border-slate-200 p-1.5 rounded-2xl shadow-sm">
            <button onClick={() => { setSearchParams({tab: 'mine'}); setSelectedCategory(null); setSelectedChefId(null); }} className={`w-full flex justify-between items-center px-4 py-3 rounded-xl text-xs font-bold transition-all ${activeTab === 'mine' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>
              My Vault <span className="opacity-60">{counts.mine}</span>
            </button>
            <button onClick={() => { setSearchParams({tab: 'friends'}); setSelectedCategory(null); setSelectedChefId(null); }} className={`w-full flex justify-between items-center px-4 py-3 rounded-xl text-xs font-bold transition-all mt-1 ${activeTab === 'friends' ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>
              Chef's Table <span className="opacity-60">{counts.friends}</span>
            </button>
            <button onClick={() => { setSearchParams({tab: 'master'}); setSelectedCategory(null); setSelectedChefId(null); }} className={`w-full flex justify-between items-center px-4 py-3 rounded-xl text-xs font-bold transition-all mt-1 ${activeTab === 'master' ? 'bg-amber-500 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}>
              Master Collections <span className="opacity-60">{counts.master}</span>
            </button>
          </div>

          <Link to="/marketplace" className="block w-full text-center py-4 rounded-2xl text-[10px] font-bold uppercase tracking-widest bg-amber-50 text-amber-700 border border-amber-100 hover:bg-amber-100 transition-all">
             Discover Marketplace
          </Link>

          <div>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-2">Collections</h3>
            <div className="flex flex-wrap md:flex-col gap-1">
              {availableCategories.length > 0 ? availableCategories.map(cat => (
                <button 
                  key={cat.name}
                  onClick={() => setSelectedCategory(selectedCategory === cat.name ? null : cat.name)}
                  className={`flex justify-between items-center px-4 py-2.5 rounded-xl text-[10px] font-bold transition-all text-left border ${selectedCategory === cat.name ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-white border-transparent text-slate-600 hover:bg-slate-50'}`}
                >
                  <span>{cat.name}</span>
                  <span className={`text-[9px] px-1.5 py-0.5 rounded-md ${selectedCategory === cat.name ? 'bg-emerald-700/50 text-white' : 'bg-slate-100 text-slate-400'}`}>
                    {cat.count}
                  </span>
                </button>
              )) : (
                <p className="text-[10px] text-slate-400 font-medium px-4 italic">No tags in this view.</p>
              )}
            </div>
          </div>
        </aside>

        <div className="flex-1 space-y-8">
          {activeTab === 'master' && (
            <div className="space-y-6">
              {/* Chef Filter Row - Only show chefs user is subscribed to */}
              <div className="flex items-center gap-4 overflow-x-auto pb-4 custom-scrollbar no-scrollbar">
                <button 
                  onClick={() => setSelectedChefId(null)}
                  className={`flex-shrink-0 px-6 py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest transition-all border ${!selectedChefId ? 'bg-slate-900 border-slate-900 text-white shadow-lg' : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'}`}
                >
                  All Owned
                </button>
                {subscribedMasterChefs.map(chef => {
                  const isSelected = selectedChefId === chef.id;
                  return (
                    <button 
                      key={chef.id}
                      onClick={() => setSelectedChefId(isSelected ? null : chef.id)}
                      className={`flex-shrink-0 flex items-center gap-3 px-4 py-2.5 rounded-2xl transition-all border ${
                        isSelected 
                          ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/20' 
                          : 'bg-white border-slate-200 hover:border-amber-200'
                      }`}
                    >
                      <div className={`w-8 h-8 rounded-full overflow-hidden border-2 relative border-emerald-500`}>
                        {chef.avatar_url ? (
                          <img src={chef.avatar_url} className="w-full h-full object-cover" alt={chef.full_name} />
                        ) : (
                          <div className="w-full h-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-400">
                            {chef.full_name[0]}
                          </div>
                        )}
                        {isSelected && (
                          <div className="absolute inset-0 bg-amber-500/20 flex items-center justify-center">
                            <svg className="w-4 h-4 text-amber-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                          </div>
                        )}
                      </div>
                      <div className="text-left">
                        <p className={`text-[10px] font-bold leading-tight ${isSelected ? 'text-amber-900' : 'text-slate-700'}`}>{chef.full_name}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {subscribedChefIds.length === 0 && (
                <div className="bg-amber-50 rounded-[2.5rem] p-10 border border-amber-100 shadow-sm flex flex-col md:flex-row items-center justify-between gap-8 animate-in fade-in duration-1000">
                  <div>
                      <h2 className="text-2xl font-serif font-bold text-amber-900 mb-2">Expand Your Expertise</h2>
                      <p className="text-amber-700 max-w-md font-medium leading-relaxed opacity-80">
                        Visit the Global Marketplace to unlock professional archives and world-class techniques from verified chefs.
                      </p>
                  </div>
                  <Link to="/marketplace" className="bg-amber-600 text-white px-8 py-4 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-900 transition-all shadow-xl shadow-amber-600/10 whitespace-nowrap">
                    Explore Marketplace
                  </Link>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {finalFilteredRecipes.map(recipe => (
              <RecipeCard 
                key={recipe.id} 
                recipe={recipe} 
                currentUserId={user?.id} 
                isSubscribed={subscribedChefIds.includes(recipe.userId || '')}
              />
            ))}
            {finalFilteredRecipes.length === 0 && (
              <div className="col-span-full py-32 text-center bg-slate-50/50 rounded-[3rem] border border-dashed border-slate-200">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                </div>
                <p className="text-slate-400 font-medium mb-4">No accessible archives found in this collection.</p>
                <Link to="/marketplace" className="bg-amber-500 text-white px-8 py-3 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-slate-900 transition-all shadow-lg shadow-amber-500/10">
                  Discover New Chefs
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
