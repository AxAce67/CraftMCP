dependencies {
    // Built against the 3.x API; checked on Velocity 3 and 4 by scripts/velocity-e2e.sh.
    compileOnly("com.velocitypowered:velocity-api:3.4.0")
    annotationProcessor("com.velocitypowered:velocity-api:3.4.0")
    implementation(project(":plugin:common"))
}

// The version, as a constant the @Plugin annotation can use.
val generateBuildInfo by tasks.registering(Copy::class) {
    val props = mapOf("version" to project.version.toString())
    inputs.properties(props)
    from("src/main/templates")
    into(layout.buildDirectory.dir("generated/sources/templates"))
    expand(props)
}
sourceSets["main"].java.srcDir(generateBuildInfo.map { it.destinationDir })

tasks {
    jar {
        archiveFileName = "CraftMCP-Velocity-${project.version}.jar"
        dependsOn(":plugin:common:classes")
        from(project(":plugin:common").the<SourceSetContainer>()["main"].output)
    }
}
