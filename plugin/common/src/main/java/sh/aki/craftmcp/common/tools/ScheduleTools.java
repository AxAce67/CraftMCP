package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.CommandPolicy;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.ToolResult;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentSkipListMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ScheduledFuture;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.BooleanSupplier;
import java.util.function.Consumer;
import java.util.logging.Logger;

/**
 * Runs a command later, once or again and again, and can warn players before it (for a restart). Jobs are saved to a
 * file and come back after a restart; a one-time job whose time passed while the server was off is dropped, and a
 * repeating one moves on to its next time. A dangerous command is approved when it is scheduled.
 */
public final class ScheduleTools {

    /** Seconds before the run at which players are warned. */
    private static final int[] WARN_AT = {1800, 900, 600, 300, 60, 30, 10, 5, 4, 3, 2, 1};
    private static final int MAX_JOBS = 20;

    private record Job(int id, String command, String client, long runAt, int repeatMinutes, String announce,
                       List<ScheduledFuture<?>> futures) {
    }

    private final long minute;
    private final Tool command;
    private final Consumer<String> broadcast;
    private final Logger log;
    private final ScheduledExecutorService timer = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "CraftMCP schedule");
        t.setDaemon(true);
        return t;
    });
    private final Map<Integer, Job> jobs = new ConcurrentSkipListMap<>();
    private final AtomicInteger ids = new AtomicInteger();
    private final java.nio.file.Path store;

    /** What is saved of a job. */
    private record Saved(int id, String command, String client, long runAt, int repeatMinutes, String announce) {
    }

    /**
     * @param command   the run_command tool, used to run the jobs
     * @param broadcast sends a message to every player
     */
    public ScheduleTools(Tool command, Consumer<String> broadcast, Logger log, java.nio.file.Path store) {
        this(command, broadcast, log, 60_000L, store);
    }

    /** For tests: how long a "minute" is. */
    ScheduleTools(Tool command, Consumer<String> broadcast, Logger log, long minuteMillis, java.nio.file.Path store) {
        this.minute = minuteMillis;
        this.command = command;
        this.broadcast = broadcast;
        this.log = log;
        this.store = store;
        load();
    }

    private volatile BooleanSupplier allowed = () -> true;

    private static final com.google.gson.Gson GSON = new com.google.gson.Gson();

    private void load() {
        if (store == null || !java.nio.file.Files.exists(store)) {
            return;
        }
        Saved[] saved;
        try {
            saved = GSON.fromJson(java.nio.file.Files.readString(store), Saved[].class);
        } catch (java.io.IOException | com.google.gson.JsonParseException e) {
            log.warning("Could not read the scheduled commands from " + store + ": " + e.getMessage());
            return;
        }
        long now = System.currentTimeMillis();
        for (Saved j : saved == null ? new Saved[0] : saved) {
            ids.accumulateAndGet(j.id(), Math::max);
            long runAt = j.runAt();
            if (runAt < now && j.repeatMinutes() <= 0) {
                log.warning("Dropped scheduled AI command #" + j.id() + " (" + j.command() + "): its time "
                        + time(runAt) + " UTC passed while the server was off");
                continue;
            }
            while (runAt < now) {
                runAt += j.repeatMinutes() * minute;
            }
            Job job = new Job(j.id(), j.command(), j.client(), runAt, j.repeatMinutes(), j.announce(), new ArrayList<>());
            jobs.put(job.id(), job);
            start(job);
        }
        if (!jobs.isEmpty()) {
            log.info("Scheduled AI commands back after the restart: " + jobs.size());
        }
        save();
    }

    private synchronized void save() {
        if (store == null) {
            return;
        }
        try {
            if (jobs.isEmpty()) {
                java.nio.file.Files.deleteIfExists(store);
                return;
            }
            java.nio.file.Files.createDirectories(store.getParent());
            java.nio.file.Path part = store.resolveSibling(store.getFileName() + ".part");
            java.nio.file.Files.writeString(part, GSON.toJson(jobs.values().stream().map(j -> new Saved(j.id(),
                    j.command(), j.client(), j.runAt(), j.repeatMinutes(), j.announce())).toList()));
            java.nio.file.Files.move(part, store, java.nio.file.StandardCopyOption.REPLACE_EXISTING,
                    java.nio.file.StandardCopyOption.ATOMIC_MOVE);
        } catch (java.io.IOException e) {
            log.warning("Could not save the scheduled commands: " + e.getMessage());
        }
    }

    public List<Tool> tools() {
        return List.of(new Schedule(), new ListJobs(), new Cancel());
    }

    /** Asked when a job comes due: whether the server's mode still lets a command run. */
    public void allowedWhen(BooleanSupplier allowed) {
        this.allowed = allowed;
    }

    public void shutdown() {
        timer.shutdownNow();
        jobs.clear();
    }

    private static String commandOf(JsonObject args) {
        String c = CommandPolicy.clean(Schema.string(args, "command", ""));
        if (c.isEmpty()) {
            throw new IllegalArgumentException("command is empty");
        }
        return c;
    }

    private static String in(long seconds) {
        if (seconds >= 120) {
            return seconds / 60 + " minutes";
        }
        if (seconds >= 60) {
            return "1 minute";
        }
        return seconds + (seconds == 1 ? " second" : " seconds");
    }

    private void start(Job job) {
        long delay = Math.max(0, job.runAt() - System.currentTimeMillis());
        if (job.announce() != null) {
            for (int w : WARN_AT) {
                long at = delay - w * minute / 60;
                if (at >= 0) {
                    String text = job.announce().contains("{time}") ? job.announce().replace("{time}", in(w))
                            : job.announce() + " (" + in(w) + ")";
                    job.futures().add(timer.schedule(() -> {
                        if (allowed.getAsBoolean()) {
                            broadcast.accept(text);
                        }
                    }, at, TimeUnit.MILLISECONDS));
                }
            }
        }
        job.futures().add(timer.schedule(() -> run(job), delay, TimeUnit.MILLISECONDS));
    }

    private void run(Job job) {
        if (job.repeatMinutes() > 0 && jobs.containsKey(job.id())) {
            Job next = new Job(job.id(), job.command(), job.client(),
                    System.currentTimeMillis() + job.repeatMinutes() * minute, job.repeatMinutes(), job.announce(),
                    new ArrayList<>());
            jobs.put(job.id(), next);
            start(next);
        } else {
            jobs.remove(job.id());
        }
        save();
        if (!allowed.getAsBoolean()) {
            log.warning("Skipped scheduled AI command #" + job.id() + " (" + job.command() + "): the server is now in"
                    + " the look-only mode");
            return;
        }
        JsonObject args = new JsonObject();
        args.addProperty("command", job.command());
        log.info("Running scheduled AI command #" + job.id() + " (" + job.client() + "): " + job.command());
        try {
            command.call(args, new CallContext("schedule-" + job.id(), job.client())).whenComplete((r, e) -> {
                if (e != null || (r != null && r.error())) {
                    log.warning("Scheduled AI command #" + job.id() + " failed: " + (e != null ? e : r.text()));
                }
            });
        } catch (RuntimeException e) {
            log.warning("Scheduled AI command #" + job.id() + " failed: " + e);
        }
    }

    private final class Schedule extends SimpleTool {
        Schedule() {
            super("schedule_command", Level.COMMAND, "Runs a console command later, once or every so many minutes,"
                    + " optionally warning the players before it (e.g. a restart: command \"stop\", minutes 10,"
                    + " announce \"The server restarts in {time}\"). Dangerous commands are approved now, when"
                    + " scheduled. Jobs are kept across restarts; a one-time job whose time passed while the server was off is"
                    + " dropped.", Schema.object()
                    .string("command", "The command, without the leading slash.", true)
                    .integer("minutes", "Minutes from now (1 to 1440).", true)
                    .integer("repeat_minutes", "Run again every this many minutes (default: once).", false)
                    .string("announce", "A message players see before it runs, at 30, 15, 10, 5 and 1 minutes and the"
                            + " last seconds. {time} becomes the time left.", false)
                    .build());
        }

        @Override
        public Level level(JsonObject args) {
            commandOf(args);
            return command.level(args);
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String c = commandOf(args);
            int minutes = Schema.integer(args, "minutes", 0);
            int repeat = Math.max(0, Schema.integer(args, "repeat_minutes", 0));
            if (minutes < 1 || minutes > 1440) {
                return CompletableFuture.completedFuture(ToolResult.error("minutes must be 1 to 1440"));
            }
            if (repeat > 0 && repeat < 5) {
                return CompletableFuture.completedFuture(ToolResult.error("repeat_minutes must be at least 5"));
            }
            if (jobs.size() >= MAX_JOBS) {
                return CompletableFuture.completedFuture(ToolResult.error("There are already " + MAX_JOBS
                        + " scheduled commands. Cancel some first."));
            }
            String announce = Schema.string(args, "announce", "").strip();
            Job job = new Job(ids.incrementAndGet(), c, context == null ? "?" : context.client(),
                    System.currentTimeMillis() + minutes * minute, repeat, announce.isEmpty() ? null : announce,
                    new ArrayList<>());
            jobs.put(job.id(), job);
            start(job);
            save();
            log.info("AI (" + job.client() + ") scheduled #" + job.id() + " in " + minutes + " min: " + c);
            return CompletableFuture.completedFuture(ToolResult.ok(String.format(Locale.ROOT,
                    "Scheduled #%d: \"%s\" at %s UTC (in %d minutes)%s%s.", job.id(), c, time(job.runAt()), minutes,
                    repeat > 0 ? ", then every " + repeat + " minutes" : "",
                    announce.isEmpty() ? "" : ", players are warned before it")));
        }
    }

    private final class ListJobs extends SimpleTool {
        ListJobs() {
            super("list_scheduled", Level.READ, "The commands scheduled with schedule_command.",
                    Schema.object().build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            if (jobs.isEmpty()) {
                return CompletableFuture.completedFuture(ToolResult.ok("Nothing is scheduled."));
            }
            StringBuilder s = new StringBuilder();
            for (Job j : jobs.values()) {
                s.append(String.format(Locale.ROOT, "#%d  %s UTC (in %s)  %s%s%s  - by %s%n", j.id(), time(j.runAt()),
                        in(Math.max(0, (j.runAt() - System.currentTimeMillis()) / 1000)), j.command(),
                        j.repeatMinutes() > 0 ? ", every " + j.repeatMinutes() + " min" : "",
                        j.announce() == null ? "" : ", announced", j.client()));
            }
            return CompletableFuture.completedFuture(ToolResult.ok(s.toString().strip()));
        }
    }

    private final class Cancel extends SimpleTool {
        Cancel() {
            super("cancel_scheduled", Level.COMMAND, "Cancels a scheduled command (see list_scheduled).",
                    Schema.object().integer("id", "The number of the job.", true).build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            Job j = jobs.remove(Schema.integer(args, "id", -1));
            if (j == null) {
                return CompletableFuture.completedFuture(ToolResult.error("There is no such job. See list_scheduled."));
            }
            j.futures().forEach(f -> f.cancel(false));
            save();
            log.info("AI (" + (context == null ? "?" : context.client()) + ") cancelled scheduled #" + j.id());
            if (j.announce() != null) {
                broadcast.accept("Cancelled.");
            }
            return CompletableFuture.completedFuture(ToolResult.ok("Cancelled #" + j.id() + ": " + j.command()));
        }
    }

    private static String time(long millis) {
        return Instant.ofEpochMilli(millis).toString().substring(0, 16).replace('T', ' ');
    }
}
