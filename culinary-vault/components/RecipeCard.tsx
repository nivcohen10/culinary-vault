
import React from 'react';
import { Link } from 'react-router-dom';
import { Recipe } from '../types';

interface RecipeCardProps {
  recipe: Recipe;
  currentUserId?: string;
  isSubscribed?: boolean;
}

const RecipeCard: React.FC<RecipeCardProps> = ({ recipe, currentUserId }) => {
  const isMine = currentUserId === recipe.userId;
  const isMasterChefRecipe = recipe.originalChefProfile?.is_master_chef || recipe.friendProfile?.is_master_chef;

  const lastCooked = recipe.cookLog && recipe.cookLog.length > 0 
    ? Math.max(...recipe.cookLog) 
    : null;

  const timeAgo = (timestamp: number) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return 'Just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return '1 day ago';
    if (days < 7) return `${days} days ago`;
    return new Date(timestamp).toLocaleDateString();
  };

  const attributionProfile = !isMine ? recipe.friendProfile : (recipe.originalChefId && isMine ? recipe.originalChefProfile : null);
  const avatarUrl = attributionProfile?.avatar_url;
  const chefName = attributionProfile?.full_name || 'Chef';

  return (
    <Link 
      to={`/recipe/${recipe.id}`}
      className="group bg-white rounded-3xl overflow-hidden border border-slate-200 hover:shadow-2xl transition-all duration-500 hover:-translate-y-1 flex flex-col h-full relative shadow-sm"
    >
      <div className="relative h-56 overflow-hidden">
        <img 
          src={recipe.imageUrl || `https://picsum.photos/seed/${recipe.id}/800/600`} 
          alt={recipe.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        
        {/* Subtle Bottom Gradient */}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-900/50 to-transparent opacity-80"></div>
        
        {/* Floating Tags (Top Left) */}
        <div className="absolute top-4 left-4 flex gap-1.5 flex-wrap z-10">
          {recipe.tags.slice(0, 2).map(tag => (
            <span key={tag} className="px-2.5 py-1 bg-white/95 backdrop-blur-sm rounded-full text-[9px] font-bold uppercase tracking-wider text-slate-800 shadow-md">
              {tag}
            </span>
          ))}
        </div>

        {/* Chef Avatar (Bottom Left) */}
        {attributionProfile && (
          <div className="absolute bottom-4 left-4 z-20">
            <div className={`w-10 h-10 rounded-full overflow-hidden border-2 border-white shadow-xl flex items-center justify-center transition-transform group-hover:scale-110 ${isMasterChefRecipe ? 'bg-amber-500' : 'bg-emerald-600'}`}>
              {avatarUrl ? (
                <img src={avatarUrl} className="w-full h-full object-cover" alt={chefName} />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-bold text-white uppercase">
                  {chefName.charAt(0)}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Last Cooked Status Badge (Bottom Right) - Only for "My Vault" (isMine) */}
        <div className="absolute bottom-4 right-4 z-20">
          {isMine && lastCooked && (
            <span className="px-3 py-1.5 bg-emerald-600/90 backdrop-blur-sm text-white rounded-full text-[9px] font-bold uppercase tracking-widest shadow-lg border border-white/20 animate-in fade-in zoom-in duration-300">
              Cooked {timeAgo(lastCooked)}
            </span>
          )}
        </div>
      </div>

      <div className="p-6 flex-grow flex flex-col">
        <div className="flex justify-between items-start mb-3">
          <h3 className="font-serif text-xl font-bold text-slate-900 group-hover:text-emerald-600 transition-colors line-clamp-1">
            {recipe.name}
          </h3>
          <div className="flex items-center text-amber-500 flex-shrink-0 bg-amber-50 px-2 py-0.5 rounded-lg border border-amber-100">
            <span className="text-xs font-bold mr-1">{recipe.rating || 0}</span>
            <svg className="w-3 h-3 fill-current" viewBox="0 0 20 20"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" /></svg>
          </div>
        </div>
        <p className="text-slate-500 text-sm line-clamp-2 mb-6 font-medium leading-relaxed opacity-80">
          {recipe.description || 'No detailed description available.'}
        </p>
        
        <div className="mt-auto pt-5 border-t border-slate-50 flex items-center justify-between">
           <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
              {(recipe.ingredients?.reduce((acc, s) => acc + (s.items?.length || 0), 0) || 0)} Elements
           </div>
           
           <div className="text-[9px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded-md uppercase tracking-tighter">
             Added {timeAgo(recipe.createdAt)}
           </div>
        </div>
      </div>
    </Link>
  );
};

export default RecipeCard;
