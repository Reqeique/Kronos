const Database = require("better-sqlite3");
const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcryptjs");

const db = new Database("./prisma/dev.db");

function toIso(ms) {
  return new Date(ms).toISOString();
}

try {
  console.log("Clearing existing TaskRuns and Agents...");
  db.prepare("DELETE FROM TaskRun").run();
  db.prepare("DELETE FROM Agent").run();

  let user = db.prepare("SELECT * FROM User WHERE email = ?").get("demo@example.com");
  const hash = bcrypt.hashSync("password", 12);
  const nowIso = new Date().toISOString();

  if (!user) {
    user = { id: uuidv4() };
    db.prepare(
      "INSERT INTO User (id, email, name, passwordHash, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(user.id, "demo@example.com", "Demo User", hash, nowIso, nowIso);
  } else {
    db.prepare("UPDATE User SET passwordHash = ?, updatedAt = ? WHERE id = ?").run(hash, nowIso, user.id);
  }

  const userId = user.id;
  const agentsData = [
    { name: "OpenCode", alias: "oc", agentType: "CUSTOM" },
    { name: "Code Reviewer", alias: "reviewer", agentType: "CUSTOM" },
    { name: "Gemini CLI", alias: "gemini-cli", agentType: "CUSTOM" },
    { name: "Claude Code", alias: "claude-code", agentType: "CUSTOM" },
    { name: "Release Helper", alias: "release", agentType: "CUSTOM" },
  ];

  const insertAgentStmt = db.prepare(
    "INSERT INTO Agent (id, userId, name, alias, agentType, connectionTier, lastActiveAt, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, 'WEBHOOK', ?, ?, ?)"
  );

  const createdAgents = agentsData.map((agent, idx) => {
    const id = uuidv4();
    const activeAt = toIso(Date.now() - idx * 35 * 60 * 1000);
    insertAgentStmt.run(id, userId, agent.name, agent.alias, agent.agentType, activeAt, nowIso, nowIso);
    return { id, ...agent };
  });

  const baseTasks = [
    {
      body: "Validate webhook replay protection rules in @src/app/api/webhook/complete/route.ts and @src/lib/bridgeToken.ts.",
      msg: "Verified HMAC signature window and nonce replay rejection across 14 test vectors.",
    },
    {
      body: "Review PR #241 across @src/lib/taskRunLifecycle.ts and leave release-risk notes.",
      msg: "Checking state transition guards for TIMED_OUT -> COMPLETED edge cases.",
    },
    {
      body: "Run dependency drift audit against @package.json and @prisma/schema.prisma.",
      msg: "0 critical advisories; 2 minor transitive updates flagged for next sprint.",
    },
    {
      body: "Verify globalThis eventBus singleton behavior across @src/lib/eventBus.ts and @src/app/api/events/route.ts.",
      msg: "Confirmed single listener registry across worker bundles with zero dropped frames.",
    },
    {
      body: "Benchmark timer drift in @src/lib/schedulerHeap.ts and @src/lib/scheduler.ts under 200 concurrent runs.",
      msg: "Median dispatch latency 18ms; p99 under 45ms.",
    },
    {
      body: "Test streamable HTTP reconnect and polling fallback in @cli/kronos.js.",
      msg: "Exponential backoff capped at 15s; clean session resume verified.",
    },
    {
      body: "Verify standalone binary build targets in @scripts/build-bin.sh and @docs/RELEASE.md.",
      msg: "Linux x64, macOS arm64/x64, and Windows x64 checksums validated.",
    },
    {
      body: "Inspect credential callback logs in @src/lib/auth.ts and summarize anomalies.",
      msg: "All 401s traced to expired local bridge tokens; zero credential leaks.",
    },
    {
      body: "Summarize stalled runs and propose timeout adjustments across @src/lib/recurringTasks.ts.",
      msg: "Tagged 3 recurring jobs for 45m timeout ceiling.",
    },
    {
      body: "Reconstruct ACP event trace and Slack dispatch timestamps for run-482.",
      msg: "Timeline exported with 6 correlated ACP session events.",
    },
  ];

  const insertTaskStmt = db.prepare(
    "INSERT INTO TaskRun (id, userId, agentId, taskBody, status, schedulingMode, scheduledAt, dispatchedAt, startedAt, completedAt, slackMessageTs, timeoutMinutes, pauseCount, totalWaitDuration, totalActiveDuration, failureReason, latestAgentMessage, completionPath, createdAt, updatedAt) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );

  const now = Date.now();
  const start = now - 14 * 24 * 60 * 60 * 1000;
  let taskCount = 0;

  for (const [agentIndex, agent] of createdAgents.entries()) {
    for (let i = 0; i < 14; i++) {
      const slot = agentIndex * 14 + i;
      const scheduledMs = start + slot * 3 * 60 * 60 * 1000;
      const spec = baseTasks[(slot + agentIndex) % baseTasks.length];
      const past = scheduledMs <= now;
      const schedulingMode = slot % 3 === 1 ? "SUPERVISED" : "AUTONOMOUS";

      let status = "SCHEDULED";
      let dispatchedAt = null;
      let startedAt = null;
      let completedAt = null;
      let failureReason = null;
      let latestAgentMessage = null;
      let completionPath = null;
      let pauseCount = 0;
      let totalWaitDuration = 0;
      let totalActiveDuration = 0;

      if (past) {
        const mod = slot % 10;
        if (mod <= 5) {
          status = "COMPLETED";
          latestAgentMessage = spec.msg;
        } else if (mod === 6) {
          status = "FAILED";
          failureReason = "Rate limit on upstream ACP model provider";
          latestAgentMessage = "Retried 3x before halting session.";
        } else if (mod === 7) {
          status = "TIMED_OUT";
          failureReason = "Worker exceeded 60m timeout window";
          latestAgentMessage = "Session paused waiting on tool approval.";
        } else if (mod === 8) {
          status = "WAITING";
          pauseCount = 1;
          totalWaitDuration = 11 * 60;
          latestAgentMessage = "Awaiting operator confirmation in Slack thread.";
        } else {
          status = "IN_PROGRESS";
          latestAgentMessage = spec.msg;
        }

        const dispatchMs = scheduledMs + 2 * 60 * 1000;
        const startMs = dispatchMs + 10 * 1000;
        dispatchedAt = toIso(dispatchMs);
        startedAt = toIso(startMs);
        completionPath = status === "COMPLETED" ? "WEBHOOK" : null;

        if (status === "COMPLETED" || status === "FAILED" || status === "TIMED_OUT") {
          const finishMs = startMs + (12 + (slot % 18)) * 60 * 1000;
          completedAt = toIso(finishMs);
          totalActiveDuration = Math.round((finishMs - startMs) / 1000);
        } else {
          totalActiveDuration = 15 * 60;
        }
      }

      const createdAt = toIso(scheduledMs - 60 * 60 * 1000);
      const updatedAt = completedAt || startedAt || dispatchedAt || toIso(scheduledMs);

      insertTaskStmt.run(
        uuidv4(),
        userId,
        agent.id,
        spec.body,
        status,
        schedulingMode,
        toIso(scheduledMs),
        dispatchedAt,
        startedAt,
        completedAt,
        `demo-${slot}`,
        60,
        pauseCount,
        totalWaitDuration,
        totalActiveDuration,
        failureReason,
        latestAgentMessage,
        completionPath,
        createdAt,
        updatedAt
      );
      taskCount += 1;
    }
  }

  console.log(`Seeded ${createdAgents.length} agents and ${taskCount} task runs over the last two weeks.`);
  console.log("Demo login: demo@example.com / password");
} catch (err) {
  console.error("Error setting up DB:", err);
} finally {
  db.close();
}
