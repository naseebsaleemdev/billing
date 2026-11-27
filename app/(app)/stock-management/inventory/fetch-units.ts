"use server"

import sql from "@/lib/db"
import { getSessionOrRedirect } from "@/lib/auth"

export async function getUnitsForSelect() {
  const currentUser = await getSessionOrRedirect()
  const rows = await sql<{ id: string; name: string; symbol: string | null }[]>`
    SELECT id, name, symbol
    FROM units
    WHERE user_id = ${currentUser.effectiveUserId}
    ORDER BY name ASC
  `
  return rows
}
