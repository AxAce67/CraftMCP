package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.zip.ZipFile;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class WorldBackupsTest {

    @TempDir
    Path root;

    @Test
    void zipsTheWorldAndKeepsTheNewest() throws Exception {
        Path world = root.resolve("world");
        Files.createDirectories(world.resolve("region"));
        Files.writeString(world.resolve("level.dat"), "level");
        Files.writeString(world.resolve("region/r.0.0.mca"), "region");
        Files.writeString(world.resolve("session.lock"), "lock");
        WorldBackups b = new WorldBackups(root.resolve("backups/worlds"), 2);
        // older backups, made by hand with the same naming
        Files.createDirectories(b.dir());
        Files.writeString(b.dir().resolve("world-20200101-000000.zip"), "");
        Files.writeString(b.dir().resolve("world-20210101-000000.zip"), "");
        Files.writeString(b.dir().resolve("world_nether-20200101-000000.zip"), "");

        WorldBackups.Made made = b.backup(world, "world");
        assertEquals(2, made.files());
        try (ZipFile z = new ZipFile(made.zip().toFile())) {
            List<String> names = new ArrayList<>();
            z.stream().forEach(e -> names.add(e.getName()));
            assertTrue(names.contains("world/level.dat") && names.contains("world/region/r.0.0.mca"), names.toString());
        }
        assertEquals(List.of("world-20200101-000000.zip"), made.removed());
        assertEquals(made.zip(), b.list().get(0));
        assertTrue(Files.exists(b.dir().resolve("world_nether-20200101-000000.zip")));
    }

    @Test
    void waitsForFilesTheServerIsStillWriting() throws Exception {
        Path world = root.resolve("world");
        Files.createDirectories(world);
        java.io.ByteArrayOutputStream packed = new java.io.ByteArrayOutputStream();
        try (java.util.zip.GZIPOutputStream g = new java.util.zip.GZIPOutputStream(packed)) {
            g.write("the level".repeat(500).getBytes());
        }
        byte[] full = packed.toByteArray();
        Path level = world.resolve("level.dat");
        Files.write(level, java.util.Arrays.copyOf(full, full.length / 2));
        // Long unchanged, so only its content shows that it is not finished.
        Files.setLastModifiedTime(level, java.nio.file.attribute.FileTime.fromMillis(System.currentTimeMillis() - 60_000));
        Path region = world.resolve("r.0.0.mca");
        Files.writeString(region, "half");
        Thread server = new Thread(() -> {
            try {
                Thread.sleep(500);
                Files.writeString(region, "whole region");
                Thread.sleep(1500);
                Files.write(level, full);
            } catch (Exception e) {
                throw new IllegalStateException(e);
            }
        });
        server.start();
        WorldBackups.Made made = new WorldBackups(root.resolve("backups/worlds"), 1).backup(world, "world");
        server.join();
        try (ZipFile z = new ZipFile(made.zip().toFile())) {
            assertEquals("whole region", new String(z.getInputStream(z.getEntry("world/r.0.0.mca")).readAllBytes()));
            org.junit.jupiter.api.Assertions.assertArrayEquals(full, z.getInputStream(z.getEntry("world/level.dat")).readAllBytes());
        }
    }

    @Test
    void leavesABackupThatIsInUse() throws Exception {
        Path world = root.resolve("world");
        Files.createDirectories(world);
        Files.writeString(world.resolve("level.dat"), "level");
        WorldBackups b = new WorldBackups(root.resolve("backups/worlds"), 1);
        Files.createDirectories(b.dir());
        Files.writeString(b.dir().resolve("world-20200101-000000.zip"), "");
        Files.writeString(b.dir().resolve("world-20210101-000000.zip"), "");
        b.protect("world-20200101-000000.zip"::equals);
        assertEquals(List.of("world-20210101-000000.zip"), b.backup(world, "world").removed());
        assertTrue(Files.exists(b.dir().resolve("world-20200101-000000.zip")));
    }

    @Test
    void saysWhatItCouldNotRead() throws Exception {
        Path world = root.resolve("world");
        Files.createDirectories(world);
        Files.writeString(world.resolve("level.dat"), "level");
        Path locked = Files.writeString(world.resolve("r.0.0.mca"), "region");
        org.junit.jupiter.api.Assumptions.assumeTrue(locked.toFile().setReadable(false) && !Files.isReadable(locked));
        WorldBackups b = new WorldBackups(root.resolve("backups/worlds"), 1);
        Files.createDirectories(b.dir());
        Files.writeString(b.dir().resolve("world-20200101-000000.zip"), "");
        WorldBackups.Made made = b.backup(world, "world");
        assertEquals(List.of("r.0.0.mca"), made.unreadable());
        assertEquals(List.of(), made.removed(), "the last complete backup stays");
        try (ZipFile z = new ZipFile(made.zip().toFile())) {
            assertEquals(1, z.size());
        }
    }

    @Test
    void independentNamesAndAmbiguousLegacyArchives() throws Exception {
        var b = new WorldBackups(root.resolve("archives"), 1);
        Path world = Files.createDirectory(root.resolve("source"));
        var names = new java.util.HashSet<String>();
        for (String name : List.of("資源", "建築", "__", "a b", "a_b", "world", "World")) {
            var zip = b.backup(world, name).zip();
            assertTrue(names.add(WorldBackups.archiveKey(name)));
            assertEquals(name, WorldBackups.originalName(zip.getFileName().toString()));
            try (ZipFile file = new ZipFile(zip.toFile())) { assertEquals(name, file.getComment()); }
        }
        assertEquals(7, b.list().size());
        assertEquals("", WorldBackups.originalName("__-20270101-000000.zip"));
    }
}
