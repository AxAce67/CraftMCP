package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.logging.Logger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BlockLogTest {

    @TempDir
    Path dir;

    private static BlockLog.Query all(String player, String world, Integer x, Integer y, Integer z, int radius) {
        return new BlockLog.Query(player, world, x, y, z, radius, 0, List.of(BlockLog.Action.values()));
    }

    @Test
    void recordsAndFindsByPlayerPlaceAndAction() throws Exception {
        BlockLog log = new BlockLog(dir, 30, Logger.getAnonymousLogger());
        log.record("Steve", BlockLog.Action.BREAK, "diamond_ore", "minecraft:overworld", 10, 64, 10);
        log.record("Alex", BlockLog.Action.PLACE, "tnt", "minecraft:overworld", 12, 64, 9);
        log.record("Alex", BlockLog.Action.USE, "chest", "minecraft:the_nether", 10, 64, 10);
        log.record("Bad\tName\n", BlockLog.Action.BREAK, "stone", "minecraft:overworld", 500, 64, 500);
        log.close();

        assertEquals(4, log.find(all(null, null, null, null, null, 0), 10).total());
        assertEquals(2, log.find(all("alex", null, null, null, null, 0), 10).total(), "names ignore case");
        BlockLog.Result near = log.find(all(null, "minecraft:overworld", 10, 64, 10, 5), 10);
        assertEquals(2, near.total(), "the nether chest and the far stone are not near");
        assertEquals("Alex", near.entries().get(0).player(), "newest first");
        BlockLog.Result use = log.find(new BlockLog.Query(null, null, null, null, null, 0, 0,
                List.of(BlockLog.Action.USE)), 10);
        assertEquals("chest", use.entries().get(0).block());
        assertEquals(1, log.find(all(null, null, null, null, null, 0), 1).entries().size(), "limit");
        assertEquals(1, log.find(all("Bad Name", null, null, null, null, 0), 10).total(), "tabs and breaks replaced");
    }

    @Test
    void skipsBrokenLinesAndOldDays() throws Exception {
        Files.writeString(dir.resolve("2000-01-01.tsv"), "1\tOld\tbreak\tstone\tw\t0\t0\t0\n");
        Files.writeString(dir.resolve("2999-01-01.tsv"), "not a record\n" + System.currentTimeMillis()
                + "\tNew\tplace\tdirt\tw\t1\t2\t3\n");
        BlockLog log = new BlockLog(dir, 30, Logger.getAnonymousLogger());
        log.close();
        BlockLog.Result r = log.find(new BlockLog.Query(null, null, null, null, null, 0,
                System.currentTimeMillis() - 3_600_000L, List.of(BlockLog.Action.values())), 10);
        assertEquals(1, r.total());
        assertTrue(r.entries().get(0).player().equals("New"));
        assertNull(BlockLog.parse("1\tx\tfly\ty\tw\t0\t0\t0"), "unknown action");
    }
}
