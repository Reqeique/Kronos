"use client";

import { useMemo, useState } from "react";
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type CalView = "timeGridDay" | "timeGridWeek" | "dayGridMonth";

export interface CalendarTaskEvent {
  id: string;
  title: string;
  start: string;
  end: string;
  status: string;
  alias: string;
  mode: string;
}

interface CalendarViewProps {
  events: CalendarTaskEvent[];
  view: CalView;
  onEventClick: (taskRunId: string) => void;
  onDateSelect: (start: Date, end: Date) => void;
}

type SessionTone = "info" | "success" | "warning" | "error" | "neutral";

const BLOCK_TONE_CLASSES: Record<
  SessionTone,
  { card: string; rail: string; meta: string }
> = {
  info: {
    card: "bg-blue-50/90 border-blue-200/90 hover:bg-blue-100/75 text-neutral-900 dark:bg-blue-950/45 dark:border-blue-800/70 dark:hover:bg-blue-950/70 dark:text-neutral-100",
    rail: "bg-blue-600 dark:bg-blue-500",
    meta: "text-blue-700 dark:text-blue-300",
  },
  success: {
    card: "bg-emerald-50/90 border-emerald-200/90 hover:bg-emerald-100/75 text-neutral-900 dark:bg-emerald-950/45 dark:border-emerald-800/70 dark:hover:bg-emerald-950/70 dark:text-neutral-100",
    rail: "bg-emerald-600 dark:bg-emerald-500",
    meta: "text-emerald-700 dark:text-emerald-300",
  },
  warning: {
    card: "bg-amber-50/95 border-amber-200/95 hover:bg-amber-100/80 text-neutral-900 dark:bg-amber-950/45 dark:border-amber-800/70 dark:hover:bg-amber-950/70 dark:text-neutral-100",
    rail: "bg-amber-500",
    meta: "text-amber-700 dark:text-amber-300",
  },
  error: {
    card: "bg-red-50/90 border-red-200/90 hover:bg-red-100/75 text-neutral-900 dark:bg-red-950/45 dark:border-red-800/70 dark:hover:bg-red-950/70 dark:text-neutral-100",
    rail: "bg-red-500",
    meta: "text-red-700 dark:text-red-300",
  },
  neutral: {
    card: "bg-neutral-50 border-neutral-200 hover:bg-neutral-100 text-neutral-900 dark:bg-neutral-900/70 dark:border-neutral-800 dark:hover:bg-neutral-800/80 dark:text-neutral-100",
    rail: "bg-neutral-700 dark:bg-neutral-400",
    meta: "text-neutral-600 dark:text-neutral-400",
  },
};

function statusToTone(status: string): SessionTone {
  switch (status.toUpperCase()) {
    case "IN_PROGRESS":
    case "DISPATCHED":
      return "info";
    case "COMPLETED":
      return "success";
    case "WAITING":
    case "TIMED_OUT":
      return "warning";
    case "FAILED":
      return "error";
    default:
      return "neutral";
  }
}

const WEEKDAY_LABELS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const HOURS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24];

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

