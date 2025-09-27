"use client"

import type React from "react"

import { useMemo, useState } from "react"
import useSWR, { mutate } from "swr"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Progress } from "@/components/ui/progress"
import { Database, ArrowLeft, Upload, HardDrive, FileText, CheckCircle2, Clock } from "lucide-react"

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

function formatBytes(bytes: number) {
  if (!bytes || bytes <= 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(1024))
  return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${units[i]}`
}

export default function OceanDatabase() {
  const { data, isLoading } = useSWR<{ files: FileRecord[] }>("/api/files", fetcher, { refreshInterval: 4000 })
  const files = data?.files ?? []

  const totals = useMemo(() => {
    return {
      count: files.length,
      sizeBytes: files.reduce((acc, f) => acc + (f.sizeBytes || 0), 0),
    }
  }, [files])

  const obisPercent = (k: RepoKey) => {
    const cat = files.filter((f) => f.category === k)
    if (cat.length === 0) return null
    const compliant = cat.filter((f) => f.obisCompliant).length
    return Math.round((compliant / cat.length) * 100)
  }

  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState("")
  const [category, setCategory] = useState<RepoKey>("ocean")
  const [type, setType] = useState<"CSV" | "NetCDF" | "DNA" | "Other">("CSV")
  const [status, setStatus] = useState<"done" | "pending">("pending")
  const [obis, setObis] = useState(false)
  const [isUploading, setUploading] = useState(false)

  const endpoint = typeof window !== "undefined" ? `${window.location.origin}/api/upload` : "/api/upload"

  async function onUpload(e: React.FormEvent) {
    e.preventDefault()
    setUploading(true)
    try {
      const fd = new FormData()
      if (file) fd.append("file", file)
      if (name) fd.append("name", name)
      fd.append("category", category)
      fd.append("type", type)
      fd.append("status", status)
      fd.append("obisCompliant", String(obis))
      if (file?.size) fd.append("sizeBytes", String(file.size))

      const res = await fetch("/api/upload", { method: "POST", body: fd })
      if (!res.ok) throw new Error("Upload failed")
      await mutate("/api/files")
      setFile(null)
      setName("")
      setObis(false)
      setStatus("pending")
    } catch (err) {
      console.error("[v0] Upload error:", err)
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Database className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-balance">Ocean Data Repository</h1>
                <p className="text-sm text-muted-foreground">Upload, browse, and track preprocessing status</p>
              </div>
            </div>
            <Link href="/">
              <Button variant="outline" size="sm" className="gap-2 bg-transparent">
                <ArrowLeft className="h-4 w-4" />
                Dashboard
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-8">
        {/* Upload Panel */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Upload Data</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onUpload} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="file">File</Label>
                <Input
                  id="file"
                  type="file"
                  accept=".csv,.nc,.cdf"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  aria-label="Select data file (CSV or NetCDF)"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="name">Name (optional)</Label>
                <Input id="name" placeholder="dataset.csv" value={name} onChange={(e) => setName(e.target.value)} />
              </div>

              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={category} onValueChange={(v: RepoKey) => setCategory(v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ocean">Ocean</SelectItem>
                    <SelectItem value="taxonomy">Taxonomy</SelectItem>
                    <SelectItem value="edna">eDNA</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Type</Label>
                <Select value={type} onValueChange={(v: any) => setType(v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CSV">CSV</SelectItem>
                    <SelectItem value="NetCDF">NetCDF</SelectItem>
                    <SelectItem value="DNA">DNA</SelectItem>
                    <SelectItem value="Other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={status} onValueChange={(v: any) => setStatus(v)}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="obis">OBIS (IndOBIS) compliant</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="obis"
                    type="checkbox"
                    checked={obis}
                    onChange={(e) => setObis(e.target.checked)}
                    className="w-4 h-4"
                  />
                  <span className="text-sm text-muted-foreground">Mark as compliant</span>
                </div>
              </div>

              <div className="md:col-span-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs text-muted-foreground">Upload endpoint: {endpoint}</div>
                  <Button type="submit" disabled={isUploading} className="gap-2">
                    <Upload className="h-4 w-4" />
                    {isUploading ? "Uploading..." : "Upload"}
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Files</CardTitle>
              <FileText className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{totals.count}</div>
              <p className="text-xs text-muted-foreground">Active datasets</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Size</CardTitle>
              <HardDrive className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-primary">{formatBytes(totals.sizeBytes)}</div>
              <p className="text-xs text-muted-foreground">Storage used</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Preprocessing</CardTitle>
              <Database className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                <span>Done: {files.filter((f) => f.status === "done").length}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>Pending: {files.filter((f) => f.status === "pending").length}</span>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* File list */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Files</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="py-10 text-center text-sm text-muted-foreground">Loading...</div>
            ) : files.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted-foreground">No files uploaded yet.</div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {files.map((f) => (
                  <Card key={f.id} className="hover:shadow-sm transition-shadow">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm font-medium text-pretty">{f.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                          {f.category}
                        </Badge>
                        <Badge>{f.type}</Badge>
                        <Badge variant={f.status === "done" ? "default" : "secondary"}>{f.status}</Badge>
                        <Badge variant={f.obisCompliant ? "default" : "outline"}>
                          {f.obisCompliant ? "OBIS" : "Non-OBIS"}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Size</span>
                        <span className="font-medium">{formatBytes(f.sizeBytes)}</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Uploaded</span>
                        <span className="font-medium">{new Date(f.uploadedAt).toLocaleString()}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Category OBIS summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(["ocean", "taxonomy", "edna"] as RepoKey[]).map((k) => (
            <Card key={k}>
              <CardHeader>
                <CardTitle className="capitalize">{k} OBIS (IndOBIS) score</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {obisPercent(k) === null ? "N/A" : `${obisPercent(k)}%`}
                  </span>
                </div>
                <Progress value={obisPercent(k) ?? 0} aria-label={`OBIS score for ${k}`} />
              </CardContent>
            </Card>
          ))}
        </div>
      </main>
    </div>
  )
}

/*
External upload docs:

POST {origin}/api/upload
Content-Type: multipart/form-data

Fields:
- file: the file binary (optional; size inferred if present)
- name: string (optional)
- category: "ocean" | "taxonomy" | "edna"
- type: "CSV" | "NetCDF" | "DNA" | "Other"
- status: "done" | "pending"
- obisCompliant: true | false
- sizeBytes: number (optional; overrides file.size)

Example curl:
curl -X POST "$ORIGIN/api/upload" -H "Content-Type: multipart/form-data" \
  -F "file=@/path/to/data.csv" -F "name=dataset.csv" -F "category=ocean" \
  -F "type=CSV" -F "status=pending" -F "obisCompliant=true"
*/
