package sh.aki.craftmcp.mod.tools;

import sh.aki.craftmcp.mod.Ids;
import sh.aki.craftmcp.mod.People;
import com.google.gson.JsonObject;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.players.PlayerList;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;
import sh.aki.craftmcp.mod.Platform;
import sh.aki.craftmcp.mod.Server;

import java.lang.management.GarbageCollectorMXBean;
import java.lang.management.ManagementFactory;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;
import java.util.function.Function;
import java.util.stream.Stream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

/** What the server is and how it is doing: status, performance, players, mods and who may join. */
public final class InfoTools {

    private final Server server;
    private final Platform platform;

    public InfoTools(Server server, Platform platform) {
        this.server = server;
        this.platform = platform;
    }

    public List<Tool> tools() {
        return List.of(
                tool("server_status", "Server software and version, TPS and tick time, players, worlds and memory.",
                        this::status),
                tool("performance", "Tick time of the last 100 ticks (median, 95th percentile, worst), garbage"
                        + " collection, CPU load and threads. A tick over 50 ms means lag.", this::performance),
                tool("list_players", "Online players with their dimension, position, game mode and ping.",
                        this::players),
                new ListMods(),
                tool("access_lists", "Who may join and who is in charge: whether the whitelist is on and who is on"
                        + " it, the operators and the bans.", this::access));
    }

