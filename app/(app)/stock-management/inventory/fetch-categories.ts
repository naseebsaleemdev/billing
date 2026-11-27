"use server"

import sql from "@/lib/db"
import { getSessionOrRedirect } from "@/lib/auth"

export async function getCategoriesForSelect() {
  const currentUser = await getSessionOrRedirect()
  const rows = await sql<{ id: string; name: string }[]>`
    SELECT id, name
    FROM categories
    WHERE user_id = ${currentUser.effectiveUserId}
    ORDER BY name ASC
  `
  return rows
}
