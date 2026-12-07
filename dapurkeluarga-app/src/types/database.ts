export type MealSlot = 'Sarapan' | 'Makan Siang' | 'Makan Malam';
export type RecipeCategory = 'Sarapan' | 'Lauk Utama' | 'Sayur & Kuah' | 'Camilan & Bekal';
export type ShoppingCategory = 'Protein' | 'Sayur & Buah' | 'Sembako' | 'Bumbu & Lainnya' | 'Lainnya';

export interface IngredientItem {
  name: string;
  qty: number;
  unit: string;
  category: ShoppingCategory;
  est_price: number;
}

export interface Family {
  id: string;
  name: string;
  weekly_budget: number;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string;
  role: string;
  family_id: string | null;
}

export interface FamilyMember {
  id: string;
  family_id: string;
  name: string;
  role: string;
  dietary_notes: string;
}

export interface Recipe {
  id: string;
  family_id: string;
  title: string;
  category: RecipeCategory;
  prep_minutes: number;
  servings: number;
  estimated_cost: number;
  calories: number;
  prep_notes: string;
  instructions: string;
  ingredients: IngredientItem[];
}

export interface MealPlan {
  id: string;
  family_id: string;
  day_index: number;
  meal_slot: MealSlot;
  recipe_id: string;
  servings: number;
  notes: string;
  recipe?: Recipe;
}

export interface ShoppingItem {
  id: string;
  family_id: string;
  name: string;
  quantity: number;
  unit: string;
  category: ShoppingCategory;
  estimated_price: number;
  actual_price: number | null;
  is_checked: boolean;
}
