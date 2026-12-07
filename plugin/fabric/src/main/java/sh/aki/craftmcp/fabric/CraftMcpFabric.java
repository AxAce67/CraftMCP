package sh.aki.craftmcp.fabric;

import net.fabricmc.api.DedicatedServerModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.loader.api.FabricLoader;
import net.fabricmc.loader.api.ModContainer;
import net.fabricmc.loader.api.metadata.ModDependency;
import net.fabricmc.loader.api.metadata.ModMetadata;
import net.fabricmc.loader.api.metadata.Person;
import sh.aki.craftmcp.mod.ModCore;
import sh.aki.craftmcp.mod.Platform;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** The Fabric server mod: hands the server's events to the shared {@link ModCore}. */
public final class CraftMcpFabric implements DedicatedServerModInitializer, Platform {

    /** The loader itself and what it is made of, not mods anyone installed. */
    private static final List<String> BUILT_IN = List.of("java", "minecraft", "fabricloader", "mixinextras");

    private final FabricLoader loader = FabricLoader.getInstance();

    @Override
    public void onInitializeServer() {
        ModCore core = new ModCore(this);
        core.beforeServer();
        CommandRegistrationCallback.EVENT.register((dispatcher, registries, environment) -> core.register(dispatcher));
        ServerLifecycleEvents.SERVER_STARTED.register(core::started);
        ServerLifecycleEvents.SERVER_STOPPING.register(s -> core.stopping());
    }

    @Override
    public String id() {
        return "fabric";
    }

    @Override
    public String name() {
        return "Fabric";
    }

    @Override
    public String loaderVersion() {
        return "Fabric Loader " + loader.getModContainer("fabricloader")
                .map(m -> m.getMetadata().getVersion().getFriendlyString()).orElse("?");
    }

    @Override
    public String modVersion() {
        return loader.getModContainer("craftmcp").map(m -> m.getMetadata().getVersion().getFriendlyString()).orElse("?");
    }

    @Override
    public Path gameDir() {
        return loader.getGameDir();
    }

    @Override
    public Path configDir() {
        return loader.getConfigDir();
    }

    @Override
    public Path modsDir() {
        return loader.getGameDir().resolve("mods");
    }

    @Override
    public boolean isLoaded(String modId) {
        return loader.isModLoaded(modId);
    }

    @Override
    public List<ModInfo> mods() {
        List<ModInfo> out = new ArrayList<>();
        for (ModContainer m : loader.getAllMods()) {
            ModMetadata md = m.getMetadata();
            if (m.getContainingMod().isPresent() || BUILT_IN.contains(md.getId())) {
                continue;
            }
            List<String> depends = new ArrayList<>();
            for (ModDependency d : md.getDependencies()) {
                if (d.getKind() == ModDependency.Kind.DEPENDS && !BUILT_IN.contains(d.getModId())) {
                    depends.add(d.getModId());
                }
            }
            out.add(new ModInfo(md.getId(), md.getName(), md.getVersion().getFriendlyString(), md.getDescription(),
                    md.getAuthors().stream().map(Person::getName).toList(), depends, jar(m)));
        }
        return out;
    }

    @Override
    public Map<Path, String> codeJars() {
        Map<Path, String> out = new LinkedHashMap<>();
        for (ModContainer m : loader.getAllMods()) {
            if (BUILT_IN.contains(m.getMetadata().getId())) {
                continue;
            }
            ModContainer top = m;
            while (top.getContainingMod().isPresent()) {
                top = top.getContainingMod().get();
            }
            Path jar = jar(m);
            if (jar != null) {
                out.put(jar, top.getMetadata().getId());
            }
        }
        return out;
    }

    private static Path jar(ModContainer m) {
        for (Path p : m.getOrigin().getKind() == net.fabricmc.loader.api.metadata.ModOrigin.Kind.PATH
                ? m.getOrigin().getPaths() : List.<Path>of()) {
            if (Files.isRegularFile(p) && p.toString().endsWith(".jar")) {
                return p;
            }
        }
        return null;
    }
}
