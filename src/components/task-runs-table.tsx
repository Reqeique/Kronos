"use client"

import * as React from "react"
import { EyeIcon, SendIcon } from "lucide-react"

import { StatusBadge } from "@/components/StatusBadge"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardFrame,
  CardFrameAction,
  CardFrameDescription,
  CardFrameHeader,
  CardFrameTitle,
} from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

export interface TaskRunTableItem {
  id: string
  agentId: string
  taskBody: string
  sessionTitle?: string | null
  latestAgentMessage?: string | null
  status: string
  schedulingMode: string
  scheduledAt: string
  startedAt: string | null
  completedAt: string | null
  timeoutMinutes: number
  slackChannelId: string | null
  agent?: { alias: string; name: string }
}

function formatDate(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function formatDuration(startedAt: string | null, completedAt: string | null) {
  if (!startedAt || !completedAt) return "-"
  const ms = new Date(completedAt).getTime() - new Date(startedAt).getTime()
  if (!Number.isFinite(ms) || ms < 0) return "-"

  const minutes = Math.round(ms / 60000)
  if (minutes < 60) return `${minutes}m`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

interface TaskRunsTableProps {
  taskRuns: TaskRunTableItem[]
  onOpenDetails: (id: string) => void
}

export function TaskRunsTable({ taskRuns, onOpenDetails }: TaskRunsTableProps) {
  const [dispatchingId, setDispatchingId] = React.useState<string | null>(null)

  const handleDispatchNow = React.useCallback(async (id: string) => {
    setDispatchingId(id)

    try {
      await fetch("/api/task-runs", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, action: "dispatch" }),
      })
    } finally {
      setDispatchingId(null)
    }
  }, [])

  return (
    <div className="px-4 lg:px-6">
      <CardFrame>
        <CardFrameHeader>
          <CardFrameTitle>Latest Task Runs</CardFrameTitle>
          <CardFrameDescription>
            Recent scheduled and in-flight runs across your agents.
          </CardFrameDescription>
          <CardFrameAction>
            <Badge variant="secondary" size="sm" className="font-mono">
              {taskRuns.length} {taskRuns.length === 1 ? "run" : "runs"}
            </Badge>
          </CardFrameAction>
        </CardFrameHeader>
        <Card className="overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/40">
              <TableRow>
                <TableHead className="pl-4 font-mono text-[11px] uppercase tracking-wider">Task</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-wider">Agent</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-wider">Status</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-wider">Mode</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-wider">Scheduled</TableHead>
                <TableHead className="font-mono text-[11px] uppercase tracking-wider">Duration</TableHead>
                <TableHead className="pr-4 text-right font-mono text-[11px] uppercase tracking-wider">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {taskRuns.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                    No task runs yet. Create your first task from the header or sidebar.
                  </TableCell>
                </TableRow>
              ) : (
                taskRuns.map((run) => {
                  const canDispatch =
                    run.status === "SCHEDULED" &&
                    run.schedulingMode !== "OBSERVED" &&
                    Boolean(run.slackChannelId)

                  return (
                    <TableRow key={run.id}>
                      <TableCell className="max-w-[360px] pl-4 font-medium" title={run.taskBody}>
                        <div className="truncate text-foreground">
                          {run.sessionTitle ?? run.taskBody}
                        </div>
                        {run.latestAgentMessage ? (
                          <div className="mt-1 truncate text-xs font-normal text-muted-foreground">
                            {run.latestAgentMessage}
                          </div>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" size="sm" className="font-mono">
                          @{run.agent?.alias ?? "unknown"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={run.status} size="sm" />
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" size="sm" className="font-mono">
                          {run.schedulingMode}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                        {formatDate(run.scheduledAt)}
                      </TableCell>
                      <TableCell className="font-mono text-xs tabular-nums">
                        {formatDuration(run.startedAt, run.completedAt)}
                      </TableCell>
                      <TableCell className="pr-4 text-right">
                        <div className="flex justify-end gap-1.5">
                          {canDispatch ? (
                            <Button
                              size="xs"
                              variant="outline"
                              disabled={dispatchingId === run.id}
                              onClick={() => handleDispatchNow(run.id)}
                            >
                              <SendIcon className="size-3" />
                              {dispatchingId === run.id ? "Sending..." : "Dispatch"}
                            </Button>
                          ) : null}
                          <Button
                            size="xs"
                            variant="outline"
                            onClick={() => onOpenDetails(run.id)}
                          >
                            <EyeIcon className="size-3" />
                            Details
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </Card>
      </CardFrame>
    </div>
  )
}
