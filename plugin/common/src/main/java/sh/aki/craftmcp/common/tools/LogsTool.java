package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Pattern;

public final class LogsTool extends SimpleTool {

    private static final Pattern ANSI = Pattern.compile("\u001B\\[[0-9;]*m");
    private static final int MAX_LINES = 1000;

    private final Path latest;

    public LogsTool(Path serverRoot) {
        super("read_logs", Level.READ, "Recent lines of the server log (logs/latest.log). Filter by level to find errors"
                + " and warnings with their stack traces, or by text.", Schema.object()
                .integer("lines", "How many lines, newest last (default 100, at most 1000).", false)
                .string("level", "all (default), warn (warnings and errors) or error.", false)
                .string("contains", "Only lines containing this text (case-insensitive).", false)
                .build());
        this.latest = serverRoot.resolve("logs/latest.log");
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        int lines = Math.max(1, Math.min(MAX_LINES, Schema.integer(args, "lines", 100)));
        String level = Schema.string(args, "level", "all").toLowerCase(Locale.ROOT);
        String contains = Schema.string(args, "contains", "").toLowerCase(Locale.ROOT);
        return offMain(() -> {
            List<String> all;
            try {
                all = Files.readAllLines(latest, StandardCharsets.UTF_8);
            } catch (IOException e) {
                return ToolResult.error("Could not read logs/latest.log: " + e.getMessage());
            }
            List<String> picked = new ArrayList<>();
            boolean inTrace = false;
            for (String raw : all) {
                String line = ANSI.matcher(raw).replaceAll("");
                boolean header = line.startsWith("[");
                boolean wanted = switch (level) {
                    case "error" -> line.contains("ERROR]") || line.contains("SEVERE]");
                    case "warn" -> line.contains("ERROR]") || line.contains("SEVERE]") || line.contains("WARN]");
                    default -> true;
                };
                if (header) {
                    inTrace = wanted;
                } else if (inTrace && !level.equals("all")) {
                    wanted = true;
                }
                if (wanted && (contains.isEmpty() || line.toLowerCase(Locale.ROOT).contains(contains) || (!header && inTrace))) {
                    picked.add(line);
                }
            }
            List<String> tail = picked.subList(Math.max(0, picked.size() - lines), picked.size());
            if (tail.isEmpty()) {
                return ToolResult.ok("No matching log lines.");
            }
            return ToolResult.ok(String.join("\n", tail));
        });
    }
}
