plugins {
    // Minecraft 26.x is not obfuscated, so this Loom does not remap.
    id("net.fabricmc.fabric-loom") version "1.19.7"
}

val minecraft = "26.3"

// The mod itself is plain Minecraft code, shared with NeoForge; only the entry point is Fabric's.
sourceSets.main {
    java.srcDir("../mod/src/main/java")
    resources.srcDir("../mod/src/main/resources")
}

dependencies {
    minecraft("com.mojang:minecraft:$minecraft")
    implementation("net.fabricmc:fabric-loader:0.20.1")
    implementation("net.fabricmc.fabric-api:fabric-api:0.169.0+$minecraft")
    compileOnly(project(":plugin:common"))
    compileOnly("net.luckperms:api:5.5")
    // What Paper and Velocity have and Fabric does not, bundled inside the mod jar.
    for (lib in listOf(
        "net.kyori:adventure-api:4.17.0", "net.kyori:adventure-key:4.17.0", "net.kyori:adventure-text-minimessage:4.17.0",
        "net.kyori:examination-api:1.3.0", "net.kyori:examination-string:1.3.0", "org.yaml:snakeyaml:2.4",
    )) {
        implementation(lib)
        include(lib)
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
        filesMatching("fabric.mod.json") {
            expand(props)
        }
    }

    jar {
        archiveFileName = "CraftMCP-Fabric-${project.version}.jar"
        dependsOn(":plugin:common:classes", ":plugin:common:processResources")
        from(project(":plugin:common").the<SourceSetContainer>()["main"].output)
    }
}
