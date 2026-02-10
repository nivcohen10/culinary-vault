
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { NewRecipe, Ingredient, Recipe } from '../types';
import { generateRecipeFromPrompt, parseRecipeFromUrl, generateRecipeFromImage } from '../services/recipeService';
import { compressImage } from '../lib/imageUtils';
import { uploadImage } from '../lib/supabase';

interface RecipeFormProps {
  onSave: (recipe: NewRecipe | Recipe) => void;
  categories: string[];
  addCategory: (name: string) => void;
  existingRecipe?: Recipe;
  user?: any;
}

const RecipeForm: React.FC<RecipeFormProps> = ({ onSave, categories, existingRecipe, user }) => {
  const navigate = useNavigate();
  const [method, setMethod] = useState<'manual' | 'ai' | 'url' | 'image'>(existingRecipe ? 'manual' : 'ai');
  const [loading, setLoading] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [loadingStage, setLoadingStage] = useState<'parsing' | 'imaging'>('parsing');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const analysisFileInputRef = useRef<HTMLInputElement>(null);
  
  const [prompt, setPrompt] = useState('');
  const [url, setUrl] = useState('');
  const [analysisPreview, setAnalysisPreview] = useState<string | null>(null);

  const [formData, setFormData] = useState<NewRecipe | Recipe>(existingRecipe || {
    name: '',
    description: '',
    ingredients: [{ title: 'Main Ingredients', items: [] }],
    steps: [{ title: 'Instructions', items: [] }],
    tags: [],
    rating: 0,
    notes: '',
    sourceType: 'manual',
    imageUrl: '',
    cookLog: []
  });

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || formData.ingredients[0].items.length === 0) {
      alert('A recipe needs a name and at least one item.');
      return;
    }
    onSave(formData);
    navigate(existingRecipe ? `/recipe/${existingRecipe.id}` : '/');
  };

  const handleAIAdd = async () => {
    if (!prompt || !user?.id) return;
    setLoading(true);
    setLoadingStage('parsing');
    setErrorMessage(null);
    try {
      const result = await generateRecipeFromPrompt(prompt, user.id);
      setLoadingStage('imaging');
      setFormData(prev => ({ ...prev, ...result, sourceType: 'ai', cookLog: [] } as NewRecipe));
      setMethod('manual');
    } catch (err: any) {
      setErrorMessage(err.message || 'AI could not generate this.');
    } finally {
      setLoading(false);
    }
  };

  const handleUrlAdd = async () => {
    if (!url || !user?.id) return;
    setLoading(true);
    setLoadingStage('parsing');
    setErrorMessage(null);
    try {
      const result = await parseRecipeFromUrl(url, user.id);
      setLoadingStage('imaging');
      setFormData(prev => ({ ...prev, ...result, sourceType: 'url', sourceUrl: url, cookLog: [] } as NewRecipe));
      setMethod('manual');
    } catch (err: any) {
      setErrorMessage(err.message || 'Parsing failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalysisImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressed = await compressImage(reader.result as string);
        setAnalysisPreview(compressed);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleImageAnalysis = async () => {
    if (!analysisPreview || !user?.id) return;
    setLoading(true);
    setLoadingStage('parsing');
    setErrorMessage(null);
    try {
      const base64Data = analysisPreview.split(',')[1];
      const mimeType = analysisPreview.split(',')[0].split(':')[1].split(';')[0];
      const result = await generateRecipeFromImage(base64Data, mimeType, user.id);
      setLoadingStage('imaging'); 
      setFormData(prev => ({ ...prev, ...result, sourceType: 'image', cookLog: [] } as NewRecipe));
      setMethod('manual');
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not analyze image.');
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user?.id) return;

    setIsUploading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const compressedBase64 = await compressImage(reader.result as string);
        const finalPath = await uploadImage(compressedBase64, user.id, 'covers');
        setFormData(prev => ({ ...prev, imageUrl: finalPath }));
        setIsUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error("Manual upload error:", err);
      setIsUploading(false);
      alert("Image upload failed. Check your storage permissions.");
    }
  };

  const toggleTag = (tag: string) => {
    setFormData(prev => {
      const nextTags = prev.tags.includes(tag) 
        ? prev.tags.filter(t => t !== tag) 
        : [...prev.tags, tag];
      return { ...prev, tags: nextTags };
    });
  };

  const addIngredientSection = () => {
    setFormData(prev => ({
      ...prev,
      ingredients: [...prev.ingredients, { title: 'New Section', items: [] }]
    }));
  };

  const addStepSection = () => {
    setFormData(prev => ({
      ...prev,
      steps: [...prev.steps, { title: 'New Part', items: [] }]
    }));
  };

  const addIngredientToSection = (sIdx: number, name: string, amount: string, unit: string) => {
    if (!name || !amount) return;
    const ing: Ingredient = {
      id: Math.random().toString(36).substr(2, 9),
      name,
      amount: parseFloat(amount),
      unit
    };
    setFormData(prev => {
      const next = [...prev.ingredients];
      next[sIdx].items = [...next[sIdx].items, ing];
      return { ...prev, ingredients: next };
    });
  };

  const addStepToSection = (sIdx: number, text: string) => {
    if (!text) return;
    setFormData(prev => {
      const next = [...prev.steps];
      next[sIdx].items = [...next[sIdx].items, text];
      return { ...prev, steps: next };
    });
  };

  return (
    <div className="max-w-4xl mx-auto animate-in fade-in slide-in-from-right-4 duration-500 text-slate-900">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-4xl font-serif font-bold text-slate-900">{existingRecipe ? 'Edit Masterpiece' : 'New Recipe'}</h1>
          <p className="text-slate-500 mt-2 font-medium">Build your legacy one ingredient at a time.</p>
        </div>
        {!existingRecipe && (
          <div className="flex bg-slate-100 p-1.5 rounded-2xl overflow-x-auto max-w-full">
            {(['ai', 'url', 'image', 'manual'] as const).map(m => (
              <button
                key={m}
                onClick={() => { setMethod(m); setErrorMessage(null); }}
                className={`px-5 py-2.5 rounded-xl text-sm font-bold transition-all whitespace-nowrap ${method === m ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
              >
                {m.toUpperCase()}
              </button>
            ))}
          </div>
        )}
      </div>

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-3xl mb-8 font-medium shadow-sm">
          <p className="text-sm">{errorMessage}</p>
        </div>
      )}

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-24 text-center shadow-xl">
           <div className="animate-spin w-16 h-16 border-[6px] border-emerald-600 border-t-transparent rounded-full mx-auto mb-8"></div>
           <h2 className="text-3xl font-serif font-bold mb-3 text-slate-900">
             {loadingStage === 'parsing' ? 'Consulting the Chefs...' : 'Plating the Dish...'}
           </h2>
        </div>
      ) : method === 'ai' ? (
        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-12 shadow-xl">
          <textarea 
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., A gourmet Mac and Cheese with a breadcrumb topping..."
            className="w-full bg-slate-50 border-2 border-slate-100 rounded-3xl p-8 text-xl focus:outline-none focus:ring-4 focus:ring-emerald-500/10 min-h-[200px] mb-6 text-slate-800"
          />
          <button onClick={handleAIAdd} className="bg-slate-900 text-white w-full py-5 rounded-2xl font-bold text-lg hover:bg-emerald-600 transition-colors shadow-xl shadow-slate-900/10">
            DRAFT RECIPE
          </button>
        </div>
      ) : method === 'url' ? (
        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-12 shadow-xl">
          <input 
            type="url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste source URL here..."
            className="w-full bg-slate-50 border-2 border-slate-100 rounded-3xl p-8 text-xl focus:outline-none mb-6 text-slate-800"
          />
          <button onClick={handleUrlAdd} className="bg-emerald-600 text-white w-full py-5 rounded-2xl font-bold text-lg hover:bg-emerald-700 shadow-xl shadow-emerald-600/10">
            IMPORT FROM SOURCE
          </button>
        </div>
      ) : method === 'image' ? (
        <div className="bg-white border border-slate-200 rounded-[2.5rem] p-12 shadow-xl text-center">
          <div onClick={() => analysisFileInputRef.current?.click()} className="w-full h-80 bg-slate-50 border-4 border-dashed border-slate-200 rounded-3xl flex flex-col items-center justify-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 transition-all mb-8 overflow-hidden">
            {analysisPreview ? <img src={analysisPreview} className="w-full h-full object-contain" /> : <p className="text-slate-500 font-bold">Upload a photo to analyze</p>}
          </div>
          <input type="file" ref={analysisFileInputRef} onChange={handleAnalysisImageChange} className="hidden" accept="image/*" />
          <button disabled={!analysisPreview} onClick={handleImageAnalysis} className={`w-full py-5 rounded-2xl font-bold text-lg transition-all ${analysisPreview ? 'bg-slate-900 text-white hover:bg-emerald-600' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}>
            ANALYZE & PLATE RECIPE
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-24">
          <div className="lg:col-span-8 space-y-12">
            <section className="bg-white rounded-[2.5rem] p-10 border border-slate-200 shadow-sm">
              <div className="flex gap-8 mb-10 flex-col sm:flex-row">
                <div className="w-48 h-48 bg-slate-50 rounded-3xl overflow-hidden border border-slate-200 relative group flex-shrink-0 mx-auto sm:mx-0">
                  {isUploading ? (
                    <div className="absolute inset-0 bg-slate-900/10 flex items-center justify-center">
                      <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  ) : formData.imageUrl ? (
                    <img src={formData.imageUrl} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-300">No Image</div>
                  )}
                  <button 
                    disabled={isUploading}
                    onClick={() => fileInputRef.current?.click()} 
                    className="absolute inset-0 bg-slate-900/60 text-white opacity-0 group-hover:opacity-100 font-bold text-xs disabled:opacity-50"
                  >
                    {isUploading ? 'UPLOADING...' : 'UPLOAD PHOTO'}
                  </button>
                  <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
                </div>
                <div className="flex-1 space-y-6">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">TITLE</label>
                    <input type="text" value={formData.name} onChange={(e) => setFormData(p => ({...p, name: e.target.value}))} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-slate-900 font-bold" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">SUMMARY</label>
                    <textarea value={formData.description} onChange={(e) => setFormData(p => ({...p, description: e.target.value}))} className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 h-24 text-slate-700" />
                  </div>
                </div>
              </div>
            </section>
            
            <section className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-serif font-bold text-slate-900">Ingredients</h3>
                <button onClick={addIngredientSection} className="text-xs font-bold text-emerald-600">+ NEW SECTION</button>
              </div>
              {formData.ingredients.map((section, sIdx) => (
                <div key={sIdx} className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
                  <input value={section.title} onChange={(e) => {
                    const next = [...formData.ingredients];
                    next[sIdx].title = e.target.value;
                    setFormData(p => ({...p, ingredients: next}));
                  }} className="text-sm font-bold text-slate-900 uppercase bg-slate-50 px-3 py-1 rounded w-full" />
                  <div className="space-y-3">
                    {section.items.map(ing => (
                      <div key={ing.id} className="flex justify-between items-center bg-slate-50/50 p-3 rounded-xl">
                        <span className="text-slate-700 font-medium">{ing.name} <span className="text-slate-400 ml-2">({ing.amount} {ing.unit})</span></span>
                      </div>
                    ))}
                  </div>
                  <IngredientInput onAdd={(name, amt, unit) => addIngredientToSection(sIdx, name, amt, unit)} />
                </div>
              ))}
            </section>

            <section className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-2xl font-serif font-bold text-slate-900">Preparation</h3>
                <button onClick={addStepSection} className="text-xs font-bold text-emerald-600">+ NEW PART</button>
              </div>
              {formData.steps.map((section, sIdx) => (
                <div key={sIdx} className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-6">
                  <input value={section.title} onChange={(e) => {
                    const next = [...formData.steps];
                    next[sIdx].title = e.target.value;
                    setFormData(p => ({...p, steps: next}));
                  }} className="text-sm font-bold uppercase bg-slate-50 px-3 py-1 rounded w-full" />
                  <div className="space-y-4">
                    {section.items.map((step, idx) => (
                      <div key={idx} className="flex gap-4 items-start group">
                        <span className="w-6 h-6 rounded-full bg-slate-900 text-white text-[10px] flex items-center justify-center font-bold">{idx + 1}</span>
                        <p className="text-sm text-slate-700 flex-1">{step}</p>
                      </div>
                    ))}
                  </div>
                  <StepInput onAdd={(txt) => addStepToSection(sIdx, txt)} />
                </div>
              ))}
            </section>
          </div>

          <div className="lg:col-span-4 space-y-8">
            <section className="bg-white rounded-3xl p-10 border border-slate-200 shadow-sm sticky top-28">
              <h3 className="text-lg font-serif font-bold mb-6 text-slate-900">Categories</h3>
              <div className="grid grid-cols-1 gap-1 mb-8 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                {categories.map(cat => (
                  <button key={cat} type="button" onClick={() => toggleTag(cat)} className={`px-4 py-2.5 rounded-xl text-[11px] font-bold transition-all border text-left ${formData.tags.includes(cat) ? 'bg-emerald-600 border-emerald-600 text-white' : 'bg-slate-50 border-transparent text-slate-600'}`}>
                    {cat.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="mt-8 pt-8 border-t border-slate-100">
                <button disabled={isUploading} onClick={handleSave} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-bold hover:bg-emerald-600 transition-colors disabled:opacity-50">
                  {existingRecipe ? 'UPDATE ARCHIVE' : 'SAVE TO VAULT'}
                </button>
                <button onClick={() => navigate(-1)} className="w-full mt-4 text-slate-400 font-bold hover:text-slate-600 text-xs uppercase tracking-widest">CANCEL</button>
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};

const IngredientInput: React.FC<{ onAdd: (n: string, a: string, u: string) => void }> = ({ onAdd }) => {
  const [val, setVal] = useState({ n: '', a: '', u: '' });
  return (
    <div className="flex gap-2">
      <input value={val.a} onChange={e => setVal({...val, a: e.target.value})} placeholder="Qty" className="w-16 bg-slate-50 border rounded-xl px-2 py-2 text-sm" />
      <input value={val.u} onChange={e => setVal({...val, u: e.target.value})} placeholder="Unit" className="w-16 bg-slate-50 border rounded-xl px-2 py-2 text-sm" />
      <input value={val.n} onChange={e => setVal({...val, n: e.target.value})} placeholder="Item name..." className="flex-1 bg-slate-50 border rounded-xl px-3 py-2 text-sm" />
      <button type="button" onClick={() => { onAdd(val.n, val.a, val.u); setVal({n:'', a:'', u:''}); }} className="bg-emerald-100 text-emerald-700 px-4 rounded-xl text-xs font-bold">+</button>
    </div>
  );
};

const StepInput: React.FC<{ onAdd: (t: string) => void }> = ({ onAdd }) => {
  const [val, setVal] = useState('');
  return (
    <div className="flex gap-2">
      <input value={val} onChange={e => setVal(e.target.value)} placeholder="Next step..." className="flex-1 bg-slate-50 border rounded-xl px-4 py-3 text-sm" />
      <button type="button" onClick={() => { onAdd(val); setVal(''); }} className="bg-slate-900 text-white px-6 rounded-xl text-xs font-bold">ADD</button>
    </div>
  );
};

export default RecipeForm;
