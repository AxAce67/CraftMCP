package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PathPolicyTest {

    @TempDir
    Path root;

    private PathPolicy policy() {
        return new PathPolicy(root, List.of("plugins/", "server.properties", "config/"),
                List.of("plugins/CraftMCP/", "plugins/secret/"));
    }

    @Test
    void allowsConfigFilesInAllowedPlaces() throws Exception {
        Files.createDirectories(root.resolve("plugins/Essentials"));
        assertTrue(policy().resolve("server.properties").isPresent());
        assertTrue(policy().resolve("plugins/Essentials/config.yml").isPresent());
        assertTrue(policy().resolve("./config/paper-global.yml").isPresent());
        assertEquals(root.toAbsolutePath().normalize().resolve("plugins/Essentials/config.yml"),
                policy().resolve("plugins/Essentials/config.yml").orElseThrow());
    }

    @Test
    void refusesEverythingElse() {
        PathPolicy p = policy();
        for (String bad : new String[]{"../outside.yml", "/etc/passwd", "plugins/../../x.yml", "world/level.dat",
                "plugins/Some.jar", "plugins/CraftMCP/config.yml", "plugins/secret/a.yml", "eula.txt", "",
                "plugins", "bukkit.yml", "plugins/x.yml\0.txt", "server.properties/../ops.json"}) {
            assertTrue(p.resolve(bad).isEmpty(), bad);
        }
    }

    @Test
    void refusesLinksThatLeadOutside() throws Exception {
        Path outside = Files.createTempDirectory("outside");
        Files.writeString(outside.resolve("secret.yml"), "x: 1");
        Files.createDirectories(root.resolve("plugins"));
        Files.createSymbolicLink(root.resolve("plugins/link"), outside);
        assertTrue(policy().resolve("plugins/link/secret.yml").isEmpty());
    }

    @Test
    void listsFoldersOnTheWayToAllowedPlaces() {
        PathPolicy p = policy();
        assertTrue(p.mayList(""));
        assertTrue(p.mayList("plugins"));
        assertTrue(p.mayList("plugins/Essentials"));
        assertFalse(p.mayList("world"));
        assertFalse(p.mayList("plugins/CraftMCP"));
        assertFalse(p.mayList("../"));
    }

    @Test
    void refusesNewFoldersUnderALinkThatLeadsOutside(@TempDir Path outside) throws Exception {
        Files.createDirectories(root.resolve("plugins"));
        Files.createSymbolicLink(root.resolve("plugins/link"), outside);
        PathPolicy p = policy();
        assertTrue(p.resolve("plugins/link/new/deeper/a.yml").isEmpty());
        assertTrue(p.resolve("plugins/link/a.yml").isEmpty());
        assertTrue(p.resolve("plugins/new/deeper/a.yml").isPresent());
    }

    @Test
    void filesThatDecidePermissionsNeedApproval() {
        PathPolicy p = policy();
        for (String s : new String[]{"server.properties", "./permissions.yml", "commands.yml", "plugins/LuckPerms/config.yml",
                "plugins/luckperms/yaml-storage/users/x.yml", "plugins/Essentials/userdata/x.yml", "config/luckperms/a.conf",
                "plugins/x/../LuckPerms/a.yml", "spigot.yml", "config/paper-global.yml"}) {
            assertTrue(p.needsApproval(s), s);
        }
        for (String s : new String[]{"plugins/Essentials2/config.yml", "plugins/dynmap/configuration.txt", "config/paper-world-defaults.yml"}) {
            assertFalse(p.needsApproval(s), s);
        }
    }
}
