import { InvoiceForm } from "@/components/invoice-form"
import sql from "@/lib/db"
import { getInvoiceForEdit } from "@/(app)/invoices/actions"
import { notFound } from "next/navigation"
import { requirePrivilege } from "@/lib/auth/privileges"

type InvoicePartyRow = { id: string; name: string | null }
type InvoiceInventoryRow = {
  id: string
  name: string | null
  stock: string | number | null
  selling_price: string | number | null
  cash_price: string | number | null
}

export default async function InvoiceEditPage({ params }: { params: Promise<{ id: string }> }) {
  const currentUser = await requirePrivilege("invoices_list")
  const { id: invoiceId } = await params
  const invoiceResult = await getInvoiceForEdit(invoiceId)
  if (invoiceResult.error || !invoiceResult.data) notFound()

  const [parties, inventory] = await Promise.all([
    sql<InvoicePartyRow[]>`
      SELECT id, name
      FROM parties
      WHERE user_id = ${currentUser.effectiveUserId}
      ORDER BY name
    `,
    sql<InvoiceInventoryRow[]>`
      SELECT id, name, stock, selling_price, cash_price
      FROM inventory_items
      WHERE user_id = ${currentUser.effectiveUserId}
      ORDER BY name
    `,
  ])

  return (
    <InvoiceForm
      parties={parties.map((party) => ({ id: party.id, name: party.name || "" }))}
      inventory={inventory.map((item) => ({
        id: item.id,
        name: item.name || "",
        stock: Number(item.stock ?? 0),
        unitPrice: Number(item.cash_price ?? item.selling_price ?? 0),
      }))}
      invoiceId={invoiceId}
      initialPartyId={invoiceResult.data.partyId}
      initialItems={invoiceResult.data.items}
      initialStatus={invoiceResult.data.status}
      initialTaxRate={invoiceResult.data.taxRate}
    />
  )
}
