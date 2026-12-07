package sh.aki.craftmcp.fabric;

import net.kyori.adventure.audience.Audience;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.permissions.Permissions;
import sh.aki.craftmcp.common.Messages;

import java.util.Locale;
import java.util.function.Consumer;
import java.util.logging.Logger;

/** Someone to talk to: a player, the console or whoever ran a command, with their language. */
record Who(String name, Locale locale, Consumer<Component> out) implements Audience {

    static Who of(CommandSourceStack source) {
        ServerPlayer p = source.getPlayer();
        return p != null ? of(p) : new Who(source.getTextName(), null, c -> source.sendSystemMessage(c));
    }

    static Who of(ServerPlayer p) {
        return new Who(p.getGameProfile().name(), locale(p.clientInformation().language()), p::sendSystemMessage);
    }

    static Who console(Logger log) {
        return new Who("Server", null, c -> log.info(c.getString()));
    }

    static boolean isAdmin(ServerPlayer p) {
        return p.permissions().hasPermission(Permissions.COMMANDS_ADMIN);
    }

    void send(Messages messages, String key, Object... args) {
        out.accept(Text.of(messages.get(this, key, args)));
    }

    /** "ja_jp" to ja. */
    private static Locale locale(String game) {
        return game == null || game.isEmpty() ? null : Locale.forLanguageTag(game.replace('_', '-'));
    }
}
