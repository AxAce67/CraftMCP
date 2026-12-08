package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Diff;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.PathPolicy;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.Secrets;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.ToolResult;

import java.io.IOException;
import java.io.StringReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.AtomicMoveNotSupportedException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.Properties;
import java.util.concurrent.CompletableFuture;
import java.util.function.Function;
import java.util.stream.Stream;

/** Listing, reading and writing config files, within the path policy and with secrets hidden. */
public final class FileTools {

    private FileTools() {
    }

    /**
     * @param yaml checks YAML text with the platform's parser: the reason it is invalid, or null when it is fine
     */
    public static List<Tool> all(PathPolicy policy, Backups backups, int maxKb, Function<String, String> yaml) {
        return List.of(new ListFiles(policy), new ReadFile(policy, maxKb), new WriteFile(policy, backups, maxKb, yaml),
                new ListBackups(backups), new RestoreBackup(policy, backups));
    }

    static final class ListFiles extends SimpleTool {
        private final PathPolicy policy;

        ListFiles(PathPolicy policy) {
            super("list_files", Level.READ, "Lists a folder of the server: the config files the AI may read and"
                    + " write, and subfolders. Use \"plugins\" to see plugin folders.", Schema.object()
                    .string("path", "Folder relative to the server folder, e.g. plugins/Essentials. Empty for the top.", false)
                    .build());
            this.policy = policy;
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String path = Schema.string(args, "path", "");
            return offMain(() -> {
                if (!policy.mayList(path)) {
                    return ToolResult.error("That folder is not available. Allowed: plugins/, config/, server.properties,"
                            + " bukkit.yml, spigot.yml and similar, as set by the server admin.");
                }
                Path dir = policy.root().resolve(path).normalize();
                if (!Files.isDirectory(dir)) {
                    return ToolResult.error("No such folder: " + path);
                }
                StringBuilder s = new StringBuilder();
                try (Stream<Path> entries = Files.list(dir)) {
                    for (Path p : entries.sorted().toList()) {
                        String rel = policy.root().relativize(p).toString().replace('\\', '/');
                        if (Files.isDirectory(p) && policy.mayList(rel)) {
                            s.append(rel).append("/\n");
                        } else if (Files.isRegularFile(p) && policy.resolve(rel).isPresent()) {
                            s.append(rel).append("  (").append(Files.size(p)).append(" bytes)\n");
                        }
                    }
                } catch (IOException e) {
                    return ToolResult.error("Could not list " + path + ": " + e.getMessage());
                }
                return ToolResult.ok(s.isEmpty() ? "Nothing here that may be read." : s.toString().strip());
            });
        }
    }

    static final class ReadFile extends SimpleTool {
        private final PathPolicy policy;
        private final int maxKb;

        ReadFile(PathPolicy policy, int maxKb) {
            super("read_file", Level.READ, "Reads a config file. Secret values (passwords, tokens, webhooks, keys) are"
                    + " shown as <hidden:N>; keep those lines unchanged when writing and the real values are kept.",
                    Schema.object().string("path", "File relative to the server folder, e.g. server.properties.", true).build());
            this.policy = policy;
            this.maxKb = maxKb;
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String path = Schema.string(args, "path", "");
            return offMain(() -> {
                Optional<Path> file = policy.resolve(path);
                if (file.isEmpty()) {
                    return ToolResult.error("That file is not available: " + path);
                }
                try {
                    if (!Files.isRegularFile(file.get())) {
                        return ToolResult.error("No such file: " + path);
                    }
                    if (Files.size(file.get()) > maxKb * 1024L) {
                        return ToolResult.error("The file is larger than " + maxKb + " KB.");
                    }
                    return ToolResult.ok(Secrets.redact(Files.readString(file.get(), StandardCharsets.UTF_8)).text());
                } catch (IOException e) {
                    return ToolResult.error("Could not read " + path + ": " + e.getMessage());
                }
            });
        }
    }

    static final class WriteFile extends SimpleTool {
        private final PathPolicy policy;
        private final Backups backups;
        private final int maxKb;
        private final Function<String, String> yaml;

        WriteFile(PathPolicy policy, Backups backups, int maxKb, Function<String, String> yaml) {
            super("write_file", Level.MODIFY, "Writes a whole config file. The old version is backed up first. YAML,"
                    + " JSON and properties files are checked and refused when invalid. Most plugins need a reload or"
                    + " restart to pick up changes. Files that decide permissions, commands or access (server.properties,"
                    + " permissions.yml, commands.yml, permission plugins' folders, …) need an admin's approval.",
                    Schema.object()
                    .string("path", "File relative to the server folder.", true)
                    .string("content", "The complete new content of the file.", true)
                    .build());
            this.policy = policy;
            this.backups = backups;
            this.maxKb = maxKb;
            this.yaml = yaml;
        }

        @Override
        public Level level(JsonObject args) {
            return policy.needsApproval(Schema.string(args, "path", "")) ? Level.DANGEROUS : Level.MODIFY;
        }

