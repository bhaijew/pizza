import { fetchExpenses, fetchExpenseFolders, getActiveShopContext } from "@/lib/admin-actions";
import { fetchSettings } from "@/lib/menu-data";
import ExpenseManager from "@/components/admin/ExpenseManager";
import type { Expense, ExpenseFolder } from "@/types/menu";

export const dynamic = "force-dynamic";

export default async function AdminExpensesPage() {
  const activeShop = await getActiveShopContext();

  const [{ data: expenses }, { data: folders }, settings] = await Promise.all([
    fetchExpenses(),
    fetchExpenseFolders(),
    fetchSettings(activeShop.shopId),
  ]);

  return (
    <div>
      <ExpenseManager
        initialExpenses={(expenses as Expense[]) || []}
        initialFolders={(folders as ExpenseFolder[]) || []}
        currencySymbol={settings.currency_symbol || "Rs."}
        shopId={activeShop.shopId}
        shopName={activeShop.shopName || settings.shop_name}
      />
    </div>
  );
}
