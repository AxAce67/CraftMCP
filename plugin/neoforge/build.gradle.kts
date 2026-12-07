plugins {
    id("net.neoforged.moddev") version "2.0.149"
}

val minecraft = "26.3"

// The mod itself is plain Minecraft code, shared with Fabric; only the entry point is NeoForge's.
sourceSets.main {
    java.srcDir("../mod/src/main/java")
    resources.srcDir("../mod/src/main/resources")
}

neoForge {
    version = "26.3.0.119"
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
        // 26.x needs Java 25.
        options.release = 25
    }

    processResources {
        val props = mapOf("version" to project.version, "minecraft" to minecraft)
        inputs.properties(props)
        filesMatching("META-INF/neoforge.mods.toml") {
            expand(props)
        }
    }

    jar {
        archiveFileName = "CraftMCP-NeoForge-${project.version}.jar"
        dependsOn(":plugin:common:classes", ":plugin:common:processResources")
        from(project(":plugin:common").the<SourceSetContainer>()["main"].output)
    }
}
