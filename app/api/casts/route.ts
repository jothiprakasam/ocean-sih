import { NextResponse } from "next/server"
import { getCollections } from "@/lib/mongo"

export async function GET(req: Request) {
  const { castRecords } = await getCollections()

  // parse ?limit= from query string, default 50
  const url = new URL(req.url)
  const limitParam = url.searchParams.get("limit")
  const limit = Math.max(1, Math.min(200, Number.parseInt(limitParam || "50", 10) || 50))

  // fetch latest docs from cast_records; no schema assumptions
  const cursor = castRecords.find({}).sort({ _id: -1 }).limit(limit)
  const list = await cursor.toArray()

  // best-effort total; if not permitted, fall back to undefined
  let total: number | undefined = undefined
  try {
    total = await castRecords.estimatedDocumentCount()
  } catch {
    // ignore
  }

  // normalize ObjectIds to strings and keep common fields if present
  const items = list.map((d: any) => ({
    id: d?._id?.toString?.() ?? null,
    metadataId: d?.metadata_id?.toString?.() ?? d?.metadataId ?? null,
    // pass through commonly expected fields if available; remain defensive
    time: d?.time ?? d?.timestamp ?? d?.date ?? null,
    lat: d?.lat ?? d?.latitude ?? d?.position?.lat ?? d?.geo?.lat ?? null,
    lon: d?.lon ?? d?.longitude ?? d?.position?.lon ?? d?.geo?.lon ?? null,
    depth: d?.depth ?? d?.maxDepth ?? d?.minDepth ?? null,
    size: d?.approxSize ?? d?.size ?? d?.payloadSize ?? null,
    cast: d?.cast_data ?? d?.cast ?? null,
    raw: d, // include raw document for flexibility in UI mapping
  }))

  return NextResponse.json({
    items,
    count: items.length,
    total,
    limit,
  })
}
