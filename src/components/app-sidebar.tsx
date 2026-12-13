"use client"

import * as React from "react"
import {
  BotIcon,
  CalendarRangeIcon,
  ChartNoAxesCombinedIcon,
  Link2Icon,
  ListTodoIcon,
  PlusCircleIcon,
} from "lucide-react"

import { KronosMark } from "@/components/KronosMark"
import { NavUser } from "@/components/nav-user"
import { Badge } from "@/components/ui/badge"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

interface SidebarAgent {
  id: string
  name: string
  alias: string
  lastActiveAt: string | null
}

interface SidebarUser {
  name: string
  email: string
  avatar?: string | null
}

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  agents: SidebarAgent[]
  user: SidebarUser
  onCreateTask: () => void
  onOpenSettings: () => void
  activeSection: "overview" | "runs" | "calendar"
  onNavigateSection: (section: "overview" | "runs" | "calendar") => void
}

export function AppSidebar({
  agents,
  user,
  onCreateTask,
  onOpenSettings,
  activeSection,
  onNavigateSection,
  ...props
}: AppSidebarProps) {
  const onlineAgents = agents.filter((agent) => agent.lastActiveAt).length

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader className="border-b border-sidebar-border px-3 py-2.5">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="h-9 px-2" asChild>
              <a href="/dashboard" className="flex items-center gap-2.5">
                <span className="inline-flex size-7 items-center justify-center rounded-lg border border-border bg-background text-foreground shadow-xs/5">
                  <KronosMark className="size-4" />
                </span>
                <span className="font-heading text-sm font-semibold tracking-tight text-foreground">
                  Kronos
                </span>
                <Badge variant="outline" size="sm" className="ml-auto font-mono text-[10px]">
                  ACP
                </Badge>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton onClick={onCreateTask}>
                  <PlusCircleIcon />
                  <span>New Task</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeSection === "overview"}
                  onClick={() => onNavigateSection("overview")}
                >
                  <ChartNoAxesCombinedIcon />
                  <span>Overview</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeSection === "runs"}
                  onClick={() => onNavigateSection("runs")}
                >
                  <ListTodoIcon />
                  <span>Task Runs</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  isActive={activeSection === "calendar"}
                  onClick={() => onNavigateSection("calendar")}
                >
                  <CalendarRangeIcon />
                  <span>Calendar</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton asChild>
                  <a href="/api/slack/install">
                    <Link2Icon />
                    <span>Connect Slack</span>
                  </a>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup>
          <SidebarGroupLabel className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
            <span>Agents</span>
            <Badge variant="outline" size="sm" className="font-mono text-[10px]">
              {onlineAgents}/{agents.length} online
            </Badge>
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {agents.length === 0 ? (
                <SidebarMenuItem>
                  <SidebarMenuButton disabled>
                    <BotIcon />
                    <span>No agents registered</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ) : (
                agents.slice(0, 8).map((agent) => (
                  <SidebarMenuItem key={agent.id}>
                    <SidebarMenuButton>
                      <BotIcon />
                      <span className="flex w-full items-center justify-between gap-2">
                        <span className="truncate font-mono text-xs">@{agent.alias}</span>
                        <span
                          aria-hidden="true"
                          className={`size-1.5 shrink-0 rounded-full ${
                            agent.lastActiveAt ? "bg-emerald-500" : "bg-neutral-400"
                          }`}
                        />
                      </span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="border-t border-sidebar-border">
        <NavUser
          user={{
            name: user.name,
            email: user.email,
            avatar: user.avatar ?? "",
          }}
          onOpenSettings={onOpenSettings}
        />
      </SidebarFooter>
    </Sidebar>
  )
}
