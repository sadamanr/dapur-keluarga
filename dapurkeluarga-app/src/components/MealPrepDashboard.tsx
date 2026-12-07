'use client';

import { useMemo, useState } from 'react';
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
  BookOpen,
  Calendar,
  Check,
  ChefHat,
  Clock,
  LogOut,
  Plus,
  RefreshCw,
  ShoppingCart,
  Trash2,
  Users,
  Wallet,
  X,
} from 'lucide-react';

const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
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

  const [tab, setTab] = useState<'planner' | 'recipes' | 'shopping' | 'family'>('planner');
  const [family, setFamily] = useState<Family>(initialFamily);
  const [members, setMembers] = useState<FamilyMember[]>(initialMembers);
  const [recipes, setRecipes] = useState<Recipe[]>(initialRecipes);
  const [mealPlans, setMealPlans] = useState<MealPlan[]>(initialMealPlans);
  const [shoppingItems, setShoppingItems] = useState<ShoppingItem[]>(initialShoppingItems);

  const [pickerSlot, setPickerSlot] = useState<{ dayIndex: number; mealSlot: MealSlot } | null>(null);
  const [activeRecipe, setActiveRecipe] = useState<Recipe | null>(null);
  const [showNewRecipe, setShowNewRecipe] = useState(false);
  const [showBulkRecipe, setShowBulkRecipe] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState<Recipe | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [bulkRecipeText, setBulkRecipeText] = useState(
    [
      'Soto Ayam Lamongan | Sayur & Kuah | 35 | 4 | 45000',
      'Tumis Kangkung Terasi | Sayur & Kuah | 15 | 4 | 15000',
      'Telur Balado | Lauk Utama | 20 | 4 | 25000',
    ].join('\n')
  );
  const [recipeFilter, setRecipeFilter] = useState<string>('Semua');
  const [recipeSearch, setRecipeSearch] = useState('');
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
        return {
          title: parts[0] || 'Menu Baru',
          category: matchedCat as RecipeCategory,
          prep_minutes: Math.max(1, Number(parts[2]) || 20),
          servings: Math.max(1, Number(parts[3]) || 4),
          estimated_cost: Math.max(0, Number(parts[4]) || 25000),
          calories: 300,
          prep_notes: '',
          instructions: '',
          ingredients: [] as IngredientItem[],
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

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-slate-900">
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 bg-slate-900 text-white text-sm px-4 py-2.5 rounded-xl shadow-lg">
          {toast}
        </div>
      )}

      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <span className="font-semibold text-slate-900 text-sm sm:text-base block leading-tight">
                {family?.name || 'DapurKeluarga'}
              </span>
              <span className="text-[11px] text-slate-500">
                Halo, {initialProfile?.full_name} ({initialProfile?.role})
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
            {[
              { id: 'planner', label: 'Meal Prep', icon: Calendar },
              { id: 'recipes', label: 'Buku Menu', icon: BookOpen },
              { id: 'shopping', label: 'List Belanja', icon: ShoppingCart },
              { id: 'family', label: 'Keluarga', icon: Users },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id as typeof tab)}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium transition ${
                    tab === item.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-rose-600 px-3 py-2 rounded-lg border border-slate-200 hover:border-rose-200 transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </div>

        <div className="flex md:hidden border-t border-slate-100 px-2 py-1.5 justify-around bg-white">
          {[
            { id: 'planner', label: 'Meal Prep', icon: Calendar },
            { id: 'recipes', label: 'Menu', icon: BookOpen },
            { id: 'shopping', label: 'Belanja', icon: ShoppingCart },
            { id: 'family', label: 'Keluarga', icon: Users },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id as typeof tab)}
                className={`flex flex-col items-center gap-0.5 px-3 py-1 rounded-lg text-[11px] font-medium ${
                  tab === item.id ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500">Menu Terjadwal</p>
            <p className="text-xl font-semibold text-slate-900 mt-1">{totalScheduled} / 21 Slot</p>
            <p className="text-[11px] text-emerald-600 mt-1">{recipes.length} resep di buku menu</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500">Anggaran Mingguan</p>
            <p className="text-xl font-semibold text-slate-900 mt-1">{formatRp(weeklyBudget)}</p>
            <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full ${
                  budgetUsedPct > 100 ? 'bg-rose-500' : budgetUsedPct > 80 ? 'bg-amber-500' : 'bg-emerald-500'
                }`}
                style={{ width: `${budgetUsedPct}%` }}
              />
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500">Estimasi & Sisa</p>
            <p className="text-xl font-semibold text-slate-900 mt-1">{formatRp(totalEstimatedShopping)}</p>
            <p className={`text-[11px] mt-1 ${remainingBudget < 0 ? 'text-rose-600' : 'text-slate-500'}`}>
              {remainingBudget >= 0 ? `Sisa ${formatRp(remainingBudget)}` : `Melebihi ${formatRp(Math.abs(remainingBudget))}`}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500">Progres Belanja</p>
            <p className="text-xl font-semibold text-slate-900 mt-1">
              {checkedCount} / {shoppingItems.length} Item
            </p>
            <p className="text-[11px] text-slate-500 mt-1">Terpakai: {formatRp(totalActualSpent)}</p>
          </div>
        </section>

        {tab === 'planner' && (
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Jadwal Meal Prep Mingguan</h2>
                <p className="text-xs text-slate-500">Klik slot kosong untuk memilih menu dari Buku Menu keluarga.</p>
              </div>
              <button
                onClick={handleSyncToShopping}
                className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition self-start"
              >
                <RefreshCw className="w-4 h-4" />
                Sinkronkan ke List Belanja
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {DAYS.map((day, dayIndex) => (
                <div key={day} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                    <h3 className="font-semibold text-sm text-slate-900">{day}</h3>
                    <span className="text-[11px] text-slate-400">
                      {mealPlans.filter((m) => m.day_index === dayIndex).length}/3 menu
                    </span>
                  </div>

                  <div className="space-y-2">
                    {SLOTS.map((slot) => {
                      const plan = mealPlans.find((m) => m.day_index === dayIndex && m.meal_slot === slot);
                      const rec = plan?.recipe || recipes.find((r) => r.id === plan?.recipe_id);
                      return (
                        <div
                          key={slot}
                          className="p-2.5 rounded-xl border border-slate-100 bg-slate-50/70 hover:border-emerald-200 transition"
                        >
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-[11px] font-medium text-slate-500">{slot}</span>
                            {plan && (
                              <button
                                onClick={() => handleRemoveMeal(plan.id)}
                                className="text-slate-400 hover:text-rose-600"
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
                              <p className="text-sm font-medium text-slate-900 line-clamp-1">{rec.title}</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                {rec.prep_minutes} mnt · {formatRp(rec.estimated_cost)}
                              </p>
                            </button>
                          ) : (
                            <button
                              onClick={() => setPickerSlot({ dayIndex, mealSlot: slot })}
                              className="w-full py-1.5 text-xs text-emerald-700 hover:bg-emerald-50 rounded-lg border border-dashed border-emerald-200 flex items-center justify-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" /> Pilih Menu
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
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
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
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
                  className="w-full sm:w-48 px-3 py-2 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
                <div className="grid grid-cols-2 sm:flex items-center gap-2">
                  <button
                    onClick={() => setShowBulkRecipe(true)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs sm:text-sm font-medium rounded-xl transition shrink-0"
                  >
                    <Plus className="w-4 h-4" /> Tambah Massal
                  </button>
                  <button
                  onClick={() => { setEditingRecipe(null); setNewTitle(''); setNewCategory('Lauk Utama'); setNewCost(30000); setNewPrepMin(25); setNewServings(4); setNewCalories(320); setNewPrepNotes(''); setNewInstructions(''); setNewIngredients([{ name: '', qty: 1, unit: 'pcs', category: 'Protein', est_price: 0 }]); setShowNewRecipe(true); }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-medium rounded-xl transition shrink-0"
                >
                    <Plus className="w-4 h-4" /> Menu Baru
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredRecipes.map((rec) => (
                <div
                  key={rec.id}
                  onClick={() => setActiveRecipe(rec)}
                  className="bg-white border border-slate-200 hover:border-emerald-300 rounded-2xl p-5 cursor-pointer transition flex flex-col justify-between"
                >
                  <div>
                    <span className="inline-block text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 mb-2">
                      {rec.category}
                    </span>
                    <h3 className="font-semibold text-base text-slate-900">{rec.title}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{rec.prep_notes || rec.instructions}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" /> {rec.prep_minutes} mnt · {rec.servings} porsi
                    </span>
                    <span className="font-semibold text-slate-900">{formatRp(rec.estimated_cost)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {tab === 'shopping' && (
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-emerald-600" />
                  <h2 className="font-semibold text-base text-slate-900">Anggaran Mingguan</h2>
                </div>

                <form onSubmit={handleUpdateBudget} className="space-y-2">
                  <label className="block text-xs text-slate-500">Batas Anggaran (Rp)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      value={budgetInput}
                      onChange={(e) => setBudgetInput(Number(e.target.value))}
                      className="flex-1 px-3 py-2 text-sm border border-slate-200 rounded-xl"
                    />
                    <button
                      type="submit"
                      className="px-3.5 py-2 bg-slate-900 text-white text-xs font-medium rounded-xl"
                    >
                      Simpan
                    </button>
                  </div>
                </form>

                <div className="pt-3 border-t border-slate-100 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Total Estimasi</span>
                    <span className="font-semibold">{formatRp(totalEstimatedShopping)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sudah Dibeli</span>
                    <span className="font-semibold text-emerald-600">{formatRp(totalActualSpent)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Sisa Anggaran</span>
                    <span className={`font-semibold ${remainingBudget < 0 ? 'text-rose-600' : 'text-slate-900'}`}>
                      {formatRp(remainingBudget)}
                    </span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleAddShoppingItem} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <h3 className="font-semibold text-sm text-slate-900">Tambah Item Belanja</h3>
                <input
                  type="text"
                  required
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="Nama bahan (mis: Telur Ayam)"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    value={shopQty}
                    onChange={(e) => setShopQty(Number(e.target.value))}
                    placeholder="Jumlah"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                  <input
                    type="text"
                    value={shopUnit}
                    onChange={(e) => setShopUnit(e.target.value)}
                    placeholder="Satuan (kg/ikat)"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={shopCat}
                    onChange={(e) => setShopCat(e.target.value as ShoppingCategory)}
                    className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    {SHOPPING_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    value={shopEst}
                    onChange={(e) => setShopEst(Number(e.target.value))}
                    placeholder="Estimasi Rp"
                    className="px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition"
                >
                  + Tambah ke Daftar
                </button>
              </form>
            </div>

            <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold text-base text-slate-900">Daftar Belanja Keluarga</h2>
                <span className="text-xs text-slate-500">{checkedCount} dari {shoppingItems.length} selesai</span>
              </div>

              {shoppingItems.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">
                  Belum ada item belanja. Tambahkan manual atau sinkronkan dari Jadwal Meal Prep.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {shoppingItems.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                      <button
                        onClick={() => handleToggleShopping(item)}
                        className="flex items-center gap-3 text-left flex-1"
                      >
                        <div
                          className={`w-5 h-5 rounded-md border flex items-center justify-center transition ${
                            item.is_checked
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {item.is_checked && <Check className="w-3.5 h-3.5" />}
                        </div>
                        <div>
                          <p className={`text-sm font-medium ${item.is_checked ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                            {item.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {item.quantity} {item.unit} · {item.category}
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1">
                          <span className="text-[11px] text-slate-400">Rp</span>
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
                            className="w-20 text-right text-xs sm:text-sm font-medium text-slate-800 bg-transparent focus:outline-none"
                          />
                        </div>
                        <button
                          onClick={() => handleDeleteShopping(item.id)}
                          className="text-slate-400 hover:text-rose-600 p-1"
                          title="Hapus item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        {tab === 'family' && (
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
              <h2 className="font-semibold text-base text-slate-900">Anggota Keluarga</h2>
              <p className="text-xs text-slate-500">
                Catat preferensi atau alergi makanan tiap anggota keluarga agar meal prep lebih tepat.
              </p>

              <div className="space-y-2.5">
                {members.map((m) => (
                  <div key={m.id} className="p-3 rounded-xl border border-slate-100 bg-slate-50 flex justify-between items-center">
                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {m.name} <span className="text-xs font-normal text-emerald-700">({m.role})</span>
                      </p>
                      <p className="text-xs text-slate-500">{m.dietary_notes || 'Tidak ada pantangan khusus'}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <form onSubmit={handleAddMember} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 self-start">
              <h3 className="font-semibold text-base text-slate-900">Tambah Anggota Keluarga</h3>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Nama</label>
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Contoh: Adik Budi"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Peran</label>
                <select
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  <option value="Ibu">Ibu</option>
                  <option value="Ayah">Ayah</option>
                  <option value="Anak">Anak</option>
                  <option value="Lansia">Orang Tua / Lansia</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-slate-500 mb-1">Catatan Makanan / Alergi</label>
                <input
                  type="text"
                  value={memberNotes}
                  onChange={(e) => setMemberNotes(e.target.value)}
                  placeholder="Mis: Tidak pedas, alergi udang"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition"
              >
                Simpan Anggota
              </button>
            </form>
          </section>
        )}
      </main>

      {pickerSlot && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-4 max-h-[80vh] flex flex-col">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-base">
                Pilih Menu — {DAYS[pickerSlot.dayIndex]} ({pickerSlot.mealSlot})
              </h3>
              <button onClick={() => setPickerSlot(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="overflow-y-auto space-y-2 pr-1">
              {recipes.map((rec) => (
                <button
                  key={rec.id}
                  onClick={() => handleAssignMeal(rec)}
                  className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-emerald-500 hover:bg-emerald-50/40 transition flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{rec.title}</p>
                    <p className="text-xs text-slate-500">{rec.category} · {rec.prep_minutes} mnt</p>
                  </div>
                  <span className="text-xs font-semibold text-emerald-700">{formatRp(rec.estimated_cost)}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeRecipe && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <span className="text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full">
                  {activeRecipe.category}
                </span>
                <h3 className="text-lg font-semibold text-slate-900 mt-1.5">{activeRecipe.title}</h3>
              </div>
              <button onClick={() => { setActiveRecipe(null); setConfirmDeleteId(null); }} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-slate-50 p-3 rounded-xl text-xs">
              <div><p className="text-slate-400">Waktu</p><p className="font-semibold">{activeRecipe.prep_minutes} mnt</p></div>
              <div><p className="text-slate-400">Porsi</p><p className="font-semibold">{activeRecipe.servings} org</p></div>
              <div><p className="text-slate-400">Estimasi</p><p className="font-semibold">{formatRp(activeRecipe.estimated_cost)}</p></div>
            </div>

            {activeRecipe.prep_notes && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                <strong>Catatan Meal Prep:</strong> {activeRecipe.prep_notes}
              </div>
            )}

            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Bahan-bahan</h4>
              <ul className="space-y-1.5 text-sm">
                {(activeRecipe.ingredients || []).map((ing, idx) => (
                  <li key={idx} className="flex justify-between border-b border-slate-100 pb-1">
                    <span>{ing.name} ({ing.qty} {ing.unit})</span>
                    <span className="text-slate-500">{formatRp(ing.est_price)}</span>
                  </li>
                ))}
              </ul>
            </div>

            {activeRecipe.instructions && (
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">Cara Masak</h4>
                <p className="text-sm text-slate-700 whitespace-pre-line">{activeRecipe.instructions}</p>
              </div>
            )}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => openEditRecipe(activeRecipe)}
                className="flex-1 py-2 px-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 text-slate-700 text-xs font-medium transition"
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
                    className="py-2 px-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs"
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
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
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
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Nama Menu</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Contoh: Soto Ayam Lamongan"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kategori</label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as RecipeCategory)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
                >
                  {RECIPE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-slate-600">Estimasi Biaya (Rp)</label>
                  <button
                    type="button"
                    onClick={() =>
                      setNewCost(newIngredients.reduce((s, i) => s + (Number(i.est_price) || 0), 0))
                    }
                    className="text-[11px] text-emerald-700 hover:underline font-medium"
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
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Waktu (Menit)</label>
                <input
                  type="number"
                  min={1}
                  value={newPrepMin}
                  onChange={(e) => setNewPrepMin(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Porsi (Orang)</label>
                <input
                  type="number"
                  min={1}
                  value={newServings}
                  onChange={(e) => setNewServings(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Kalori (kkal)</label>
                <input
                  type="number"
                  min={0}
                  value={newCalories}
                  onChange={(e) => setNewCalories(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-600">Daftar Bahan</label>
                <button
                  type="button"
                  onClick={() =>
                    setNewIngredients((prev) => [
                      ...prev,
                      { name: '', qty: 1, unit: 'pcs', category: 'Sayur & Buah', est_price: 0 },
                    ])
                  }
                  className="text-xs font-medium text-emerald-700 hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Tambah Bahan
                </button>
              </div>
              <div className="space-y-2">
                {newIngredients.map((ing, idx) => (
                  <div key={idx} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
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
                        className="flex-1 px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                      {newIngredients.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setNewIngredients((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-rose-600 px-1"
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
                        className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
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
                        className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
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
                        className="px-1.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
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
                        className="px-2 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Catatan Meal Prep</label>
              <input
                type="text"
                value={newPrepNotes}
                onChange={(e) => setNewPrepNotes(e.target.value)}
                placeholder="Mis: Tahan 3 hari di kulkas chiller"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Cara Memasak Singkat</label>
              <textarea
                rows={2}
                value={newInstructions}
                onChange={(e) => setNewInstructions(e.target.value)}
                placeholder="Langkah memasak singkat..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-xl transition"
            >
              {editingRecipe ? 'Simpan Perubahan' : 'Simpan ke Buku Menu'}
            </button>
          </form>
        </div>
      )}

      {showBulkRecipe && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form onSubmit={handleBulkCreateRecipes} className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-base">Tambah Menu Massal</h3>
                <p className="text-xs text-slate-500">Masukkan 1 menu per baris untuk disimpan sekaligus.</p>
              </div>
              <button type="button" onClick={() => setShowBulkRecipe(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1 text-slate-600">
              <p className="font-medium text-slate-800">Format: Nama Menu | Kategori | Menit | Porsi | Estimasi Rp</p>
              <p>Kategori valid: <span className="font-medium">Sarapan</span>, <span className="font-medium">Lauk Utama</span>, <span className="font-medium">Sayur &amp; Kuah</span>, <span className="font-medium">Camilan &amp; Bekal</span></p>
            </div>

            <textarea
              rows={6}
              required
              value={bulkRecipeText}
              onChange={(e) => setBulkRecipeText(e.target.value)}
              placeholder="Soto Ayam | Sayur & Kuah | 30 | 4 | 40000"
              className="w-full px-3 py-2.5 text-xs font-mono border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />

            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>Terdeteksi: <strong>{parsedBulkRecipes.length} menu</strong> siap disimpan</span>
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
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-medium rounded-xl transition"
            >
              Simpan {parsedBulkRecipes.length} Menu Sekaligus
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
