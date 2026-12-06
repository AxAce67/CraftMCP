dependencies {
    // Both Paper and Velocity ship Gson.
    compileOnly("com.google.code.gson:gson:2.10.1")
    // Paper and Velocity both ship Adventure and MiniMessage, for the messages players see.
    compileOnly("net.kyori:adventure-api:4.17.0")
    compileOnly("net.kyori:adventure-text-minimessage:4.17.0")
    testImplementation("com.google.code.gson:gson:2.10.1")
}
