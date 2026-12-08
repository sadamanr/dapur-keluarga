'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import type {
  Family,
  FamilyMember,
  IngredientItem,
  MealPlan,
  MealSlot,
  Profile,
  Recipe,
  RecipeCategory,
  ShoppingCategory,
  ShoppingItem,
} from '@/types/database';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Check,
  ChefHat,
  Clock,
  LayoutDashboard,
  LogOut,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  Settings,
  ShoppingCart,
  Sparkles,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];

type ThemeKey = 'terracotta' | 'sage' | 'ocean' | 'berry';
const THEMES: Record<ThemeKey, { name: string; primary: string; hover: string; secondary: string; bg: string; tint: string }> = {
  terracotta: { name: 'Coral Minimalis', primary: '#E05252', hover: '#C94141', secondary: '#10B981', bg: '#FFFFFF', tint: '#FEF2F2' },
  sage: { name: 'Hijau Daun', primary: '#059669', hover: '#047857', secondary: '#0F766E', bg: '#FAF9F6', tint: '#ECFDF5' },
  ocean: { name: 'Biru Laut', primary: '#2563EB', hover: '#1D4ED8', secondary: '#0D9488', bg: '#F8FAFC', tint: '#EFF6FF' },
  berry: { name: 'Plum Elegan', primary: '#9D174D', hover: '#831843', secondary: '#4F46E5', bg: '#FDF8FA', tint: '#FDF2F8' },
};
const SLOTS: MealSlot[] = ['Sarapan', 'Makan Siang', 'Makan Malam'];
const RECIPE_CATEGORIES: RecipeCategory[] = ['Sarapan', 'Lauk Utama', 'Sayur & Kuah', 'Camilan & Bekal'];
const SHOPPING_CATEGORIES: ShoppingCategory[] = ['Protein', 'Sayur & Buah', 'Sembako', 'Bumbu & Lainnya', 'Lainnya'];

function formatRp(num: number) {
  return 'Rp ' + Math.round(num).toLocaleString('id-ID');
}

interface Props {
  initialProfile: Profile;
  initialFamily: Family;
  initialMembers: FamilyMember[];
  initialRecipes: Recipe[];
  initialMealPlans: MealPlan[];
  initialShoppingItems: ShoppingItem[];
}

