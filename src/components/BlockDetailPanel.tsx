"use client";

import {
  AlertCircleIcon,
  CheckCircle2Icon,
  ClockIcon,
  FileCode2Icon,
  InfoIcon,
  PauseIcon,
  PlayIcon,
  TimerIcon,
  XIcon,
} from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";

interface TaskRun {
  id: string;
  agentId: string;
  taskBody: string;
  sessionTitle?: string | null;
  status: string;
  schedulingMode: string;
  scheduledAt: string;
  dispatchedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  timeoutMinutes: number;
  slackChannelId: string | null;
  webhookToken: string | null;
  pauseCount: number;
  totalActiveDuration: number;
  totalWaitDuration: number;
  failureReason: string | null;
  latestAgentMessage: string | null;
  completionPath: string | null;
  agent?: { alias: string; name: string };
}

interface BlockDetailPanelProps {
  taskRun: TaskRun;
  onClose: () => void;
}

const PATH_LABELS: Record<string, string> = {
  ACP: "ACP Protocol",
  WEBHOOK: "Webhook",
  SLACK_REACTION: "Slack Reaction",
};

function formatDuration(ms: number): string {
  const secs = Math.floor(ms / 1000);
  const mins = Math.floor(secs / 60);
  const hrs = Math.floor(mins / 60);
  if (hrs > 0) return `${hrs}h ${mins % 60}m`;
  if (mins > 0) return `${mins}m ${secs % 60}s`;
  return `${secs}s`;
}

function fmt(dateStr: string | null): string {
  if (!dateStr) return "-";
  return new Date(dateStr).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function extractMentions(body: string): string[] {
  const matches = body.match(/@[a-zA-Z0-9._/-]+/g) ?? [];
  return Array.from(new Set(matches));
}

export default function BlockDetailPanel({ taskRun, onClose }: BlockDetailPanelProps) {
  const alias = taskRun.agent?.alias ?? "unknown";
  const mentions = extractMentions(taskRun.taskBody);

  const actualDuration =
    taskRun.startedAt && taskRun.completedAt
      ? new Date(taskRun.completedAt).getTime() - new Date(taskRun.startedAt).getTime()
      : null;

  const activeDuration = taskRun.totalActiveDuration;
  const waitDuration = taskRun.totalWaitDuration;

  return (
    <div className="flex h-full w-full max-w-[390px] shrink-0 flex-col border-l border-border bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={taskRun.status} size="sm" />
          <Badge variant="secondary" size="sm" className="font-mono">
            {taskRun.schedulingMode}
          </Badge>
          <Badge variant="outline" size="sm" className="font-mono">
            @{alias}
          </Badge>
        </div>
        <Button variant="ghost" size="icon-xs" onClick={onClose} aria-label="Close panel">
          <XIcon />
        </Button>
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-5 p-5">
          <div className="space-y-2">
            {taskRun.sessionTitle ? (
              <h3 className="font-heading text-base font-semibold leading-snug text-foreground">
                {taskRun.sessionTitle}
              </h3>
            ) : null}
            <div className="rounded-xl border border-border bg-muted/40 p-3 text-sm leading-relaxed text-foreground">
              {taskRun.taskBody}
            </div>
          </div>

          {mentions.length > 0 ? (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                <FileCode2Icon className="size-3.5" aria-hidden="true" />
                <span>@ File Mentions</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {mentions.map((file) => (
                  <Badge key={file} variant="secondary" size="sm" className="font-mono">
                    {file}
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          <Separator />

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-border bg-muted/30 p-3">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Timeout
              </span>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-sm font-medium">
                <TimerIcon className="size-3.5 text-muted-foreground" />
                {taskRun.timeoutMinutes}m
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/30 p-3">
              <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                Completion Path
              </span>
              <div className="mt-1 font-mono text-sm font-medium">
                {taskRun.completionPath
                  ? (PATH_LABELS[taskRun.completionPath] ?? taskRun.completionPath)
                  : "Pending"}
              </div>
            </div>
            {taskRun.pauseCount > 0 ? (
              <div className="col-span-2 rounded-xl border border-border bg-muted/30 p-3">
                <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                  Pauses
                </span>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-sm font-medium">
                  <PauseIcon className="size-3.5 text-muted-foreground" />
                  {taskRun.pauseCount}
                </div>
              </div>
            ) : null}
          </div>

          <div className="space-y-2.5">
            <span className="font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Timeline
            </span>
            <div className="space-y-2 rounded-xl border border-border bg-muted/20 p-3">
              {[
                { label: "Scheduled", value: taskRun.scheduledAt, icon: ClockIcon },
                { label: "Dispatched", value: taskRun.dispatchedAt, icon: PlayIcon },
                { label: "Started", value: taskRun.startedAt, icon: PlayIcon },
                { label: "Completed", value: taskRun.completedAt, icon: CheckCircle2Icon },
              ].map(({ label, value, icon: Icon }) => (
                <div key={label} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Icon className="size-3.5" />
                    <span>{label}</span>
                  </div>
                  <span className="font-mono text-xs font-medium tabular-nums">
                    {fmt(value)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {actualDuration || activeDuration > 0 ? (
            <div className="space-y-2 rounded-xl border border-border bg-muted/30 p-3.5">
              {actualDuration ? (
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-muted-foreground">Total Duration</span>
                  <span className="font-mono text-sm font-semibold tabular-nums">
                    {formatDuration(actualDuration)}
                  </span>
                </div>
              ) : null}
              {taskRun.schedulingMode === "SUPERVISED" ? (
                <>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-muted-foreground">Active Compute</span>
                    <span className="font-mono text-xs font-medium tabular-nums">
                      {formatDuration(activeDuration)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-muted-foreground">Wait Time</span>
                    <span className="font-mono text-xs font-medium tabular-nums">
                      {formatDuration(waitDuration)}
                    </span>
                  </div>
                </>
              ) : null}
            </div>
          ) : null}

          {taskRun.failureReason ? (
            <div className="space-y-1.5 rounded-xl border border-destructive/25 bg-destructive/8 p-3.5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-destructive-foreground">
                <AlertCircleIcon className="size-3.5" />
                <span>Failure Reason</span>
              </div>
              <p className="text-xs leading-relaxed text-destructive-foreground">
                {taskRun.failureReason}
              </p>
            </div>
          ) : null}

          {taskRun.latestAgentMessage ? (
            <div className="space-y-1.5 rounded-xl border border-info/25 bg-info/8 p-3.5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-info-foreground">
                <InfoIcon className="size-3.5" />
                <span>Latest Agent Output</span>
              </div>
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground">
                {taskRun.latestAgentMessage}
              </p>
            </div>
          ) : null}

          {taskRun.webhookToken && taskRun.status === "DISPATCHED" ? (
            <div className="space-y-2 rounded-xl border border-info/25 bg-info/8 p-3.5">
              <div className="flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-info-foreground">
                <InfoIcon className="size-3.5" />
                <span>Webhook Token</span>
              </div>
              <code className="block w-full break-all rounded-lg border border-border bg-background px-2.5 py-2 font-mono text-[11px]">
                {taskRun.webhookToken}
              </code>
              <p className="text-[11px] text-muted-foreground">
                POST to <code>/api/webhook/complete</code> with this token.
              </p>
            </div>
          ) : null}
        </div>
      </ScrollArea>
    </div>
  );
}
