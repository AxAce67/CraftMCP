package sh.aki.craftmcp.mod;

import net.minecraft.network.chat.ClickEvent;
import net.minecraft.network.chat.Style;

import java.net.URI;

/** Text that can be clicked in the chat. 1.21.5 and later. */
public final class Links {

    private Links() {
    }

    public static Style runCommand(Style style, String command) {
        return style.withClickEvent(new ClickEvent.RunCommand(command));
    }

    public static Style openUrl(Style style, String url) {
        try {
            return style.withClickEvent(new ClickEvent.OpenUrl(URI.create(url)));
        } catch (IllegalArgumentException notALink) {
            return style;
        }
    }
}
