
import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Recipe, NewRecipe, Subscription } from '../types';
import CookMode from '../components/CookMode';
import { supabase, deleteFileFromStorage } from '../lib/supabase';

interface RecipeDetailProps {
  recipes: Recipe[];
  updateRecipe: (id: string, updates: Partial<Recipe>) => void;
  deleteRecipe: (id: string) => void;
  user?: any;
  onSaveImport?: (recipe: NewRecipe) => Promise<void>;
  subscriptions?: Subscription[];
}

const RecipeDetail: React.FC<RecipeDetailProps> = ({ recipes, updateRecipe, deleteRecipe, user, onSaveImport, subscriptions = [] }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [isCookMode, setIsCookMode] = useState(false);
  const [fullRecipe, setFullRecipe] = useState<Recipe | null>(null);
  const [isFetchingFull, setIsFetchingFull] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  
  const recipeInState = recipes.find(r => r.id === id);

  useEffect(() => {
    const fetchFullDetails = async () => {
      if (!recipeInState) return;
      
      if (recipeInState.steps && recipeInState.steps.length > 0 && recipeInState.ingredients && recipeInState.ingredients.length > 0) {
        setFullRecipe(recipeInState);
        return;
      }

      setIsFetchingFull(true);
      try {
        const { data, error } = await supabase.from('recipes').select('*').eq('id', recipeInState.id).single();
        if (!error && data) {
          const fetched: Recipe = {
            ...recipeInState,
            ingredients: data.ingredients,
            steps: data.steps,
            notes: data.notes,
            cookImages: data.cook_images || [],
            sourceUrl: data.source_url
          };
          setFullRecipe(fetched);
          updateRecipe(recipeInState.id, fetched);
        }
      } catch (err) {
        console.error("Fetch full details error:", err);
      } finally { 
        setIsFetchingFull(false); 
      }
    };
    fetchFullDetails();
  }, [id, recipeInState, updateRecipe]);

  const recipe = fullRecipe || recipeInState;
  
  const isOwner = useMemo(() => recipe?.userId === user?.id, [recipe, user]);
  const isMasterChefRecipe = useMemo(() => recipe?.friendProfile?.is_master_chef || recipe?.originalChefProfile?.is_master_chef, [recipe]);

  if (!recipeInState) {
    return (
      <div className="text-center py-24">
        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        </div>
        <h2 className="text-2xl font-serif font-bold text-slate-900 mb-2">Recipe Missing</h2>
        <p className="text-slate-400 mb-8">This archive might have been moved or deleted.</p>
        <button onClick={() => navigate('/')} className="px-8 py-3 bg-slate-900 text-white rounded-2xl text-xs font-bold hover:bg-emerald-600 transition-all">Return to Vault</button>
      </div>
    );
  }

  const isImported = recipe.originalChefId && isOwner;
  const attributionProfile = isOwner ? (isImported ? recipe.originalChefProfile : null) : recipe.friendProfile;

  const handleRatingChange = (rating: number) => {
    if (!isOwner) return;
    updateRecipe(recipe.id, { rating });
  };
  
  const handleNotesChange = (notes: string) => {
    if (!isOwner) return;
    updateRecipe(recipe.id, { notes });
  };

  const handleUpdateCookImages = (cookImages: string[]) => {
    if (!isOwner) return;
    updateRecipe(recipe.id, { cookImages });
  };

  const handleFinishCooking = () => {
    if (!isOwner) return;
    const currentLog = recipe.cookLog || [];
    const newLog = [Date.now(), ...currentLog];
    updateRecipe(recipe.id, { cookLog: newLog });
  };
  
  const handleImport = async () => {
    if (!onSaveImport || isImporting) return;
    
    // Safety check for empty data - loosely check if at least name is there, but wait for ingredients/steps
    if (!recipe.name) {
      alert("Missing recipe name. Cannot import.");
      return;
    }

    if (isFetchingFull) {
       alert("Synchronizing recipe details. Please wait a moment...");
       return;
    }

    setIsImporting(true);
    try {
      const chefName = recipe.friendProfile?.full_name || attributionProfile?.full_name || 'Original Chef';
      const originalNotes = recipe.notes ? `Chef's Original Notes:\n${recipe.notes}\n\n` : '';
      const attributionLine = `(Imported from ${chefName}'s collection)`;

      const newRecipe: NewRecipe = {
        name: `${recipe.name}`,
        description: recipe.description || '',
        ingredients: recipe.ingredients || [],
        steps: recipe.steps || [],
        tags: [...(recipe.tags || []), 'Imported'],
        rating: 0,
        notes: `${originalNotes}${attributionLine}`,
        sourceType: 'import',
        imageUrl: recipe.imageUrl || '',
        cookImages: [],
        cookLog: [],
        originalChefId: recipe.userId || undefined
      };
      
      await onSaveImport(newRecipe);
      
      // Success feedback
      setTimeout(() => {
        navigate('/?tab=mine');
      }, 500);
      
    } catch (err: any) {
      console.error("Import execution failed:", err);
      alert(`Vault sync error: ${err.message || 'Unknown database rejection.'}`);
    } finally {
      setIsImporting(false);
    }
  };

  const removeGalleryImage = async (imageUrl: string) => {
    if (!isOwner) return;
    if (!confirm('Permanently delete this photo from storage and gallery?')) return;
    try {
      await deleteFileFromStorage(imageUrl);
    } catch (e) {
      console.error("Failed to delete file from storage:", e);
    }
    const nextImages = (recipe.cookImages || []).filter(img => img !== imageUrl);
    updateRecipe(recipe.id, { cookImages: nextImages });
    if (fullRecipe) {
      setFullRecipe({ ...fullRecipe, cookImages: nextImages });
    }
  };

  const clearHistory = () => { if (confirm('Clear all cooking sessions for this recipe?')) updateRecipe(recipe.id, { cookLog: [] }); };
  const handleDelete = async () => { if(confirm('This will permanently delete this recipe from your vault. Continue?')) { await deleteRecipe(recipe.id); navigate('/'); } };
  const totalIngredients = (recipe.ingredients || []).reduce((acc, sec) => acc + (sec.items?.length || 0), 0);
  const formatDate = (timestamp: number) => new Date(timestamp).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  // Filter out the 'Imported' tag for display
  const displayTags = (recipe.tags || []).filter(t => t.toLowerCase() !== 'imported');

  return (
    <div className="max-w-5xl mx-auto animate-in slide-in-from-bottom-4 duration-500 pb-20 text-slate-900">
      {isCookMode && fullRecipe && (
        <CookMode 
          recipe={fullRecipe} 
          onClose={() => setIsCookMode(false)} 
          onUpdateCookImages={handleUpdateCookImages}
          onFinishCooking={handleFinishCooking}
          onUpdateNotes={handleNotesChange}
          user={user}
        />
      )}
      
      <div className="flex flex-col md:flex-row gap-12 mb-16">
        <div className="flex-1">
          <div className="flex justify-between items-center mb-8">
            <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-400 hover:text-slate-900 transition-colors text-xs font-bold uppercase tracking-widest">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              Go Back
            </button>
            {isOwner && (
              <div className="flex flex-wrap gap-2">
                {recipe.sourceUrl && (
                  <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer" className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border border-slate-200">
                    Source
                  </a>
                )}
                <Link to={`/edit/${recipe.id}`} className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-800 rounded-xl text-xs font-bold transition-all flex items-center gap-2 border border-slate-200">
                  Edit
                </Link>
              </div>
            )}
          </div>

          <h1 className="text-5xl font-serif font-bold text-slate-900 mb-6 leading-tight">{recipe.name}</h1>
          
          <div className="flex items-center gap-4 mb-8">
             {attributionProfile && (
              <div className={`w-9 h-9 rounded-full overflow-hidden border-2 border-white shadow-md flex-shrink-0 ${isMasterChefRecipe ? 'bg-amber-100' : 'bg-slate-200'}`} title={`Recipe by ${attributionProfile.full_name}`}>
                {attributionProfile.avatar_url && <img src={attributionProfile.avatar_url} className="w-full h-full object-cover" />}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {displayTags.map(tag => (
                <span key={tag} className="px-3 py-1 bg-slate-100 text-slate-500 rounded-full text-[10px] font-bold uppercase tracking-wider border border-slate-200">
                  {tag}
                </span>
              ))}
            </div>
          </div>

          <p className="text-xl text-slate-500 font-light leading-relaxed mb-10 italic">"{recipe.description || 'A unique addition to the culinary archive.'}"</p>
          
          <div className="flex flex-col sm:flex-row items-center gap-6 p-8 bg-white rounded-3xl border border-slate-200 shadow-sm">
            {isOwner ? (
              <>
                <div className="flex-grow flex items-center gap-4">
                    <div className="flex flex-col items-center sm:items-start">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Kitchen Rating</p>
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map(star => (
                            <button key={star} onClick={() => handleRatingChange(star)} className={`transition-all hover:scale-125 ${star <= recipe.rating ? 'text-amber-400' : 'text-slate-100'}`}>
                              <svg className="w-6 h-6 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
                            </button>
                          ))}
                        </div>
                    </div>
                </div>
                <div className="hidden sm:block h-12 w-px bg-slate-100 mx-4"></div>
                <button disabled={isFetchingFull} onClick={() => setIsCookMode(true)} className={`w-full sm:w-auto px-10 py-5 bg-slate-900 hover:bg-emerald-600 text-white rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-xl shadow-slate-900/10 ${isFetchingFull ? 'opacity-50 cursor-wait' : ''}`}>
                    {isFetchingFull ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>}
                    {isFetchingFull ? 'LOADING METHOD...' : 'START COOKING'}
                </button>
              </>
            ) : (
              <div className="flex-1 flex flex-col sm:flex-row items-center gap-8 py-2">
                <div className="flex items-center gap-4 w-full sm:w-auto">
                    <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-md bg-slate-200">
                      {recipe.friendProfile?.avatar_url && <img src={recipe.friendProfile.avatar_url} className="w-full h-full object-cover" />}
                    </div>
                    <div className="hidden sm:block">
                      <p className="text-sm font-bold text-slate-800">{recipe.friendProfile?.full_name}</p>
                    </div>
                </div>
                <button 
                onClick={handleImport}
                disabled={isImporting || isFetchingFull}
                className={`w-full sm:flex-1 bg-emerald-600 hover:bg-slate-900 text-white px-8 py-5 rounded-2xl font-bold flex items-center justify-center gap-3 transition-all shadow-xl shadow-emerald-600/20 ${(isImporting || isFetchingFull) ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  {isImporting ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div> : <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>}
                  {isFetchingFull ? 'PREPARING DATA...' : (isImporting ? 'SYNCING...' : 'IMPORT TO MY VAULT')}
                </button>
              </div>
            )}
          </div>
        </div>
        <div className="w-full md:w-5/12">
          <div className="rounded-[3rem] overflow-hidden shadow-2xl aspect-[3/4] relative bg-slate-50 border border-slate-100">
            {recipe.imageUrl ? <img src={recipe.imageUrl} alt={recipe.name} className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-slate-200"><svg className="w-32 h-32" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg></div>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-16 relative">
        <div className="md:col-span-4">
          <h2 className="text-3xl font-serif font-bold text-slate-900 mb-8 border-b border-slate-100 pb-6">Pantry Items <span className="ml-3 text-[10px] font-sans font-bold text-slate-400 bg-slate-50 px-3 py-1.5 rounded-full uppercase tracking-widest">{totalIngredients} ITEMS</span></h2>
          {isFetchingFull ? <div className="space-y-4 animate-pulse">{[1, 2, 3, 4, 5].map(i => <div key={i} className="h-4 bg-slate-50 rounded w-full"></div>)}</div> : recipe.ingredients && recipe.ingredients.length > 0 ? (
            <div className="space-y-12">
              {recipe.ingredients.map((section, sIdx) => (
                <div key={sIdx}>
                  <h3 className="text-[10px] font-bold text-emerald-600 uppercase tracking-[0.2em] mb-6 flex items-center gap-3"><span className="w-4 h-[2px] bg-emerald-200"></span>{section.title}</h3>
                  <ul className="space-y-5">
                    {section.items.map((ing, iIdx) => <li key={ing.id || iIdx} className="flex justify-between items-baseline group"><span className="text-slate-700 font-medium group-hover:text-slate-900 transition-colors">{ing.name}</span><span className="text-slate-400 font-bold ml-4 border-b border-dotted border-slate-200 group-hover:text-slate-600">{ing.amount} {ing.unit}</span></li>)}
                  </ul>
                </div>
              ))}
            </div>
          ) : <p className="text-slate-400 italic">No ingredients found in this archive.</p>}
          
          {isOwner && (
            <div className="mt-16 bg-white border border-slate-100 rounded-[2.5rem] p-8 shadow-sm">
               <div className="flex justify-between items-center mb-6"><h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cooking History</h3>{recipe.cookLog && recipe.cookLog.length > 0 && <button onClick={clearHistory} className="text-[9px] font-bold text-slate-300 hover:text-red-400 uppercase tracking-widest transition-colors">Reset</button>}</div>
               {recipe.cookLog && recipe.cookLog.length > 0 ? (
                 <div className="space-y-4">{recipe.cookLog.slice(0, 10).map((log, i) => <div key={i} className="flex items-center gap-3 group"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500"></div><span className="text-xs text-slate-500 font-bold">{formatDate(log)}</span></div>)}</div>
               ) : <div className="py-4 text-center"><p className="text-xs text-slate-400 italic font-medium">No recorded sessions in your vault.</p></div>}
            </div>
          )}
        </div>

        <div className="md:col-span-8">
          <h2 className="text-3xl font-serif font-bold text-slate-900 mb-8 border-b border-slate-100 pb-6">The Method</h2>
          {isFetchingFull ? <div className="space-y-8 animate-pulse">{[1, 2, 3].map(i => <div key={i} className="flex gap-6"><div className="w-10 h-10 bg-slate-50 rounded-full"></div><div className="flex-1 space-y-3"><div className="h-4 bg-slate-50 rounded w-3/4"></div><div className="h-4 bg-slate-50 rounded w-full"></div></div></div>)}</div> : recipe.steps && recipe.steps.length > 0 ? (
            <div className="space-y-12">
              {recipe.steps.map((section, sIdx) => (
                <div key={sIdx} className="space-y-8">
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest bg-slate-50 px-4 py-2 rounded-lg inline-block border border-slate-100">{section.title}</h3>
                  <div className="space-y-8">
                    {section.items.map((step, idx) => (
                      <div key={idx} className="flex gap-10 items-center bg-white border-l-4 border-slate-900 rounded-[2.5rem] p-10 shadow-sm group hover:shadow-xl transition-all duration-300">
                        <span className="flex-shrink-0 w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xl shadow-lg group-hover:bg-emerald-600 transition-colors">
                          {idx + 1}
                        </span>
                        <p className="text-slate-700 leading-relaxed text-2xl font-light group-hover:text-slate-900 transition-colors">
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : <p className="text-slate-400 italic">No instructions provided.</p>}
          
          {isOwner && recipe.cookImages && recipe.cookImages.length > 0 && (
            <div className="mt-24">
              <h2 className="text-2xl font-serif font-bold text-slate-900 mb-10">Process Gallery</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {recipe.cookImages.map((img, i) => (
                  <div key={i} className="aspect-square rounded-[2rem] overflow-hidden border border-slate-100 shadow-sm relative group">
                    <img src={img} className="w-full h-full object-cover" alt="Cooking process" />
                    <button 
                      onClick={() => removeGalleryImage(img)}
                      className="absolute top-3 right-3 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-lg hover:scale-110"
                      title="Delete Photo"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="mt-24">
            {isOwner ? (
              <div className="p-12 bg-[#f8fafd] rounded-[3.5rem] border border-[#e5e9f0] shadow-sm relative overflow-hidden group">
                <h3 className="text-2xl font-serif font-bold text-[#1a2333] mb-8">
                  Chef's Secret Adjustments
                </h3>
                <textarea 
                  value={recipe.notes || ''} 
                  onChange={(e) => handleNotesChange(e.target.value)} 
                  placeholder="Adjustments, wine pairings, or seasoning tweaks..." 
                  className="w-full bg-white border border-[#e5e9f0] rounded-[2.5rem] p-10 h-48 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all text-[#334155] font-medium text-lg shadow-sm" 
                />
              </div>
            ) : recipe.notes ? (
              <div className="p-12 bg-[#f8fafd] rounded-[3.5rem] border border-[#e5e9f0] shadow-sm relative overflow-hidden group">
                <h3 className="text-2xl font-serif font-bold text-[#1a2333] mb-8">
                  Chef's Secret Adjustments
                </h3>
                
                <div className="bg-white border border-[#e5e9f0] rounded-[2.5rem] p-12 min-h-[180px] shadow-sm flex items-center">
                   <p className="text-[#334155] leading-relaxed font-medium text-xl">
                     {recipe.notes}
                   </p>
                </div>

                {attributionProfile && (
                  <div className="mt-8 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#1a2333] flex items-center justify-center text-white text-xs font-bold shadow-md">
                      {attributionProfile?.full_name?.charAt(0) || 'C'}
                    </div>
                    <div className="text-left">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mb-1">Recipe Author</p>
                      <p className="text-sm font-bold text-slate-700 leading-none">
                        {attributionProfile?.full_name || 'Original Chef'}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {isOwner && (
            <div className="mt-16 flex justify-end">
              <button onClick={handleDelete} className="text-slate-400 hover:text-red-500 text-[10px] font-bold flex items-center gap-2 transition-colors px-6 py-3 rounded-2xl hover:bg-red-50 uppercase tracking-widest border border-transparent hover:border-red-100">
                Wipe Archive
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RecipeDetail;
