package sh.aki.craftmcp.common;

import java.util.ArrayList;
import java.util.List;

/**
 * A line diff of two texts in the unified format ({@code @@ -1,3 +1,4 @@}, then lines starting with a space,
 * {@code -} or {@code +}), for showing what a change does before someone approves it.
 */
public final class Diff {

    /** Above this many line pairs the middle is shown as removed and added, not matched line by line. */
    private static final long MAX_CELLS = 4_000_000;

    private Diff() {
    }

    private record Op(char kind, String line, int a, int b) {
    }

    /**
     * @param context  unchanged lines shown around each change
     * @param maxLines at most this many lines of output; the rest is counted in a last line
     * @return the diff, or an empty string when the texts have the same lines
     */
    public static String unified(String before, String after, int context, int maxLines) {
        List<String> a = lines(before);
        List<String> b = lines(after);
        List<Op> ops = ops(a, b);
        if (ops.stream().allMatch(o -> o.kind == ' ')) {
            return "";
        }
        List<String> out = new ArrayList<>();
        int i = 0;
        while (i < ops.size()) {
            if (ops.get(i).kind == ' ') {
                i++;
                continue;
            }
            // One hunk: from `context` lines before this change to `context` lines after the last change close to it.
            int start = Math.max(0, i - context);
            int end = i;
            int last = i;
            while (end < ops.size()) {
                if (ops.get(end).kind != ' ') {
                    last = end;
                } else if (end - last > 2 * context) {
                    break;
                }
                end++;
            }
            end = Math.min(ops.size(), last + context + 1);
            int aStart = 0;
            int bStart = 0;
            int aCount = 0;
            int bCount = 0;
            boolean first = true;
            for (int k = start; k < end; k++) {
                Op o = ops.get(k);
                if (first) {
                    aStart = o.a;
                    bStart = o.b;
                    first = false;
                }
                if (o.kind != '+') {
                    aCount++;
                }
                if (o.kind != '-') {
                    bCount++;
                }
            }
            out.add("@@ -" + (aStart + (aCount > 0 ? 1 : 0)) + "," + aCount + " +" + (bStart + (bCount > 0 ? 1 : 0)) + "," + bCount + " @@");
            for (int k = start; k < end; k++) {
                out.add(ops.get(k).kind + ops.get(k).line);
            }
            i = end;
        }
        if (out.size() > maxLines) {
            int rest = out.size() - maxLines;
            out = new ArrayList<>(out.subList(0, maxLines));
            out.add("… " + rest + " more lines");
        }
        return String.join("\n", out);
    }

    /** Lines added and removed. */
    public static int[] counts(String before, String after) {
        int added = 0;
        int removed = 0;
        for (Op o : ops(lines(before), lines(after))) {
            if (o.kind == '+') {
                added++;
            } else if (o.kind == '-') {
                removed++;
            }
        }
        return new int[]{added, removed};
    }

    private static List<String> lines(String text) {
        if (text == null || text.isEmpty()) {
            return List.of();
        }
        List<String> out = new ArrayList<>(List.of(text.replace("\r\n", "\n").split("\n", -1)));
        if (out.get(out.size() - 1).isEmpty()) {
            out.remove(out.size() - 1);
        }
        return out;
    }

    /** Every line of both texts in order: kept ({@code ' '}), removed ({@code '-'}) or added ({@code '+'}). */
    private static List<Op> ops(List<String> a, List<String> b) {
        int head = 0;
        while (head < a.size() && head < b.size() && a.get(head).equals(b.get(head))) {
            head++;
        }
        int tail = 0;
        while (tail < a.size() - head && tail < b.size() - head
                && a.get(a.size() - 1 - tail).equals(b.get(b.size() - 1 - tail))) {
            tail++;
        }
        List<Op> ops = new ArrayList<>();
        for (int k = 0; k < head; k++) {
            ops.add(new Op(' ', a.get(k), k, k));
        }
        int n = a.size() - head - tail;
        int m = b.size() - head - tail;
        if ((long) n * m > MAX_CELLS) {
            for (int k = 0; k < n; k++) {
                ops.add(new Op('-', a.get(head + k), head + k, head));
            }
            for (int k = 0; k < m; k++) {
                ops.add(new Op('+', b.get(head + k), head + n, head + k));
            }
        } else {
            // Longest common subsequence of the middle parts, then walk it.
            int[][] lcs = new int[n + 1][m + 1];
            for (int x = n - 1; x >= 0; x--) {
                for (int y = m - 1; y >= 0; y--) {
                    lcs[x][y] = a.get(head + x).equals(b.get(head + y)) ? lcs[x + 1][y + 1] + 1
                            : Math.max(lcs[x + 1][y], lcs[x][y + 1]);
                }
            }
            int x = 0;
            int y = 0;
            while (x < n || y < m) {
                if (x < n && y < m && a.get(head + x).equals(b.get(head + y))) {
                    ops.add(new Op(' ', a.get(head + x), head + x, head + y));
                    x++;
                    y++;
                } else if (x < n && (y == m || lcs[x + 1][y] >= lcs[x][y + 1])) {
                    ops.add(new Op('-', a.get(head + x), head + x, head + y));
                    x++;
                } else {
                    ops.add(new Op('+', b.get(head + y), head + x, head + y));
                    y++;
                }
            }
        }
        for (int k = tail; k > 0; k--) {
            ops.add(new Op(' ', a.get(a.size() - k), a.size() - k, b.size() - k));
        }
        return ops;
    }
}
