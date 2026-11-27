import sql from "@/lib/db"
import InventoryDialog from "./inventory-dialog"
import { requirePrivilege } from "@/lib/auth/privileges"
import { InventoryPageClient } from "./inventory-page-client"
import { getAllSettings } from "@/(app)/settings/actions"
import Link from "next/link"
import { cn } from "@/lib/utils"

type InventoryRow = {
  id: string
  name: string
  stock: string | number | null
  cost_price: string | number | null
  selling_price: string | number | null
  cash_price: string | number | null
  credit_price: string | number | null
  supplier_price: string | number | null
  profit_percentage: string | number | null
  profit_value: string | number | null
  category_id: string | null
  unit_id: string | null
  barcode: string | null
  minimum_stock: string | number | null
  maximum_stock: string | number | null
  pack_unit_id: string | null
  pack_size: string | number | null
  created_at: string
  category_name: string | null
  unit_name: string | null
  unit_symbol: string | null
  pack_unit_name: string | null
  pack_unit_symbol: string | null
}

export default async function InventoryPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const currentUser = await requirePrivilege("inventory")
  const { tab: tabParam } = await searchParams
  const tab = tabParam === "archived" ? "archived" : "active"
  const userId = currentUser.effectiveUserId

  const [rows, settings] = await Promise.all([
    sql<InventoryRow[]>`
      SELECT ii.id, ii.name, ii.stock, ii.cost_price, ii.selling_price,
             ii.cash_price, ii.credit_price, ii.supplier_price,
             ii.profit_percentage, ii.profit_value, ii.category_id, ii.unit_id,
             ii.barcode, ii.minimum_stock, ii.maximum_stock, ii.pack_unit_id,
             ii.pack_size, ii.created_at,
             c.name AS category_name,
             u.name AS unit_name, u.symbol AS unit_symbol,
             pu.name AS pack_unit_name, pu.symbol AS pack_unit_symbol
      FROM inventory_items ii
      LEFT JOIN categories c ON c.id = ii.category_id AND c.user_id = ${userId}
      LEFT JOIN units u ON u.id = ii.unit_id AND u.user_id = ${userId}
      LEFT JOIN units pu ON pu.id = ii.pack_unit_id AND pu.user_id = ${userId}
      WHERE ii.user_id = ${userId} AND ii.is_archived = ${tab === "archived"}
      ORDER BY ii.created_at DESC
    `,
    getAllSettings(),
  ])

  const items = rows.map((row) => ({
    id: row.id,
    name: row.name,
    stock: row.stock,
    cost_price: row.cost_price,
    selling_price: row.selling_price,
    cash_price: row.cash_price,
    credit_price: row.credit_price,
    supplier_price: row.supplier_price,
    profit_percentage: row.profit_percentage,
    profit_value: row.profit_value,
    category_id: row.category_id,
    unit_id: row.unit_id,
    barcode: row.barcode,
    minimum_stock: row.minimum_stock,
    maximum_stock: row.maximum_stock,
    pack_unit_id: row.pack_unit_id,
    pack_size: row.pack_size,
    created_at: row.created_at,
    categories: row.category_name ? { name: row.category_name } : null,
    units: row.unit_name || row.unit_symbol ? { name: row.unit_name || "", symbol: row.unit_symbol } : null,
    pack_unit: row.pack_unit_name || row.pack_unit_symbol
      ? { name: row.pack_unit_name || "", symbol: row.pack_unit_symbol }
      : null,
  }))

  const defaultCategoryId = settings.default_category_id || undefined
  const defaultUnitId = settings.default_unit_id || undefined

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Inventory</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">Track stock and pricing for every SKU/service.</p>
        </div>
        {tab === "active" && (
          <InventoryDialog defaultCategoryId={defaultCategoryId} defaultUnitId={defaultUnitId} />
        )}
      </div>

      <div className="flex gap-1 border-b">
        <Link
          href="/stock-management/inventory"
          className={cn(
            "px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
            tab === "active"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Active
        </Link>
        <Link
          href="/stock-management/inventory?tab=archived"
          className={cn(
            "px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors",
            tab === "archived"
              ? "border-primary text-primary"
              : "border-transparent text-muted-foreground hover:text-foreground",
          )}
        >
          Archived
        </Link>
      </div>

      <InventoryPageClient items={items} tab={tab} />
    </div>
  )
}
