package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SettingsModeTest {

    private static Settings parse(Map<String, Object> values) {
        return Settings.parse(new Settings.Source() {
            public String getString(String path, String fallback) {
                return values.get(path) instanceof String s ? s : fallback;
            }

            public int getInt(String path, int fallback) {
                return fallback;
            }

            @SuppressWarnings("unchecked")
            public List<String> getStringList(String path) {
                return values.get(path) instanceof List<?> l ? (List<String>) l : List.of();
            }
        }, "server");
    }

    @Test
    void askUpToFullByDefault() {
        Settings s = parse(Map.of());
        assertEquals(Mode.ASK, s.mode());
        assertEquals(Mode.FULL, s.maxMode());
        assertEquals(Mode.AUTO, parse(Map.of("max-mode", "auto")).maxMode());
    }

    @Test
    void olderConfigsKeepWhatTheyAllowed() {
        assertEquals(Mode.READ, parse(Map.of("allowed-levels", List.of("read"))).mode());
        assertEquals(Mode.ASK, parse(Map.of("allowed-levels", List.of("read", "modify"))).mode());
        assertEquals(Mode.AUTO, parse(Map.of("allowed-levels", List.of("read", "modify", "command"))).mode());
        assertEquals(Mode.AUTO, parse(Map.of("allowed-levels", List.of("read", "modify", "command", "dangerous"))).mode());
        // `mode` wins over the old setting.
        assertEquals(Mode.READ, parse(Map.of("mode", "read", "allowed-levels", List.of("read", "modify"))).mode());
    }

    @Test
    void theMaxIsAtLeastTheMode() {
        Settings s = parse(Map.of("mode", "full"));
        assertEquals(Mode.FULL, s.maxMode());
        assertEquals(Mode.FULL, parse(Map.of("mode", "full", "max-mode", "read")).maxMode());
        Settings bad = parse(Map.of("mode", "yolo"));
        assertEquals(Mode.ASK, bad.mode());
        assertTrue(bad.warnings().stream().anyMatch(w -> w.startsWith("mode:")));
    }
}
