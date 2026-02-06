"use client"

import { useState } from "react"
import { Search, X, Filter } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface SearchResult {
  id: string
  title: string
  type: "dsr" | "wsr" | "comment" | "user"
  category: string
  date: string
  preview: string
}

const mockResults: SearchResult[] = [
  {
    id: "1",
    title: "DSR - December 15, 2024",
    type: "dsr",
    category: "Report",
    date: "2024-12-15",
    preview: "Daily sales report for December 15th...",
  },
  {
    id: "2",
    title: "WSR - Week of Dec 8-14",
    type: "wsr",
    category: "Report",
    date: "2024-12-14",
    preview: "Weekly summary report covering...",
  },
  {
    id: "3",
    title: "John Doe - Engineering",
    type: "user",
    category: "User",
    date: "2024-12-10",
    preview: "Team member from Engineering dept...",
  },
]

const typeColors = {
  dsr: "bg-accent/10 text-accent",
  wsr: "bg-info/10 text-info",
  comment: "bg-warning/10 text-warning",
  user: "bg-success/10 text-success",
}

export function AdvancedSearch() {
  const [query, setQuery] = useState("")
  const [filters, setFilters] = useState({
    type: "all",
    dateRange: "all",
    status: "all",
  })
  const [showResults, setShowResults] = useState(false)

  const filteredResults = mockResults.filter((result) => {
    const matchesQuery =
      result.title.toLowerCase().includes(query.toLowerCase()) ||
      result.preview.toLowerCase().includes(query.toLowerCase())
    const matchesType = filters.type === "all" || result.type === filters.type
    return matchesQuery && matchesType
  })

  return (
    <div className="w-full max-w-2xl mx-auto space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search reports, users, comments..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setShowResults(true)}
          className="pl-9 pr-10"
        />
        {query && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute right-0 top-1/2 -translate-y-1/2 h-9 w-9"
            onClick={() => {
              setQuery("")
              setShowResults(false)
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {showResults && query && (
        <div className="absolute z-50 w-full max-w-2xl space-y-3 mt-2">
          {/* Filter bar */}
          <div className="flex gap-2 px-4">
            <Select value={filters.type} onValueChange={(v) => setFilters({ ...filters, type: v })}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                <SelectItem value="dsr">DSR</SelectItem>
                <SelectItem value="wsr">WSR</SelectItem>
                <SelectItem value="user">User</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" className="h-8 bg-transparent">
              <Filter className="h-3 w-3 mr-1" />
              Filters
            </Button>
          </div>

          {/* Results */}
          <div className="bg-card rounded-lg border border-border shadow-lg overflow-hidden">
            {filteredResults.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">No results found for "{query}"</div>
            ) : (
              <div className="max-h-96 overflow-y-auto scrollbar-thin">
                {filteredResults.map((result) => (
                  <div
                    key={result.id}
                    className="p-4 border-b border-border hover:bg-muted/50 cursor-pointer transition-colors last:border-0"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-sm truncate">{result.title}</p>
                          <Badge variant="secondary" className={`${typeColors[result.type]} text-xs`}>
                            {result.type.toUpperCase()}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-2 mb-2">{result.preview}</p>
                        <span className="text-xs text-muted-foreground/70">{result.date}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
