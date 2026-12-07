package sh.aki.craftmcp.mod;

import java.nio.file.Path;
import java.util.List;

/** What differs between the mod loaders (Fabric, NeoForge); everything else is plain Minecraft. */
public interface Platform {

    /** "fabric" or "neoforge": the platform the relay is told, and the Modrinth loader. */
    String id();

    /** "Fabric" or "NeoForge", for people. */
    String name();

    /** The loader and its version, e.g. "Fabric Loader 0.20.1". */
    String loaderVersion();

    /** CraftMCP's own version. */
    String modVersion();

    Path gameDir();

    Path configDir();

    Path modsDir();

    boolean isLoaded(String modId);

    /** The mods, without the loader's own parts and the libraries inside other mods. */
    List<ModInfo> mods();

    /** Every jar with mod code, including those inside other mods, and the top-level mod each belongs to. */
    java.util.Map<Path, String> codeJars();

    record ModInfo(String id, String name, String version, String description, List<String> authors,
                   List<String> depends, Path file) {
    }
}