export default function MealPrepDashboard({
  initialProfile,
  initialFamily,
  initialMembers,
  initialRecipes,
  initialMealPlans,
  initialShoppingItems,
}: Props) {
  const supabase = createClient();
  const router = useRouter();

  const [tab, setTab] = useState<'dashboard' | 'planner' | 'recipes' | 'shopping'>('dashboard');
  const [showSettingsMenu, setShowSettingsMenu] = useState(false);
  const [showAddShop, setShowAddShop] = useState(false);
  const [showEditBudget, setShowEditBudget] = useState(false);
  const [confirmClearAllShop, setConfirmClearAllShop] = useState(false);
  const [theme, setTheme] = useState<ThemeKey>('terracotta');

  useEffect(() => {
    try {
      const saved = localStorage.getItem('dk_theme') as ThemeKey;
      if (saved && THEMES[saved]) setTheme(saved);
    } catch {}
  }, []);

  useEffect(() => {
    const t = THEMES[theme] || THEMES.terracotta;
    document.documentElement.style.setProperty('--brand-primary', t.primary);
    document.documentElement.style.setProperty('--brand-secondary', t.secondary);
    document.documentElement.style.setProperty('--brand-bg', t.bg);
    document.documentElement.style.setProperty('--brand-tint', t.tint);
  }, [theme]);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authFamily, setAuthFamily] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [showAuthSwitch, setShowAuthSwitch] = useState(false);
  const [family, setFamily] = useState<Family>(initialFamily);
  const [members, setMembers] = useState<FamilyMember[]>(initialMembers);
  const [recipes, setRecipes] = useState<Recipe[]>(initialRecipes);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>(initialMealPlans);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(initialShoppingItems);

  const [pickerSlot, setPickerSlot] = useState<{ dayIndex: number; mealSlot: MealSlot } | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerCategory, setPickerCategory] = useState<string>('Semua');
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [showNewRecipe, setShowNewRecipe] = useState(false);
  const [showBulkRecipe, setShowBulkRecipe] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [bulkRecipeText, setBulkRecipeText] = useState(
    [
      'Soto Ayam Lamongan | Sayur & Kuah | 35 | 4 | 45000 | Ayam Potong:750:gr:30000, Soun & Kol:1:paket:8000, Bumbu Soto:1:paket:7000',
      'Tumis Kangkung Terasi | Sayur & Kuah | 15 | 4 | 15000 | Kangkung:2:ikat:8000, Bumbu Terasi:1:set:7000',
      'Telur Balado | Lauk Utama | 20 | 4 | 25000 | Telur Ayam:8:butir:19000, Cabai & Bawang:1:set:6000',
    ].join('\n')
  );
  const [recipeFilter, setRecipeFilter] = useState<string>('Semua');
  const [recipeSearch, setRecipeSearch] = useState('');
  const [shopFilter, setShopFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [toast, setToast] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<RecipeCategory>('Lauk Utama');
  const [newPrepMin, setNewPrepMin] = useState(25);
  const [newServings, setNewServings] = useState(4);
  const [newCost, setNewCost] = useState(30000);
  const [newCalories, setNewCalories] = useState(320);
  const [newPrepNotes, setNewPrepNotes] = useState('');
  const [newInstructions, setNewInstructions] = useState('');
  const [newIngredients, setNewIngredients] = useState<IngredientItem[]>([
    { name: 'Dada Ayam', qty: 500, unit: 'gr', category: 'Protein', est_price: 28000 },
  ]);

  const [shopName, setShopName] = useState('');
  const [shopQty, setShopQty] = useState(1);
  const [shopUnit, setShopUnit] = useState('pcs');
  const [shopCat, setShopCat] = useState<ShoppingCategory>('Sayur & Buah');
  const [shopEst, setShopEst] = useState(15000);

  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState('Anak');
  const [memberNotes, setMemberNotes] = useState('');
  const [budgetInput, setBudgetInput] = useState(initialFamily?.weekly_budget ?? 500000);

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  const totalScheduled = mealPlans.length;
  const totalEstimatedShopping = useMemo(
    () => shoppingItems.reduce((acc, item) => acc + (item.estimated_price || 0), 0),
    [shoppingItems]
  );
  const totalActualSpent = useMemo(
    () =>
      shoppingItems
        .filter((i) => i.is_checked)
        .reduce((acc, item) => acc + (item.actual_price ?? item.estimated_price ?? 0), 0),
    [shoppingItems]
  );
  const checkedCount = shoppingItems.filter((i) => i.is_checked).length;
  const weeklyBudget = family?.weekly_budget || 500000;
  const budgetUsedPct = Math.min(100, Math.round((totalEstimatedShopping / weeklyBudget) * 100));
  const remainingBudget = weeklyBudget - totalEstimatedShopping;

  async function handleAssignMeal(recipe: Recipe) {
    if (!pickerSlot) return;
    const { dayIndex, mealSlot } = pickerSlot;

    const existing = mealPlans.find((m) => m.day_index === dayIndex && m.meal_slot === mealSlot);
    if (existing) {
      const { data, error } = await supabase
        .from('meal_plans')
        .update({ recipe_id: recipe.id, servings: recipe.servings, updated_by: initialProfile.id })
        .eq('id', existing.id)
        .select('*, recipe:recipes(*)')
        .single();
      if (!error && data) {
        setMealPlans((prev) => prev.map((m) => (m.id === existing.id ? data : m)));
        notify(`Menu ${DAYS[dayIndex]} (${mealSlot}) diperbarui`);
      }
    } else {
      const { data, error } = await supabase
        .from('meal_plans')
        .insert({
          family_id: family.id,
          day_index: dayIndex,
          meal_slot: mealSlot,
          recipe_id: recipe.id,
          servings: recipe.servings,
          updated_by: initialProfile.id,
        })
        .select('*, recipe:recipes(*)')
        .single();
      if (!error && data) {
        setMealPlans((prev) => [...prev, data]);
        notify(`${recipe.title} dijadwalkan untuk ${DAYS[dayIndex]}`);
      }
    }
    setPickerSlot(null);
  }

  async function handleRemoveMeal(id: string) {
    const { error } = await supabase.from('meal_plans').delete().eq('id', id);
    if (!error) {
      setMealPlans((prev) => prev.filter((m) => m.id !== id));
      notify('Slot menu dikosongkan');
    }
  }

  async function handleAutoGenerateMealPrep() {
    if (recipes.length === 0) {
      notify('Tambahkan minimal 1 menu di Buku Menu terlebih dahulu');
      return;
    }

    const breakfastPool = recipes.filter((r) => r.category === 'Sarapan');
    const mainPool = recipes.filter((r) => r.category === 'Lauk Utama' || r.category === 'Sayur & Kuah');
    const fallbackPool = recipes;

    const pickFrom = (pool: Recipe[], offset: number) => {
      const list = pool.length > 0 ? pool : fallbackPool;
      return list[(offset + Math.floor(Math.random() * list.length)) % list.length];
    };

    const rows: {
      family_id: string;
      day_index: number;
      meal_slot: MealSlot;
      recipe_id: string;
      servings: number;
      updated_by: string;
    }[] = [];

    for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
      const bRec = pickFrom(breakfastPool, dayIndex);
      const lRec = pickFrom(mainPool, dayIndex * 2);
      let dRec = pickFrom(mainPool, dayIndex * 2 + 1);
      if (mainPool.length > 1 && dRec.id === lRec.id) {
        dRec = mainPool[(mainPool.findIndex((r) => r.id === lRec.id) + 1) % mainPool.length];
      }

      const pairs: [MealSlot, Recipe][] = [
        ['Sarapan', bRec],
        ['Makan Siang', lRec],
        ['Makan Malam', dRec],
      ];

      for (const [slot, rec] of pairs) {
        rows.push({
          family_id: family.id,
          day_index: dayIndex,
          meal_slot: slot,
          recipe_id: rec.id,
          servings: rec.servings,
          updated_by: initialProfile.id,
        });
      }
    }

    const { data, error } = await supabase
      .from('meal_plans')
      .upsert(rows, { onConflict: 'family_id,day_index,meal_slot' })
      .select('*, recipe:recipes(*)');

    if (!error && data) {
      setMealPlans(data);
      notify('Jadwal meal prep 7 hari berhasil dibuat otomatis!');
    } else if (error) {
      notify('Gagal membuat jadwal otomatis: ' + error.message);
    }
  }

  async function handleSyncToShopping() {
    if (mealPlans.length === 0) {
      notify('Jadwalkan minimal 1 menu terlebih dahulu');
      return;
    }
    const aggregated = new Map<string, Omit<ShoppingItem, 'id'>>();
    for (const plan of mealPlans) {
      const rec = plan.recipe || recipes.find((r) => r.id === plan.recipe_id);
      if (!rec?.ingredients) continue;
      for (const ing of rec.ingredients) {
        const key = `${ing.name.toLowerCase()}|${ing.unit.toLowerCase()}`;
        const prev = aggregated.get(key);
        if (prev) {
          prev.quantity += Number(ing.qty) || 1;
          prev.estimated_price += Number(ing.est_price) || 0;
        } else {
          aggregated.set(key, {
            family_id: family.id,
            name: ing.name,
            quantity: Number(ing.qty) || 1,
            unit: ing.unit || 'pcs',
            category: ing.category || 'Lainnya',
            estimated_price: Number(ing.est_price) || 0,
            actual_price: null,
            is_checked: false,
          });
        }
      }
    }

    const toInsert = Array.from(aggregated.values()).map((item) => ({
      ...item,
      added_by: initialProfile.id,
    }));

    const { data, error } = await supabase.from('shopping_items').insert(toInsert).select();
    if (!error && data) {
      setShoppingItems((prev) => [...data, ...prev]);
      setTab('shopping');
      notify(`${data.length} bahan berhasil disinkronkan ke List Belanja!`);
    }
  }

  async function handleCreateRecipe(e: React.FormEvent) {
    e.preventDefault();
    const parsedIngredients: IngredientItem[] = newIngredients.filter((i) => i.name.trim() !== '');

    const { data, error } = await supabase
      .from('recipes')
      .insert({
        family_id: family.id,
        title: newTitle,
        category: newCategory,
        prep_minutes: newPrepMin,
        servings: newServings,
        estimated_cost: newCost,
        calories: newCalories,
        prep_notes: newPrepNotes,
        instructions: newInstructions,
        ingredients: parsedIngredients,
        created_by: initialProfile.id,
      })
      .select()
      .single();

    if (!error && data) {
      setRecipes((prev) => [data, ...prev]);
      setShowNewRecipe(false);
      setNewTitle('');
      setNewPrepNotes('');
      setNewInstructions('');
      setNewIngredients([{ name: '', qty: 1, unit: 'pcs', category: 'Protein', est_price: 0 }]);
      notify('Menu baru ditambahkan ke Buku Menu');
    }
  }

  const parsedBulkRecipes = useMemo(() => {
    const guessCat = (ingName: string): ShoppingCategory => {
      const n = ingName.toLowerCase();
      if (/ayam|telur|ikan|daging|udang|tempe|tahu|bakso|lele|sosis|sapi/.test(n)) return 'Protein';
      if (/sayur|kangkung|bayam|wortel|kentang|tomat|cabai|pisang|buah|brokoli|kol|sawi|buncis|labu|jagung/.test(n)) return 'Sayur & Buah';
      if (/beras|oat|tepung|roti|mie|soun|bihun|kulit/.test(n)) return 'Sembako';
      if (/bumbu|kecap|saus|gula|garam|santan|minyak|bawang|terasi|rempah/.test(n)) return 'Bumbu & Lainnya';
      return 'Lainnya';
    };

    return bulkRecipeText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|').map((s) => s.trim());
        const rawCat = parts[1] || 'Lauk Utama';
        const matchedCat = RECIPE_CATEGORIES.find(
          (c) => c.toLowerCase() === rawCat.toLowerCase()
        ) || 'Lauk Utama';

        const ingredients: IngredientItem[] = (parts[5] || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
          .map((item) => {
            const [name, qty, unit, est_price, cat] = item.split(':').map((x) => x.trim());
            const matchedIngCat = SHOPPING_CATEGORIES.find(
              (c) => c.toLowerCase() === (cat || '').toLowerCase()
            );
            return {
              name: name || 'Bahan',
              qty: Math.max(0.1, Number(qty) || 1),
              unit: unit || 'pcs',
              category: matchedIngCat || guessCat(name || ''),
              est_price: Math.max(0, Number(est_price) || 0),
            };
          });

        const ingTotal = ingredients.reduce((s, i) => s + i.est_price, 0);
        const explicitCost = Number(parts[4]);

        return {
          title: parts[0] || 'Menu Baru',
          category: matchedCat as RecipeCategory,
          prep_minutes: Math.max(1, Number(parts[2]) || 20),
          servings: Math.max(1, Number(parts[3]) || 4),
          estimated_cost: explicitCost > 0 ? explicitCost : ingTotal > 0 ? ingTotal : 25000,
          calories: 300,
          prep_notes: '',
          instructions: '',
          ingredients,
        };
      });
  }, [bulkRecipeText]);

  async function handleBulkCreateRecipes(e: React.FormEvent) {
    e.preventDefault();
    if (parsedBulkRecipes.length === 0) return;

    const payload = parsedBulkRecipes.map((r) => ({
      ...r,
      family_id: family.id,
      created_by: initialProfile.id,
    }));

    const { data, error } = await supabase.from('recipes').insert(payload).select();
    if (!error && data) {
      setRecipes((prev) => [...data, ...prev]);
      setShowBulkRecipe(false);
      notify(`${data.length} menu berhasil ditambahkan sekaligus!`);
    } else if (error) {
      notify('Gagal menambah menu massal: ' + error.message);
    }
  }

  function openEditRecipe(rec: Recipe) {
    setEditingRecipe(rec);
    setNewTitle(rec.title);
    setNewCategory(rec.category);
    setNewPrepMin(rec.prep_minutes);
    setNewServings(rec.servings);
    setNewCost(rec.estimated_cost);
    setNewCalories(rec.calories);
    setNewPrepNotes(rec.prep_notes || '');
    setNewInstructions(rec.instructions || '');
    setNewIngredients(
      rec.ingredients && rec.ingredients.length > 0
        ? rec.ingredients.map((i) => ({ ...i }))
        : [{ name: '', qty: 1, unit: 'pcs', category: 'Protein', est_price: 0 }]
    );
    setActiveRecipe(null);
    setConfirmDeleteId(null);
  }

  async function handleUpdateRecipe(e: React.FormEvent) {
    e.preventDefault();
    if (!editingRecipe) return;
    const parsedIngredients: IngredientItem[] = newIngredients.filter((i) => i.name.trim() !== '');

    const { data, error } = await supabase
      .from('recipes')
      .update({
        title: newTitle,
        category: newCategory,
        prep_minutes: newPrepMin,
        servings: newServings,
        estimated_cost: newCost,
        calories: newCalories,
        prep_notes: newPrepNotes,
        instructions: newInstructions,
        ingredients: parsedIngredients,
      })
      .eq('id', editingRecipe.id)
      .select()
      .single();

    if (!error && data) {
      setRecipes((prev) => prev.map((r) => (r.id === data.id ? data : r)));
      setMealPlans((prev) =>
        prev.map((m) => (m.recipe_id === data.id ? { ...m, recipe: data } : m))
      );
      setEditingRecipe(null);
      setNewTitle('');
      setNewPrepNotes('');
      setNewInstructions('');
      notify('Menu berhasil diperbarui');
    } else if (error) {
      notify('Gagal memperbarui menu: ' + error.message);
    }
  }

  async function handleDeleteRecipe(id: string) {
    const { error } = await supabase.from('recipes').delete().eq('id', id);
    if (!error) {
      setRecipes((prev) => prev.filter((r) => r.id !== id));
      setMealPlans((prev) => prev.filter((m) => m.recipe_id !== id));
      setActiveRecipe(null);
      setConfirmDeleteId(null);
      notify('Menu dihapus dari Buku Menu');
    } else {
      notify('Gagal menghapus menu: ' + error.message);
    }
  }

  async function handleAddShoppingItem(e: React.FormEvent) {
    e.preventDefault();
    if (!shopName.trim()) return;
    const { data, error } = await supabase
      .from('shopping_items')
      .insert({
        family_id: family.id,
        name: shopName.trim(),
        quantity: shopQty,
        unit: shopUnit,
        category: shopCat,
        estimated_price: shopEst,
        is_checked: false,
        added_by: initialProfile.id,
      })
      .select()
      .single();

    if (!error && data) {
      setShoppingItems((prev) => [data, ...prev]);
      setShopName('');
      setShowAddShop(false);
      notify('Item belanja ditambahkan');
    }
  }

  async function handleToggleShopping(item: ShoppingItem) {
    const nextChecked = !item.is_checked;
    const { error } = await supabase
      .from('shopping_items')
      .update({ is_checked: nextChecked })
      .eq('id', item.id);
    if (!error) {
      setShoppingItems((prev) =>
        prev.map((i) => (i.id === item.id ? { ...i, is_checked: nextChecked } : i))
      );
    }
  }

  async function handleUpdateShoppingPrice(item: ShoppingItem, newPrice: number) {
    const cleanPrice = Math.max(0, Math.round(newPrice || 0));
    if (cleanPrice === item.estimated_price && cleanPrice === item.actual_price) return;

    const { error: shopErr } = await supabase
      .from('shopping_items')
      .update({ estimated_price: cleanPrice, actual_price: cleanPrice })
      .eq('id', item.id);

    if (shopErr) {
      notify('Gagal memperbarui harga: ' + shopErr.message);
      return;
    }

    setShoppingItems((prev) =>
      prev.map((i) =>
        i.id === item.id ? { ...i, estimated_price: cleanPrice, actual_price: cleanPrice } : i
      )
    );

    // Sinkronkan harga bahan ke Buku Menu (recipes) yang memakai bahan yang sama
    const unitPrice = cleanPrice / (Number(item.quantity) || 1);
    const targetName = item.name.trim().toLowerCase();
    const targetUnit = (item.unit || '').trim().toLowerCase();

    const updatedRecipes: Recipe[] = [];
    for (const rec of recipes) {
      const ings = rec.ingredients || [];
      const hasMatch = ings.some((ing) => ing.name.trim().toLowerCase() === targetName);
      if (!hasMatch) continue;

      const nextIngs = ings.map((ing) => {
        if (ing.name.trim().toLowerCase() !== targetName) return ing;
        const sameUnit = (ing.unit || '').trim().toLowerCase() === targetUnit;
        const nextEst = sameUnit
          ? Math.round(unitPrice * (Number(ing.qty) || 1))
          : cleanPrice;
        return { ...ing, est_price: nextEst };
      });
      const nextCost = nextIngs.reduce((sum, ing) => sum + (Number(ing.est_price) || 0), 0);

      const { data: recData } = await supabase
        .from('recipes')
        .update({ ingredients: nextIngs, estimated_cost: nextCost })
        .eq('id', rec.id)
        .select()
        .single();

      if (recData) updatedRecipes.push(recData);
    }

    if (updatedRecipes.length > 0) {
      const mapUpdated = new Map(updatedRecipes.map((r) => [r.id, r]));
      setRecipes((prev) => prev.map((r) => mapUpdated.get(r.id) || r));
      setMealPlans((prev) =>
        prev.map((m) => (mapUpdated.has(m.recipe_id) ? { ...m, recipe: mapUpdated.get(m.recipe_id) } : m))
      );
      notify(`Harga ${item.name} & ${updatedRecipes.length} menu di Buku Menu disinkronkan!`);
    } else {
      notify(`Harga ${item.name} diperbarui`);
    }
  }

  async function handleDeleteShopping(id: string) {
    const { error } = await supabase.from('shopping_items').delete().eq('id', id);
    if (!error) {
      setShoppingItems((prev) => prev.filter((i) => i.id !== id));
    }
  }

  async function handleClearCheckedShopping() {
    const checkedIds = shoppingItems.filter((i) => i.is_checked).map((i) => i.id);
    if (checkedIds.length === 0) return;
    const { error } = await supabase.from('shopping_items').delete().in('id', checkedIds);
    if (!error) {
      setShoppingItems((prev) => prev.filter((i) => !i.is_checked));
      notify(`${checkedIds.length} item selesai dibersihkan`);
    }
  }

  async function handleClearAllShopping() {
    if (shoppingItems.length === 0) return;
    const { error } = await supabase.from('shopping_items').delete().eq('family_id', family.id);
    if (!error) {
      setShoppingItems([]);
      setConfirmClearAllShop(false);
      notify('Semua list belanja berhasil dihapus');
    } else {
      notify('Gagal menghapus list belanja: ' + error.message);
    }
  }

  async function handleUpdateBudget(e: React.FormEvent) {
    e.preventDefault();
    const { data, error } = await supabase
      .from('families')
      .update({ weekly_budget: budgetInput })
      .eq('id', family.id)
      .select()
      .single();
    if (!error && data) {
      setFamily(data);
      setShowEditBudget(false);
      notify('Anggaran mingguan diperbarui');
    }
  }

  async function handleAddMember(e: React.FormEvent) {
    e.preventDefault();
    if (!memberName.trim()) return;
    const { data, error } = await supabase
      .from('family_members')
      .insert({
        family_id: family.id,
        name: memberName.trim(),
        role: memberRole,
        dietary_notes: memberNotes.trim(),
      })
      .select()
      .single();
    if (!error && data) {
      setMembers((prev) => [...prev, data]);
      setMemberName('');
      setMemberNotes('');
      notify('Anggota keluarga ditambahkan');
    }
  }

  function handleChangeTheme(nextTheme: ThemeKey) {
    setTheme(nextTheme);
    try {
      localStorage.setItem('dk_theme', nextTheme);
    } catch {}
    notify(`Tema ${THEMES[nextTheme].name} diterapkan`);
  }

  async function handleSettingsAuth(e: React.FormEvent) {
    e.preventDefault();
    setAuthLoading(true);
    if (authMode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({
        email: authEmail,
        password: authPassword,
      });
      if (error) notify('Gagal masuk: ' + error.message);
      else {
        notify('Berhasil masuk!');
        router.refresh();
        window.location.reload();
      }
    } else {
      const { data, error } = await supabase.auth.signUp({
        email: authEmail,
        password: authPassword,
        options: {
          data: {
            full_name: authName || 'Pengguna',
            family_name: authFamily || 'Keluarga Saya',
            role: 'Ibu',
          },
        },
      });
      if (error) {
        notify('Gagal daftar: ' + error.message);
      } else if (data.session) {
        notify('Akun baru dibuat! Memuat ulang...');
        router.refresh();
        window.location.reload();
      } else {
        notify('Pendaftaran berhasil! Cek email untuk konfirmasi sebelum masuk.');
      }
    }
    setAuthLoading(false);
  }

  async function handleSettingsGoogleLogin() {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) notify('Gagal login Google: ' + error.message);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push('/login');
    router.refresh();
  }

  const filteredRecipes = recipes.filter((r) => {
    const matchCat = recipeFilter === 'Semua' || r.category === recipeFilter;
    const matchSearch = r.title.toLowerCase().includes(recipeSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  const activeTheme = THEMES[theme] || THEMES.terracotta;

  return (
    <div
      className="min-h-screen text-[#1F1D1A] transition-colors"
      style={{
        backgroundColor: activeTheme.bg,
        ['--brand-primary' as string]: activeTheme.primary,
        ['--brand-secondary' as string]: activeTheme.secondary,
        ['--brand-tint' as string]: activeTheme.tint,
      }}
    >
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#2C2621] text-white text-sm px-4 py-2.5 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-[#E9E1D4]">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl text-white flex items-center justify-center" style={{ backgroundColor: activeTheme.primary }}>
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <span className="font-semibold text-[#1F1D1A] text-sm sm:text-base block leading-tight">
                {family?.name || 'DapurKeluarga'}
              </span>
              <span className="text-[11px] text-[#787066]">
                Halo, {initialProfile?.full_name} ({initialProfile?.role})
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-0.5 bg-[#F3ECE1] p-1 rounded-xl">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
              { id: 'planner', label: 'Meal Prep', icon: Calendar },
              { id: 'recipes', label: 'Buku Menu', icon: BookOpen },
              { id: 'shopping', label: 'Belanja', icon: ShoppingCart },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all duration-200 ${
                    tab === item.id
                      ? 'bg-white text-[#1F1D1A] shadow-sm scale-[1.02]'
                      : 'text-[#5C554C] hover:text-[#1F1D1A]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="relative">
            <button
              type="button"
              onClick={() => setShowSettingsMenu((v) => !v)}
              className={`flex items-center gap-1.5 text-xs font-medium px-3 py-2 rounded-xl border transition ${
                showSettingsMenu
                  ? 'text-white border-transparent shadow-sm'
                  : 'bg-white text-[#433E37] border-[#E9E1D4] hover:bg-[#FAF6EE]'
              }`}
              style={showSettingsMenu ? { backgroundColor: activeTheme.primary } : undefined}
              title="Pengaturan Akun & Tema"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Pengaturan</span>
            </button>

            {showSettingsMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowSettingsMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-80 bg-white border border-[#E9E1D4] rounded-2xl shadow-xl z-50 p-4 space-y-4">
                  {/* Info Akun */}
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#F1EBE1]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-white font-semibold text-xs shrink-0"
                        style={{ backgroundColor: activeTheme.secondary }}
                      >
                        {(initialProfile?.full_name || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1F1D1A] truncate">
                          {initialProfile?.full_name || 'Pengguna'}
                        </p>
                        <p className="text-[11px] text-[#787066] truncate">
                          {initialProfile?.email}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="text-[11px] font-medium text-rose-600 hover:bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-200 transition shrink-0"
                    >
                      Keluar
                    </button>
                  </div>

                  {/* Pilih Tema Warna */}
                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#787066]">
                      Warna Tampilan
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {(Object.entries(THEMES) as [ThemeKey, typeof THEMES[ThemeKey]][]).map(([key, t]) => {
                        const selected = theme === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => handleChangeTheme(key)}
                            className="p-2 rounded-xl border text-left transition flex items-center justify-between gap-1.5"
                            style={
                              selected
                                ? { borderColor: t.primary, backgroundColor: t.tint }
                                : { borderColor: '#E9E1D4', backgroundColor: '#FFFFFF' }
                            }
                          >
                            <span className="text-[11px] font-medium text-[#1F1D1A] truncate">{t.name}</span>
                            <span className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10" style={{ backgroundColor: t.primary }} />
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Toggle Ganti Akun / Daftar */}
                  <div className="pt-2 border-t border-[#F1EBE1] space-y-2.5">
                    <button
                      type="button"
                      onClick={() => setShowAuthSwitch((v) => !v)}
                      className="w-full py-1.5 px-3 rounded-xl border border-[#E9E1D4] hover:bg-[#FAF6EE] text-[11px] font-medium text-[#433E37] transition"
                    >
                      {showAuthSwitch ? 'Tutup Form Akun' : 'Ganti Akun / Daftar Baru'}
                    </button>

                    {showAuthSwitch && (
                      <div className="space-y-2">
                        <div className="flex gap-1 p-0.5 bg-[#F3ECE1] rounded-lg">
                          <button
                            type="button"
                            onClick={() => setAuthMode('login')}
                            className={`flex-1 py-1 text-[11px] font-medium rounded-md transition ${
                              authMode === 'login' ? 'bg-white text-[#1F1D1A] shadow-sm' : 'text-[#787066]'
                            }`}
                          >
                            Login
                          </button>
                          <button
                            type="button"
                            onClick={() => setAuthMode('register')}
                            className={`flex-1 py-1 text-[11px] font-medium rounded-md transition ${
                              authMode === 'register' ? 'bg-white text-[#1F1D1A] shadow-sm' : 'text-[#787066]'
                            }`}
                          >
                            Daftar
                          </button>
                        </div>

                        <form onSubmit={handleSettingsAuth} className="space-y-2">
                          {authMode === 'register' && (
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                required
                                value={authName}
                                onChange={(e) => setAuthName(e.target.value)}
                                placeholder="Nama"
                                className="px-2.5 py-1.5 text-xs border border-[#E9E1D4] rounded-lg"
                              />
                              <input
                                type="text"
                                required
                                value={authFamily}
                                onChange={(e) => setAuthFamily(e.target.value)}
                                placeholder="Keluarga"
                                className="px-2.5 py-1.5 text-xs border border-[#E9E1D4] rounded-lg"
                              />
                            </div>
                          )}
                          <input
                            type="email"
                            required
                            value={authEmail}
                            onChange={(e) => setAuthEmail(e.target.value)}
                            placeholder="Email"
                            className="w-full px-2.5 py-1.5 text-xs border border-[#E9E1D4] rounded-lg"
                          />
                          <input
                            type="password"
                            required
                            minLength={6}
                            value={authPassword}
                            onChange={(e) => setAuthPassword(e.target.value)}
                            placeholder="Kata Sandi"
                            className="w-full px-2.5 py-1.5 text-xs border border-[#E9E1D4] rounded-lg"
                          />
                          <button
                            type="submit"
                            disabled={authLoading}
                            className="w-full py-2 hover:opacity-90 text-white text-xs font-medium rounded-lg transition disabled:opacity-60"
                            style={{ backgroundColor: activeTheme.primary }}
                          >
                            {authLoading ? 'Memproses...' : authMode === 'login' ? 'Masuk' : 'Daftar & Masuk'}
                          </button>
                        </form>

                        <button
                          type="button"
                          onClick={handleSettingsGoogleLogin}
                          className="w-full py-1.5 px-3 bg-white hover:bg-[#FAF6EE] border border-[#E9E1D4] text-[#433E37] text-[11px] font-medium rounded-lg transition"
                        >
                          Lanjutkan dengan Google
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

      </header>

      {/* Fixed Bottom Navigation for Mobile */}
      <nav className="fixed bottom-0 inset-x-0 z-40 flex md:hidden border-t border-[#E9E1D4] px-1 py-1 justify-around bg-white/95 backdrop-blur">
        {[
          { id: 'dashboard', label: 'Beranda', icon: LayoutDashboard },
          { id: 'planner', label: 'Meal Prep', icon: Calendar },
          { id: 'recipes', label: 'Menu', icon: BookOpen },
          { id: 'shopping', label: 'Belanja', icon: ShoppingCart },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id as typeof tab)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-medium transition-all duration-200 ${
                tab === item.id ? 'text-[color:var(--brand-primary)] bg-[color:var(--brand-tint)] scale-105' : 'text-[#787066]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </nav>

      <main className="max-w-6xl mx-auto px-3 sm:px-6 pt-3 sm:pt-4 pb-20 md:pb-6 space-y-4">
        <div key={tab} className="tab-animate space-y-6">
        {tab === 'dashboard' && (() => {
          const todayIdx = (new Date().getDay() + 6) % 7;
          const todayPlans = mealPlans.filter((m) => m.day_index === todayIdx);
          const pendingItems = shoppingItems.filter((i) => !i.is_checked).slice(0, 5);
          const catColors: Record<string, string> = {
            'Protein': '#6366F1',
            'Sayur & Buah': '#10B981',
            'Sembako': '#F59E0B',
            'Bumbu & Lainnya': '#E05252',
            'Lainnya': '#94A3B8',
          };
          return (
            <div className="space-y-6">
              <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white border border-[#E9E1D4] rounded-2xl p-4 flex flex-col justify-between gap-2 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#787066]">Menu Terjadwal</span>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ backgroundColor: activeTheme.tint, color: activeTheme.primary }}>
                      <Calendar className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-[#1F1D1A]">{totalScheduled} <span className="text-xs font-normal text-[#787066]">/ 21 Slot</span></p>
                    <p className="text-[11px] mt-0.5 font-medium" style={{ color: activeTheme.secondary }}>{recipes.length} resep di buku menu</p>
                  </div>
                </div>

                <div className="bg-white border border-[#E9E1D4] rounded-2xl p-4 flex flex-col justify-between gap-2 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#787066]">Anggaran Mingguan</span>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[#EBF3EE] text-[#3D6B52]">
                      <Wallet className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-[#1F1D1A]">{formatRp(weeklyBudget)}</p>
                    <div className="w-full h-1.5 bg-[#F3ECE1] rounded-full mt-1.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${budgetUsedPct}%`,
                          backgroundColor: budgetUsedPct > 100 ? '#E11D48' : budgetUsedPct > 80 ? '#F59E0B' : activeTheme.secondary,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-[#E9E1D4] rounded-2xl p-4 flex flex-col justify-between gap-2 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#787066]">Estimasi &amp; Sisa</span>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-amber-50 text-amber-600">
                      <Sparkles className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-[#1F1D1A]">{formatRp(totalEstimatedShopping)}</p>
                    <p className={`text-[11px] mt-0.5 font-medium ${remainingBudget < 0 ? 'text-rose-600' : 'text-[#787066]'}`}>
                      {remainingBudget >= 0 ? `Sisa ${formatRp(remainingBudget)}` : `Melebihi ${formatRp(Math.abs(remainingBudget))}`}
                    </p>
                  </div>
                </div>

                <div className="bg-white border border-[#E9E1D4] rounded-2xl p-4 flex flex-col justify-between gap-2 shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#787066]">Progres Belanja</span>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-indigo-50 text-indigo-600">
                      <ShoppingCart className="w-3.5 h-3.5" />
                    </div>
                  </div>
                  <div>
                    <p className="text-xl font-bold text-[#1F1D1A]">{checkedCount} <span className="text-xs font-normal text-[#787066]">/ {shoppingItems.length} Item</span></p>
                    <p className="text-[11px] text-[#787066] mt-0.5">Terpakai: {formatRp(totalActualSpent)}</p>
                  </div>
                </div>
              </section>

            <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Menu Hari Ini */}
              <div className="bg-white border border-[#E9E1D4] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-base text-[#1F1D1A]">Menu Hari Ini ({DAYS[todayIdx]})</h2>
                    <p className="text-xs text-[#787066]">Jadwal makan keluarga hari ini</p>
                  </div>
                  <button
                    onClick={() => setTab('planner')}
                    className="text-xs font-medium hover:underline"
                    style={{ color: activeTheme.primary }}
                  >
                    Atur Jadwal
                  </button>
                </div>
                <div className="space-y-2.5">
                  {SLOTS.map((slot) => {
                    const plan = todayPlans.find((m) => m.meal_slot === slot);
                    const rec = plan?.recipe || recipes.find((r) => r.id === plan?.recipe_id);
                    return (
                      <button
                        key={slot}
                        type="button"
                        onClick={() => setPickerSlot({ dayIndex: todayIdx, mealSlot: slot })}
                        className="w-full text-left p-3 rounded-xl bg-[#FAF6EE] hover:bg-[#F3ECE1]/70 border border-[#F1EBE1] hover:border-[#D6CBB9] flex items-center justify-between gap-2 transition"
                      >
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-[#787066]">{slot}</p>
                          <p className={`text-sm font-medium truncate ${rec ? 'text-[#1F1D1A]' : 'text-[#9C9387]'}`}>
                            {rec ? rec.title : '+ Pilih menu'}
                          </p>
                        </div>
                        {rec && (
                          <span className="text-xs font-semibold text-[#433E37] shrink-0">
                            {formatRp(rec.estimated_cost)}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pengeluaran per Kategori */}
              <div className="bg-white border border-[#E9E1D4] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-base text-[#1F1D1A]">Alokasi Anggaran</h2>
                    <p className="text-xs text-[#787066]">Berdasarkan kategori belanja</p>
                  </div>
                  <button
                    onClick={() => setTab('shopping')}
                    className="text-xs font-medium hover:underline"
                    style={{ color: activeTheme.primary }}
                  >
                    Detail
                  </button>
                </div>
                <div className="space-y-3">
                  {SHOPPING_CATEGORIES.map((cat) => {
                    const catSum = shoppingItems
                      .filter((i) => i.category === cat)
                      .reduce((s, i) => s + (i.actual_price ?? i.estimated_price ?? 0), 0);
                    if (catSum === 0 && cat === 'Lainnya') return null;
                    const pct = Math.min(100, Math.round((catSum / Math.max(weeklyBudget, 1)) * 100));
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-[#433E37]">{cat}</span>
                          <span className="font-semibold text-[#1F1D1A]">{formatRp(catSum)}</span>
                        </div>
                        <div className="w-full h-1.5 bg-[#F3ECE1] rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%`, backgroundColor: catColors[cat] || activeTheme.primary }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Belanja Cepat & Anggota */}
              <div className="bg-white border border-[#E9E1D4] rounded-2xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-semibold text-base text-[#1F1D1A]">Perlu Dibeli</h2>
                    <p className="text-xs text-[#787066]">Checklist cepat item tersisa</p>
                  </div>
                  <button
                    onClick={() => setTab('shopping')}
                    className="text-xs font-medium hover:underline"
                    style={{ color: activeTheme.primary }}
                  >
                    Semua ({shoppingItems.filter((i) => !i.is_checked).length})
                  </button>
                </div>
                {pendingItems.length === 0 ? (
                  <p className="text-xs text-[#787066] py-4 text-center bg-[#FAF6EE] rounded-xl">
                    Semua item belanja sudah dibeli!
                  </p>
                ) : (
                  <div className="divide-y divide-[#F1EBE1]">
                    {pendingItems.map((item) => (
                      <button
                        key={item.id}
                        onClick={() => handleToggleShopping(item)}
                        className="w-full py-2 flex items-center justify-between gap-2 text-left hover:bg-[#FAF6EE] px-1.5 rounded-lg transition"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-4 h-4 rounded border border-slate-300 shrink-0" />
                          <span className="text-xs font-medium text-[#1F1D1A] truncate">
                            {item.name} ({item.quantity} {item.unit})
                          </span>
                        </div>
                        <span className="text-xs text-[#787066] shrink-0">{formatRp(item.estimated_price)}</span>
                      </button>
                    ))}
                  </div>
                )}
                <div className="pt-2 border-t border-[#F1EBE1] flex flex-wrap gap-1.5">
                  {members.map((m) => (
                    <span key={m.id} className="text-[11px] px-2.5 py-1 rounded-full bg-[#FAF6EE] border border-[#E9E1D4] text-[#433E37]">
                      {m.name} ({m.role})
                    </span>
                  ))}
                </div>
              </div>
            </section>
            </div>
          );
        })()}

        {tab === 'planner' && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-[#1F1D1A]">Jadwal Meal Prep Mingguan</h2>
                <p className="text-xs text-[#787066]">
                  Klik slot untuk memilih menu · Total estimasi minggu ini:{' '}
                  <strong className="text-[#1F1D1A]">
                    {formatRp(mealPlans.reduce((s, p) => s + ((p.recipe || recipes.find((r) => r.id === p.recipe_id))?.estimated_cost || 0), 0))}
                  </strong>
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={handleAutoGenerateMealPrep}
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-[#FAF6EE] text-[#433E37] border border-[#E9E1D4] text-sm font-medium rounded-xl transition"
                >
                  <Sparkles className="w-4 h-4 text-[color:var(--brand-primary)]" />
                  Auto Isi Minggu Ini
                </button>
                <button
                  onClick={handleSyncToShopping}
                  className="inline-flex items-center gap-2 px-4 py-2 hover:opacity-90 text-white text-sm font-medium rounded-xl transition" style={{ backgroundColor: activeTheme.primary }}
                >
                  <RefreshCw className="w-4 h-4" />
                  Sinkronkan ke List Belanja
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {DAYS.map((day, dayIndex) => {
                const todayIndex = (new Date().getDay() + 6) % 7;
                const isToday = dayIndex === todayIndex;
                const dayPlans = mealPlans.filter((m) => m.day_index === dayIndex);
                const dayCost = dayPlans.reduce((sum, p) => {
                  const rec = p.recipe || recipes.find((r) => r.id === p.recipe_id);
                  return sum + (rec?.estimated_cost || 0);
                }, 0);
                return (
                <div
                  key={day}
                  className={`bg-white rounded-2xl p-4 space-y-3 border ${
                    isToday ? 'border-[color:var(--brand-secondary)] ring-2 ring-[#3D6B52]/15' : 'border-[#E9E1D4]'
                  }`}
                >
                  <div className="flex items-center justify-between border-b border-[#F1EBE1] pb-2 gap-2">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-semibold text-sm text-[#1F1D1A]">{day}</h3>
                      {isToday && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded-md bg-[color:var(--brand-tint)] text-[color:var(--brand-secondary)]">
                          Hari Ini
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] font-medium text-[#787066]">
                      {dayCost > 0 ? `${formatRp(dayCost)} · ` : ''}{dayPlans.length}/3
                    </span>
                  </div>

                  <div className="space-y-2">
                    {SLOTS.map((slot) => {
                      const plan = mealPlans.find((m) => m.day_index === dayIndex && m.meal_slot === slot);
                      const rec = plan?.recipe || recipes.find((r) => r.id === plan?.recipe_id);
                      return (
                        <div
                          key={slot}
                          className="p-2.5 rounded-xl border border-[#F1EBE1] bg-[#FAF6EE] hover:border-[#F0C8B8] transition"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-medium text-[#787066]">{slot}</span>
                            {plan && (
                              <button
                                onClick={() => handleRemoveMeal(plan.id)}
                                className="text-[#9C9387] hover:text-rose-600"
                                title="Hapus dari jadwal"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          {rec ? (
                            <button
                              onClick={() => setPickerSlot({ dayIndex, mealSlot: slot })}
                              className="text-left w-full"
                            >
                              <p className="text-sm font-medium text-[#1F1D1A] line-clamp-1">{rec.title}</p>
                              <p className="text-[11px] text-[#787066] mt-0.5">
                                {rec.prep_minutes} mnt · {formatRp(rec.estimated_cost)}
                              </p>
                            </button>
                          ) : (
                            <button
                              onClick={() => setPickerSlot({ dayIndex, mealSlot: slot })}
                              className="w-full py-1.5 text-xs text-[color:var(--brand-primary)] hover:bg-[color:var(--brand-tint)] rounded-lg border border-dashed border-[#F0C8B8] flex items-center justify-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" /> Pilih Menu
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
                );
              })}
            </div>
          </section>
        )}

        {tab === 'recipes' && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {['Semua', ...RECIPE_CATEGORIES].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setRecipeFilter(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition ${
                      recipeFilter === cat
                        ? 'bg-[#2C2621] text-white border-[#2C2621]'
                        : 'bg-white text-[#5C554C] border-[#E9E1D4] hover:border-[#D6CBB9]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
                <input
                  type="text"
                  value={recipeSearch}
                  onChange={(e) => setRecipeSearch(e.target.value)}
                  placeholder="Cari menu..."
                  className="w-full sm:w-48 px-3 py-2 text-sm bg-white border border-[#E9E1D4] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C25E3B]/20"
                />
                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <button
                    onClick={() => setShowBulkRecipe(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-[#FAF6EE] text-[#433E37] border border-[#E9E1D4] text-xs sm:text-sm font-medium rounded-xl transition shrink-0"
                  >
                    <Plus className="w-4 h-4" /> Tambah Massal
                  </button>
                  <button
                  onClick={() => { setEditingRecipe(null); setNewTitle(''); setNewCategory('Lauk Utama'); setNewCost(30000); setNewPrepMin(25); setNewServings(4); setNewCalories(320); setNewPrepNotes(''); setNewInstructions(''); setNewIngredients([{ name: '', qty: 1, unit: 'pcs', category: 'Protein', est_price: 0 }]); setShowNewRecipe(true); }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 hover:opacity-90 text-white text-xs sm:text-sm font-medium rounded-xl transition shrink-0" style={{ backgroundColor: activeTheme.primary }}
                >
                    <Plus className="w-4 h-4" /> Menu Baru
                  </button>
                </div>
              </div>
            </div>

            {filteredRecipes.length === 0 ? (
              <div className="bg-white border border-[#E9E1D4] rounded-2xl p-8 text-center space-y-2">
                <p className="text-sm font-medium text-[#1F1D1A]">Menu tidak ditemukan</p>
                <p className="text-xs text-[#787066]">Coba ubah kata kunci pencarian atau pilih kategori lain.</p>
                {(recipeSearch || recipeFilter !== 'Semua') && (
                  <button
                    type="button"
                    onClick={() => { setRecipeSearch(''); setRecipeFilter('Semua'); }}
                    className="mt-2 inline-flex px-3 py-1.5 text-xs font-medium rounded-xl border border-[#E9E1D4] hover:bg-[#FAF6EE] text-[#433E37]"
                  >
                    Reset Filter
                  </button>
                )}
              </div>
            ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRecipes.map((rec) => (
                <div
                  key={rec.id}
                  onClick={() => setActiveRecipe(rec)}
                  className="bg-white border border-[#E9E1D4] hover:border-[#E3A994] rounded-2xl p-5 cursor-pointer transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[color:var(--brand-tint)] text-[color:var(--brand-primary)]">
                        {rec.category}
                      </span>
                      <span
                        className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                          (rec.ingredients || []).length > 0
                            ? 'bg-[#F3ECE1] text-[#5C554C]'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {(rec.ingredients || []).length > 0
                          ? `${rec.ingredients.length} bahan`
                          : 'Perlu isi bahan'}
                      </span>
                    </div>
                    <h3 className="font-semibold text-base text-[#1F1D1A]">{rec.title}</h3>
                    <p className="text-xs text-[#787066] mt-1 line-clamp-2">{rec.prep_notes || rec.instructions}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#F1EBE1] flex items-center justify-between text-xs text-[#5C554C]">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#9C9387]" /> {rec.prep_minutes} mnt · {rec.servings} porsi
                    </span>
                    <span className="font-semibold text-[#1F1D1A]">{formatRp(rec.estimated_cost)}</span>
                  </div>
                </div>
              ))}
            </div>
            )}
          </section>
        )}

        {tab === 'shopping' && (
          <section className="space-y-4">
            {/* Compact Budget Strip */}
            <div className="bg-white border border-[#E9E1D4] rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm">
                  <div>
                    <span className="text-[#787066] block text-[11px]">Anggaran</span>
                    <span className="font-semibold text-[#1F1D1A]">{formatRp(weeklyBudget)}</span>
                  </div>
                  <div>
                    <span className="text-[#787066] block text-[11px]">Estimasi</span>
                    <span className="font-semibold text-[#1F1D1A]">{formatRp(totalEstimatedShopping)}</span>
                  </div>
                  <div>
                    <span className="text-[#787066] block text-[11px]">Sudah Dibeli</span>
                    <span className="font-semibold text-emerald-600">{formatRp(totalActualSpent)}</span>
                  </div>
                  <div>
                    <span className="text-[#787066] block text-[11px]">Sisa</span>
                    <span className={`font-semibold ${remainingBudget < 0 ? 'text-rose-600' : 'text-[#1F1D1A]'}`}>
                      {formatRp(remainingBudget)}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowEditBudget((v) => !v)}
                  className="text-xs font-medium px-3 py-1.5 rounded-xl border border-[#E9E1D4] hover:bg-[#FAF6EE] text-[#433E37] transition"
                >
                  {showEditBudget ? 'Tutup' : 'Atur Anggaran'}
                </button>
              </div>

              {showEditBudget && (
                <form onSubmit={handleUpdateBudget} className="flex gap-2 pt-2 border-t border-[#F1EBE1]">
                  <input
                    type="number"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(Number(e.target.value))}
                    placeholder="Batas Anggaran (Rp)"
                    className="flex-1 px-3 py-1.5 text-sm border border-[#E9E1D4] rounded-xl"
                  />
                  <button
                    type="submit"
                    className="px-4 py-1.5 bg-[#2C2621] text-white text-xs font-medium rounded-xl"
                  >
                    Simpan
                  </button>
                </form>
              )}
            </div>

            {/* Daftar Belanja Keluarga (langsung tampil tanpa scroll jauh) */}
            <div className="bg-white border border-[#E9E1D4] rounded-2xl p-4 sm:p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-semibold text-base text-[#1F1D1A]">Daftar Belanja Keluarga</h2>
                  <span className="text-xs text-[#787066]">{checkedCount} dari {shoppingItems.length} selesai</span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['all', 'pending', 'done'] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setShopFilter(f)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                        shopFilter === f ? 'bg-[#2C2621] text-white' : 'bg-[#F3ECE1] text-[#5C554C] hover:text-[#1F1D1A]'
                      }`}
                    >
                      {f === 'all' ? 'Semua' : f === 'pending' ? 'Belum' : 'Selesai'}
                    </button>
                  ))}
                  {checkedCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearCheckedShopping}
                      className="text-xs font-medium text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-200 transition"
                    >
                      Bersihkan ({checkedCount})
                    </button>
                  )}
                  {shoppingItems.length > 0 && (
                    confirmClearAllShop ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handleClearAllShopping}
                          className="text-xs font-medium bg-rose-600 hover:bg-rose-700 text-white px-2.5 py-1.5 rounded-xl transition"
                        >
                          Yakin Hapus?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearAllShop(false)}
                          className="text-xs text-[#5C554C] px-2 py-1.5 rounded-xl border border-[#E9E1D4] hover:bg-[#FAF6EE]"
                        >
                          Batal
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearAllShop(true)}
                        className="text-xs font-medium text-rose-600 hover:bg-rose-50 px-2.5 py-1.5 rounded-xl border border-rose-200 transition"
                      >
                        Hapus Semua
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => setShowAddShop((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 hover:opacity-90 text-white text-xs sm:text-sm font-medium rounded-xl transition"
                    style={{ backgroundColor: activeTheme.primary }}
                  >
                    <Plus className="w-4 h-4" /> {showAddShop ? 'Tutup' : 'Tambah Item'}
                  </button>
                </div>
              </div>

              {showAddShop && (
                <form onSubmit={handleAddShoppingItem} className="p-3.5 rounded-xl bg-[#FAF6EE] border border-[#E9E1D4] space-y-2.5">
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    <input
                      type="text"
                      required
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="Nama bahan (mis: Telur Ayam)"
                      className="sm:col-span-2 px-3 py-2 text-sm bg-white border border-[#E9E1D4] rounded-xl"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        value={shopQty}
                        onChange={(e) => setShopQty(Number(e.target.value))}
                        placeholder="Qty"
                        className="px-2.5 py-2 text-sm bg-white border border-[#E9E1D4] rounded-xl"
                      />
                      <input
                        type="text"
                        value={shopUnit}
                        onChange={(e) => setShopUnit(e.target.value)}
                        placeholder="Satuan"
                        className="px-2.5 py-2 text-sm bg-white border border-[#E9E1D4] rounded-xl"
                      />
                    </div>
                    <select
                      value={shopCat}
                      onChange={(e) => setShopCat(e.target.value as ShoppingCategory)}
                      className="px-2.5 py-2 text-sm bg-white border border-[#E9E1D4] rounded-xl"
                    >
                      {SHOPPING_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={shopEst}
                      onChange={(e) => setShopEst(Number(e.target.value))}
                      placeholder="Harga Rp"
                      className="px-2.5 py-2 text-sm bg-white border border-[#E9E1D4] rounded-xl"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowAddShop(false)}
                      className="px-3 py-1.5 text-xs text-[#5C554C] hover:bg-white rounded-lg"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 text-white text-xs font-medium rounded-xl transition"
                      style={{ backgroundColor: activeTheme.primary }}
                    >
                      Simpan Item
                    </button>
                  </div>
                </form>
              )}

              {shoppingItems.length === 0 ? (
                <p className="text-sm text-[#787066] py-8 text-center">
                  Belum ada item belanja. Klik <strong>+ Tambah Item</strong> atau sinkronkan dari Jadwal Meal Prep.
                </p>
              ) : (
                <div className="space-y-4">
                  {SHOPPING_CATEGORIES.map((cat) => {
                    const catItems = shoppingItems.filter((i) => {
                      if (i.category !== cat) return false;
                      if (shopFilter === 'pending') return !i.is_checked;
                      if (shopFilter === 'done') return i.is_checked;
                      return true;
                    });
                    if (catItems.length === 0) return null;
                    const catSum = catItems.reduce(
                      (s, i) => s + (i.actual_price ?? i.estimated_price ?? 0),
                      0
                    );
                    return (
                      <div key={cat} className="space-y-1">
                        <div className="flex items-center justify-between px-2.5 py-1 bg-[#FAF6EE] rounded-lg text-xs">
                          <span className="font-semibold text-[#433E37]">{cat}</span>
                          <span className="text-[#787066] font-medium">{formatRp(catSum)}</span>
                        </div>
                        <div className="divide-y divide-[#F1EBE1]">
                          {catItems.map((item) => (
                            <div key={item.id} className="py-2.5 flex items-center justify-between gap-3">
                              <button
                                onClick={() => handleToggleShopping(item)}
                                className="flex items-center gap-3 text-left flex-1 min-w-0"
                              >
                                <div
                                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 transition ${
                                    item.is_checked
                                      ? 'bg-emerald-500 text-white'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  {item.is_checked ? <Check className="w-4 h-4" /> : item.name.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <p className={`text-sm font-medium truncate ${item.is_checked ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                                    {item.name}
                                  </p>
                                  <p className="text-xs text-slate-400">
                                    {item.quantity} {item.unit} · {item.category}
                                  </p>
                                </div>
                              </button>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <div className="flex items-center gap-1 bg-[#FAF6EE] hover:border-[#E3A994] focus-within:border-[#C25E3B] border border-[#E9E1D4] rounded-lg px-2 py-1 transition">
                                  <Pencil className="w-3 h-3 text-[#9C9387]" />
                                  <span className="text-[11px] text-[#9C9387]">Rp</span>
                                  <input
                                    type="number"
                                    min={0}
                                    step={500}
                                    defaultValue={item.actual_price ?? item.estimated_price}
                                    key={`${item.id}-${item.actual_price ?? item.estimated_price}`}
                                    onBlur={(e) => handleUpdateShoppingPrice(item, Number(e.target.value))}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.currentTarget.blur();
                                      }
                                    }}
                                    title="Ubah harga bahan (otomatis sinkron ke Buku Menu)"
                                    className="w-20 text-right text-xs sm:text-sm font-medium text-[#2E2A25] bg-transparent focus:outline-none"
                                  />
                                </div>
                                <button
                                  onClick={() => handleDeleteShopping(item.id)}
                                  className="text-[#9C9387] hover:text-rose-600 p-1"
                                  title="Hapus item"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}
        </div>
      </main>

      {pickerSlot && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base">
                Pilih Menu — {DAYS[pickerSlot.dayIndex]} ({pickerSlot.mealSlot})
              </h3>
              <button
                onClick={() => {
                  setPickerSlot(null);
                  setPickerSearch('');
                  setPickerCategory('Semua');
                }}
                className="text-[#9C9387] hover:text-[#433E37]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <input
              type="text"
              value={pickerSearch}
              onChange={(e) => setPickerSearch(e.target.value)}
              placeholder="Cari nama menu..."
              className="w-full px-3 py-2 text-sm border border-[#E9E1D4] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C25E3B]/20"
            />

            <div className="flex flex-wrap gap-1.5">
              {['Semua', ...RECIPE_CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setPickerCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition ${
                    pickerCategory === cat
                      ? 'bg-[#2C2621] text-white border-[#2C2621]'
                      : 'bg-white text-[#5C554C] border-[#E9E1D4] hover:border-[#D6CBB9]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="overflow-y-auto space-y-2 pr-1">
              {recipes
                .filter((r) => {
                  const matchCat = pickerCategory === 'Semua' || r.category === pickerCategory;
                  const matchSearch = r.title.toLowerCase().includes(pickerSearch.toLowerCase());
                  return matchCat && matchSearch;
                })
                .map((rec) => (
                  <button
                    key={rec.id}
                    onClick={() => {
                      handleAssignMeal(rec);
                      setPickerSearch('');
                      setPickerCategory('Semua');
                    }}
                    className="w-full text-left p-3 rounded-xl border border-[#E9E1D4] hover:border-[#C25E3B] hover:bg-[#FFF5F0] transition flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#1F1D1A] truncate">{rec.title}</p>
                      <p className="text-xs text-[#787066]">{rec.category} · {rec.prep_minutes} mnt</p>
                    </div>
                    <span className="text-xs font-semibold shrink-0" style={{ color: activeTheme.primary }}>
                      {formatRp(rec.estimated_cost)}
                    </span>
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {activeRecipe && (
        <div className="fixed inset-0 z-50 bg-[#2C2621]/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-medium text-[color:var(--brand-primary)] bg-[color:var(--brand-tint)] px-2.5 py-0.5 rounded-full">
                  {activeRecipe.category}
                </span>
                <h3 className="text-lg font-semibold text-[#1F1D1A] mt-1.5">{activeRecipe.title}</h3>
              </div>
              <button onClick={() => { setActiveRecipe(null); setConfirmDeleteId(null); }} className="text-[#9C9387] hover:text-[#433E37]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-[#FAF6EE] p-3 rounded-xl text-xs">
              <div><p className="text-[#9C9387]">Waktu</p><p className="font-semibold">{activeRecipe.prep_minutes} mnt</p></div>
              <div><p className="text-[#9C9387]">Porsi</p><p className="font-semibold">{activeRecipe.servings} org</p></div>
              <div><p className="text-[#9C9387]">Estimasi</p><p className="font-semibold">{formatRp(activeRecipe.estimated_cost)}</p></div>
            </div>

            {activeRecipe.prep_notes && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Catatan Meal Prep:</strong> {activeRecipe.prep_notes}
              </div>
            )}

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#787066] mb-2">Bahan-bahan</h4>
              <ul className="space-y-1.5 text-sm">
                {(activeRecipe.ingredients || []).map((ing, idx) => (
                  <li key={idx} className="flex justify-between border-b border-[#F1EBE1] pb-1">
                    <span>{ing.name} ({ing.qty} {ing.unit})</span>
                    <span className="text-[#787066]">{formatRp(ing.est_price)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {activeRecipe.instructions && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#787066] mb-1">Cara Masak</h4>
                <p className="text-sm text-[#433E37] whitespace-pre-line">{activeRecipe.instructions}</p>
              </div>
            )}

            <div className="pt-3 border-t border-[#F1EBE1] flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => openEditRecipe(activeRecipe)}
                className="flex-1 py-2 px-3 rounded-xl border border-[#E9E1D4] hover:border-[#E3A994] hover:bg-[#FFF5F0] text-[#433E37] text-xs font-medium transition"
              >
                Edit Menu
              </button>
              {confirmDeleteId === activeRecipe.id ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleDeleteRecipe(activeRecipe.id)}
                    className="py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium transition"
                  >
                    Ya, Hapus
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="py-2 px-2.5 rounded-xl border border-[#E9E1D4] text-[#5C554C] text-xs"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(activeRecipe.id)}
                  className="py-2 px-3 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-medium transition flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Hapus
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {(showNewRecipe || editingRecipe) && (
        <div className="fixed inset-0 z-50 bg-[#2C2621]/40 flex items-center justify-center p-4">
          <form
            onSubmit={editingRecipe ? handleUpdateRecipe : handleCreateRecipe}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base">
                {editingRecipe ? 'Edit Menu' : 'Tambah Menu Baru'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowNewRecipe(false);
                  setEditingRecipe(null);
                }}
                className="text-[#9C9387] hover:text-[#433E37]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C554C] mb-1">Nama Menu</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Soto Ayam Lamongan"
                className="w-full px-3 py-2 text-sm border border-[#E9E1D4] rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C554C] mb-1">Kategori</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as RecipeCategory)}
                  className="w-full px-3 py-2 text-sm border border-[#E9E1D4] rounded-xl bg-white"
                >
                  {RECIPE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#5C554C]">Estimasi Biaya (Rp)</label>
                  <button
                    type="button"
                    onClick={() =>
                      setNewCost(newIngredients.reduce((s, i) => s + (Number(i.est_price) || 0), 0))
                    }
                    className="text-[11px] text-[color:var(--brand-primary)] hover:underline font-medium"
                  >
                    Hitung dari bahan
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  step={1000}
                  value={newCost}
                  onChange={(e) => setNewCost(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#E9E1D4] rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5C554C] mb-1">Waktu (Menit)</label>
                <input
                  type="number"
                  min={1}
                  value={newPrepMin}
                  onChange={(e) => setNewPrepMin(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#E9E1D4] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C554C] mb-1">Porsi (Orang)</label>
                <input
                  type="number"
                  min={1}
                  value={newServings}
                  onChange={(e) => setNewServings(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#E9E1D4] rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5C554C] mb-1">Kalori (kkal)</label>
                <input
                  type="number"
                  min={0}
                  value={newCalories}
                  onChange={(e) => setNewCalories(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-[#E9E1D4] rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-[#5C554C]">Daftar Bahan</label>
                <button
                  type="button"
                  onClick={() =>
                    setNewIngredients((prev) => [
                      ...prev,
                      { name: '', qty: 1, unit: 'pcs', category: 'Sayur & Buah', est_price: 0 },
                    ])
                  }
                  className="text-xs font-medium text-[color:var(--brand-primary)] hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Bahan
                </button>
              </div>
              <div className="space-y-2">
                {newIngredients.map((ing, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-[#FAF6EE] border border-[#E9E1D4] space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Nama bahan (mis: Dada Ayam)"
                        value={ing.name}
                        onChange={(e) =>
                          setNewIngredients((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                          )
                        }
                        className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-[#E9E1D4] rounded-lg"
                      />
                      {newIngredients.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setNewIngredients((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-[#9C9387] hover:text-rose-600 px-1"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      <input
                        type="number"
                        min={0}
                        placeholder="Qty"
                        value={ing.qty}
                        onChange={(e) =>
                          setNewIngredients((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, qty: Number(e.target.value) } : item))
                          )
                        }
                        className="px-2 py-1.5 text-xs bg-white border border-[#E9E1D4] rounded-lg"
                      />
                      <input
                        type="text"
                        placeholder="Satuan"
                        value={ing.unit}
                        onChange={(e) =>
                          setNewIngredients((prev) =>
                            prev.map((item, i) => (i === idx ? { ...item, unit: e.target.value } : item))
                          )
                        }
                        className="px-2 py-1.5 text-xs bg-white border border-[#E9E1D4] rounded-lg"
                      />
                      <select
                        value={ing.category}
                        onChange={(e) =>
                          setNewIngredients((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, category: e.target.value as ShoppingCategory } : item
                            )
                          )
                        }
                        className="px-1.5 py-1.5 text-xs bg-white border border-[#E9E1D4] rounded-lg"
                      >
                        {SHOPPING_CATEGORIES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={0}
                        step={500}
                        placeholder="Harga Rp"
                        value={ing.est_price}
                        onChange={(e) =>
                          setNewIngredients((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, est_price: Number(e.target.value) } : item
                            )
                          )
                        }
                        className="px-2 py-1.5 text-xs bg-white border border-[#E9E1D4] rounded-lg"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C554C] mb-1">Catatan Meal Prep</label>
              <input
                type="text"
                value={newPrepNotes}
                onChange={(e) => setNewPrepNotes(e.target.value)}
                placeholder="Mis: Tahan 3 hari di kulkas chiller"
                className="w-full px-3 py-2 text-sm border border-[#E9E1D4] rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5C554C] mb-1">Cara Memasak Singkat</label>
              <textarea
                rows={2}
                value={newInstructions}
                onChange={(e) => setNewInstructions(e.target.value)}
                placeholder="Langkah memasak singkat..."
                className="w-full px-3 py-2 text-sm border border-[#E9E1D4] rounded-xl"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 hover:opacity-90 text-white text-sm font-medium rounded-xl transition" style={{ backgroundColor: activeTheme.primary }}
            >
              {editingRecipe ? 'Simpan Perubahan' : 'Simpan ke Buku Menu'}
            </button>
          </form>
        </div>
      )}

      {showBulkRecipe && (
        <div className="fixed inset-0 z-50 bg-[#2C2621]/40 flex items-center justify-center p-4">
          <form onSubmit={handleBulkCreateRecipes} className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-base">Tambah Menu Massal</h3>
                <p className="text-xs text-[#787066]">Masukkan 1 menu per baris untuk disimpan sekaligus.</p>
              </div>
              <button type="button" onClick={() => setShowBulkRecipe(false)} className="text-[#9C9387] hover:text-[#433E37]">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs bg-[#FAF6EE] border border-[#E9E1D4] rounded-xl p-3 space-y-1 text-[#5C554C]">
              <p className="font-medium text-[#2E2A25]">Format: Nama Menu | Kategori | Menit | Porsi | Rp | Bahan1:Qty:Satuan:Harga, Bahan2:...</p>
              <p>Kategori: <span className="font-medium">Sarapan</span>, <span className="font-medium">Lauk Utama</span>, <span className="font-medium">Sayur &amp; Kuah</span>, <span className="font-medium">Camilan &amp; Bekal</span></p>
            </div>

            <textarea
              rows={6}
              required
              value={bulkRecipeText}
              onChange={(e) => setBulkRecipeText(e.target.value)}
              placeholder="Soto Ayam | Sayur & Kuah | 30 | 4 | 40000"
              className="w-full px-3 py-2.5 text-xs font-mono border border-[#E9E1D4] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#C25E3B]/20"
            />

            <div className="flex items-center justify-between text-xs text-[#5C554C]">
              <span>Terdeteksi: <strong>{parsedBulkRecipes.length} menu</strong> ({parsedBulkRecipes.reduce((s, r) => s + r.ingredients.length, 0)} bahan) siap disimpan</span>
              <button
                type="button"
                onClick={() => setBulkRecipeText('')}
                className="text-rose-600 hover:underline"
              >
                Kosongkan
              </button>
            </div>

            <button
              type="submit"
              disabled={parsedBulkRecipes.length === 0}
              className="w-full py-2.5 bg-[#C25E3B] hover:bg-[#A94E2E] disabled:opacity-50 text-white text-sm font-medium rounded-xl transition"
            >
              Simpan {parsedBulkRecipes.length} Menu Sekaligus
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
