pluginManagement {
    repositories {
        maven("https://maven.fabricmc.net/") { name = "Fabric" }
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "CraftMCP"

include(":plugin:common", ":plugin:paper", ":plugin:velocity", ":plugin:fabric")
