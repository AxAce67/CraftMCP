package sh.aki.craftmcp.fabric.tools;

import com.google.gson.JsonObject;
import net.fabricmc.loader.api.FabricLoader;
import net.fabricmc.loader.api.ModContainer;
import net.fabricmc.loader.api.metadata.ModMetadata;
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
import sh.aki.craftmcp.fabric.Server;

import java.lang.management.GarbageCollectorMXBean;
import java.lang.management.ManagementFactory;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;
import java.util.function.Function;

/** What the server is and how it is doing: status, performance, players, mods and who may join. */
public final class InfoTools {

    private final Server server;

    public InfoTools(Server server) {
        this.server = server;
    }

    public List<Tool> tools() {
        return List.of(
                tool("server_status", "Server software and version, TPS and tick time, players, worlds and memory.",
                        this::status),
                tool("performance", "Tick time of the last 100 ticks (median, 95th percentile, worst), garbage"
                        + " collection, CPU load and threads. A tick over 50 ms means lag.", this::performance),
                tool("list_players", "Online players with their dimension, position, game mode and ping.",
                        this::players),
                tool("list_mods", "Installed mods with their version (Fabric).", this::mods),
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
                .append(" (Fabric Loader ").append(FabricLoader.getInstance().getModContainer("fabricloader")
                        .map(m -> m.getMetadata().getVersion().getFriendlyString()).orElse("?")).append(")\n");
        b.append(String.format(Locale.ROOT, "TPS %.1f, average tick %.1f ms%n", tps(s), s.getAverageTickTimeNanos() / 1_000_000.0));
        b.append("Players: ").append(s.getPlayerCount()).append(" / ").append(s.getMaxPlayers()).append('\n');
        b.append("MOTD: ").append(s.getMotd()).append('\n');
        b.append("Dimensions: ");
        List<String> dims = new ArrayList<>();
        for (ServerLevel l : s.getAllLevels()) {
            dims.add(l.dimension().identifier() + " (" + l.getChunkSource().getLoadedChunksCount() + " chunks loaded)");
        }
        b.append(String.join(", ", dims)).append('\n');
        Runtime rt = Runtime.getRuntime();
        b.append(String.format(Locale.ROOT, "Memory: %d / %d MB used, %d MB max%n",
                (rt.totalMemory() - rt.freeMemory()) >> 20, rt.totalMemory() >> 20, rt.maxMemory() >> 20));
        b.append("Mods: ").append(FabricLoader.getInstance().getAllMods().size());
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
            b.append(String.format(Locale.ROOT, "%s  %s %d %d %d  %s  %d ms%n", p.getGameProfile().name(),
                    p.level().dimension().identifier(), p.getBlockX(), p.getBlockY(), p.getBlockZ(),
                    p.gameMode().getName(), p.connection.latency()));
        }
        return b.toString().strip();
    }

    private String mods(MinecraftServer s) {
        List<ModContainer> mods = new ArrayList<>(FabricLoader.getInstance().getAllMods());
        mods.removeIf(m -> m.getContainingMod().isPresent()
                || List.of("java", "minecraft", "fabricloader", "mixinextras").contains(m.getMetadata().getId()));
        mods.sort(Comparator.comparing(m -> m.getMetadata().getId()));
        StringBuilder b = new StringBuilder(mods.size() + " mods:\n");
        for (ModContainer m : mods) {
            ModMetadata md = m.getMetadata();
            b.append(md.getId()).append(' ').append(md.getVersion().getFriendlyString());
            if (!md.getName().equalsIgnoreCase(md.getId())) {
                b.append(" (").append(md.getName()).append(')');
            }
            b.append('\n');
        }
        return b.toString().strip();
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