    private Tool tool(String name, String description, Function<MinecraftServer, String> work) {
        return new SimpleTool(name, Level.READ, description, Schema.object().build()) {
            @Override
            public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
                return server.supply(() -> ToolResult.ok(work.apply(server.get())));
            }
        };
    }

    private static double tps(MinecraftServer s) {
        double mspt = s.getAverageTickTimeNanos() / 1_000_000.0;
        return Math.min(20.0, mspt <= 0 ? 20.0 : 1000.0 / Math.max(50.0, mspt));
    }

    private String status(MinecraftServer s) {
        StringBuilder b = new StringBuilder();
        b.append("Minecraft ").append(s.getServerVersion()).append(" on ").append(s.getServerModName())
                .append(" (").append(platform.loaderVersion()).append(")\n");
        b.append(String.format(Locale.ROOT, "TPS %.1f, average tick %.1f ms%n", tps(s), s.getAverageTickTimeNanos() / 1_000_000.0));
        b.append("Players: ").append(s.getPlayerCount()).append(" / ").append(s.getMaxPlayers()).append('\n');
        b.append("MOTD: ").append(s.getMotd()).append('\n');
        b.append("Dimensions: ");
        List<String> dims = new ArrayList<>();
        for (ServerLevel l : s.getAllLevels()) {
            dims.add(Ids.id(l.dimension()) + " (" + l.getChunkSource().getLoadedChunksCount() + " chunks loaded)");
        }
        b.append(String.join(", ", dims)).append('\n');
        Runtime rt = Runtime.getRuntime();
        b.append(String.format(Locale.ROOT, "Memory: %d / %d MB used, %d MB max%n",
                (rt.totalMemory() - rt.freeMemory()) >> 20, rt.totalMemory() >> 20, rt.maxMemory() >> 20));
        b.append("Mods: ").append(platform.mods().size());
        return b.toString();
    }

    private String performance(MinecraftServer s) {
        StringBuilder b = new StringBuilder();
        long[] ticks = s.getTickTimesNanos().clone();
        ticks = Arrays.stream(ticks).filter(t -> t > 0).sorted().toArray();
        b.append(String.format(Locale.ROOT, "TPS %.1f%n", tps(s)));
        if (ticks.length > 0) {
            int over = (int) Arrays.stream(ticks).filter(t -> t > 50_000_000L).count();
            b.append(String.format(Locale.ROOT,
                    "Tick time over the last %d ticks: median %.1f ms, 95th percentile %.1f ms, worst %.1f ms; %d over 50 ms%n",
                    ticks.length, ticks[ticks.length / 2] / 1e6, ticks[(int) Math.min(ticks.length - 1, Math.floor(ticks.length * 0.95))] / 1e6,
                    ticks[ticks.length - 1] / 1e6, over));
        }
        Runtime rt = Runtime.getRuntime();
        b.append(String.format(Locale.ROOT, "Memory: %d / %d MB used, %d MB max%n",
                (rt.totalMemory() - rt.freeMemory()) >> 20, rt.totalMemory() >> 20, rt.maxMemory() >> 20));
        long uptime = Math.max(1, ManagementFactory.getRuntimeMXBean().getUptime());
        b.append("Garbage collection since start:\n");
        for (GarbageCollectorMXBean gc : ManagementFactory.getGarbageCollectorMXBeans()) {
            if (gc.getCollectionCount() >= 0) {
                b.append(String.format(Locale.ROOT, "  %s: %d runs, %.1f s in total (%.2f%% of uptime)%n",
                        gc.getName(), gc.getCollectionCount(), gc.getCollectionTime() / 1000.0, 100.0 * gc.getCollectionTime() / uptime));
            }
        }
        if (ManagementFactory.getOperatingSystemMXBean() instanceof com.sun.management.OperatingSystemMXBean os) {
            b.append(String.format(Locale.ROOT, "CPU cores: %d, load: server process %.0f%%, whole machine %.0f%%%n",
                    os.getAvailableProcessors(), 100 * Math.max(0, os.getProcessCpuLoad()), 100 * Math.max(0, os.getCpuLoad())));
        }
        b.append("Threads: ").append(ManagementFactory.getThreadMXBean().getThreadCount());
        return b.toString();
    }

    private String players(MinecraftServer s) {
        List<ServerPlayer> all = s.getPlayerList().getPlayers();
        if (all.isEmpty()) {
            return "Nobody is online.";
        }
        StringBuilder b = new StringBuilder(all.size() + " online:\n");
        for (ServerPlayer p : all) {
            b.append(String.format(Locale.ROOT, "%s  %s %d %d %d  %s  %d ms%n", People.name(p),
                    Ids.id(p.level().dimension()), p.getBlockX(), p.getBlockY(), p.getBlockZ(),
                    p.gameMode.getGameModeForPlayer().getName(), p.connection.latency()));
        }
        return b.toString().strip();
    }

    /** Like list_plugins on Paper: every mod, or one mod's details and its config files. */
    private final class ListMods extends SimpleTool {
        ListMods() {
            super("list_mods", Level.READ, "Installed mods with their version. With a mod id or name: its description,"
                    + " authors, dependencies, jar file and its config files in config/. Use it before running a"
                    + " mod's commands or editing its config.", Schema.object()
                    .string("name", "A mod id or name for its details (case-insensitive).", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String name = Schema.string(args, "name", "").trim();
            List<Platform.ModInfo> mods = new ArrayList<>(platform.mods());
            mods.sort(Comparator.comparing(Platform.ModInfo::id));
            if (name.isEmpty()) {
                StringBuilder b = new StringBuilder(mods.size() + " mods:\n");
                for (Platform.ModInfo m : mods) {
                    b.append("  ").append(m.id()).append(' ').append(m.version());
                    if (!m.name().equalsIgnoreCase(m.id())) {
                        b.append(" (").append(m.name()).append(')');
                    }
                    if (m.description() != null && !m.description().isBlank()) {
                        b.append(" - ").append(shorten(m.description(), 100));
                    }
                    b.append('\n');
                }
                return CompletableFuture.completedFuture(ToolResult.ok(b.toString().strip()));
            }
            Platform.ModInfo m = mods.stream().filter(x -> x.id().equalsIgnoreCase(name) || x.name().equalsIgnoreCase(name))
                    .findFirst().orElse(null);
            if (m == null) {
                return CompletableFuture.completedFuture(ToolResult.error("No mod named " + name
                        + ". Call list_mods without a name to see them all."));
            }
            StringBuilder b = new StringBuilder();
            b.append(m.name()).append(' ').append(m.version()).append(" (id ").append(m.id()).append(")\n");
            line(b, "Description", m.description());
            line(b, "Authors", String.join(", ", m.authors()));
            line(b, "Depends on", String.join(", ", m.depends()));
            Path root = platform.gameDir().toAbsolutePath().normalize();
            if (m.file() != null) {
                line(b, "Jar", rel(root, m.file()));
            }
            List<String> configs = new ArrayList<>();
            Path dir = platform.configDir();
            String id = m.id().toLowerCase(Locale.ROOT);
            try (Stream<Path> files = Files.exists(dir) ? Files.list(dir) : Stream.empty()) {
                files.filter(f -> f.getFileName().toString().toLowerCase(Locale.ROOT).startsWith(id))
                        .sorted().forEach(f -> configs.add(rel(root, f) + (Files.isDirectory(f) ? "/" : "")));
            } catch (IOException e) {
                // no config folder to look in
            }
            b.append("Config: ").append(configs.isEmpty() ? "nothing in config/ named after it" : String.join(", ", configs));
            return CompletableFuture.completedFuture(ToolResult.ok(b.toString()));
        }
    }

    private static String rel(Path root, Path f) {
        Path a = f.toAbsolutePath().normalize();
        return (a.startsWith(root) ? root.relativize(a) : a).toString().replace('\\', '/');
    }

    private static void line(StringBuilder s, String label, String value) {
        if (value != null && !value.isBlank()) {
            s.append(label).append(": ").append(value).append('\n');
        }
    }

    private static String shorten(String text, int max) {
        String t = text.replaceAll("\\s+", " ").trim();
        return t.length() <= max ? t : t.substring(0, max - 1) + "…";
    }

    private String access(MinecraftServer s) {
        PlayerList list = s.getPlayerList();
        StringBuilder b = new StringBuilder();
        String[] white = list.getWhiteListNames();
        b.append("Whitelist: ").append(list.isUsingWhitelist() ? "on" : "off").append(" (").append(white.length)
                .append("): ").append(String.join(", ", white)).append('\n');
        String[] ops = list.getOpNames();
        b.append("Operators (").append(ops.length).append("): ").append(String.join(", ", ops)).append('\n');
        String[] bans = list.getBans().getUserList();
        b.append("Banned players (").append(bans.length).append("): ").append(String.join(", ", bans)).append('\n');
        String[] ips = list.getIpBans().getUserList();
        b.append("Banned addresses: ").append(ips.length);
        return b.toString();
    }
}
