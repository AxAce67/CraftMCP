package sh.aki.craftmcp.paper;

import org.bukkit.configuration.ConfigurationSection;
import sh.aki.craftmcp.common.Level;

import java.net.URI;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/** The parsed config. Problems become warnings; anything unclear falls back to the safer choice. */
public record Settings(String language, URI relayUrl, String relayToken, String serverName, Set<Level> allowed,
                       int perMinute, List<String> allowedFiles, List<String> deniedFiles, int maxFileKb,
                       List<String> dangerousCommands, int outputTicks, int approvalSeconds, int keepBackups,
                       List<String> warnings) {

    public static Settings parse(ConfigurationSection c, String folderName) {
        List<String> warnings = new ArrayList<>();
        URI url;
        try {
            url = URI.create(c.getString("relay.url", "ws://127.0.0.1:8787/agent").trim());
            if (!"ws".equals(url.getScheme()) && !"wss".equals(url.getScheme())) {
                throw new IllegalArgumentException("must start with ws:// or wss://");
            }
        } catch (IllegalArgumentException e) {
            warnings.add("relay.url: " + e.getMessage());
            url = null;
        }
        String token = c.getString("relay.token", "").trim();
        if (token.isEmpty()) {
            warnings.add("relay.token is empty; copy it from the relay's startup output");
        }
        Set<Level> allowed = EnumSet.noneOf(Level.class);
        for (String s : c.getStringList("allowed-levels")) {
            try {
                allowed.add(Level.parse(s));
            } catch (IllegalArgumentException e) {
                warnings.add("allowed-levels: unknown level " + s);
            }
        }
        String name = c.getString("server-name", "").trim();
        if (name.isEmpty()) {
            name = folderName;
        }
        name = name.replaceAll("[^A-Za-z0-9_.-]", "-");
        if (name.length() > 32) {
            name = name.substring(0, 32);
        }
        if (name.isEmpty()) {
            name = "server";
        }
        return new Settings(c.getString("language", "auto"), url, token, name, Set.copyOf(allowed),
                Math.max(1, c.getInt("calls-per-minute", 60)),
                c.getStringList("files.allowed"), c.getStringList("files.denied"),
                Math.max(1, c.getInt("files.max-size-kb", 512)),
                c.getStringList("commands.dangerous"), Math.max(1, c.getInt("commands.output-ticks", 10)),
                Math.max(5, c.getInt("approval.timeout-seconds", 90)), Math.max(1, c.getInt("backups.keep", 100)),
                List.copyOf(warnings));
    }
}
