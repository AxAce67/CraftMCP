package sh.aki.craftmcp.mod;

import net.minecraft.network.chat.ClickEvent;
import net.minecraft.network.chat.Style;

/** Text that can be clicked in the chat. Before 1.21.5. */
public final class Links {

    private Links() {
    }

    public static Style runCommand(Style style, String command) {
        return style.withClickEvent(new ClickEvent(ClickEvent.Action.RUN_COMMAND, command));
    }

    public static Style openUrl(Style style, String url) {
        return style.withClickEvent(new ClickEvent(ClickEvent.Action.OPEN_URL, url));
    }
}
