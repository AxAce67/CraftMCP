package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;
import java.util.zip.GZIPInputStream;

/** Searches the older logs too (logs/2026-12-01-1.log.gz and so on), to see when something started. */
public final class SearchLogsTool extends SimpleTool {

    private static final Pattern ANSI = Pattern.compile("\u001B\\[[0-9;]*m");
    private static final Pattern DATED = Pattern.compile("(\\d{4}-\\d{2}-\\d{2})-(\\d+)\\.log(\\.gz)?");
    private static final long MAX_FILE_BYTES = 64L << 20;
    private final Path logs;

    public SearchLogsTool(Path serverRoot) {
        super("search_logs", Level.READ, "Searches the logs of the last days, including the archived .log.gz files,"
                + " for a text. Shows matches newest first with the file they are in. Use it to find when an error"
                + " started or how often it happens; read_logs is better for the current log.", Schema.object()
                .string("text", "The text to find (case-insensitive).", true)
                .integer("days", "How many days back (default 7, at most 30).", false)
                .integer("max", "At most this many matches (default 100, at most 300).", false)
                .build());
        this.logs = serverRoot.resolve("logs");
    }

    private record LogFile(Path path, LocalDate date, int index) {}

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String text = Schema.string(args, "text", "").toLowerCase(Locale.ROOT);
        int days = Math.max(1, Math.min(30, Schema.integer(args, "days", 7)));
        int max = Math.max(1, Math.min(300, Schema.integer(args, "max", 100)));
        if (text.isBlank()) {
            return CompletableFuture.completedFuture(ToolResult.error("Give a text to search for."));
        }
        return offMain(() -> {
            LocalDate since = LocalDate.now().minusDays(days);
            List<LogFile> files = new ArrayList<>();
            try (Stream<Path> list = Files.list(logs)) {
                list.forEach(p -> {
                    String name = p.getFileName().toString();
                    if (name.equals("latest.log")) {
                        files.add(new LogFile(p, LocalDate.MAX, 0));
                        return;
                    }
                    Matcher m = DATED.matcher(name);
                    if (!m.matches() || Files.isSymbolicLink(p)) {
                        return;
                    }
                    try {
                        LocalDate d = LocalDate.parse(m.group(1));
                        if (!d.isBefore(since)) {
                            files.add(new LogFile(p, d, Integer.parseInt(m.group(2))));
                        }
                    } catch (DateTimeParseException | NumberFormatException ignored) {
                        // not a log name after all
                    }
                });
            } catch (IOException e) {
                return ToolResult.error("Could not list logs/: " + e.getMessage());
            }
            files.sort(Comparator.comparing(LogFile::date).thenComparingInt(LogFile::index).reversed());

            StringBuilder s = new StringBuilder();
            int found = 0;
            int searched = 0;
            for (LogFile f : files) {
                if (found >= max) {
                    break;
                }
                List<String> hits = new ArrayList<>();
                try {
                    if (Files.size(f.path()) > MAX_FILE_BYTES) {
                        s.append("(skipped ").append(f.path().getFileName()).append(": too large)\n");
                        continue;
                    }
                    try (InputStream raw = Files.newInputStream(f.path());
                         InputStream in = f.path().toString().endsWith(".gz") ? new GZIPInputStream(raw) : raw;
                         BufferedReader r = new BufferedReader(new InputStreamReader(in, StandardCharsets.UTF_8))) {
                        String line;
                        while ((line = r.readLine()) != null) {
                            if (line.toLowerCase(Locale.ROOT).contains(text)) {
                                hits.add(ANSI.matcher(line).replaceAll(""));
                            }
                        }
                    }
                } catch (IOException e) {
                    s.append("(could not read ").append(f.path().getFileName()).append(": ").append(e.getMessage()).append(")\n");
                    continue;
                }
                searched++;
                if (hits.isEmpty()) {
                    continue;
                }
                int take = Math.min(hits.size(), max - found);
                s.append("== ").append(f.path().getFileName()).append(" (").append(hits.size()).append(" matches) ==\n");
                // newest last within a file, like the log itself; keep the newest ones
                for (String h : hits.subList(hits.size() - take, hits.size())) {
                    s.append(h).append('\n');
                }
                found += take;
            }
            if (found == 0) {
                return ToolResult.ok("No matches in " + searched + " log files of the last " + days + " days.");
            }
            return ToolResult.ok(s.toString().trim());
        });
    }
}
