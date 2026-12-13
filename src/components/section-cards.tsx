import { ActivityIcon, BotIcon, CheckCircle2Icon, TimerIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface SectionCardsProps {
  stats: {
    active: number
    completedToday: number
    agentsOnline: number
    avgDuration: string | null
  }
}

export function SectionCards({ stats }: SectionCardsProps) {
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4 px-4 lg:px-6">
      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="font-mono text-xs uppercase tracking-wider">
            Active Tasks
          </CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold tabular-nums @[240px]/card:text-3xl">
            {stats.active}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" size="sm" className="font-mono">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-blue-500" />
              Live
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs">
          <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
            <ActivityIcon className="size-3.5 text-muted-foreground" />
            Running right now
          </div>
          <div className="text-muted-foreground">SSE synced status updates</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="font-mono text-xs uppercase tracking-wider">
            Completed Today
          </CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold tabular-nums @[240px]/card:text-3xl">
            {stats.completedToday}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" size="sm" className="font-mono">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
              Done
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs">
          <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
            <CheckCircle2Icon className="size-3.5 text-muted-foreground" />
            Finished in the last 24h
          </div>
          <div className="text-muted-foreground">Completion path tracked</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="font-mono text-xs uppercase tracking-wider">
            Agents Online
          </CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold tabular-nums @[240px]/card:text-3xl">
            {stats.agentsOnline}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" size="sm" className="font-mono">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-500" />
              Agents
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs">
          <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
            <BotIcon className="size-3.5 text-muted-foreground" />
            Available for scheduling
          </div>
          <div className="text-muted-foreground">Based on last active signal</div>
        </CardFooter>
      </Card>

      <Card className="@container/card">
        <CardHeader>
          <CardDescription className="font-mono text-xs uppercase tracking-wider">
            Avg Duration
          </CardDescription>
          <CardTitle className="font-mono text-2xl font-semibold tabular-nums @[240px]/card:text-3xl">
            {stats.avgDuration ?? "-"}
          </CardTitle>
          <CardAction>
            <Badge variant="outline" size="sm" className="font-mono">
              Runtime
            </Badge>
          </CardAction>
        </CardHeader>
        <CardFooter className="flex-col items-start gap-1 text-xs">
          <div className="line-clamp-1 flex items-center gap-1.5 font-medium text-foreground">
            <TimerIcon className="size-3.5 text-muted-foreground" />
            Completed task average
          </div>
          <div className="text-muted-foreground">Based on started to completed</div>
        </CardFooter>
      </Card>
    </div>
  )
}
