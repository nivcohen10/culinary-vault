
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { HashRouter as Router, Routes, Route, useParams, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './views/Dashboard';
import RecipeDetail from './views/RecipeDetail';
import RecipeForm from './views/AddRecipe';
import ChefTable from './views/ChefTable';
import Marketplace from './views/Marketplace';
import Settings from './views/Settings';
import ChefStudio from './views/ChefStudio';
import Login from './views/Login';
import { Recipe, NewRecipe, Profile, Subscription } from './types';
import { supabase } from './lib/supabase';
import { INITIAL_RECIPES } from './constants';

const SUMMARY_FIELDS = 'id, name, description, ingredients, steps, tags, rating, notes, source_type, source_url, image_url, created_at, cook_images, cook_log, user_id, original_chef_id';

const EditRecipeWrapper = ({ recipes, onSave, categories, user }: any) => {
  const { id } = useParams();
  const recipe = recipes.find((r: Recipe) => r.id === id);
  if (!recipe) return <Navigate to="/" replace />;
  return <RecipeForm onSave={onSave} categories={categories} addCategory={() => {}} user={user} existingRecipe={recipe} />;
};

const App: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [masterChefs, setMasterChefs] = useState<Profile[]>([]);
  const [currentUserProfile, setCurrentUserProfile] = useState<Profile | null>(null);
  const [mySubscriptions, setMySubscriptions] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);
  
  const seedingInProgress = useRef(false);

  const fetchInitialData = useCallback(async (currentSession: any) => {
    if (!currentSession?.user) {
      setRecipes([]);
      setLoading(false);
      return;
    }

    try {
      const userId = currentSession.user.id;

      const [recipesRes, profilesRes, marketplaceRes, subsRes, catsRes] = await Promise.all([
        supabase.from('recipes').select(SUMMARY_FIELDS).order('created_at', { ascending: false }),
        supabase.from('profiles').select('*, chef_info:chef_profiles(*)'),
        supabase.from('chef_profiles').select('*, profiles(*)').eq('is_active', true),
        supabase.from('subscriptions').select('*').eq('user_id', userId),
        supabase.from('categories').select('name').order('name')
      ]);

      if (catsRes.data) setCategories(catsRes.data.map(c => c.name));
      
      const visibleProfiles = (profilesRes.data || []).map(p => ({
        ...p,
        chef_info: p.chef_info && p.chef_info.length > 0 ? p.chef_info[0] : undefined
      }));

      const marketplaceProfiles: Profile[] = (marketplaceRes.data || []).map(cp => ({
        ...(cp.profiles as any),
        is_master_chef: true,
        chef_info: {
          user_id: cp.user_id,
          bio: cp.bio,
          speciality: cp.speciality,
          subscription_price: cp.subscription_price,
          is_active: cp.is_active
        }
      }));

      const profileMap = new Map<string, Profile>();
      visibleProfiles.forEach(p => profileMap.set(p.id, p));
      marketplaceProfiles.forEach(p => {
        const existing = profileMap.get(p.id);
        profileMap.set(p.id, { ...existing, ...p });
      });

      // ENRICH SUBSCRIPTIONS and ensure subscribed chefs are in our master list
      const subscribedIds = new Set<string>();
      if (subsRes.data) {
        const enrichedSubs = subsRes.data.map(s => {
          subscribedIds.add(s.chef_id);
          const prof = profileMap.get(s.chef_id);
          // If we are subscribed, they are effectively a master chef to us
          if (prof) prof.is_master_chef = true;
          return {
            ...s,
            chef_profile: prof
          };
        });
        setMySubscriptions(enrichedSubs);
      }

      const allProfiles = Array.from(profileMap.values());
      const myProf = allProfiles.find(p => p.id === userId);
      setCurrentUserProfile(myProf || null);
      
      // Master chefs are those flagged in DB OR those we have an active subscription to
      const finalMasterChefsList = allProfiles.filter(p => 
        p.id !== userId && (p.is_master_chef || subscribedIds.has(p.id))
      );
      setMasterChefs(finalMasterChefsList);

      if (recipesRes.data) {
        await processRecipeData(recipesRes.data, allProfiles, userId);
      }
    } catch (err: any) {
      console.error("Critical error in fetchInitialData:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  const processRecipeData = async (rawItems: any[], allProfiles: Profile[], userId: string) => {
    const hasSeededBefore = localStorage.getItem(`has_seeded_${userId}`);
    const myOwnItems = rawItems.filter(r => r.user_id === userId);
    
    if (myOwnItems.length === 0 && !hasSeededBefore && !seedingInProgress.current) {
      const seeded = await seedExampleRecipes(userId);
      if (seeded) {
        const { data: freshData } = await supabase.from('recipes').select(SUMMARY_FIELDS).order('created_at', { ascending: false });
        if (freshData) {
          processRecipeData(freshData, allProfiles, userId);
        }
        return;
      }
    }

    const profileMap = new Map(allProfiles.map(p => [p.id, p]));

    setRecipes(rawItems.map(r => ({
      id: r.id,
      name: r.name,
      description: r.description,
      ingredients: r.ingredients || [],
      steps: r.steps || [],
      tags: r.tags || [],
      rating: r.rating || 0,
      notes: r.notes || '',
      sourceType: r.source_type,
      sourceUrl: r.source_url,
      createdAt: new Date(r.created_at).getTime(),
      imageUrl: r.image_url,
      cookImages: r.cook_images || [],
      cookLog: r.cook_log || [],
      userId: r.user_id,
      originalChefId: r.original_chef_id,
      originalChefProfile: r.original_chef_id ? profileMap.get(r.original_chef_id) : undefined,
      friendProfile: r.user_id ? profileMap.get(r.user_id) : undefined
    })));
  };

  const seedExampleRecipes = async (userId: string) => {
    if (seedingInProgress.current) return false;
    seedingInProgress.current = true;
    try {
      localStorage.setItem(`has_seeded_${userId}`, 'true');
      const examples = INITIAL_RECIPES.map(r => ({
        name: r.name,
        description: r.description,
        ingredients: r.ingredients,
        steps: r.steps,
        tags: r.tags,
        rating: r.rating,
        notes: r.notes,
        source_type: r.sourceType,
        image_url: r.imageUrl,
        user_id: userId,
        cook_log: [],
        cook_images: []
      }));
      const { error } = await supabase.from('recipes').insert(examples);
      if (error) throw error;
      return true;
    } catch (err) {
      console.error("Failed to seed recipes:", err);
      return false;
    } finally {
      seedingInProgress.current = false;
    }
  };

  useEffect(() => {
    let mounted = true;
    const initializeAuth = async () => {
      const { data: { session: initialSession } } = await supabase.auth.getSession();
      if (mounted) {
        setSession(initialSession);
        if (initialSession) fetchInitialData(initialSession);
        else setLoading(false);
      }
    };
    initializeAuth();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      if (mounted) {
        setSession(currentSession);
        if (currentSession) fetchInitialData(currentSession);
      }
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchInitialData]);

  const handleLogout = async () => {
    if (session) await supabase.auth.signOut();
    setSession(null);
    setRecipes([]);
    setCurrentUserProfile(null);
    window.location.hash = '#/';
  };

  const addRecipe = async (newRecipe: NewRecipe | Recipe) => {
    if (!session?.user) throw new Error("Authentication required to save recipes.");
    
    const dbData: any = {
      name: newRecipe.name,
      description: newRecipe.description,
      ingredients: newRecipe.ingredients,
      steps: newRecipe.steps,
      tags: newRecipe.tags,
      rating: newRecipe.rating,
      notes: newRecipe.notes,
      source_type: newRecipe.sourceType,
      source_url: newRecipe.sourceUrl,
      image_url: newRecipe.imageUrl,
      cook_images: newRecipe.cookImages || [],
      cook_log: newRecipe.cookLog || [],
      user_id: session.user.id,
      original_chef_id: (newRecipe as any).originalChefId || null
    };

    if ('id' in newRecipe) {
      const { error } = await supabase.from('recipes').update(dbData).eq('id', newRecipe.id);
      if (error) throw error;
    } else {
      const { error } = await supabase.from('recipes').insert([dbData]);
      if (error) throw error;
    }
    
    // Ensure we refresh the data before finishing
    await fetchInitialData(session);
  };

  const updatePartialRecipe = async (id: string, updates: Partial<Recipe>) => {
    if (!session?.user) return;
    try {
      const dbUpdates: any = {};
      if (updates.rating !== undefined) dbUpdates.rating = updates.rating;
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
      if (updates.cookImages !== undefined) dbUpdates.cook_images = updates.cookImages;
      if (updates.cookLog !== undefined) dbUpdates.cook_log = updates.cookLog;

      const { error } = await supabase.from('recipes').update(dbUpdates).eq('id', id);
      if (error) throw error;
      await fetchInitialData(session);
    } catch (err) {
      console.error("Partial update error:", err);
    }
  };

  const deleteRecipe = async (id: string) => {
    if (!session?.user) return;
    try {
      const { error } = await supabase.from('recipes').delete().eq('id', id);
      if (error) throw error;
      await fetchInitialData(session);
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!session) {
    return <Login />;
  }

  return (
    <Router>
      <Layout user={session.user} onLogout={handleLogout}>
        <Routes>
          <Route path="/" element={
            <Dashboard 
              recipes={recipes} 
              categories={categories} 
              user={session.user} 
              subscriptions={mySubscriptions}
              masterChefs={masterChefs}
              currentUserProfile={currentUserProfile}
            />
          } />
          <Route path="/recipe/:id" element={
            <RecipeDetail 
              recipes={recipes} 
              updateRecipe={updatePartialRecipe} 
              deleteRecipe={deleteRecipe} 
              user={session.user} 
              onSaveImport={addRecipe}
              subscriptions={mySubscriptions}
            />
          } />
          <Route path="/edit/:id" element={<EditRecipeWrapper recipes={recipes} onSave={addRecipe} categories={categories} user={session.user} />} />
          <Route path="/add" element={<RecipeForm onSave={addRecipe} categories={categories} addCategory={() => {}} user={session.user} />} />
          <Route path="/chef-table" element={<ChefTable user={session.user} refreshData={() => fetchInitialData(session)} />} />
          <Route path="/marketplace" element={<Marketplace user={session.user} masterChefs={masterChefs} subscriptions={mySubscriptions} refreshData={() => fetchInitialData(session)} />} />
          <Route path="/settings" element={<Settings user={session.user} refreshUser={() => fetchInitialData(session)} />} />
          <Route path="/chef-studio" element={<ChefStudio user={session.user} refreshUser={() => fetchInitialData(session)} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
};

export default App;
