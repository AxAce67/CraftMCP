package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SecretsTest {

    private static final String YAML = """
            database:
              host: localhost
              password: "hunter2"
              username: root
            discord-webhook: https://discord.com/api/webhooks/1/abc
            api_key: sk-123
            empty-token: ''
            motd: Hello""";

    @Test
    void hidesSecretValues() {
        Secrets.Redacted r = Secrets.redact(YAML);
        assertFalse(r.text().contains("hunter2"));
        assertFalse(r.text().contains("webhooks/1/abc"));
        assertFalse(r.text().contains("sk-123"));
        assertTrue(r.text().contains("password: <hidden:1>"));
        assertTrue(r.text().contains("host: localhost"));
        assertTrue(r.text().contains("empty-token: ''"));
        assertEquals(3, r.hidden().size());
    }

    @Test
    void switchesAndFileLocationsAreNotSecrets() {
        Secrets.Redacted r = Secrets.redact("""
                force-key-authentication = true
                forwarding-secret-file = "forwarding.secret"
                online-mode = true
                auth-token = "abc123"
                use-auth: false
                authorization: Bearer xyz
                password: 123456""");
        assertTrue(r.text().contains("force-key-authentication = true"), r.text());
        assertTrue(r.text().contains("forwarding-secret-file = \"forwarding.secret\""), r.text());
        assertTrue(r.text().contains("use-auth: false"), r.text());
        assertFalse(r.text().contains("abc123") || r.text().contains("xyz") || r.text().contains("123456"), r.text());
        assertEquals(3, r.hidden().size());
    }

    @Test
    void putsThemBackWhenWriting() {
        String shown = Secrets.redact(YAML).text();
        String edited = shown.replace("motd: Hello", "motd: Welcome").replace("host: localhost", "host: db");
        String written = Secrets.restore(edited, YAML);
        assertTrue(written.contains("password: \"hunter2\""));
        assertTrue(written.contains("discord-webhook: https://discord.com/api/webhooks/1/abc"));
        assertTrue(written.contains("motd: Welcome"));
        assertTrue(written.contains("host: db"));
    }

    @Test
    void newValuesAndPropertiesWork() {
        String props = "rcon.password=abc\nserver-port=25565";
        Secrets.Redacted r = Secrets.redact(props);
        assertEquals("rcon.password=<hidden:1>\nserver-port=25565", r.text());
        assertEquals("rcon.password=new\nserver-port=1", Secrets.restore("rcon.password=new\nserver-port=1", props));
        assertEquals(props, Secrets.restore(r.text(), props));
    }

    @Test
    void refusesUnresolvablePlaceholders() {
        String shown = Secrets.redact(YAML).text();
        assertThrows(IllegalArgumentException.class, () -> Secrets.restore(shown.replace("api_key:", "other_key:"), YAML));
        assertThrows(IllegalArgumentException.class, () -> Secrets.restore("motd: <hidden:1> text", YAML));
    }

    /** Hidden, and the same file again when written back unchanged. */
    private static String hides(String file, String... secrets) {
        String shown = Secrets.redact(file).text();
        for (String s : secrets) {
            assertFalse(shown.contains(s), shown);
        }
        assertEquals(file, Secrets.restore(shown, file), shown);
        return shown;
    }

    @Test
    void sameKeyTwiceKeepsBothValues() {
        String file = "mysql:\n  password: AAA\nredis:\n  password: BBB\nport: 1";
        String shown = hides(file, "AAA", "BBB");
        assertEquals(file.replace("port: 1", "port: 2"), Secrets.restore(shown.replace("port: 1", "port: 2"), file));
        // the sections in another order
        assertEquals("redis:\n  password: BBB\nmysql:\n  password: AAA", Secrets.restore(
                "redis:\n  password: <hidden:2>\nmysql:\n  password: <hidden:1>", file));
        // not clear which one is meant
        assertThrows(IllegalArgumentException.class, () -> Secrets.restore("password: <hidden:7>", file));
    }

    @Test
    void hidesValuesOverSeveralLines() {
        String shown = hides("""
                private-key: |
                  -----BEGIN
                  abcdef

                  ghijkl
                host: a
                tokens:
                  - tok1
                  - tok2
                more-tokens:
                - tok3
                other: b
                api-keys:
                  main: key1
                  second: key2
                after: c""", "BEGIN", "abcdef", "ghijkl", "tok1", "tok2", "tok3", "key1", "key2");
        for (String s : new String[]{"host: a", "other: b", "main: <hidden:", "after: c"}) {
            assertTrue(shown.contains(s), shown);
        }
    }

    @Test
    void keysNextToASecretStayVisible() {
        String shown = hides("users:\n  - password: abc\n    name: Steve\n    level: 3\npassword:\n  min-length: 8", "abc");
        assertTrue(shown.contains("name: Steve") && shown.contains("level: 3") && shown.contains("min-length: 8"), shown);
    }

    @Test
    void hidesPairsInsideALine() {
        String shown = hides("database: {host: db, password: abc, port: 1}\nurl: jdbc:mysql://h/x?user=u&password=def&ssl=true\n"
                + "redis: redis://me:ghi@host:6379/0", "abc", "def", "ghi");
        assertTrue(shown.contains("host: db") && shown.contains("port: 1") && shown.contains("ssl=true") && shown.contains("host:6379"), shown);
        hides("{\"a\":1,\"password\":\"x\\\"yz\",\"token\": \"t0k\"}", "yz", "t0k");
    }

    @Test
    void json() {
        String file = "{\n  \"token\": \"abc\",\n  \"tokens\": [\n    \"def\",\n    \"ghi\"\n  ],\n  \"name\": \"x\"\n}";
        String shown = hides(file, "abc", "def", "ghi");
        assertTrue(shown.contains("\"name\": \"x\""), shown);
        assertEquals(file, Secrets.restore(shown.replace("<hidden:1>", "<hidden:1>,"), file));
    }

    @Test
    void hidesWebhooksUnderAnyKey() {
        String file = "discord:\n  url: \"https://discord.com/api/webhooks/1/abc\"\nurls:\n  - https://discord.com/api/webhooks/2/def\nsite: https://example.com/a";
        String shown = hides(file, "1/abc", "2/def");
        assertTrue(shown.contains("site: https://example.com/a"), shown);
        assertThrows(IllegalArgumentException.class, () -> Secrets.restore("motd: https://discord.com/api/webhooks/<hidden:1>", file));
    }

    @Test
    void windowsLineEnds() {
        hides("a: 1\r\npassword: abc\r\nprivate-key: |\r\n  def\r\n  ghi\r\nb: 2\r\n", "abc", "def", "ghi");
    }
}
