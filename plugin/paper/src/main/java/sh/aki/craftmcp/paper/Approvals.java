package sh.aki.craftmcp.paper;

import com.google.gson.JsonObject;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.event.ClickEvent;
import org.bukkit.Bukkit;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Guard;
import sh.aki.craftmcp.common.Tool;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

/** Dangerous AI actions wait here until someone with craftmcp.approve answers in game or in the console. */
public final class Approvals implements Guard.Approver {

    private record Request(CompletableFuture<Boolean> answer, String summary) {
    }

    private final CraftMcpPlugin plugin;
    private final Map<String, Request> pending = new ConcurrentHashMap<>();

    public Approvals(CraftMcpPlugin plugin) {
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<Boolean> ask(CallContext ctx, Tool tool, JsonObject args) {
        String id = Integer.toString(ThreadLocalRandom.current().nextInt(1000, 10000));
        String summary = tool.name() + " " + (args.has("command") ? args.get("command").getAsString() : args.toString());
        CompletableFuture<Boolean> answer = new CompletableFuture<>();
        pending.put(id, new Request(answer, summary));
        int timeout = plugin.settings().approvalSeconds();
        Bukkit.getScheduler().runTask(plugin, () -> announce(id, ctx.client(), summary, timeout));
        Bukkit.getScheduler().runTaskLater(plugin, () -> {
            Request r = pending.remove(id);
            if (r != null && r.answer().complete(false)) {
                broadcast("approval.expired", id, summary);
            }
        }, timeout * 20L);
        return answer;
    }

    private void announce(String id, String client, String summary, int timeout) {
        for (CommandSender to : recipients()) {
            Component approve = plugin.messages().get(to, "approval.approve")
                    .clickEvent(ClickEvent.runCommand("/craftmcp approve " + id));
            Component deny = plugin.messages().get(to, "approval.deny")
                    .clickEvent(ClickEvent.runCommand("/craftmcp deny " + id));
            to.sendMessage(plugin.messages().get(to, "approval.request", client, summary, timeout, id));
            to.sendMessage(Component.text("  ").append(approve).append(Component.text("  ")).append(deny));
        }
    }

    /** @return false when there is no such request */
    public boolean answer(String id, boolean yes, CommandSender by) {
        Request r = pending.remove(id);
        if (r == null) {
            return false;
        }
        r.answer().complete(yes);
        plugin.getLogger().info(by.getName() + (yes ? " approved " : " denied ") + "AI action " + id + ": " + r.summary());
        broadcast(yes ? "approval.approved" : "approval.denied", by.getName(), r.summary());
        return true;
    }

    public void denyAll() {
        pending.values().forEach(r -> r.answer().complete(false));
        pending.clear();
    }

    private void broadcast(String key, Object... args) {
        recipients().forEach(to -> plugin.messages().send(to, key, args));
    }

    private static List<CommandSender> recipients() {
        List<CommandSender> list = new ArrayList<>();
        list.add(Bukkit.getConsoleSender());
        for (Player p : Bukkit.getOnlinePlayers()) {
            if (p.hasPermission("craftmcp.approve")) {
                list.add(p);
            }
        }
        return list;
    }
}
