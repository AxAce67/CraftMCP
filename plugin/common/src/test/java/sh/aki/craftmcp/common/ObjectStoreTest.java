package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Assumptions;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.net.URI;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Random;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ObjectStoreTest {

    @Test
    void encodesLikeSigV4Wants() {
        assertEquals("a%20b~c%2A%2B", ObjectStore.encode("a b~c*+"));
        assertEquals("survival/world%201.zip", ObjectStore.encodePath("survival/world 1.zip"));
        assertEquals("list-type=2&prefix=a%2Fb", ObjectStore.canonicalQuery(Map.of("prefix", "a/b", "list-type", "2")));
        assertEquals("uploads=", ObjectStore.canonicalQuery(Map.of("uploads", "")));
    }

    @Test
    void signsTheRequest() {
        ObjectStore s = new ObjectStore(new ObjectStore.Config("https://s3.example.com", "us-east-1", "b", "AKID",
                "secret", "p/", true));
        URI u = URI.create("https://s3.example.com/b/p/x.zip");
        Map<String, String> h = s.sign("PUT", u, "/b/p/x.zip", "", Instant.parse("2026-12-07T04:00:00Z"));
        assertEquals("20261207T040000Z", h.get("x-amz-date"));
        String auth = h.get("authorization");
        assertTrue(auth.startsWith("AWS4-HMAC-SHA256 Credential=AKID/20261207/us-east-1/s3/aws4_request, "
                + "SignedHeaders=host;x-amz-content-sha256;x-amz-date, Signature="), auth);
        // the same request signs the same way; a different key does not
        assertEquals(auth, s.sign("PUT", u, "/b/p/x.zip", "", Instant.parse("2026-12-07T04:00:00Z")).get("authorization"));
        ObjectStore other = new ObjectStore(new ObjectStore.Config("https://s3.example.com", "us-east-1", "b", "AKID",
                "other", "p/", true));
        assertTrue(!auth.equals(other.sign("PUT", u, "/b/p/x.zip", "", Instant.parse("2026-12-07T04:00:00Z")).get("authorization")));
    }

    /** Against a real S3-compatible server: CRAFTMCP_TEST_S3=http://127.0.0.1:9000 with minioadmin/minioadmin and bucket test. */
    @Test
    void roundTripsAgainstARealStore(@TempDir Path dir) throws Exception {
        String endpoint = System.getenv("CRAFTMCP_TEST_S3");
        Assumptions.assumeTrue(endpoint != null && !endpoint.isBlank());
        ObjectStore s = new ObjectStore(new ObjectStore.Config(endpoint, "us-east-1", "test", "minioadmin", "minioadmin",
                "srv one/", true));
        for (ObjectStore.Item i : s.list("")) {
            s.delete(i.key());
        }
        Path small = dir.resolve("small.zip");
        Files.writeString(small, "hello");
        Path big = dir.resolve("big.zip");
        byte[] bytes = new byte[(int) (ObjectStore.PART + 1234)];
        new Random(1).nextBytes(bytes);
        Files.write(big, bytes);

        s.put(small, "world-20261201-040000.zip");
        Thread.sleep(1100);
        s.put(big, "world-20261202-040000.zip");
        Thread.sleep(1100);
        s.put(small, "world-20261203-040000.zip");
        s.put(small, "world_nether-20261203-040000.zip");
        List<ObjectStore.Item> worlds = s.list("world-");
        assertEquals(3, worlds.size());
        assertEquals("srv one/world-20261201-040000.zip", worlds.get(0).key());
        assertEquals(bytes.length, worlds.get(1).size());

        Path back = dir.resolve("back.zip");
        s.get("srv one/world-20261202-040000.zip", back);
        assertArrayEquals(bytes, Files.readAllBytes(back));

        assertEquals(List.of("srv one/world-20261201-040000.zip"), s.prune("world-", 2));
        assertEquals(2, s.list("world-").size());
        assertEquals(1, s.list("world_nether-").size());
        String first = WorldBackups.archiveKey("資源") + "-";
        String second = WorldBackups.archiveKey("建築") + "-";
        s.put(small, first + "20260101-000000.zip");
        s.put(small, second + "20260102-000000.zip");
        s.put(small, first + "20260103-000000.zip");
        assertEquals(1, s.prune(first, 1).size());
        assertEquals(1, s.list(second).size());
        assertEquals(1, s.list(first).size());
    }

    /** Backups of a world called world-2 start like those of world. */
    @Test
    void pruneLeavesOtherWorldsAlone() throws Exception {
        List<String> keys = new java.util.concurrent.CopyOnWriteArrayList<>(List.of("p/world-20261201-040000.zip",
                "p/world-20261202-040000.zip", "p/world-2-20261101-040000.zip", "p/world-2-20261102-040000.zip"));
        com.sun.net.httpserver.HttpServer server = com.sun.net.httpserver.HttpServer.create(
                new java.net.InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", ex -> {
            byte[] body = new byte[0];
            if (ex.getRequestMethod().equals("DELETE")) {
                keys.remove(ex.getRequestURI().getPath().substring("/b/".length()));
            } else {
                StringBuilder s = new StringBuilder("<ListBucketResult>");
                keys.forEach(k -> s.append("<Contents><Key>").append(k).append("</Key><Size>1</Size><LastModified>")
                        .append("2026-12-01T00:00:00Z</LastModified></Contents>"));
                body = s.append("</ListBucketResult>").toString().getBytes();
            }
            ex.sendResponseHeaders(body.length == 0 ? 204 : 200, body.length == 0 ? -1 : body.length);
            ex.getResponseBody().write(body);
            ex.close();
        });
        server.start();
        try {
            ObjectStore s = new ObjectStore(new ObjectStore.Config("http://127.0.0.1:" + server.getAddress().getPort(),
                    "us-east-1", "b", "a", "s", "p/", true));
            assertEquals(List.of("p/world-20261201-040000.zip"), s.prune("world-", 1));
            assertEquals(3, keys.size());
        } finally {
            server.stop(0);
        }
    }
}
