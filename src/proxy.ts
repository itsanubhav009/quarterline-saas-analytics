import { NextResponse, type NextRequest } from "next/server"
import { customerById } from "@/lib/data"

/**
 * Unknown customer IDs get a real 404 status. Without this, a partially prerendered
 * customer page can stream its shell (200) before the page calls notFound().
 */
export function proxy(req: NextRequest) {
  const id = req.nextUrl.pathname.split("/")[2]
  if (id && !customerById.has(id)) return NextResponse.rewrite(new URL("/__not-found", req.url))
  return NextResponse.next()
}

export const config = { matcher: ["/customers/:id"] }
