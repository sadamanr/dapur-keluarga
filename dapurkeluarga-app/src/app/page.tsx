import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import MealPrepDashboard from '@/components/MealPrepDashboard';

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  const familyId = profile?.family_id;

  const [{ data: family }, { data: members }, { data: recipes }, { data: mealPlans }, { data: shoppingItems }] =
    await Promise.all([
      supabase.from('families').select('*').eq('id', familyId).single(),
      supabase.from('family_members').select('*').eq('family_id', familyId).order('created_at'),
      supabase.from('recipes').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
      supabase.from('meal_plans').select('*, recipe:recipes(*)').eq('family_id', familyId),
      supabase.from('shopping_items').select('*').eq('family_id', familyId).order('created_at', { ascending: false }),
    ]);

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
