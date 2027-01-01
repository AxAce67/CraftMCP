package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WorldRestoreTest {

    @TempDir
    Path root;

    private Path backups() {
        return root.resolve("backups/worlds");
    }

    private WorldRestore restore() {
        return new WorldRestore(root, backups(), root.resolve("plugins/CraftMCP"));
    }

    private void zip(String name, Map<String, String> entries) throws IOException {
        Files.createDirectories(backups());
        try (OutputStream out = Files.newOutputStream(backups().resolve(name)); ZipOutputStream z = new ZipOutputStream(out)) {
            for (Map.Entry<String, String> e : entries.entrySet()) {
                z.putNextEntry(new ZipEntry(e.getKey()));
                z.write(e.getValue().getBytes());
                z.closeEntry();
            }
        }
    }

    private Path world(Map<String, String> files) throws IOException {
        Path w = root.resolve("world");
        for (Map.Entry<String, String> e : files.entrySet()) {
            Files.createDirectories(w.resolve(e.getKey()).getParent());
            Files.writeString(w.resolve(e.getKey()), e.getValue());
        }
        return w;
    }

    @Test
    void restoresTheWholeWorldAtTheNextStartAndKeepsTheOldOne() throws Exception {
        zip("world-20261201-040000.zip", Map.of("world/level.dat", "old level", "world/region/r.0.0.mca", "old r00"));
        Path w = world(Map.of("level.dat", "new level", "region/r.0.0.mca", "new r00", "region/r.5.5.mca", "new r55"));

        String planned = restore().plan("world-20261201-040000.zip", "world", w, null, "claude");
        assertTrue(planned.startsWith("world from world-20261201-040000.zip"), planned);
        assertEquals("new level", Files.readString(w.resolve("level.dat")), "nothing changes before the restart");
        assertEquals(1, restore().pending().size());

        List<String> lines = restore().apply();
        assertTrue(lines.get(0).startsWith("Restored world"), lines.toString());
        assertEquals("old level", Files.readString(w.resolve("level.dat")));
        assertFalse(Files.exists(w.resolve("region/r.5.5.mca")), "the world is exactly the backup");
        assertTrue(restore().pending().isEmpty());
        assertTrue(restore().lastResult().contains("Restored world"));
        try (var s = Files.list(restore().replacedDir())) {
            Path kept = s.findFirst().orElseThrow();
            assertEquals("new r55", Files.readString(kept.resolve("region/r.5.5.mca")));
        }
    }

    @Test
    void restoresOnlyTheRegionsOfAnArea() throws Exception {
        zip("world-20261201-040000.zip", Map.of(
                "world/level.dat", "old level",
                "world/region/r.0.0.mca", "old r00",
                "world/entities/r.0.0.mca", "old e00",
                "world/region/r.1.0.mca", "old r10"));
        Path w = world(Map.of("level.dat", "new level", "region/r.0.0.mca", "new r00", "region/r.1.0.mca", "new r10",
                "region/r.-1.0.mca", "new r-10"));

        // x 10..100, z 10..100 is region 0.0 only; x -5 reaches region -1.0, which the backup does not have
        restore().plan("world-20261201-040000.zip", "world", w, new WorldRestore.Area(100, 100, -5, 10), "claude");
        List<String> lines = restore().apply();
        assertTrue(lines.get(0).contains("2 region files put back, 1 removed"), lines.toString());
        assertEquals("old r00", Files.readString(w.resolve("region/r.0.0.mca")));
        assertEquals("old e00", Files.readString(w.resolve("entities/r.0.0.mca")));
        assertEquals("new r10", Files.readString(w.resolve("region/r.1.0.mca")), "outside the area");
        assertEquals("new level", Files.readString(w.resolve("level.dat")), "outside the area");
        assertFalse(Files.exists(w.resolve("region/r.-1.0.mca")), "not generated at the time of the backup");
    }

    @Test
    void anAreaInOneDimensionLeavesTheOthersAlone() throws Exception {
        String nether = "dimensions/minecraft/the_nether/";
        String end = "dimensions/minecraft/the_end/";
        zip("world-20261201-040000.zip", Map.of("world/" + nether + "region/r.0.0.mca", "old nether",
                "world/" + end + "region/r.0.0.mca", "old end", "world/level.dat", "old level"));
        Path w = world(Map.of(nether + "region/r.0.0.mca", "new nether", end + "region/r.0.0.mca", "new end",
                "level.dat", "new level"));
        restore().plan("world-20261201-040000.zip", "world", w,
                new WorldRestore.Area(0, 0, 10, 10, nether, "minecraft:the_nether"), "claude");
        List<String> lines = restore().apply();
        assertTrue(lines.get(0).contains("in minecraft:the_nether") && lines.get(0).contains("1 region files put back"),
                lines.toString());
        assertEquals("old nether", Files.readString(w.resolve(nether + "region/r.0.0.mca")));
        assertEquals("new end", Files.readString(w.resolve(end + "region/r.0.0.mca")), "another dimension");
        assertEquals("new level", Files.readString(w.resolve("level.dat")));
    }

    @Test
    void aDimensionFolderCannotLeaveTheWorld() {
        assertNull(new WorldRestore.Area(0, 0, 1, 1, "../other", "x").within());
        assertFalse(new WorldRestore.Area(0, 0, 1, 1, "dimensions/minecraft/the_end", "x").covers("region/r.0.0.mca"));
        WorldRestore.Area top = new WorldRestore.Area(0, 0, 1, 1, ".", "minecraft:overworld");
        assertTrue(top.covers("region/r.0.0.mca"));
        assertFalse(top.covers("DIM-1/region/r.0.0.mca"));
    }

    @Test
    void areaRegionsIncludeBothCornersAndNegativeCoordinates() {
        assertEquals(Set.of("-1.-1", "0.-1", "-1.0", "0.0"), new WorldRestore.Area(-1, -1, 0, 0).regions());
        assertEquals(Set.of("0.0"), new WorldRestore.Area(0, 0, 511, 511).regions());
        assertTrue(WorldArchive.inArea("DIM-1/region/r.0.0.mca", Set.of("0.0")));
        assertFalse(WorldArchive.inArea("data/r.0.0.mca", Set.of("0.0")));
    }

    @Test
    void refusesUnknownBackupsPathsAndForeignZips() throws Exception {
        Path w = world(Map.of("level.dat", "x"));
        WorldRestore r = restore();
        assertThrows(IOException.class, () -> r.plan("../secret.zip", "world", w, null, "claude"));
        assertThrows(IOException.class, () -> r.plan("missing.zip", "world", w, null, "claude"));
        assertThrows(IOException.class, () -> r.plan("x.zip", "world", root.resolve(".."), null, "claude"));
        zip("other.zip", Map.of("a/level.dat", "1", "b/level.dat", "2"));
        assertThrows(IOException.class, () -> r.plan("other.zip", "world", w, null, "claude"));
        assertThrows(IOException.class, () -> r.plan("other.zip", "world", w,
                new WorldRestore.Area(0, 0, 10_000, 10_000), "claude"));
        assertTrue(r.pending().isEmpty());
    }

    @Test
    void aZipSlipEntryLeavesTheWorldAlone() throws Exception {
        zip("world-20261201-040000.zip", Map.of("world/level.dat", "old", "world/../../evil.txt", "x"));
        Path w = world(Map.of("level.dat", "new"));
        restore().plan("world-20261201-040000.zip", "world", w, null, "claude");
        List<String> lines = restore().apply();
        assertTrue(lines.get(0).startsWith("Could not restore"), lines.toString());
        assertEquals("new", Files.readString(w.resolve("level.dat")));
        assertFalse(Files.exists(root.resolve("evil.txt")));
        assertFalse(Files.exists(root.resolve("world.restoring")));
    }

    @Test
    void cancelRemovesThePlan() throws Exception {
        zip("world-20261201-040000.zip", Map.of("world/level.dat", "old"));
        Path w = world(Map.of("level.dat", "new"));
        WorldRestore r = restore();
        r.plan("world-20261201-040000.zip", "world", w, null, "claude");
        assertEquals(1, r.cancel("WORLD").size());
        assertTrue(r.pending().isEmpty());
        assertTrue(r.apply().isEmpty());
        assertEquals("new", Files.readString(w.resolve("level.dat")));
    }

    @Test
    void largeChunksBelongToTheirArea() {
        assertTrue(WorldArchive.inArea("region/c.31.5.mcc", Set.of("0.0")));
        assertTrue(WorldArchive.inArea("dimensions/minecraft/the_nether/region/c.-1.-33.mcc", Set.of("-1.-2")));
        assertFalse(WorldArchive.inArea("region/c.32.5.mcc", Set.of("0.0")));
    }

    @Test
    void anAreaRestoreThatFailsHalfwayChangesNothing() throws Exception {
        java.util.LinkedHashMap<String, String> entries = new java.util.LinkedHashMap<>();
        entries.put("world/region/r.0.0.mca", "old region");
        entries.put("world/entities/r.0.0.mca", "new land");
        entries.put("world/poi/r.0.0.mca", "old poi");
        zip("world-20261201-040000.zip", entries);
        Path w = world(Map.of("region/r.0.0.mca", "new region", "level.dat", "x"));
        Files.createDirectories(w.resolve("poi/r.0.0.mca/in-the-way")); // the last file cannot be written
        restore().plan("world-20261201-040000.zip", "world", w, new WorldRestore.Area(0, 0, 1, 1), "claude");
        String line = restore().apply().get(0);
        assertTrue(line.startsWith("Could not restore") && line.endsWith("The world was left as it was."), line);
        assertEquals("new region", Files.readString(w.resolve("region/r.0.0.mca")));
        assertFalse(Files.exists(w.resolve("entities/r.0.0.mca")));
    }

    @Test
    void independentSlotsForJapaneseWorlds() throws IOException {
        zip("x.zip", Map.of("world/level.dat", "after"));
        for (String name : List.of("資源", "採掘")) {
            Path dir = Files.createDirectory(root.resolve(name));
            Files.writeString(dir.resolve("level.dat"), name);
            restore().plan("x.zip", name, dir, null, "test");
        }
        assertEquals(2, restore().apply().size());
        try (var dirs = Files.list(restore().replacedDir())) {
            Set<String> originals = new java.util.HashSet<>();
            for (Path dir : dirs.toList()) originals.add(Files.readString(dir.resolve("level.dat")));
            assertEquals(Set.of("資源", "採掘"), originals);
        }
    }

    @Test
    void interruptedSwapNeverReplays() throws IOException {
        zip("x.zip", Map.of("world/level.dat", "after"));
        Path w = world(Map.of("level.dat", "before"));
        restore().plan("x.zip", "world", w, null, "test");
        var r = new WorldRestore(root, backups(), root.resolve("plugins/CraftMCP"), (from, to) -> {
            Files.move(from, to);
            if (to.equals(w)) throw new AssertionError("power cut");
        });
        assertThrows(AssertionError.class, r::apply);
        Files.writeString(w.resolve("level.dat"), "later");
        assertTrue(restore().apply().getFirst().contains("Interrupted"));
        assertEquals("later", Files.readString(w.resolve("level.dat")));
        assertTrue(restore().pending().isEmpty());
    }

    @Test
    void rollbackFailureKeepsEvidence() throws IOException {
        zip("x.zip", Map.of("world/level.dat", "after"));
        Path w = world(Map.of("level.dat", "before"));
        restore().plan("x.zip", "world", w, null, "test");
        var r = new WorldRestore(root, backups(), root.resolve("plugins/CraftMCP"), (from, to) -> {
            if (to.equals(w)) throw new IOException("blocked");
            Files.move(from, to);
        });
        String result = r.apply().getFirst();
        assertTrue(result.contains("Rollback failed"), result);
        assertFalse(result.contains("left as it was"));
        try (var dirs = Files.list(r.replacedDir())) {
            assertEquals("before", Files.readString(dirs.findFirst().orElseThrow().resolve("level.dat")));
        }
    }

    @Test
    void interruptedBetweenRenamesRestoresMissingDirectory() throws IOException {
        zip("x.zip", Map.of("world/level.dat", "after"));
        Path w = world(Map.of("level.dat", "before"));
        restore().plan("x.zip", "world", w, null, "test");
        var r = new WorldRestore(root, backups(), root.resolve("plugins/CraftMCP"), (from, to) -> {
            Files.move(from, to);
            throw new AssertionError("power cut after first rename");
        });
        assertThrows(AssertionError.class, r::apply);
        assertFalse(Files.exists(w));
        assertTrue(restore().apply().getFirst().contains("Restored the original"));
        assertEquals("before", Files.readString(w.resolve("level.dat")));
        assertTrue(restore().pending().isEmpty());
    }

    @Test
    void interruptionOfSecondPlanDoesNotReplayFirst() throws IOException {
        zip("x.zip", Map.of("world/level.dat", "after"));
        Path first = world(Map.of("level.dat", "before"));
        Path second = Files.createDirectory(root.resolve("second"));
        restore().plan("x.zip", "world", first, null, "test");
        restore().plan("x.zip", "other", second, null, "test");
        var r = new WorldRestore(root, backups(), root.resolve("plugins/CraftMCP"), (from, to) -> {
            if (from.equals(second)) throw new AssertionError("power cut");
            Files.move(from, to);
        });
        assertThrows(AssertionError.class, r::apply);
        Files.writeString(first.resolve("level.dat"), "new work");
        restore().apply();
        assertEquals("new work", Files.readString(first.resolve("level.dat")));
        try (var dirs = Files.list(r.replacedDir())) {
            assertEquals("before", Files.readString(dirs.findFirst().orElseThrow().resolve("level.dat")));
        }
    }

    @Test
    void encodedNameRestoresOriginalContents() throws Exception {
        Path folder = Files.createDirectory(root.resolve("資源"));
        Files.writeString(folder.resolve("level.dat"), "old");
        WorldBackups b = new WorldBackups(backups(), 1);
        Files.createDirectories(backups());
        Path legacy = Files.writeString(backups().resolve("__-20200101-000000.zip"), "legacy");
        String zip = b.backup(folder, "資源").zip().getFileName().toString();
        Files.writeString(folder.resolve("level.dat"), "new");
        restore().plan(zip, WorldBackups.originalName(zip), folder, null, "test");
        restore().apply();
        assertEquals("old", Files.readString(folder.resolve("level.dat")));
        assertEquals("legacy", Files.readString(legacy));
    }
}
