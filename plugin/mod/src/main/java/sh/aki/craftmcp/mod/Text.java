package sh.aki.craftmcp.mod;

import net.kyori.adventure.text.TextComponent;
import net.kyori.adventure.text.event.ClickEvent;
import net.kyori.adventure.text.format.TextDecoration;
import net.minecraft.network.chat.Component;
import net.minecraft.network.chat.MutableComponent;
import net.minecraft.network.chat.Style;


/** Turns the messages (MiniMessage, rendered by Adventure) into Minecraft's own text. */
final class Text {

    private Text() {
    }

    static Component of(net.kyori.adventure.text.Component c) {
        MutableComponent out = Component.literal(c instanceof TextComponent t ? t.content() : "");
        Style style = Style.EMPTY;
        if (c.color() != null) {
            style = style.withColor(c.color().value());
        }
        style = style.withBold(flag(c, TextDecoration.BOLD)).withItalic(flag(c, TextDecoration.ITALIC))
                .withUnderlined(flag(c, TextDecoration.UNDERLINED)).withStrikethrough(flag(c, TextDecoration.STRIKETHROUGH))
                .withObfuscated(flag(c, TextDecoration.OBFUSCATED));
        ClickEvent click = c.clickEvent();
        if (click != null) {
            if (click.action() == ClickEvent.Action.RUN_COMMAND) {
                style = Compat.runCommand(style, click.value());
            } else if (click.action() == ClickEvent.Action.OPEN_URL) {
                style = Compat.openUrl(style, click.value());
            }
        }
        out.setStyle(style);
        for (net.kyori.adventure.text.Component child : c.children()) {
            out.append(of(child));
        }
        return out;
    }

    private static Boolean flag(net.kyori.adventure.text.Component c, TextDecoration d) {
        return switch (c.decoration(d)) {
            case TRUE -> true;
            case FALSE -> false;
            case NOT_SET -> null;
        };
    }
}
