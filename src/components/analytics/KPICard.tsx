"use client"

import type { ReactNode } from "react"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"

interface KPICardProps {
  title: string
  value: string | number
  unit?: string
  change?: number
  changeLabel?: string
  icon?: ReactNode
  color?: "accent" | "success" | "warning" | "info" | "destructive"
  trend?: "up" | "down" | "neutral"
  description?: string
  onClick?: () => void
}

const colorClasses = {
  accent: "bg-accent/10 text-accent",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  info: "bg-info/10 text-info",
  destructive: "bg-destructive/10 text-destructive",
}

export function KPICard({
  title,
  value,
  unit,
  change,
  changeLabel,
  icon,
  color = "accent",
  trend = "neutral",
  description,
  onClick,
}: KPICardProps) {
  const getTrendIcon = () => {
    if (trend === "up") {
      return <TrendingUp className="h-4 w-4" />
    } else if (trend === "down") {
      return <TrendingDown className="h-4 w-4" />
    }
    return <Minus className="h-3 w-3" />
  }

  const getTrendColor = () => {
    if (trend === "up") return "text-success"
    if (trend === "down") return "text-destructive"
    return "text-muted-foreground"
  }

  return (
    <div onClick={onClick} className="kpi-card cursor-pointer group">
      <div className="flex items-start justify-between mb-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
        </div>
        {icon && (
          <div
            className={`p-2.5 rounded-lg ${colorClasses[color]} transition-transform duration-300 group-hover:scale-110`}
          >
            {icon}
          </div>
        )}
      </div>

      <div className="mb-3">
        <div className="flex items-baseline gap-2">
          <span className="text-3xl font-bold text-foreground">{value}</span>
          {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
        </div>
      </div>

      {(change !== undefined || changeLabel) && (
        <div className={`kpi-change ${trend === "up" ? "positive" : trend === "down" ? "negative" : ""}`}>
          {getTrendIcon()}
          {change !== undefined && <span>{Math.abs(change)}%</span>}
          {changeLabel && <span className="text-muted-foreground">{changeLabel}</span>}
        </div>
      )}

      {description && <p className="text-xs text-muted-foreground mt-3">{description}</p>}
    </div>
  )
}
