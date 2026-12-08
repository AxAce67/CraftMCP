package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;

class DiffTest {

    @Test
    void showsChangedLinesWithContext() {
        String before = "a\nb\nc\nd\ne\nf\ng\nh\n";
        String after = "a\nb\nc\nD\ne\nf\ng\nh\ni\n";
        assertEquals("""
                @@ -1,8 +1,9 @@
                 a
                 b
                 c
                -d
                +D
                 e
                 f
                 g
                 h
                +i""", Diff.unified(before, after, 3, 100));
        assertArrayEquals(new int[]{2, 1}, Diff.counts(before, after));
    }

    @Test
    void sameLinesGiveNothing() {
        assertEquals("", Diff.unified("a\nb\n", "a\nb", 3, 100));
    }

    @Test
    void farApartChangesAreSeparateHunks() {
        StringBuilder a = new StringBuilder();
        for (int i = 1; i <= 30; i++) {
            a.append(i).append('\n');
        }
        String b = a.toString().replace("\n2\n", "\ntwo\n").replace("\n28\n", "\ntwenty-eight\n");
        String d = Diff.unified(a.toString(), b, 2, 100);
        assertEquals(2, d.lines().filter(l -> l.startsWith("@@")).count(), d);
    }

    @Test
    void aNewFileIsAllAdded() {
        assertEquals("@@ -0,0 +1,2 @@\n+x: 1\n+y: 2", Diff.unified("", "x: 1\ny: 2\n", 3, 100));
    }

    @Test
    void longDiffsAreCut() {
        String d = Diff.unified("", "1\n2\n3\n4\n5\n", 3, 3);
        assertEquals("@@ -0,0 +1,5 @@\n+1\n+2\n… 3 more lines", d);
    }
}
