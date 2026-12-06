import {
  fetchExpenses,
  fetchExpenseFolders,
  fetchExpenseFolderRecipeItems,
  getActiveShopContext,
} from "@/lib/admin-actions";
import { fetchSettings } from "@/lib/menu-data";
import ExpenseManager from "@/components/admin/ExpenseManager";
import type { Expense, ExpenseFolder, ExpenseFolderRecipeItem } from "@/types/menu";

export const dynamic = "force-dynamic";

export default async function AdminExpensesPage() {
  const activeShop = await getActiveShopContext();

  const [{ data: expenses }, { data: folders }, { data: recipeItems }, settings] = await Promise.all([
    fetchExpenses(),
    fetchExpenseFolders(),
    fetchExpenseFolderRecipeItems(),
    fetchSettings(activeShop.shopId),
  ]);

  return (
    <div>
      <ExpenseManager
        initialExpenses={(expenses as Expense[]) || []}
        initialFolders={(folders as ExpenseFolder[]) || []}
        initialRecipeItems={(recipeItems as ExpenseFolderRecipeItem[]) || []}
        recipeCostSheetEnabled={Boolean(settings.recipe_cost_sheet_enabled)}
        currencySymbol={settings.currency_symbol || "Rs."}
        shopId={activeShop.shopId}
        shopName={activeShop.shopName || settings.shop_name}
      />
    </div>
  );
}
