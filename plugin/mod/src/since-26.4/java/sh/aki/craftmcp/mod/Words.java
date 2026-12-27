package sh.aki.craftmcp.mod;

import com.mojang.brigadier.arguments.ArgumentType;
import net.minecraft.commands.arguments.StringArgument;

/** One word in a command. 26.4 and later: commands take only the game's own types. */
final class Words {

    private Words() {
    }

    static ArgumentType<String> word() {
        return StringArgument.word();
    }
}
