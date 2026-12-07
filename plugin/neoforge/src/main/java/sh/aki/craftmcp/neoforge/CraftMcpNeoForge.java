package sh.aki.craftmcp.neoforge;

import net.neoforged.api.distmarker.Dist;
import net.neoforged.bus.api.IEventBus;
import net.neoforged.fml.ModContainer;
import net.neoforged.fml.ModList;
import net.neoforged.fml.common.Mod;
import net.neoforged.fml.loading.FMLPaths;
import net.neoforged.neoforge.common.NeoForge;
import net.neoforged.neoforge.event.RegisterCommandsEvent;
import net.neoforged.neoforge.event.server.ServerStartedEvent;
import net.neoforged.neoforge.event.server.ServerStoppingEvent;
import net.neoforged.neoforgespi.language.IModInfo;
import sh.aki.craftmcp.mod.ModCore;
import sh.aki.craftmcp.mod.Platform;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** The NeoForge server mod: hands the server's events to the shared {@link ModCore}. */
@Mod(value = "craftmcp", dist = Dist.DEDICATED_SERVER)
public final class CraftMcpNeoForge implements Platform {

    /** The loader itself and Minecraft, not mods anyone installed. */
    private static final List<String> BUILT_IN = List.of("minecraft", "neoforge");

    private final ModContainer self;

    public CraftMcpNeoForge(IEventBus modBus, ModContainer self) {
        this.self = self;
        ModCore core = new ModCore(this);
        core.beforeServer();
        NeoForge.EVENT_BUS.addListener((RegisterCommandsEvent e) -> core.register(e.getDispatcher()));
        NeoForge.EVENT_BUS.addListener((ServerStartedEvent e) -> core.started(e.getServer()));
        NeoForge.EVENT_BUS.addListener((ServerStoppingEvent e) -> core.stopping());
    }

    @Override
    public String id() {
        return "neoforge";
    }

    @Override
    public String name() {
        return "NeoForge";
    }

    @Override
    public String loaderVersion() {
        return "NeoForge " + ModList.get().getModContainerById("neoforge")
                .map(m -> m.getModInfo().getVersion().toString()).orElse("?");
    }

    @Override
    public String modVersion() {
        return self.getModInfo().getVersion().toString();
    }

    @Override
    public Path gameDir() {
        return FMLPaths.GAMEDIR.get();
    }

    @Override
    public Path configDir() {
        return FMLPaths.CONFIGDIR.get();
    }

    @Override
    public Path modsDir() {
        return FMLPaths.MODSDIR.get();
    }

    @Override
    public boolean isLoaded(String modId) {
        return ModList.get().isLoaded(modId);
    }

    @Override
    public List<ModInfo> mods() {
        List<ModInfo> out = new ArrayList<>();
        for (IModInfo m : ModList.get().getMods()) {
            if (BUILT_IN.contains(m.getModId())) {
                continue;
            }
            List<String> depends = new ArrayList<>();
            for (IModInfo.ModVersion d : m.getDependencies()) {
                if (d.getType() == IModInfo.DependencyType.REQUIRED && !BUILT_IN.contains(d.getModId())) {
                    depends.add(d.getModId());
                }
            }
            String authors = m.getConfig().getConfigElement("authors").map(Object::toString).orElse("");
            out.add(new ModInfo(m.getModId(), m.getDisplayName(), m.getVersion().toString(), m.getDescription(),
                    authors.isBlank() ? List.of() : List.of(authors), depends, jar(m)));
        }
        return out;
    }

    @Override
    public Map<Path, String> codeJars() {
        Map<Path, String> out = new LinkedHashMap<>();
        for (IModInfo m : ModList.get().getMods()) {
            Path jar = jar(m);
            if (jar != null && !BUILT_IN.contains(m.getModId())) {
                out.putIfAbsent(jar, m.getModId());
            }
        }
        return out;
    }

    private static Path jar(IModInfo m) {
        Path p = m.getOwningFile().getFile().getFilePath();
        return p != null && Files.isRegularFile(p) ? p : null;
    }
}
