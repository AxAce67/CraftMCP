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
}
