package sh.aki.craftmcp.mod;

import java.util.UUID;

/** A player by name and id, whether online or not. */
public record Profile(String name, UUID id) {
}
