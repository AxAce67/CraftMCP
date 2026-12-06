package sh.aki.craftmcp.velocity.tools;

import com.google.gson.JsonObject;
import com.velocitypowered.api.plugin.PluginContainer;
import com.velocitypowered.api.plugin.PluginDescription;
import com.velocitypowered.api.proxy.ProxyServer;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.Comparator;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

/** The proxy's plugins, and for one plugin its details. */
public final class PluginsTool extends SimpleTool {

    private final ProxyServer proxy;

    public PluginsTool(ProxyServer proxy) {
        super("list_plugins", Level.READ, "Plugins on the proxy with their version. With a name or id: that plugin's"
                + " description, authors, website, dependencies and its folder under plugins/.", Schema.object()
                .string("name", "A plugin name or id for its details (case-insensitive).", false)
                .build());
        this.proxy = proxy;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String name = Schema.string(args, "name", "").trim();
        List<PluginDescription> all = proxy.getPluginManager().getPlugins().stream().map(PluginContainer::getDescription)
                .sorted(Comparator.comparing(d -> d.getName().orElse(d.getId()).toLowerCase())).toList();
        if (name.isEmpty()) {
            String list = all.stream().map(d -> "  " + d.getName().orElse(d.getId()) + " " + d.getVersion().orElse("?")
                    + d.getDescription().map(x -> " - " + x).orElse("")).collect(Collectors.joining("\n"));
            return CompletableFuture.completedFuture(ToolResult.ok(all.size() + " plugins:\n" + list));
        }
        return CompletableFuture.completedFuture(all.stream()
                .filter(d -> d.getId().equalsIgnoreCase(name) || d.getName().map(n -> n.equalsIgnoreCase(name)).orElse(false))
                .findFirst()
                .map(d -> {
                    StringBuilder s = new StringBuilder();
                    s.append(d.getName().orElse(d.getId())).append(' ').append(d.getVersion().orElse("?")).append(" (id ").append(d.getId()).append(")\n");
                    d.getDescription().ifPresent(x -> s.append("Description: ").append(x).append('\n'));
                    if (!d.getAuthors().isEmpty()) {
                        s.append("Authors: ").append(String.join(", ", d.getAuthors())).append('\n');
                    }
                    d.getUrl().ifPresent(x -> s.append("Website: ").append(x).append('\n'));
                    if (!d.getDependencies().isEmpty()) {
                        s.append("Depends on: ").append(d.getDependencies().stream()
                                .map(x -> x.getId() + (x.isOptional() ? " (optional)" : "")).collect(Collectors.joining(", "))).append('\n');
                    }
                    s.append("Folder: plugins/").append(d.getId()).append("/ (the config is usually there)\n");
                    s.append("Commands: run `velocity plugins` or check the plugin's documentation; Velocity does not list commands per plugin.");
                    return ToolResult.ok(s.toString());
                })
                .orElse(ToolResult.error("No plugin named " + name + ". Call list_plugins without a name to see them all.")));
    }
}
