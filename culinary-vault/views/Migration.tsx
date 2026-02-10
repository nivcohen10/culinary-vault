
import React, { useState, useEffect } from 'react';
import { supabase, uploadImage } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

interface MigrationLog {
  id: string;
  name: string;
  status: 'pending' | 'processing' | 'success' | 'error';
  message?: string;
}

const Migration: React.FC = () => {
  const [logs, setLogs] = useState<MigrationLog[]>([]);
  const [isMigrating, setIsMigrating] = useState(false);
  const [stats, setStats] = useState({ total: 0, current: 0, optimized: 0 });
  const navigate = useNavigate();

  const isBase64 = (str: any) => typeof str === 'string' && str.startsWith('data:image');

  const startMigration = async () => {
    setIsMigrating(true);
    
    // 1. Fetch all recipes that belong to users (Guest recipes are in localstorage, no need to migrate to cloud storage)
    const { data: recipes, error } = await supabase
      .from('recipes')
      .select('*')
      .not('user_id', 'is', null);

    if (error || !recipes) {
      alert("Could not fetch recipes for migration.");
      setIsMigrating(false);
      return;
    }

    setStats(prev => ({ ...prev, total: recipes.length }));
    const newLogs: MigrationLog[] = recipes.map(r => ({ id: r.id, name: r.name, status: 'pending' }));
    setLogs(newLogs);

    for (let i = 0; i < recipes.length; i++) {
      const recipe = recipes[i];
      setStats(prev => ({ ...prev, current: i + 1 }));
      
      setLogs(prev => prev.map(l => l.id === recipe.id ? { ...l, status: 'processing' } : l));

      try {
        let needsUpdate = false;
        let newImageUrl = recipe.image_url;
        let newCookImages = [...(recipe.cook_images || [])];

        // Process Cover Image
        if (isBase64(recipe.image_url)) {
          newImageUrl = await uploadImage(recipe.image_url, recipe.user_id, 'covers');
          needsUpdate = true;
        }

        // Process Gallery Images
        for (let j = 0; j < newCookImages.length; j++) {
          if (isBase64(newCookImages[j])) {
            newCookImages[j] = await uploadImage(newCookImages[j], recipe.user_id, 'activity');
            needsUpdate = true;
          }
        }

        if (needsUpdate) {
          const { error: updateError } = await supabase
            .from('recipes')
            .update({
              image_url: newImageUrl,
              cook_images: newCookImages
            })
            .eq('id', recipe.id);

          if (updateError) throw updateError;
          setStats(prev => ({ ...prev, optimized: prev.optimized + 1 }));
        }

        setLogs(prev => prev.map(l => l.id === recipe.id ? { ...l, status: 'success', message: needsUpdate ? 'Migrated to Storage' : 'Already Optimized' } : l));
      } catch (err: any) {
        console.error(`Migration failed for ${recipe.id}:`, err);
        setLogs(prev => prev.map(l => l.id === recipe.id ? { ...l, status: 'error', message: err.message } : l));
      }
    }

    setIsMigrating(false);
  };

  return (
    <div className="max-w-4xl mx-auto py-12 px-4">
      <div className="bg-white rounded-[2.5rem] shadow-xl border border-slate-100 overflow-hidden">
        <div className="p-10 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
          <div>
            <h1 className="text-3xl font-serif font-bold text-slate-900">Storage Migration Tool</h1>
            <p className="text-slate-500 mt-2 font-medium">Moving base64 images from Database rows to high-performance CDN Storage.</p>
          </div>
          <button 
            onClick={() => navigate('/')}
            className="text-slate-400 hover:text-slate-600 font-bold text-xs uppercase tracking-widest"
          >
            Exit
          </button>
        </div>

        <div className="p-10">
          <div className="grid grid-cols-3 gap-6 mb-10">
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-center">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Total Records</p>
              <p className="text-3xl font-serif font-bold text-slate-900">{stats.total}</p>
            </div>
            <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 text-center">
              <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mb-2">Optimized</p>
              <p className="text-3xl font-serif font-bold text-emerald-700">{stats.optimized}</p>
            </div>
            <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100 text-center">
              <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest mb-2">Progress</p>
              <p className="text-3xl font-serif font-bold text-blue-700">{stats.total ? Math.round((stats.current / stats.total) * 100) : 0}%</p>
            </div>
          </div>

          {!isMigrating && stats.current === 0 ? (
            <div className="text-center py-10">
              <div className="bg-amber-50 border border-amber-100 p-6 rounded-3xl mb-8 text-left">
                <h4 className="text-sm font-bold text-amber-800 uppercase mb-2">Pre-flight Check</h4>
                <ul className="text-xs text-amber-700 space-y-2 list-disc ml-4 font-medium">
                  <li>Ensure the Supabase bucket <strong>'recipes'</strong> exists and is set to Public.</li>
                  <li>This process will not affect Unsplash or external URLs.</li>
                  <li>It specifically targets heavy base64 strings to improve app speed.</li>
                </ul>
              </div>
              <button 
                onClick={startMigration}
                className="bg-slate-900 text-white px-12 py-5 rounded-2xl font-bold text-lg hover:bg-emerald-600 transition-all shadow-xl shadow-slate-900/10"
              >
                START CLOUD MIGRATION
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-emerald-500 transition-all duration-500" 
                  style={{ width: `${(stats.current / stats.total) * 100}%` }}
                />
              </div>
              
              <div className="bg-slate-900 rounded-3xl p-6 h-80 overflow-y-auto font-mono text-[11px] custom-scrollbar">
                {logs.map((log, i) => (
                  <div key={log.id} className="flex justify-between py-1 border-b border-white/5">
                    <span className="text-slate-400">[{i + 1}] {log.name}</span>
                    <span className={`font-bold ${
                      log.status === 'success' ? 'text-emerald-400' : 
                      log.status === 'error' ? 'text-red-400' : 
                      log.status === 'processing' ? 'text-amber-400 animate-pulse' : 
                      'text-slate-600'
                    }`}>
                      {log.status.toUpperCase()} {log.message ? `(${log.message})` : ''}
                    </span>
                  </div>
                ))}
                {logs.length === 0 && <p className="text-slate-600 italic">Waiting for process...</p>}
              </div>

              {!isMigrating && stats.current === stats.total && stats.total > 0 && (
                <div className="text-center pt-6">
                  <p className="text-emerald-600 font-bold mb-4">Migration Complete!</p>
                  <button onClick={() => navigate('/')} className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold">RETURN TO VAULT</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Migration;
