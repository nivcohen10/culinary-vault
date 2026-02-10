
import React, { useState, useRef } from 'react';
import { Recipe } from '../types';
import { compressImage } from '../lib/imageUtils';
import { uploadImage } from '../lib/supabase';

interface CookModeProps {
  recipe: Recipe;
  onClose: () => void;
  onUpdateCookImages: (images: string[]) => void;
  onFinishCooking: () => void;
  onUpdateNotes: (notes: string) => void;
  user?: any;
}

const CookMode: React.FC<CookModeProps> = ({ recipe, onClose, onUpdateCookImages, onFinishCooking, onUpdateNotes, user }) => {
  const [multiplier, setMultiplier] = useState(1);
  const [checkedItems, setCheckedItems] = useState<Set<string>>(new Set());
  const [cookImages, setCookImages] = useState<string[]>(recipe.cookImages || []);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const toggleItem = (id: string) => {
    const next = new Set(checkedItems);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCheckedItems(next);
  };

  const incrementMultiplier = (amount: number) => {
    setMultiplier(prev => Math.max(0.1, prev + amount));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const reader = new FileReader();
    reader.onloadend = async () => {
      try {
        const compressed = await compressImage(reader.result as string, 800, 0.6);
        
        let finalUrl = compressed;
        if (user?.id && user.id !== 'guest') {
          finalUrl = await uploadImage(compressed, user.id, 'activity');
        }
        
        const newImages = [...cookImages, finalUrl];
        setCookImages(newImages);
        onUpdateCookImages(newImages);
      } catch (err) {
        console.error("Gallery upload error:", err);
      } finally {
        setIsUploading(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFinish = () => {
    onFinishCooking();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/95 backdrop-blur-md overflow-y-auto">
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="bg-white w-full max-w-6xl rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col md:flex-row max-h-[92vh]">
          <div className="w-full md:w-96 bg-slate-50 p-6 overflow-y-auto border-r border-slate-200 custom-scrollbar">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold font-serif text-slate-900">Kitchen Prep</h2>
              <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors md:hidden text-slate-600">×</button>
            </div>
            <div className="mb-8">
              <label className="block text-xs font-bold text-slate-400 uppercase mb-3">Scaling</label>
              <div className="flex items-center gap-2">
                <button onClick={() => incrementMultiplier(-0.5)} className="w-10 h-10 bg-white border rounded-xl font-bold">-</button>
                <div className="flex-1 text-center font-bold text-emerald-600">{multiplier.toFixed(1)}x</div>
                <button onClick={() => incrementMultiplier(0.5)} className="w-10 h-10 bg-white border rounded-xl font-bold">+</button>
              </div>
            </div>
            <div className="space-y-6 mb-8">
              {recipe.ingredients.map((section, sIdx) => (
                <div key={sIdx}>
                  <h3 className="text-[10px] font-bold text-slate-400 uppercase mb-3">{section.title}</h3>
                  <div className="space-y-2">
                    {section.items.map(ing => (
                      <button key={ing.id} onClick={() => toggleItem(`ing-${ing.id}`)} className={`w-full text-left p-3 rounded-xl border transition-all flex items-start gap-3 ${checkedItems.has(`ing-${ing.id}`) ? 'bg-emerald-50 border-emerald-200' : 'bg-white border-slate-200'}`}>
                        <div className="text-sm">
                          <span className="font-bold text-slate-900">{(ing.amount * multiplier).toFixed(1)} {ing.unit}</span>
                          <span className={`ml-2 ${checkedItems.has(`ing-${ing.id}`) ? 'line-through opacity-50' : 'text-slate-700'}`}>{ing.name}</span>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="border-t pt-6 mb-8">
              <label className="block text-xs font-bold text-slate-400 uppercase mb-3">Chef's Notes</label>
              <textarea value={recipe.notes} onChange={(e) => onUpdateNotes(e.target.value)} className="w-full bg-white border rounded-xl p-4 text-xs h-32" />
            </div>
            <div className="border-t pt-6">
              <label className="block text-xs font-bold text-slate-400 uppercase mb-3">Photos</label>
              <div className="grid grid-cols-2 gap-2">
                {cookImages.map((img, i) => (
                  <div key={i} className="aspect-square rounded-lg overflow-hidden border">
                    <img src={img} className="w-full h-full object-cover" />
                  </div>
                ))}
                <button 
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()} 
                  className="aspect-square rounded-lg border-2 border-dashed flex flex-col items-center justify-center text-slate-400 hover:border-emerald-300 hover:text-emerald-500 transition-colors"
                >
                  {isUploading ? <div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin"></div> : '+'}
                </button>
                <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
              </div>
            </div>
          </div>
          <div className="flex-1 p-8 overflow-y-auto relative bg-white flex flex-col custom-scrollbar">
            <h1 className="text-3xl font-serif font-bold text-slate-900 mb-8">{recipe.name}</h1>
            <div className="space-y-10 flex-grow">
              {recipe.steps.map((section, sIdx) => (
                <div key={sIdx} className="space-y-6">
                  <h3 className="text-sm font-bold text-emerald-600 uppercase border-b pb-2">{section.title}</h3>
                  <div className="space-y-6">
                    {section.items.map((step, idx) => (
                      <div 
                        key={`${sIdx}-${idx}`} 
                        onClick={() => toggleItem(`step-${sIdx}-${idx}`)} 
                        className={`flex gap-8 p-8 rounded-[2rem] cursor-pointer transition-all border-l-[6px] shadow-sm ${
                          checkedItems.has(`step-${sIdx}-${idx}`) 
                            ? 'bg-slate-50 border-emerald-500 opacity-60' 
                            : 'bg-white border-slate-900 hover:shadow-md'
                        }`}
                      >
                        <div className="flex-shrink-0 w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-lg shadow-lg">
                          {idx + 1}
                        </div>
                        <p className={`text-xl leading-relaxed font-light flex-1 ${checkedItems.has(`step-${sIdx}-${idx}`) ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                          {step}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-12 mb-8 flex justify-center">
              <button onClick={handleFinish} className="bg-emerald-600 text-white px-12 py-5 rounded-2xl font-bold text-lg hover:bg-emerald-700 shadow-xl shadow-emerald-600/20">
                FINISH COOKING
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CookMode;
