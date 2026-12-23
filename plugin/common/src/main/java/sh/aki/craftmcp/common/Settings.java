package sh.aki.craftmcp.common;


import java.net.URI;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/** The parsed config. Problems become warnings; anything unclear falls back to the safer choice. */
public record Settings(String language, URI relayUrl, String relayToken, String serverName, Mode mode, Mode maxMode,
                       int perMinute, List<String> allowedFiles, List<String> deniedFiles, int maxFileKb,
                       List<String> dangerousCommands, int outputTicks, int approvalSeconds, int keepBackups,
                       int keepWorldBackups, java.time.LocalTime dailyBackupAt, List<String> dailyBackupWorlds,
                       ObjectStore.Config storage, int storageKeep, int blockLogDays, List<String> warnings) {

    /** The config file, whatever reads it: dotted paths such as {@code relay.url}. */
    public interface Source {
        String getString(String path, String fallback);

        int getInt(String path, int fallback);

        List<String> getStringList(String path);
    }

    public static Settings parse(Source c, String folderName) {
        List<String> warnings = new ArrayList<>();
        URI url;
        try {
            url = URI.create(c.getString("relay.url", "wss://craftmcp.aki.sh/agent").trim());
            if (!"ws".equals(url.getScheme()) && !"wss".equals(url.getScheme())) {
                throw new IllegalArgumentException("must start with ws:// or wss://");
            }
        } catch (IllegalArgumentException e) {
            warnings.add("relay.url: " + e.getMessage());
            url = null;
        }
        String token = c.getString("relay.token", "").trim();
        // What the AI may do until the dashboard chooses: `mode`, or an older config's `allowed-levels`.
        Mode mode = Mode.ASK;
        String m = c.getString("mode", "").trim();
        if (!m.isEmpty()) {
            try {
                mode = Mode.parse(m);
            } catch (IllegalArgumentException e) {
                warnings.add("mode: unknown mode " + m + " (read, ask, auto or full); using ask");
            }
        } else if (!c.getStringList("allowed-levels").isEmpty()) {
            Set<Level> levels = EnumSet.noneOf(Level.class);
            for (String s : c.getStringList("allowed-levels")) {
                try {
                    levels.add(Level.parse(s));
                } catch (IllegalArgumentException e) {
                    warnings.add("allowed-levels: unknown level " + s);
                }
            }
            mode = Mode.fromLevels(levels);
        }
        // The highest mode the dashboard may choose. Full by default: the dashboard asks to sign in again for it.
        Mode maxMode = Mode.FULL;
        String max = c.getString("max-mode", "").trim();
        if (!max.isEmpty()) {
            try {
                maxMode = Mode.parse(max);
            } catch (IllegalArgumentException e) {
                warnings.add("max-mode: unknown mode " + max + " (read, ask, auto or full); using " + mode.id());
                maxMode = mode;
            }
        }
        if (mode.compareTo(maxMode) > 0) {
            maxMode = mode;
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
        java.time.LocalTime daily = null;
        String at = c.getString("world-backups.daily-at", "").trim();
        if (!at.isEmpty()) {
            try {
                daily = java.time.LocalTime.parse(at.length() == 4 ? "0" + at : at);
            } catch (java.time.format.DateTimeParseException e) {
                warnings.add("world-backups.daily-at: not a time like 04:00: " + at);
            }
        }
        ObjectStore.Config storage = null;
        String endpoint = c.getString("world-backups.storage.endpoint", "").trim();
        if (!endpoint.isEmpty()) {
            String secret = c.getString("world-backups.storage.secret-key", "").trim();
            if (secret.isEmpty() && System.getenv("CRAFTMCP_STORAGE_SECRET_KEY") != null) {
                secret = System.getenv("CRAFTMCP_STORAGE_SECRET_KEY").trim();
            }
            String prefix = c.getString("world-backups.storage.prefix", "").trim();
            if (prefix.isEmpty()) {
                prefix = name + "/";
            }
            if (!prefix.isEmpty() && !prefix.endsWith("/")) {
                prefix += "/";
            }
            storage = new ObjectStore.Config(endpoint, c.getString("world-backups.storage.region", "auto").trim(),
                    c.getString("world-backups.storage.bucket", "").trim(),
                    c.getString("world-backups.storage.access-key", "").trim(), secret, prefix.replaceFirst("^/+", ""),
                    !"false".equalsIgnoreCase(c.getString("world-backups.storage.path-style", "true").trim()));
            if (!storage.usable()) {
                warnings.add("world-backups.storage: endpoint, bucket, access-key and secret-key are all needed;"
                        + " backups stay on this disk only");
                storage = null;
            } else if (endpoint.startsWith("http://") && !endpoint.matches("http://(localhost|127\\.0\\.0\\.1|\\[::1\\])([:/].*)?")) {
                warnings.add("world-backups.storage.endpoint: http:// sends backups unencrypted; use https://");
            }
        }
        int keepWorlds = Math.max(1, c.getInt("world-backups.keep", 5));
        // CraftMCP's own record of block changes, where CoreProtect is not installed; 0 days turns it off
        int blockLogDays = "false".equalsIgnoreCase(c.getString("block-log.enabled", "true").trim()) ? 0
                : Math.max(0, Math.min(365, c.getInt("block-log.keep-days", 30)));
        return new Settings(c.getString("language", "auto"), url, token, name, mode, maxMode,
                Math.max(1, c.getInt("calls-per-minute", 60)),
                c.getStringList("files.allowed"), c.getStringList("files.denied"),
                Math.max(1, c.getInt("files.max-size-kb", 512)),
                c.getStringList("commands.dangerous"), Math.max(1, c.getInt("commands.output-ticks", 10)),
                Math.max(5, c.getInt("approval.timeout-seconds", 90)), Math.max(1, c.getInt("backups.keep", 100)),
                keepWorlds, daily, c.getStringList("world-backups.worlds"),
                storage, Math.max(1, c.getInt("world-backups.storage.keep", keepWorlds)), blockLogDays,
                List.copyOf(warnings));
    }
}
