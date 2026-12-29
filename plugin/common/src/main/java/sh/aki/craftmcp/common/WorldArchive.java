package sh.aki.craftmcp.common;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Enumeration;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/** File layout and entry extraction shared by planning and both restore modes. */
final class WorldArchive {
    private WorldArchive() {}

    private static final Pattern REGION = Pattern.compile("(?:.*/)?(?:region|entities|poi)/r\\.(-?\\d+)\\.(-?\\d+)\\.mca");
    /** A chunk too large for its region file has a file of its own, named after the chunk. */
    private static final Pattern LARGE_CHUNK = Pattern.compile("(?:.*/)?(?:region|entities|poi)/c\\.(-?\\d+)\\.(-?\\d+)\\.mcc");

    /** The one folder every entry of a backup starts with, such as "world/". */
    static String prefix(ZipFile z) throws IOException {
        String prefix = null;
        for (Enumeration<? extends ZipEntry> e = z.entries(); e.hasMoreElements(); ) {
            String name = e.nextElement().getName();
            int slash = name.indexOf('/');
            String top = slash < 0 ? "" : name.substring(0, slash + 1);
            if (top.isEmpty() || (prefix != null && !prefix.equals(top))) {
                throw new IOException("this zip is not a world backup made by CraftMCP");
            }
            prefix = top;
        }
        if (prefix == null) {
            throw new IOException("the backup is empty");
        }
        return prefix;
    }

    static boolean inArea(String rel, Set<String> regions) {
        Matcher m = REGION.matcher(rel);
        if (m.matches()) {
            return regions.contains(m.group(1) + "." + m.group(2));
        }
        Matcher c = LARGE_CHUNK.matcher(rel);
        return c.matches() && regions.contains(Math.floorDiv(Integer.parseInt(c.group(1)), 32) + "."
                + Math.floorDiv(Integer.parseInt(c.group(2)), 32));
    }

    /** Writes one entry below dir, refusing names that would land outside it. */
    static void extract(ZipFile z, ZipEntry entry, Path dir, String rel) throws IOException {
        Path to = dir.resolve(rel).normalize();
        if (rel.isEmpty() || !to.startsWith(dir.normalize()) || to.equals(dir.normalize())) {
            throw new IOException("the backup has a file outside the world folder: " + entry.getName());
        }
        Files.createDirectories(to.getParent());
        try (InputStream in = z.getInputStream(entry)) {
            Files.copy(in, to, StandardCopyOption.REPLACE_EXISTING);
        }
    }
}
