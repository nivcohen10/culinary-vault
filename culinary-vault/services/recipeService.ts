
import { GoogleGenAI, Type } from "@google/genai";
import { Recipe, NewRecipe } from "../types";
import { INITIAL_CATEGORIES } from "../constants";
import { compressImage } from "../lib/imageUtils";
import { uploadImage } from "../lib/supabase";

const extractJson = (text: string | undefined | null): string => {
  if (!text) return '{}';
  const codeBlockMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) return codeBlockMatch[1].trim();
  const firstBrace = text.indexOf('{');
  const lastBrace = text.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return text.substring(firstBrace, lastBrace + 1);
  }
  return text.trim();
};

export const recipeSchema = {
  type: Type.OBJECT,
  properties: {
    name: { type: Type.STRING },
    description: { type: Type.STRING },
    ingredients: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          items: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                amount: { type: Type.NUMBER },
                unit: { type: Type.STRING }
              },
              required: ['name', 'amount', 'unit']
            }
          }
        },
        required: ['title', 'items']
      }
    },
    steps: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          items: { type: Type.ARRAY, items: { type: Type.STRING } }
        },
        required: ['title', 'items']
      }
    },
    tags: { type: Type.ARRAY, items: { type: Type.STRING } }
  },
  required: ['name', 'ingredients', 'steps']
};

const CATEGORY_PROMPT = `Use these tags: ${INITIAL_CATEGORIES.join(', ')}.`;
const LANGUAGE_PROMPT = `CRITICAL: The content MUST be in the same language as the source. Do not translate.`;

export const generateRecipeImage = async (name: string, description: string, userId: string): Promise<string | undefined> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    // Explicit negative prompt to ensure no text or labels appear in AI images
    const prompt = `Gourmet food photography of ${name}. ${description}. 4k, minimalist presentation. ABSOLUTELY NO TEXT, NO LABELS, NO OVERLAYS, NO LOGOS, NO WATERMARKS. Just the plated food.`;
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: { parts: [{ text: prompt }] },
      config: { imageConfig: { aspectRatio: "1:1" } }
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        const rawBase64 = `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
        const compressed = await compressImage(rawBase64, 800, 0.7);
        
        try {
          return await uploadImage(compressed, userId, 'covers');
        } catch (e) {
          console.warn("Storage upload failed, using base64 fallback", e);
          return compressed;
        }
      }
    }
  } catch (error) {
    console.error("AI Image Generation Error:", error);
  }
  return undefined;
};

export const generateRecipeFromPrompt = async (prompt: string, userId: string): Promise<Partial<NewRecipe>> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Draft a recipe for: "${prompt}". Output JSON only. ${LANGUAGE_PROMPT} ${CATEGORY_PROMPT}`,
      config: { responseMimeType: "application/json", responseSchema: recipeSchema }
    });
    const result = JSON.parse(extractJson(response.text));
    const imageUrl = await generateRecipeImage(result.name, result.description || '', userId);
    return {
      ...result,
      imageUrl,
      ingredients: (result.ingredients || []).map((sec: any) => ({
        ...sec,
        items: (sec.items || []).map((ing: any) => ({ ...ing, id: Math.random().toString(36).substr(2, 9) }))
      }))
    };
  } catch (error: any) {
    throw new Error("Failed to generate recipe draft.");
  }
};

export const generateRecipeFromImage = async (base64Data: string, mimeType: string, userId: string): Promise<Partial<NewRecipe>> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          { inlineData: { data: base64Data, mimeType: mimeType } },
          { text: `Extract the cooking recipe from this image. ${LANGUAGE_PROMPT} ${CATEGORY_PROMPT}` }
        ]
      },
      config: { responseMimeType: "application/json", responseSchema: recipeSchema }
    });
    const result = JSON.parse(extractJson(response.text));
    
    // 1. Upload original source image to storage as an activity image
    let sourceImageUrl = `data:${mimeType};base64,${base64Data}`;
    try {
      sourceImageUrl = await uploadImage(sourceImageUrl, userId, 'activity');
    } catch (e) {}

    // 2. Generate a professional AI cover instead of using the raw scan/photo as the cover
    const aiCoverUrl = await generateRecipeImage(result.name, result.description || '', userId);

    return {
      ...result,
      imageUrl: aiCoverUrl || sourceImageUrl, 
      cookImages: [sourceImageUrl], // Add the raw scan as the first source image in the gallery
      ingredients: (result.ingredients || []).map((sec: any) => ({
        ...sec,
        items: (sec.items || []).map((ing: any) => ({ ...ing, id: Math.random().toString(36).substr(2, 9) }))
      }))
    };
  } catch (error: any) {
    throw new Error("Failed to analyze image.");
  }
};

export const parseRecipeFromUrl = async (url: string, userId: string): Promise<Partial<NewRecipe>> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-pro-preview",
      contents: `Extract recipe from ${url}. ${LANGUAGE_PROMPT} ${CATEGORY_PROMPT}`,
      config: { 
        tools: [{ googleSearch: {} }], 
        responseSchema: recipeSchema,
        responseMimeType: "application/json"
      }
    });
    const result = JSON.parse(extractJson(response.text));
    const imageUrl = await generateRecipeImage(result.name, result.description || '', userId);

    return {
      ...result,
      imageUrl,
      sourceUrl: url,
      ingredients: (result.ingredients || []).map((sec: any) => ({
        ...sec,
        items: (sec.items || []).map((ing: any) => ({ ...ing, id: Math.random().toString(36).substr(2, 9), amount: Number(ing.amount) || 0 }))
      }))
    };
  } catch (error: any) {
    throw new Error("Failed to extract URL data.");
  }
};
