plugins {
    id("xyz.jpenilla.run-paper") version "3.1.0"
}

dependencies {
    compileOnly("io.papermc.paper:paper-api:1.20.6-R0.1-SNAPSHOT")
    implementation(project(":plugin:common"))
    testImplementation("io.papermc.paper:paper-api:1.20.6-R0.1-SNAPSHOT")
}

tasks {
    jar {
        archiveFileName = "CraftMCP-Paper-${project.version}.jar"
        dependsOn(":plugin:common:classes")
        from(project(":plugin:common").the<SourceSetContainer>()["main"].output)
    }

    processResources {
        val props = mapOf("version" to project.version)
        inputs.properties(props)
        filesMatching("plugin.yml") {
            expand(props)
        }
    }

    runServer {
        minecraftVersion("26.3")
    }
}
