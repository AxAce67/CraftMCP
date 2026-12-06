package sh.aki.craftmcp.velocity;

import com.velocitypowered.api.command.CommandSource;
import com.velocitypowered.api.proxy.Player;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.event.ClickEvent;
import sh.aki.craftmcp.common.ApprovalQueue;

import java.util.ArrayList;
import java.util.List;

/** Approval requests shown to players with craftmcp.approve (clickable) and in the proxy console. */
final class Approvals extends ApprovalQueue {

    private final CraftMcpVelocity plugin;

    Approvals(CraftMcpVelocity plugin) {
        this.plugin = plugin;
    }

    @Override
    protected int timeoutSeconds() {
        return plugin.settings().approvalSeconds();
    }

    @Override
    protected void later(Runnable task, long millis) {
        plugin.later(task, millis);
    }

    @Override
    protected void announce(String id, String client, String summary, int timeout) {
        for (CommandSource to : recipients()) {
            Component approve = plugin.messages().get(to, "approval.approve")
                    .clickEvent(ClickEvent.runCommand("/craftmcp approve " + id));
            Component deny = plugin.messages().get(to, "approval.deny")
                    .clickEvent(ClickEvent.runCommand("/craftmcp deny " + id));
            to.sendMessage(plugin.messages().get(to, "approval.request", client, summary, timeout, id));
            to.sendMessage(Component.text("  ").append(approve).append(Component.text("  ")).append(deny));
        }
    }

    @Override
    protected void broadcast(String key, Object... args) {
        recipients().forEach(to -> plugin.messages().send(to, key, args));
    }

    @Override
    protected void log(String line) {
        plugin.log().info(line);
    }

    /** @return false when there is no such request */
    boolean answer(String id, boolean yes, CommandSource by) {
        return answer(id, yes, by instanceof Player p ? p.getUsername() : "CONSOLE");
    }

    private List<CommandSource> recipients() {
        List<CommandSource> list = new ArrayList<>();
        list.add(plugin.proxy().getConsoleCommandSource());
        for (Player p : plugin.proxy().getAllPlayers()) {
            if (p.hasPermission("craftmcp.approve")) {
                list.add(p);
            }
        }
        return list;
    }
}
