package sh.aki.craftmcp.fabric;

import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.event.ClickEvent;
import net.minecraft.server.level.ServerPlayer;
import sh.aki.craftmcp.common.ApprovalQueue;

import java.util.ArrayList;
import java.util.List;

/** Approval requests in game (with clickable answers) and in the console. */
final class FabricApprovals extends ApprovalQueue {

    private final CraftMcpFabric mod;

    FabricApprovals(CraftMcpFabric mod) {
        this.mod = mod;
    }

    @Override
    protected int timeoutSeconds() {
        return mod.settings().approvalSeconds();
    }

    @Override
    protected void later(Runnable task, long millis) {
        mod.server().later(task, millis);
    }

    @Override
    protected void announce(String id, String client, String summary, int timeout) {
        mod.server().run(() -> {
            for (Who to : recipients()) {
                Component approve = mod.messages().get(to, "approval.approve")
                        .clickEvent(ClickEvent.runCommand("/craftmcp approve " + id));
                Component deny = mod.messages().get(to, "approval.deny")
                        .clickEvent(ClickEvent.runCommand("/craftmcp deny " + id));
                to.out().accept(Text.of(mod.messages().get(to, "approval.request", client, summary, timeout, id)));
                to.out().accept(Text.of(Component.text("  ").append(approve).append(Component.text("  ")).append(deny)));
            }
        });
    }

    @Override
    protected void broadcast(String key, Object... args) {
        mod.server().run(() -> recipients().forEach(to -> to.send(mod.messages(), key, args)));
    }

    @Override
    protected void log(String line) {
        mod.log().info(line);
    }

    private List<Who> recipients() {
        List<Who> list = new ArrayList<>();
        list.add(Who.console(mod.log()));
        for (ServerPlayer p : mod.server().get().getPlayerList().getPlayers()) {
            if (Who.isAdmin(p)) {
                list.add(Who.of(p));
            }
        }
        return list;
    }
}
