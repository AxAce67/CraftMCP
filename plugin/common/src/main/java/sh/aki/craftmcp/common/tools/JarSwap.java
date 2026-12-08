package sh.aki.craftmcp.common.tools;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.ArrayList;
import java.util.List;

/**
 * Puts a downloaded jar in place of the old ones, which are moved to a folder of their own. All or nothing: if any
 * step fails, the old jars go back where they were, so the server never ends up without the plugin.
 */
final class JarSwap {
    private JarSwap() {
    }

    /**
     * @param part   the checked download
     * @param target where the new jar goes
     * @param old    the jars it replaces
     * @param keep   the folder the old jars are moved to
     * @param base   what the moved paths in the result are written relative to (the server folder)
     * @return "old.jar -> plugins/.../old.jar" for each jar moved
     */
    static List<String> replace(Path part, Path target, List<Path> old, Path keep, Path base) throws IOException {
        Path root = base.toAbsolutePath().normalize();
        List<Path[]> done = new ArrayList<>();
        List<String> moved = new ArrayList<>();
        try {
            if (!old.isEmpty()) {
                Files.createDirectories(keep);
                for (Path o : old) {
                    Path to = keep.resolve(o.getFileName());
                    Files.move(o, to, StandardCopyOption.REPLACE_EXISTING);
                    done.add(new Path[] {o, to});
                    Path abs = to.toAbsolutePath().normalize();
                    String shown = abs.startsWith(root) ? root.relativize(abs).toString() : abs.toString();
                    moved.add(o.getFileName() + " -> " + shown.replace('\\', '/'));
                }
            }
            Files.move(part, target, StandardCopyOption.REPLACE_EXISTING);
            return moved;
        } catch (IOException | RuntimeException e) {
            for (int i = done.size() - 1; i >= 0; i--) {
                try {
                    Files.move(done.get(i)[1], done.get(i)[0], StandardCopyOption.REPLACE_EXISTING);
                } catch (IOException back) {
                    e.addSuppressed(back);
                }
            }
            throw e;
        }
    }
}
