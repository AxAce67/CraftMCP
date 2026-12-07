pluginManagement {
    repositories {
        maven("https://maven.fabricmc.net/") { name = "Fabric" }
        maven("https://maven.neoforged.net/releases") { name = "NeoForge" }
        gradlePluginPortal()
        mavenCentral()
    }
}

rootProject.name = "CraftMCP"

include(":plugin:common", ":plugin:paper", ":plugin:velocity")

// The Fabric and NeoForge mods, once per Minecraft version (plugin/<loader>/versions/<version>); each loader's
// versions are all built by plugin/<loader>/build.gradle.kts.
for (loader in listOf("fabric", "neoforge")) {
    for (v in file("plugin/$loader/versions").list()!!.sorted()) {
        include(":plugin:$loader-$v")
        project(":plugin:$loader-$v").projectDir = file("plugin/$loader/versions/$v")
        project(":plugin:$loader-$v").buildFileName = "../../build.gradle.kts"
    }
}
