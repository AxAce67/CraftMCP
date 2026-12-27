package sh.aki.craftmcp.mod;

import com.mojang.brigadier.arguments.ArgumentType;
import com.mojang.brigadier.arguments.StringArgumentType;

/** One word in a command. Before 26.4. */
final class Words {

    private Words() {
    }

    static ArgumentType<String> word() {
        return StringArgumentType.word();
    }
}
