import sql from "@/lib/db"
import { POSNewSaleForm } from "@/components/pos-new-sale-form"
import { requirePrivilege } from "@/lib/auth/privileges"
import { getSessionOrRedirect } from "@/lib/auth"
import { getPOSSaleForEdit, getOrCreateWalkInParty } from "@/(app)/pos/actions"
import { getAllSettings } from "@/(app)/settings/actions"

type POSPartyRow = { id: string; name: string | null; address: string | null }
type POSInventoryRow = {
  id: string
  name: string | null
  stock: string | number | null
  selling_price: string | number | null
  cash_price: string | number | null
  credit_price: string | number | null
  supplier_price: string | number | null
  cost_price: string | number | null
  pack_size: string | number | null
  pack_unit_name: string | null
  pack_unit_symbol: string | null
}

export default async function POSNewSalePage({
  searchParams,
}: {
  searchParams: Promise<{ itemId?: string; autoAdd?: string; editDraft?: string }>
}) {
  const currentUser = await requirePrivilege("pos")
  const params = await searchParams
  const initialItemId = params?.itemId ?? null
  const autoAdd = params?.autoAdd === "true"
  const editDraftId = params?.editDraft ?? null
  const userId = currentUser.effectiveUserId

  const [parties, inventory, walkIn, settings] = await Promise.all([
    sql<POSPartyRow[]>`
      SELECT id, name, address
      FROM parties
      WHERE type = 'Customer' AND user_id = ${userId}
      ORDER BY name
    `,
    sql<POSInventoryRow[]>`
      SELECT ii.id, ii.name, ii.stock, ii.selling_price, ii.cash_price,
             ii.credit_price, ii.supplier_price, ii.cost_price, ii.pack_size,
             pu.name AS pack_unit_name, pu.symbol AS pack_unit_symbol
      FROM inventory_items ii
      LEFT JOIN units pu ON pu.id = ii.pack_unit_id AND pu.user_id = ${userId}
      WHERE ii.user_id = ${userId} AND ii.is_archived = false
      ORDER BY ii.name
    `,
    getOrCreateWalkInParty(),
    getAllSettings(),
  ])

  const normalizedInventory = inventory.map((item) => {
    const packSize = Number(item.pack_size ?? 0)
    const fallbackPrice = Number(item.selling_price ?? 0)
    return {
      id: item.id,
      name: item.name || "",
      stock: Number(item.stock ?? 0),
      unitPrice: Number(item.cash_price ?? fallbackPrice),
      cashPrice: Number(item.cash_price ?? fallbackPrice),
      creditPrice: Number(item.credit_price ?? fallbackPrice),
      supplierPrice: Number(item.supplier_price ?? fallbackPrice),
      costPrice: Number(item.cost_price ?? 0),
      packSize: packSize > 0 ? packSize : null,
      packLabel: item.pack_unit_symbol || item.pack_unit_name || null,
    }
  })

  let initialSale:
    | {
        invoiceId: string
        partyId: string
        taxRate: number
        discount: number
        items: Array<{
          itemId: string
          quantity: number
          unitPrice: number
          originalUnitPrice?: number | null
          discountAmount?: number
        }>
      }
    | undefined

  if (editDraftId) {
    const editResult = await getPOSSaleForEdit(editDraftId)
    if (editResult.data) initialSale = editResult.data
  }

  return (
    <div>
      <h1 className="text-xl sm:text-2xl font-semibold text-foreground">{initialSale ? "Edit Draft" : "New Sale"}</h1>
      <p className="text-xs sm:text-sm text-muted-foreground">
        {initialSale ? "Modify the draft sale and save." : "Add items, select customer, and complete payment."}
      </p>
      <POSNewSaleForm
        parties={parties.map((party) => ({
          id: party.id,
          name: party.name || "",
          address: party.address,
        }))}
        inventory={normalizedInventory}
        initialItemId={initialItemId}
        autoAdd={autoAdd}
        initialSale={initialSale}
        walkInPartyId={walkIn.id}
        isOwner={currentUser.role === "pos_user"}
        defaultTaxRate={Number(settings.gst_rate || 0)}
        defaultPaymentMethod={settings.default_payment_method || "Cash"}
        requireCustomer={settings.require_customer === "true"}
        allowBelowCost={settings.allow_below_cost === "true"}
      />
    </div>
  )
}
