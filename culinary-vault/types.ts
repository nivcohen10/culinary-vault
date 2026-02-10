
export interface Ingredient {
  id: string;
  name: string;
  amount: number;
  unit: string;
}

export interface IngredientSection {
  title: string;
  items: Ingredient[];
}

export interface StepSection {
  title: string;
  items: string[];
}

export interface ChefProfile {
  user_id: string;
  bio?: string;
  speciality?: string;
  subscription_price?: number;
  is_active?: boolean; // Visibility flag
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  is_master_chef?: boolean;
  chef_info?: ChefProfile;
}

export interface Subscription {
  id: string;
  user_id: string;
  chef_id: string;
  rating: number;
  created_at: string;
  chef_profile?: Profile;
}

export interface Recipe {
  id: string;
  name: string;
  description?: string;
  ingredients: IngredientSection[];
  steps: StepSection[];
  tags: string[];
  rating: number;
  notes: string;
  sourceType: 'manual' | 'url' | 'ai' | 'image' | 'import';
  sourceUrl?: string;
  sourceUrls?: string[];
  createdAt: number;
  imageUrl?: string;
  cookImages?: string[];
  cookLog?: number[];
  userId?: string | null;
  originalChefId?: string;
  originalChefProfile?: Profile;
  friendProfile?: Profile;
}

export type NewRecipe = Omit<Recipe, 'id' | 'createdAt'>;

export interface Connection {
  id: string;
  requester_id: string;
  receiver_id: string;
  status: 'pending' | 'accepted';
  created_at: string;
  profiles?: Profile;
}

export interface AppState {
  recipes: Recipe[];
  categories: string[];
}
