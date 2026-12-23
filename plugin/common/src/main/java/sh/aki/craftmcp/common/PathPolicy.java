package sh.aki.craftmcp.common;

import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

/**
 * Which files the AI may read and write: config files inside the server folder, in the allowed places only.
 * Never anything outside the folder, never through links, never jars, worlds or the plugin's own secrets.
 */
public final class PathPolicy {

    private static final List<String> EXTENSIONS = List.of(".yml", ".yaml", ".properties", ".json", ".toml", ".conf",
            ".txt", ".cfg", ".ini");

    /** The plugin's (Paper, Velocity) or the mod's (Fabric) own folder. */
    private static final List<String> OWN = List.of("plugins/craftmcp/", "config/craftmcp/");

    /**
     * Files that decide who may do what, or where the server's doors are: changing them can hand out op or
     * permissions, rename a dangerous command, or open RCON. Writing them always needs a person's approval.
     */
    private static final List<String> SENSITIVE = List.of("server.properties", "permissions.yml", "commands.yml",
            "bukkit.yml", "spigot.yml", "paper.yml", "config/paper-global.yml", "config/fabricproxy-lite.toml", "ops.json", "whitelist.json", "banned-players.json", "banned-ips.json", "velocity.toml",
            "plugins/luckperms/", "config/luckperms/", "plugins/permissionsex/", "plugins/groupmanager/",
            "plugins/ultrapermissions/", "plugins/essentials/", "plugins/authme/", "plugins/floodgate/",
            "plugins/geyser-spigot/", "plugins/geyser-velocity/", "config/geyser/", "config/floodgate/",
            "config/fabric-permissions-api/", "config/ftbranks/", "config/ftbessentials/", "plugins/vulcan/",
            "plugins/grimac/", "plugins/viaversion/", "plugins/litebans/", "plugins/advancedban/");

    private final Path root;
    private final List<String> allowed;
    private final List<String> denied;

    /**
     * @param allowed relative paths or folders (ending in /) that may be used, e.g. {@code plugins/}
     * @param denied  relative paths or folders that never may, even inside an allowed one
     */
    public PathPolicy(Path root, List<String> allowed, List<String> denied) {
        this.root = root.toAbsolutePath().normalize();
        this.allowed = allowed.stream().map(PathPolicy::clean).toList();
        // The plugin's own folder holds the relay token and the storage keys, whatever the config says.
        this.denied = java.util.stream.Stream.concat(denied.stream().map(PathPolicy::clean), OWN.stream())
                .distinct().toList();
    }

    public Path root() {
        return root;
    }

    private static String clean(String s) {
        return s.replace('\\', '/').replaceAll("^\\./", "").toLowerCase(Locale.ROOT);
    }

    /** The resolved file, or empty when the path is not allowed. Does not check that it exists. */
    public Optional<Path> resolve(String relative) {
        if (relative == null || relative.isBlank() || relative.indexOf('\0') >= 0) {
            return Optional.empty();
        }
        Path p = root.resolve(relative.replace('\\', '/')).normalize();
        if (!p.startsWith(root) || p.equals(root)) {
            return Optional.empty();
        }
        String rel = clean(root.relativize(p).toString());
        if (!isAllowed(rel) || !EXTENSIONS.stream().anyMatch(rel::endsWith)) {
            return Optional.empty();
        }
        // Symbolic links could point anywhere; the real location must pass too.
        try {
            Path real = real(p);
            Path realRoot = root.toRealPath();
            if (!real.startsWith(realRoot) || real.equals(realRoot)
                    || !isAllowed(clean(realRoot.relativize(real).toString()))) {
                return Optional.empty();
            }
        } catch (Exception e) {
            return Optional.empty();
        }
        return Optional.of(p);
    }

    /**
     * Whether writing this file needs a person's approval: it is one of the files that decide permissions,
     * commands or how the server can be reached (see {@link #SENSITIVE}).
     */
    public boolean needsApproval(String relative) {
        if (relative == null) {
            return false;
        }
        Path p = root.resolve(relative.replace('\\', '/')).normalize();
        if (!p.startsWith(root)) {
            return false;
        }
        if (isSensitive(clean(root.relativize(p).toString()))) {
            return true;
        }
        // The same file under another name: a link, or a spelling the file system takes for the same.
        try {
            Path real = real(p);
            Path realRoot = root.toRealPath();
            return !real.startsWith(realRoot) || isSensitive(clean(realRoot.relativize(real).toString()));
        } catch (Exception e) {
            return true;
        }
    }

    /** Where the path really is. Of a file in folders that do not exist yet, the nearest folder that does is resolved. */
    private static Path real(Path p) throws java.io.IOException {
        Path existing = p;
        while (!Files.exists(existing, LinkOption.NOFOLLOW_LINKS)) {
            existing = existing.getParent();
        }
        return existing.toRealPath().resolve(existing.relativize(p)).normalize();
    }

    private static boolean isSensitive(String r) {
        return SENSITIVE.stream().anyMatch(d -> d.endsWith("/") ? r.startsWith(d) : r.equals(d));
    }

    /** Folders may be listed when they are allowed or lead to an allowed place. */
    public boolean mayList(String relative) {
        String rel = clean(relative.isBlank() ? "" : relative);
        if (rel.isEmpty() || rel.equals(".")) {
            return true;
        }
        Path p = root.resolve(relative).normalize();
        if (!p.startsWith(root)) {
            return false;
        }
        String r = clean(root.relativize(p).toString()) + "/";
        return isAllowed(r) || allowed.stream().anyMatch(a -> a.startsWith(r));
    }

    public boolean isAllowed(String rel) {
        String r = clean(rel);
        boolean inAllowed = allowed.stream().anyMatch(a -> a.endsWith("/") ? r.startsWith(a) : r.equals(a));
        boolean inDenied = denied.stream().anyMatch(d -> d.endsWith("/") ? r.startsWith(d) || (r + "/").equals(d) : r.equals(d));
        return inAllowed && !inDenied;
    }
}
