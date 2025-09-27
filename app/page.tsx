"use client"

import Link from "next/link"
import { useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Waves, Database, Map, UploadCloud } from "lucide-react"
import CastRecordsPanel from "@/components/cast-records-panel"

import useSWR from "swr"

// Helpers
function formatBytes(bytes: number): string {
  if (bytes === 0) return "0 B"
  const sizes = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${Number.parseFloat((bytes / Math.pow(1024, i)).toFixed(2))} ${sizes[i]}`
}

type RepoKey = "ocean" | "taxonomy" | "edna"

type FileRecord = {
  id: string
  name: string
  category: RepoKey
  type: "CSV" | "NetCDF" | "DNA" | "Other"
  sizeBytes: number
  status: "done" | "pending"
  obisCompliant: boolean
  uploadedAt: string
}

const fetcher = (url: string) => fetch(url, { cache: "no-store" }).then((r) => r.json())

export default function OceanDataManagementPlatform() {
  const { data } = useSWR<{ files: FileRecord[] }>("/api/files", fetcher, { refreshInterval: 4000 })
  const files = data?.files ?? []
  const repoMetrics = useMemo(() => {
    const base = {
      files: { ocean: 0, taxonomy: 0, edna: 0 } as Record<RepoKey, number>,
      sizeBytes: { ocean: 0, taxonomy: 0, edna: 0 } as Record<RepoKey, number>,
      obisScore: { ocean: null, taxonomy: null, edna: null } as Record<RepoKey, number | null>,
    }
    const counts = { ocean: 0, taxonomy: 0, edna: 0 } as Record<RepoKey, number>
    const compliant = { ocean: 0, taxonomy: 0, edna: 0 } as Record<RepoKey, number>

    for (const f of files) {
      base.files[f.category] += 1
      base.sizeBytes[f.category] += f.sizeBytes || 0
      counts[f.category] += 1
      if (f.obisCompliant) compliant[f.category] += 1
    }
    ;(["ocean", "taxonomy", "edna"] as RepoKey[]).forEach((k) => {
      base.obisScore[k] = counts[k] === 0 ? null : Math.round((compliant[k] / counts[k]) * 100)
    })

    return base
  }, [files])

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Waves className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-balance">Ocean Data Management Platform</h1>
                <p className="text-sm text-muted-foreground">Centralized ingestion, curation, and standards tracking</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Link href="/database">
                <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                  <Database className="h-4 w-4" />
                  Database
                </Button>
              </Link>
              <Link href="/ocean-map">
                <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                  <Map className="h-4 w-4" />
                  3D Ocean Map
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-8">
        {/* Recently Uploaded Data */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Recently Uploaded Data</h2>
          </div>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm text-muted-foreground">Latest files and preprocessing status</CardTitle>
            </CardHeader>
            <CardContent>
              {files.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <UploadCloud className="h-8 w-8 text-muted-foreground mb-2" />
                  <p className="text-sm text-muted-foreground">
                    No uploads yet. New files will appear here with their preprocessing status.
                  </p>
                  <div className="mt-4">
                    <Link href="/database">
                      <Button variant="secondary" size="sm">
                        Go to Database
                      </Button>
                    </Link>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>File</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Size</TableHead>
                        <TableHead>Uploaded</TableHead>
                        <TableHead className="text-right">Preprocessing</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {files.map((u) => (
                        <TableRow key={u.id}>
                          <TableCell className="font-medium">{u.name}</TableCell>
                          <TableCell className="capitalize">{u.category}</TableCell>
                          <TableCell>{formatBytes(u.sizeBytes)}</TableCell>
                          <TableCell className="text-muted-foreground">
                            {new Date(u.uploadedAt).toLocaleString()}
                          </TableCell>
                          <TableCell className="text-right">
                            <Badge variant={u.status === "done" ? "default" : "secondary"} className="capitalize">
                              {u.status}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </section>

        <Separator />

        {/* Clustered Ocean Repository */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Clustered Ocean Repository</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Ocean Data */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>Ocean Data</CardTitle>
                <p className="text-sm text-muted-foreground">CTD, buoy, time-series observations</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Files</p>
                    <p className="text-lg font-semibold">{repoMetrics.files.ocean}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Size</p>
                    <p className="text-lg font-semibold">{formatBytes(repoMetrics.sizeBytes.ocean)}</p>
                  </div>
                </div>
                {/* OBIS Score */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">IndOBIS Standardization</p>
                    <span className="text-xs">
                      OBIS score: {repoMetrics.obisScore.ocean === null ? "N/A" : `${repoMetrics.obisScore.ocean}%`}
                    </span>
                  </div>
                  <Progress value={repoMetrics.obisScore.ocean ?? 0} aria-label="OBIS score for Ocean Data" />
                </div>

                <Link href="/database">
                  <Button variant="outline" size="sm" className="w-full bg-transparent">
                    View Repository
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* Taxonomy Data */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>Taxonomy Data</CardTitle>
                <p className="text-sm text-muted-foreground">Species lists, checklists, occurrence mappings</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Files</p>
                    <p className="text-lg font-semibold">{repoMetrics.files.taxonomy}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Size</p>
                    <p className="text-lg font-semibold">{formatBytes(repoMetrics.sizeBytes.taxonomy)}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">IndOBIS Standardization</p>
                    <span className="text-xs">
                      OBIS score:{" "}
                      {repoMetrics.obisScore.taxonomy === null ? "N/A" : `${repoMetrics.obisScore.taxonomy}%`}
                    </span>
                  </div>
                  <Progress value={repoMetrics.obisScore.taxonomy ?? 0} aria-label="OBIS score for Taxonomy Data" />
                </div>

                <Link href="/database">
                  <Button variant="outline" size="sm" className="w-full bg-transparent">
                    View Repository
                  </Button>
                </Link>
              </CardContent>
            </Card>

            {/* eDNA Data */}
            <Card>
              <CardHeader className="pb-2">
                <CardTitle>eDNA Data</CardTitle>
                <p className="text-sm text-muted-foreground">Sequence reads, metabarcoding summaries</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Files</p>
                    <p className="text-lg font-semibold">{repoMetrics.files.edna}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Size</p>
                    <p className="text-lg font-semibold">{formatBytes(repoMetrics.sizeBytes.edna)}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">IndOBIS Standardization</p>
                    <span className="text-xs">
                      OBIS score: {repoMetrics.obisScore.edna === null ? "N/A" : `${repoMetrics.obisScore.edna}%`}
                    </span>
                  </div>
                  <Progress value={repoMetrics.obisScore.edna ?? 0} aria-label="OBIS score for eDNA Data" />
                </div>

                <Link href="/database">
                  <Button variant="outline" size="sm" className="w-full bg-transparent">
                    View Repository
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Live Cast Records from MongoDB */}
        <section className="space-y-4">
          <h2 className="text-xl font-semibold">Live Cast Records</h2>
          <CastRecordsPanel />
        </section>
      </main>
    </div>
  )
}
