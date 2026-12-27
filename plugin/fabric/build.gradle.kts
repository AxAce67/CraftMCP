import net.fabricmc.loom.api.LoomGradleExtensionAPI

// One project per Minecraft version (versions/<version>/gradle.properties), all built by this file.
// Minecraft 26.x is not obfuscated and needs no remapping; 1.21.x is, and is remapped from Mojang's names.
val minecraft = property("minecraft").toString()
val javaRelease = project.extra["java"] as Int
val remap = minecraft.startsWith("1.")
apply(plugin = if (remap) "net.fabricmc.fabric-loom-remap" else "net.fabricmc.fabric-loom")

val base = file("../..")

// What differs between Minecraft versions is in folders of its own, chosen in the root build.gradle.kts.
@Suppress("UNCHECKED_CAST")
val modSources = project.extra["modSources"] as List<File>

// The mod itself is plain Minecraft code, shared with NeoForge; only the entry point is Fabric's.
the<SourceSetContainer>()["main"].apply {
    java.setSrcDirs(listOf(base.resolve("src/main/java")) + modSources.map { it.resolve("java") })
    resources.setSrcDirs(listOf(base.resolve("src/main/resources")) + modSources.map { it.resolve("resources") })
}

val loom = the<LoomGradleExtensionAPI>()
val modImpl = if (remap) "modImplementation" else "implementation"

dependencies {
    "minecraft"("com.mojang:minecraft:${project.extra["newest"]}")
    if (remap) {
        "mappings"(loom.officialMojangMappings())
    }
    modImpl("net.fabricmc:fabric-loader:0.20.1")
    modImpl("net.fabricmc.fabric-api:fabric-api:${property("fabric_api")}")
    "compileOnly"(project(":plugin:common"))
    "compileOnly"("net.luckperms:api:5.5")
    // What Paper and Velocity have and Fabric does not, bundled inside the mod jar.
    for (lib in listOf(
        "net.kyori:adventure-api:4.17.0", "net.kyori:adventure-key:4.17.0", "net.kyori:adventure-text-minimessage:4.17.0",
        "net.kyori:examination-api:1.3.0", "net.kyori:examination-string:1.3.0", "org.yaml:snakeyaml:2.4",
    )) {
        "implementation"(lib)
        "include"(lib)
    }
}

val jarName = "CraftMCP-Fabric-${project.version}+$minecraft.jar"

tasks {
    withType<JavaCompile>().configureEach {
        options.release = javaRelease
    }

    named<ProcessResources>("processResources") {
        val range = ">=${project.extra["oldest"]} <=${project.extra["newest"]}"
        val props = mapOf("version" to project.version, "minecraft" to range, "java" to javaRelease)
        inputs.properties(props)
        filesMatching("fabric.mod.json") {
            expand(props)
        }
    }

    named<Jar>("jar") {
        archiveFileName = if (remap) jarName.replace(".jar", "-dev.jar") else jarName
        dependsOn(":plugin:common:classes", ":plugin:common:processResources")
        from(project(":plugin:common").the<SourceSetContainer>()["main"].output)
    }

    if (remap) {
        named<AbstractArchiveTask>("remapJar") {
            archiveFileName = jarName
        }
    }
}
