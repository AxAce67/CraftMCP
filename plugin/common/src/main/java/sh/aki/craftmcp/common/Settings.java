package sh.aki.craftmcp.common;


import java.net.URI;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;

/** The parsed config. Problems become warnings; anything unclear falls back to the safer choice. */
public record Settings(String language, URI relayUrl, String relayToken, String serverName, Set<Level> allowed,
                       int perMinute, List<String> allowedFiles, List<String> deniedFiles, int maxFileKb,
                       List<String> dangerousCommands, int outputTicks, int approvalSeconds, int keepBackups,
                       int keepWorldBackups, java.time.LocalTime dailyBackupAt, List<String> dailyBackupWorlds,
                       List<String> warnings) {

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
        java.time.LocalTime daily = null;
        String at = c.getString("world-backups.daily-at", "").trim();
        if (!at.isEmpty()) {
            try {
                daily = java.time.LocalTime.parse(at.length() == 4 ? "0" + at : at);
            } catch (java.time.format.DateTimeParseException e) {
                warnings.add("world-backups.daily-at: not a time like 04:00: " + at);
            }
        }
        return new Settings(c.getString("language", "auto"), url, token, name, Set.copyOf(allowed),
                Math.max(1, c.getInt("calls-per-minute", 60)),
                c.getStringList("files.allowed"), c.getStringList("files.denied"),
                Math.max(1, c.getInt("files.max-size-kb", 512)),
                c.getStringList("commands.dangerous"), Math.max(1, c.getInt("commands.output-ticks", 10)),
                Math.max(5, c.getInt("approval.timeout-seconds", 90)), Math.max(1, c.getInt("backups.keep", 100)),
                Math.max(1, c.getInt("world-backups.keep", 5)), daily, c.getStringList("world-backups.worlds"),
                List.copyOf(warnings));
    }
}
