pluginManagement {
    repositories {
        maven("https://maven.fabricmc.net/") { name = "Fabric" }
        maven("https://maven.neoforged.net/releases") { name = "NeoForge" }
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "CraftMCP"

include(":plugin:common", ":plugin:paper", ":plugin:velocity", ":plugin:fabric", ":plugin:neoforge")
