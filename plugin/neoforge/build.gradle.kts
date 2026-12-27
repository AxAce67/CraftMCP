plugins {
    id("net.neoforged.moddev") version "2.0.149"
}

// One project per Minecraft version (versions/<version>/gradle.properties), all built by this file.
val minecraft = property("minecraft").toString()
val javaRelease = project.extra["java"] as Int
val base = file("../..")

// The mod itself is plain Minecraft code, shared with Fabric; only the entry point is NeoForge's.
sourceSets.main {
    // What differs between Minecraft versions is in folders of its own, chosen in the root build.gradle.kts.
    @Suppress("UNCHECKED_CAST")
    val modSources = project.extra["modSources"] as List<File>
    java.setSrcDirs(listOf(base.resolve("src/main/java")) + modSources.map { it.resolve("java") })
    resources.setSrcDirs(listOf(base.resolve("src/main/resources")) + modSources.map { it.resolve("resources") })
}

neoForge {
    version = property("neoforge").toString()
}

dependencies {
    compileOnly(project(":plugin:common"))
    compileOnly("net.luckperms:api:5.5")
    // What Paper and Velocity have and NeoForge does not, inside the mod jar (NeoForge picks one copy when
    // several mods bring the same library).
    for (lib in listOf(
        "net.kyori:adventure-api:4.17.0", "net.kyori:adventure-key:4.17.0", "net.kyori:adventure-text-minimessage:4.17.0",
        "net.kyori:examination-api:1.3.0", "net.kyori:examination-string:1.3.0", "org.yaml:snakeyaml:2.4",
    )) {
        implementation(lib)
        jarJar(lib)
    }
}

tasks {
    withType<JavaCompile>().configureEach {
        options.release = javaRelease
    }

    processResources {
        val (oldest, newest) = listOf("oldest", "newest").map { project.extra[it].toString() }
        // NeoForge refuses a range whose ends are the same.
        val range = if (oldest == newest) "[$oldest]" else "[$oldest,$newest]"
        val props = mapOf("version" to project.version, "oldest" to oldest, "range" to range)
        inputs.properties(props)
        filesMatching("META-INF/neoforge.mods.toml") {
            expand(props)
        }
    }

    jar {
        archiveFileName = "CraftMCP-NeoForge-${project.version}+$minecraft.jar"
        dependsOn(":plugin:common:classes", ":plugin:common:processResources")
        from(project(":plugin:common").the<SourceSetContainer>()["main"].output)
    }
}