function startOfWeekMonday(d: Date): Date {
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(startOfDay(d), diff);
}

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatHHMM(d: Date): string {
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatDuration(startMs: number, endMs: number): string {
  const mins = Math.max(1, Math.round((endMs - startMs) / 60000));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

interface ParsedEvent extends CalendarTaskEvent {
  startDate: Date;
  endDate: Date;
  tone: SessionTone;
}

interface PositionedEvent {
  event: ParsedEvent;
  topPercent: number;
  heightPercent: number;
  colIndex: number;
  colCount: number;
}

function layoutDayEvents(dayEvents: ParsedEvent[]): PositionedEvent[] {
  const sorted = [...dayEvents].sort(
    (a, b) => a.startDate.getTime() - b.startDate.getTime()
  );
  const items = sorted.map((event) => {
    const startHours = event.startDate.getHours() + event.startDate.getMinutes() / 60;
    const rawDurationHours =
      (event.endDate.getTime() - event.startDate.getTime()) / 3600000;
    const durationHours = Math.max(rawDurationHours, 0.75);
    const endHours = Math.min(24, startHours + durationHours);
    return {
      event,
      startHours,
      endHours,
      topPercent: (startHours / 24) * 100,
      heightPercent: ((endHours - startHours) / 24) * 100,
      colIndex: 0,
      colCount: 1,
    };
  });

  // Simple greedy column packing for overlapping events
  const clusters: (typeof items)[] = [];
  for (const item of items) {
    const lastCluster = clusters[clusters.length - 1];
    if (
      lastCluster &&
      lastCluster.some((other) => other.endHours > item.startHours)
    ) {
      lastCluster.push(item);
    } else {
      clusters.push([item]);
    }
  }

  for (const cluster of clusters) {
    const colEnds: number[] = [];
    for (const item of cluster) {
      let placed = -1;
      for (let c = 0; c < colEnds.length; c++) {
        if (colEnds[c] <= item.startHours) {
          placed = c;
          colEnds[c] = item.endHours;
          break;
        }
      }
      if (placed === -1) {
        placed = colEnds.length;
        colEnds.push(item.endHours);
      }
      item.colIndex = placed;
    }
    for (const item of cluster) {
      item.colCount = colEnds.length;
    }
  }

  return items;
}

export default function CalendarView({
  events,
  view,
  onEventClick,
  onDateSelect,
}: CalendarViewProps) {
  const [selectedAgent, setSelectedAgent] = useState<string>("All");
  const [anchorDate, setAnchorDate] = useState<Date>(() => startOfDay(new Date()));

  const today = useMemo(() => startOfDay(new Date()), []);
  const now = useMemo(() => new Date(), []);
  const nowPercent = ((now.getHours() + now.getMinutes() / 60) / 24) * 100;

  const timezoneLabel = useMemo(() => {
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZoneName: "short",
      }).formatToParts(new Date());
      return parts.find((p) => p.type === "timeZoneName")?.value ?? "UTC";
    } catch {
      return "UTC";
    }
  }, []);

  const parsedEvents = useMemo<ParsedEvent[]>(() => {
    const out: ParsedEvent[] = [];
    for (const ev of events) {
      const s = new Date(ev.start);
      const e = new Date(ev.end);
      if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) continue;
      out.push({
        ...ev,
        startDate: s,
        endDate: e.getTime() > s.getTime() ? e : new Date(s.getTime() + 30 * 60000),
        tone: statusToTone(ev.status),
      });
    }
    return out;
  }, [events]);

  const agentFilters = useMemo(() => {
    const unique = Array.from(
      new Set(parsedEvents.map((e) => `@${e.alias.replace(/^@/, "")}`))
    ).sort();
    return ["All", ...unique];
  }, [parsedEvents]);

  const visibleEvents = useMemo(() => {
    if (selectedAgent === "All") return parsedEvents;
    const clean = selectedAgent.replace(/^@/, "");
    return parsedEvents.filter((e) => e.alias.replace(/^@/, "") === clean);
  }, [parsedEvents, selectedAgent]);

  const navigate = (dir: -1 | 0 | 1) => {
    if (dir === 0) {
      setAnchorDate(startOfDay(new Date()));
      return;
    }
    if (view === "timeGridDay") {
      setAnchorDate((prev) => addDays(prev, dir));
    } else if (view === "timeGridWeek") {
      setAnchorDate((prev) => addDays(prev, dir * 7));
    } else {
      setAnchorDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + dir, 1));
    }
  };

  const daysToShow = useMemo(() => {
    if (view === "timeGridDay") return [anchorDate];
    if (view === "timeGridWeek") {
      const mon = startOfWeekMonday(anchorDate);
      return Array.from({ length: 7 }, (_, i) => addDays(mon, i));
    }
    const firstOfMonth = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), 1);
    const gridStart = startOfWeekMonday(firstOfMonth);
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  }, [anchorDate, view]);

  const rangeLabel = useMemo(() => {
    if (view === "timeGridDay") {
      return anchorDate.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
      });
    }
    if (view === "timeGridWeek") {
      const first = daysToShow[0];
      const last = daysToShow[daysToShow.length - 1];
      return `${formatShortDate(first)} – ${formatShortDate(last)}`;
    }
    return anchorDate.toLocaleDateString("en-US", {
      month: "long",
      year: "numeric",
    });
  }, [anchorDate, daysToShow, view]);

  const visibleInPeriodCount = useMemo(() => {
    const startMs = daysToShow[0].getTime();
    const endMs = addDays(daysToShow[daysToShow.length - 1], 1).getTime();
    return visibleEvents.filter(
      (e) => e.startDate.getTime() >= startMs && e.startDate.getTime() < endMs
    ).length;
  }, [daysToShow, visibleEvents]);

  return (
    <div className="flex flex-col">
      {/* Compact coss ui filter + navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <div
          className="flex flex-wrap items-center gap-1"
          role="group"
          aria-label="Filter by agent"
        >
          {agentFilters.map((agent) => {
            const active = selectedAgent === agent;
            return (
              <Button
                key={agent}
                type="button"
                size="xs"
                variant={active ? "secondary" : "ghost"}
                onClick={() => setSelectedAgent(agent)}
                aria-pressed={active}
                className={agent === "All" ? undefined : "font-mono"}
              >
                {agent}
              </Button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              onClick={() => navigate(-1)}
              aria-label="Previous period"
            >
              <ChevronLeftIcon className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="xs"
              variant="outline"
              onClick={() => navigate(0)}
            >
              Today
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              onClick={() => navigate(1)}
              aria-label="Next period"
            >
              <ChevronRightIcon className="size-3.5" />
            </Button>
          </div>

          <Badge variant="outline" size="sm" className="font-mono">
            {rangeLabel}
          </Badge>
          <Badge variant="secondary" size="sm" className="font-mono">
            {visibleInPeriodCount} {visibleInPeriodCount === 1 ? "session" : "sessions"}
          </Badge>
        </div>
      </div>

      {view === "dayGridMonth" ? (
        <div className="overflow-x-auto">
          <div className="min-w-[780px]">
            {/* Weekday header row */}
            <div className="grid grid-cols-7 border-b border-border bg-muted/40">
              {WEEKDAY_LABELS.map((day) => (
                <div
                  key={day}
                  className="border-r border-border py-2 text-center font-mono text-[11px] font-medium text-muted-foreground last:border-r-0"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* 6-week month grid */}
            <div className="grid grid-cols-7 bg-background">
              {daysToShow.map((day) => {
                const isCurrentMonth = day.getMonth() === anchorDate.getMonth();
                const isTodayCell = isSameDay(day, today);
                const dayEvents = visibleEvents
                  .filter((e) => isSameDay(e.startDate, day))
                  .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

                return (
                  <div
                    key={day.toISOString()}
                    onDoubleClick={() => {
                      const start = new Date(day);
                      start.setHours(9, 0, 0, 0);
                      const end = new Date(start.getTime() + 30 * 60000);
                      onDateSelect(start, end);
                    }}
                    className={`min-h-[126px] border-b border-r border-border p-2 transition-colors last:border-r-0 ${
                      isTodayCell
                        ? "bg-muted/25"
                        : !isCurrentMonth
                          ? "bg-muted/15 text-muted-foreground/60"
                          : ""
                    }`}
                  >
                    <div className="mb-1.5 flex items-center justify-between">
                      <span
                        className={
                          isTodayCell
                            ? "inline-flex size-6 items-center justify-center rounded-md bg-primary font-mono text-xs font-semibold text-primary-foreground"
                            : "font-mono text-xs font-medium"
                        }
                      >
                        {day.getDate()}
                      </span>
                      {dayEvents.length > 0 && (
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {dayEvents.length}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      {dayEvents.slice(0, 3).map((ev) => {
                        const tone = BLOCK_TONE_CLASSES[ev.tone];
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEventClick(ev.id);
                            }}
                            className={`relative flex w-full flex-col overflow-hidden rounded-md border px-2 py-1 text-left shadow-xs/5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tone.card}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`absolute inset-y-0 left-0 w-1 ${tone.rail}`}
                            />
                            <div className="flex items-center justify-between gap-1 pl-1">
                              <span
                                className={`font-mono text-[10px] font-medium tabular-nums ${tone.meta}`}
                              >
                                {formatHHMM(ev.startDate)}
                              </span>
                              <span className="truncate font-mono text-[10px] text-muted-foreground">
                                @{ev.alias.replace(/^@/, "")}
                              </span>
                            </div>
                            <p className="truncate pl-1 text-[11px] font-semibold leading-tight">
                              {ev.title}
                            </p>
                          </button>
                        );
                      })}
                      {dayEvents.length > 3 && (
                        <button
                          type="button"
                          onClick={() => onEventClick(dayEvents[3].id)}
                          className="pl-1 text-left font-mono text-[10px] font-medium text-muted-foreground hover:text-foreground"
                        >
                          +{dayEvents.length - 3} more
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <div className={view === "timeGridDay" ? "min-w-[420px]" : "min-w-[820px]"}>
            {/* Weekday header row */}
            <div
              className="grid border-b border-border bg-muted/40"
              style={{
                gridTemplateColumns: `60px repeat(${daysToShow.length}, minmax(0, 1fr))`,
              }}
            >
              <div className="flex items-center justify-center border-r border-border py-2.5 font-mono text-[11px] text-muted-foreground">
                {timezoneLabel}
              </div>
              {daysToShow.map((day) => {
                const isTodayCol = isSameDay(day, today);
                const shortDay = day
                  .toLocaleDateString("en-US", { weekday: "short" })
                  .toUpperCase();
                return (
                  <div
                    key={day.toISOString()}
                    className="flex items-center justify-center gap-2 border-r border-border py-2.5 last:border-r-0"
                  >
                    <span className="font-mono text-[11px] font-medium text-muted-foreground">
                      {shortDay}
                    </span>
                    <span
                      className={
                        isTodayCol
                          ? "inline-flex size-6 items-center justify-center rounded-md bg-primary font-mono text-xs font-semibold text-primary-foreground"
                          : "font-mono text-xs font-semibold text-foreground"
                      }
                    >
                      {day.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Scrollable 24-hour time-block canvas */}
            <div className="max-h-[640px] overflow-y-auto">
              <div
                className="relative grid h-[1080px] bg-background"
                style={{
                  gridTemplateColumns: `60px repeat(${daysToShow.length}, minmax(0, 1fr))`,
                }}
              >
                {/* Left hour gutter */}
                <div className="relative border-r border-border bg-muted/20">
                  {HOURS.map((hour) => {
                    const top = (hour / 24) * 100;
                    return (
                      <span
                        key={hour}
                        style={{ top: `${top}%` }}
                        className={`absolute right-2 font-mono text-[11px] text-muted-foreground tabular-nums ${
                          hour === 0
                            ? "translate-y-1.5"
                            : hour === 24
                              ? "-translate-y-4"
                              : "-translate-y-2"
                        }`}
                      >
                        {String(hour).padStart(2, "0")}:00
                      </span>
                    );
                  })}
                </div>

                {/* Day columns */}
                {daysToShow.map((day) => {
                  const isTodayCol = isSameDay(day, today);
                  const dayEvents = visibleEvents.filter((e) =>
                    isSameDay(e.startDate, day)
                  );
                  const laidOut = layoutDayEvents(dayEvents);

                  return (
                    <div
                      key={day.toISOString()}
                      onDoubleClick={(e) => {
                        const rect = e.currentTarget.getBoundingClientRect();
                        const ratio = Math.max(
                          0,
                          Math.min(1, (e.clientY - rect.top) / rect.height)
                        );
                        const mins = Math.floor((ratio * 24 * 60) / 30) * 30;
                        const start = new Date(day);
                        start.setHours(Math.floor(mins / 60), mins % 60, 0, 0);
                        const end = new Date(start.getTime() + 30 * 60000);
                        onDateSelect(start, end);
                      }}
                      className={`relative border-r border-border last:border-r-0 ${
                        isTodayCol ? "bg-muted/20" : ""
                      }`}
                    >
                      {/* Horizontal 2-hour dashed gridlines */}
                      {HOURS.slice(1, -1).map((hour) => {
                        const top = (hour / 24) * 100;
                        return (
                          <div
                            key={hour}
                            style={{ top: `${top}%` }}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-border"
                          />
                        );
                      })}

                      {/* Current-time line on today column */}
                      {isTodayCol && (
                        <div
                          style={{ top: `${nowPercent}%` }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 z-20 flex items-center"
                        >
                          <span className="-ml-1 size-2 rounded-full bg-info" />
                          <span className="h-[1.5px] w-full bg-info" />
                        </div>
                      )}

                      {/* Session event blocks */}
                      {laidOut.map(({ event, topPercent, heightPercent, colIndex, colCount }) => {
                        const tone = BLOCK_TONE_CLASSES[event.tone];
                        const widthPct = 100 / colCount;
                        const leftPct = colIndex * widthPct;
                        const timeRangeLabel = `${formatHHMM(event.startDate)}–${formatHHMM(event.endDate)}`;
                        const durationLabel = formatDuration(
                          event.startDate.getTime(),
                          event.endDate.getTime()
                        );

                        return (
                          <button
                            key={event.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onEventClick(event.id);
                            }}
                            style={{
                              top: `calc(${topPercent}% + 2px)`,
                              height: `max(44px, calc(${heightPercent}% - 4px))`,
                              left: `calc(${leftPct}% + 4px)`,
                              width: `calc(${widthPct}% - 8px)`,
                            }}
                            aria-label={`${event.title}, @${event.alias}, ${timeRangeLabel}`}
                            className={`group absolute z-10 flex flex-col justify-between overflow-hidden rounded-lg border px-2 py-1.5 text-left shadow-xs/5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${tone.card}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`absolute inset-y-0 left-0 w-1 ${tone.rail}`}
                            />

                            <div className="pl-1">
                              <div className="flex items-center justify-between gap-1">
                                <span
                                  className={`truncate font-mono text-[10px] font-medium tabular-nums ${tone.meta}`}
                                >
                                  {timeRangeLabel}
                                </span>
                                <span className="shrink-0 rounded bg-background/80 px-1 py-0.5 font-mono text-[10px] font-medium text-foreground tabular-nums">
                                  {durationLabel}
                                </span>
                              </div>

                              <p className="mt-1 text-xs font-semibold leading-snug line-clamp-2">
                                {event.title}
                              </p>
                            </div>

                            <div className="flex items-center justify-between gap-1 pl-1 pt-1">
                              <span className="truncate font-mono text-[10px] font-medium text-muted-foreground">
                                @{event.alias.replace(/^@/, "")}
                              </span>
                              <Badge
                                variant="outline"
                                size="sm"
                                className="hidden bg-background/90 font-mono text-[9px] sm:inline-flex"
                              >
                                {event.mode}
                              </Badge>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
