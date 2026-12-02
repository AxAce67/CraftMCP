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
}
