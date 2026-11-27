import sql from "@/lib/db"
import { requirePrivilege } from "@/lib/auth/privileges"
import { InvoicesPageClient } from "./invoices-page-client"

type InvoiceListRow = {
  id: string
  status: string | null
  total: string | number | null
  created_at: string | null
  party_name: string | null
}

export default async function InvoicesListPage() {
  const currentUser = await requirePrivilege("invoices_list")
  const rows = await sql<InvoiceListRow[]>`
    SELECT si.id, si.status, si.total, si.created_at, p.name AS party_name
    FROM sales_invoices si
    LEFT JOIN parties p
      ON p.id = si.party_id AND p.user_id = ${currentUser.effectiveUserId}
    WHERE si.user_id = ${currentUser.effectiveUserId}
    ORDER BY si.created_at DESC
  `

  const invoices = rows.map((row) => ({
    id: row.id,
    status: row.status,
    total: row.total === null ? null : Number(row.total),
    created_at: row.created_at,
    party: row.party_name ? { name: row.party_name } : null,
  }))

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Invoices</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">Review and reconcile invoices generated in the system.</p>
        </div>
      </div>
      <InvoicesPageClient invoices={invoices} />
    </div>
  )
}
