"use client"

import * as React from "react"
import { Area, AreaChart, CartesianGrid, XAxis } from "recharts"

import { useIsMobile } from "@/hooks/use-mobile"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardFrame,
  CardFrameAction,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
} from "@/components/ui/card"
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

export interface TaskVolumePoint {
  date: string
  scheduled: number
  completed: number
}

const chartConfig = {
  scheduled: {
    label: "Scheduled",
    color: "var(--chart-1)",
  },
  completed: {
    label: "Completed",
    color: "var(--chart-2)",
  },
} satisfies ChartConfig

export function ChartAreaInteractive({ data }: { data: TaskVolumePoint[] }) {
  const isMobile = useIsMobile()
  const [timeRange, setTimeRange] = React.useState("30d")

  React.useEffect(() => {
    if (isMobile) {
      setTimeRange("7d")
    }
  }, [isMobile])

  const filteredData = React.useMemo(() => {
    if (!data.length) return []

    const sorted = [...data].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    )

    const referenceDate = new Date(sorted[sorted.length - 1].date)
    let daysToSubtract = 90

    if (timeRange === "30d") {
      daysToSubtract = 30
    } else if (timeRange === "7d") {
      daysToSubtract = 7
    }

    const startDate = new Date(referenceDate)
    startDate.setDate(startDate.getDate() - daysToSubtract)

    return sorted.filter((item) => new Date(item.date) >= startDate)
  }, [data, timeRange])

  const totals = React.useMemo(() => {
    return filteredData.reduce(
      (acc, item) => {
        acc.scheduled += item.scheduled
        acc.completed += item.completed
        return acc
      },
      { scheduled: 0, completed: 0 }
    )
  }, [filteredData])

  return (
    <CardFrame>
      <CardFrameHeader>
        <div className="flex flex-wrap items-center gap-2">
          <CardFrameTitle>Task Volume</CardFrameTitle>
          <Badge variant="outline" size="sm" className="font-mono">
            {totals.scheduled} scheduled · {totals.completed} completed
          </Badge>
        </div>
        <CardFrameDescription>
          Daily scheduled vs completed agent task runs across your workspace.
        </CardFrameDescription>
        <CardFrameAction>
          <Tabs
            value={timeRange}
            onValueChange={(next) => {
              if (next) setTimeRange(String(next))
            }}
          >
            <TabsList size="sm">
              <TabsTrigger value="90d">90d</TabsTrigger>
              <TabsTrigger value="30d">30d</TabsTrigger>
              <TabsTrigger value="7d">7d</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardFrameAction>
      </CardFrameHeader>

      <Card>
        <CardContent className="px-2 pt-4 sm:px-6 sm:pt-6">
          {filteredData.length === 0 ? (
            <div className="flex h-[250px] items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
              No task activity in this range.
            </div>
          ) : (
            <ChartContainer
              config={chartConfig}
              className="aspect-auto h-[250px] w-full"
            >
              <AreaChart data={filteredData}>
                <defs>
                  <linearGradient id="fillScheduled" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-scheduled)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-scheduled)" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="fillCompleted" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--color-completed)" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="var(--color-completed)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  minTickGap={32}
                  tickFormatter={(value) => {
                    const date = new Date(value)
                    return date.toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                    })
                  }}
                />
                <ChartTooltip
                  cursor={false}
                  content={
                    <ChartTooltipContent
                      labelFormatter={(value) => {
                        return new Date(value).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                        })
                      }}
                      indicator="dot"
                    />
                  }
                />
                <Area
                  dataKey="scheduled"
                  type="monotone"
                  fill="url(#fillScheduled)"
                  stroke="var(--color-scheduled)"
                  strokeWidth={2}
                />
                <Area
                  dataKey="completed"
                  type="monotone"
                  fill="url(#fillCompleted)"
                  stroke="var(--color-completed)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>
    </CardFrame>
  )
}
