package sh.aki.craftmcp.paper;

import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.event.ClickEvent;
import org.bukkit.Bukkit;
import org.bukkit.command.CommandSender;
import org.bukkit.entity.Player;
import sh.aki.craftmcp.common.ApprovalQueue;

import java.util.ArrayList;
import java.util.List;

/** Approval requests shown in game (with clickable answers) and in the console. */
public final class Approvals extends ApprovalQueue {

    private final CraftMcpPlugin plugin;

    public Approvals(CraftMcpPlugin plugin) {
        this.plugin = plugin;
    }

    @Override
    protected int timeoutSeconds() {
        return plugin.settings().approvalSeconds();
    }

    @Override
    protected void later(Runnable task, long millis) {
        sh.aki.craftmcp.paper.Tasks.later(plugin, task, Math.max(1, millis / 50));
    }

    @Override
    protected void announce(String id, String client, String summary, int timeout) {
        onMain(() -> {
            for (CommandSender to : recipients()) {
                Component approve = plugin.messages().get(to, "approval.approve")
                        .clickEvent(ClickEvent.runCommand("/craftmcp approve " + id));
                Component deny = plugin.messages().get(to, "approval.deny")
                        .clickEvent(ClickEvent.runCommand("/craftmcp deny " + id));
                to.sendMessage(plugin.messages().get(to, "approval.request", client, summary, timeout, id));
                to.sendMessage(Component.text("  ").append(approve).append(Component.text("  ")).append(deny));
            }
        });
    }

    @Override
    protected void broadcast(String key, Object... args) {
        onMain(() -> recipients().forEach(to -> plugin.messages().send(to, key, args)));
    }

    @Override
    protected void log(String line) {
        plugin.getLogger().info(line);
    }

    /** @return false when there is no such request */
    public boolean answer(String id, boolean yes, CommandSender by) {
        return answer(id, yes, by.getName());
    }

    private void onMain(Runnable task) {
        if (Bukkit.isPrimaryThread()) {
            task.run();
        } else if (plugin.isEnabled()) {
            sh.aki.craftmcp.paper.Tasks.global(plugin, task);
        }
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
