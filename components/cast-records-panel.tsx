"use client"

import useSWR from "swr"
import { useMemo } from "react"

const fetcher = (url: string) => fetch(url).then((r) => r.json())

type CastRecord = Record<string, any>

function formatSize(bytes?: number) {
  if (!bytes || isNaN(bytes)) return "—"
  const units = ["B", "KB", "MB", "GB", "TB"]
  let i = 0
  let n = bytes
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024
    i++
  }
  return `${n.toFixed(1)} ${units[i]}`
}

export default function CastRecordsPanel() {
  const { data, error, isLoading } = useSWR("/api/casts?limit=50", fetcher, {
    refreshInterval: 10000, // 10s periodic refresh
    revalidateOnFocus: true,
  })

  const rows: Array<{
    id: string
    nodcCruiseId?: string | null
    originatorsStationId?: string | null
    originatorsCruiseId?: string | null
    latitude?: string | number | null
    longitude?: string | number | null
    year?: string | number | null
    month?: string | number | null
    day?: string | number | null
    time?: string | number | null
  }> = useMemo(() => {
    if (!data?.items) return []
    return (data.items as CastRecord[]).map((d: CastRecord) => {
      const raw = (d as any).raw ?? d
      const id = String((d as any).id ?? raw._id ?? "")
      const nodcCruiseId = raw["NODC Cruise ID"] ?? raw.nodcCruiseId ?? raw.cruise_id ?? raw.cruiseId ?? null
      const originatorsStationId = raw["Originators Station ID"] ?? raw.station_id ?? raw.stationId ?? null
      const originatorsCruiseId = raw["Originators Cruise ID"] ?? raw.originatorsCruiseId ?? null
      const latitude = raw["Latitude"] ?? raw.lat ?? raw.latitude ?? raw.position?.lat ?? raw.geo?.lat ?? null
      const longitude = raw["Longitude"] ?? raw.lon ?? raw.longitude ?? raw.position?.lon ?? raw.geo?.lon ?? null
      const year = raw["Year"] ?? raw.year ?? null
      const month = raw["Month"] ?? raw.month ?? null
      const day = raw["Day"] ?? raw.day ?? null
      const time = raw["Time"] ?? raw.time ?? raw.timestamp ?? (raw.date ? new Date(raw.date).toISOString() : null)

      return {
        id,
        nodcCruiseId,
        originatorsStationId,
        originatorsCruiseId,
        latitude,
        longitude,
        year,
        month,
        day,
        time,
      }
    })
  }, [data])

  return (
    <section className="rounded-lg border border-border bg-card">
      <header className="flex items-center justify-between p-4 border-b border-border">
        <div>
          <h2 className="text-lg font-semibold text-foreground text-balance">Cast Records (MongoDB)</h2>
          <p className="text-sm text-muted-foreground">Live from wod_data_db.cast_records (refreshing every 10s)</p>
        </div>
        <span className="text-xs text-muted-foreground">
          Total: {data?.total ?? "—"} · Showing: {data?.count ?? "—"}
        </span>
      </header>

      {error ? (
        <div className="p-4 text-destructive">Failed to load: {String(error)}</div>
      ) : isLoading ? (
        <div className="p-4 text-muted-foreground">Loading cast records…</div>
      ) : rows.length === 0 ? (
        <div className="p-6 text-center text-muted-foreground">
          No records found. Ensure your Python preprocessor writes to MongoDB.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-muted/40">
              <tr className="text-left">
                <th className="px-4 py-2 font-medium text-foreground">ID</th>
                <th className="px-4 py-2 font-medium text-foreground">NODC Cruise ID</th>
                <th className="px-4 py-2 font-medium text-foreground">Originators Station ID</th>
                <th className="px-4 py-2 font-medium text-foreground">Originators Cruise ID</th>
                <th className="px-4 py-2 font-medium text-foreground">Latitude</th>
                <th className="px-4 py-2 font-medium text-foreground">Longitude</th>
                <th className="px-4 py-2 font-medium text-foreground">Year</th>
                <th className="px-4 py-2 font-medium text-foreground">Month</th>
                <th className="px-4 py-2 font-medium text-foreground">Day</th>
                <th className="px-4 py-2 font-medium text-foreground">Time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-border/60">
                  <td className="px-4 py-2 font-mono">{r.id}</td>
                  <td className="px-4 py-2">{r.nodcCruiseId ?? "—"}</td>
                  <td className="px-4 py-2">{r.originatorsStationId ?? "—"}</td>
                  <td className="px-4 py-2">{r.originatorsCruiseId ?? "—"}</td>
                  <td className="px-4 py-2">{r.latitude ?? "—"}</td>
                  <td className="px-4 py-2">{r.longitude ?? "—"}</td>
                  <td className="px-4 py-2">{r.year ?? "—"}</td>
                  <td className="px-4 py-2">{r.month ?? "—"}</td>
                  <td className="px-4 py-2">{r.day ?? "—"}</td>
                  <td className="px-4 py-2">{r.time ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <footer className="p-3 text-xs text-muted-foreground border-t border-border">
        Data updates are driven by your Python preprocessor writing documents to MongoDB.
      </footer>
    </section>
  )
}
