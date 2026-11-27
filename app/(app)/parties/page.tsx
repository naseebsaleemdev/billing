import sql from "@/lib/db"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import PartyDialog from "./party-dialog"
import { Users, UserCheck, Building2, DollarSign } from "lucide-react"
import { requirePrivilege } from "@/lib/auth/privileges"
import { getPartyBalances } from "./actions"
import { CurrencyDisplay } from "@/components/currency-display"
import { PartiesPageClient } from "./parties-page-client"
import { Suspense } from "react"

type PartyRow = {
  id: string
  name: string
  phone: string | null
  address: string | null
  type: string
  created_at: string
}

export default async function PartiesPage({
  searchParams: _searchParams,
}: {
  searchParams: Promise<{ type?: string; search?: string }>
}) {
  const currentUser = await requirePrivilege("parties")
  const [parties, balances] = await Promise.all([
    sql<PartyRow[]>`
      SELECT id, name, phone, address, type, created_at
      FROM parties
      WHERE user_id = ${currentUser.effectiveUserId}
      ORDER BY created_at DESC
    `,
    getPartyBalances(),
  ])

  const allParties = parties.map((party) => ({
    ...party,
    phone: party.phone || "",
  }))
  const customers = allParties.filter((party) => party.type === "Customer")
  const vendors = allParties.filter((party) => party.type === "Vendor")
  const totalReceivable = customers.reduce((sum, party) => sum + Math.max(balances[party.id] || 0, 0), 0)
  const totalPayable = vendors.reduce((sum, party) => sum + Math.max(balances[party.id] || 0, 0), 0)

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-semibold text-foreground">Parties</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">Manage customers and vendors.</p>
        </div>
        <PartyDialog />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Parties</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-blue-600" />
              <p className="text-2xl font-semibold">{allParties.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Customers</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <UserCheck className="w-5 h-5 text-emerald-600" />
              <p className="text-2xl font-semibold">{customers.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Vendors</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-purple-600" />
              <p className="text-2xl font-semibold">{vendors.length}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Receivable</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-amber-600" />
              <p className="text-2xl font-semibold"><CurrencyDisplay amount={totalReceivable} /></p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Payable</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-red-600" />
              <p className="text-2xl font-semibold"><CurrencyDisplay amount={totalPayable} /></p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Suspense fallback={<div className="text-muted-foreground">Loading...</div>}>
        <PartiesPageClient parties={allParties} balances={balances} />
      </Suspense>
    </div>
  )
}
