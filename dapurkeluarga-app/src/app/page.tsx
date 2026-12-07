import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import MealPrepDashboard from '@/components/MealPrepDashboard';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  const familyId = profile?.family_id;

  if (!familyId) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAF9F6]">
        <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl p-6 space-y-2 text-sm">
          <h1 className="font-semibold text-rose-700">Profil Keluarga Belum Terhubung</h1>
          <p className="text-slate-600">User ID: <code className="text-xs">{user.id}</code></p>
          <p className="text-slate-600">Email: {user.email}</p>
          {profileError && <p className="text-rose-600 text-xs">Detail: {profileError.message}</p>}
        </div>
      </div>
    );
  }

  const [
    { data: family, error: familyError },
    { data: members },
    { data: recipes },
    { data: mealPlans },
    { data: shoppingItems },
  ] = await Promise.all([
    supabase.from('families').select('*').eq('id', familyId).single(),
    supabase.from('family_members').select('*').eq('family_id', familyId).order('created_at'),
    supabase.from('recipes').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
    supabase.from('meal_plans').select('*, recipe:recipes(*)').eq('family_id', familyId),
    supabase.from('shopping_items').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
  ]);

  if (!family) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#FAF9F6]">
        <div className="max-w-md w-full bg-white border border-rose-200 rounded-2xl p-6 space-y-2 text-sm">
          <h1 className="font-semibold text-rose-700">Data Keluarga Tidak Dapat Dibaca</h1>
          <p className="text-slate-600">Family ID: <code className="text-xs">{familyId}</code></p>
          {familyError && <p className="text-rose-600 text-xs">Detail: {familyError.message}</p>}
        </div>
      </div>
    );
  }

  return (
    <MealPrepDashboard
      initialProfile={profile}
      initialFamily={family}
      initialMembers={members ?? []}
      initialRecipes={recipes ?? []}
      initialMealPlans={mealPlans ?? []}
      initialShoppingItems={shoppingItems ?? []}
    />
  );
}