        @Override
        public String preview(JsonObject args) {
            Optional<Path> target = policy.resolve(Schema.string(args, "path", ""));
            String content = Schema.string(args, "content", null);
            if (target.isEmpty() || content == null) {
                return null;
            }
            return Diff.unified(readHidden(target.get()), content, 3, 400);
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String path = Schema.string(args, "path", "");
            String content = Schema.string(args, "content", null);
            return offMain(() -> {
                Optional<Path> target = policy.resolve(path);
                if (target.isEmpty()) {
                    return ToolResult.error("That file may not be written: " + path);
                }
                if (content == null) {
                    return ToolResult.error("content is missing");
                }
                if (content.length() > maxKb * 1024) {
                    return ToolResult.error("The content is larger than " + maxKb + " KB.");
                }
                Path file = target.get();
                try {
                    String old = Files.isRegularFile(file) ? Files.readString(file, StandardCharsets.UTF_8) : "";
                    String restored;
                    try {
                        restored = Secrets.restore(content, old);
                    } catch (IllegalArgumentException e) {
                        return ToolResult.error("Not written: " + e.getMessage());
                    }
                    String problem = validate(file, restored, yaml);
                    if (problem != null) {
                        return ToolResult.error("Not written, the content is invalid: " + problem);
                    }
                    if (restored.equals(old)) {
                        return ToolResult.ok("Unchanged: the content is the same as before.");
                    }
                    Optional<String> backup = backups.save(file);
                    Files.createDirectories(file.getParent());
                    Path tmp = file.resolveSibling(file.getFileName() + ".craftmcp-tmp");
                    Files.writeString(tmp, restored, StandardCharsets.UTF_8);
                    try {
                        Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
                    } catch (AtomicMoveNotSupportedException e) {
                        Files.move(tmp, file, StandardCopyOption.REPLACE_EXISTING);
                    }
                    long before = old.lines().count();
                    long after = restored.lines().count();
                    return ToolResult.ok("Written " + path + " (" + before + " -> " + after + " lines). "
                            + backup.map(id -> "Backup: " + id + ". ").orElse("New file. ")
                            + "Reload or restart the plugin or server for it to take effect.");
                } catch (IOException e) {
                    return ToolResult.error("Could not write " + path + ": " + e.getMessage());
                }
            });
        }
    }

    /** A file as the AI sees it, with secret values hidden; empty when it does not exist or cannot be read. */
    static String readHidden(Path file) {
        try {
            return Files.isRegularFile(file) ? Secrets.redact(Files.readString(file, StandardCharsets.UTF_8)).text() : "";
        } catch (IOException | RuntimeException e) {
            return "";
        }
    }

    /** A reason the text is not valid for its file type, or null. */
    static String validate(Path file, String text, Function<String, String> yaml) {
        String name = file.getFileName().toString().toLowerCase(Locale.ROOT);
        try {
            if (name.endsWith(".yml") || name.endsWith(".yaml")) {
                String problem = yaml.apply(text);
                if (problem != null) {
                    return problem.length() > 500 ? problem.substring(0, 500) : problem;
                }
            } else if (name.endsWith(".json")) {
                JsonParser.parseString(text);
            } else if (name.endsWith(".properties")) {
                new Properties().load(new StringReader(text));
            }
            return null;
        } catch (RuntimeException | IOException e) {
            String m = e.getMessage() == null ? e.getClass().getSimpleName() : e.getMessage();
            return m.length() > 500 ? m.substring(0, 500) : m;
        }
    }

    static final class ListBackups extends SimpleTool {
        private final Backups backups;

        ListBackups(Backups backups) {
            super("list_backups", Level.READ, "Backups made before files were changed, newest first.",
                    Schema.object().string("path", "Only backups of paths containing this text.", false).build());
            this.backups = backups;
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String filter = Schema.string(args, "path", "");
            return offMain(() -> {
                try {
                    List<Backups.Entry> list = backups.list(filter);
                    if (list.isEmpty()) {
                        return ToolResult.ok("No backups.");
                    }
                    StringBuilder s = new StringBuilder();
                    for (Backups.Entry e : list.subList(0, Math.min(100, list.size()))) {
                        s.append(e.id()).append("  ").append(e.path()).append("  (").append(e.size()).append(" bytes)\n");
                    }
                    return ToolResult.ok(s.toString().strip());
                } catch (IOException e) {
                    return ToolResult.error("Could not list backups: " + e.getMessage());
                }
            });
        }
    }

    static final class RestoreBackup extends SimpleTool {
        private final PathPolicy policy;
        private final Backups backups;

        RestoreBackup(PathPolicy policy, Backups backups) {
            super("restore_backup", Level.MODIFY, "Puts a backed-up file back. The current version is backed up first,"
                    + " so a restore can be undone too. Files that decide permissions, commands or access need an"
                    + " admin's approval.", Schema.object()
                    .string("id", "Backup id from list_backups, e.g. 20261202-213000-123.", true)
                    .string("path", "File path as shown by list_backups.", true)
                    .build());
            this.policy = policy;
            this.backups = backups;
        }

        @Override
        public Level level(JsonObject args) {
            return policy.needsApproval(Schema.string(args, "path", "")) ? Level.DANGEROUS : Level.MODIFY;
        }

        @Override
        public String preview(JsonObject args) {
            String path = Schema.string(args, "path", "");
            Optional<Path> target = policy.resolve(path);
            Optional<Path> copy = backups.find(Schema.string(args, "id", ""), path);
            if (target.isEmpty() || copy.isEmpty()) {
                return null;
            }
            return Diff.unified(readHidden(target.get()), readHidden(copy.get()), 3, 400);
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String id = Schema.string(args, "id", "");
            String path = Schema.string(args, "path", "");
            return offMain(() -> {
                Optional<Path> target = policy.resolve(path);
                Optional<Path> copy = backups.find(id, path);
                if (target.isEmpty() || copy.isEmpty()) {
                    return ToolResult.error("No backup " + id + " of " + path + " (see list_backups).");
                }
                try {
                    Optional<String> current = backups.save(target.get());
                    Files.createDirectories(target.get().getParent());
                    Files.copy(copy.get(), target.get(), StandardCopyOption.REPLACE_EXISTING);
                    return ToolResult.ok("Restored " + path + " from " + id + "."
                            + current.map(c -> " The replaced version is backup " + c + ".").orElse(""));
                } catch (IOException e) {
                    return ToolResult.error("Could not restore: " + e.getMessage());
                }
            });
        }
    }
}
