plugins {
    // Applied by plugin/fabric/build.gradle.kts, with or without remapping depending on the Minecraft version.
    id("net.fabricmc.fabric-loom") version "1.19.7" apply false
}

/** Whether a folder of plugin/mod/src belongs to this Minecraft version: main, before-1.21.9, since-1.21.2-before-1.21.11, ... */
fun fits(folder: String, minecraft: String): Boolean {
    fun parts(v: String) = (v.split(".").map(String::toInt) + listOf(0, 0)).let { it[0] * 1_000_000 + it[1] * 1_000 + it[2] }
    val limits = Regex("(before|since)-([0-9.]+)").findAll(folder).map { it.destructured }.toList()
    return folder == "main" || limits.isNotEmpty() && limits.all { (word, v) -> (parts(minecraft) >= parts(v)) == (word == "since") }
}

subprojects {
    apply(plugin = "java-library")

    // The mods (plugin/<loader>/versions/<version>/gradle.properties): a jar is named after "minecraft", the newest version
    // it runs on, and "runs_on" lists the others.
    findProperty("minecraft")?.toString()?.let { minecraft ->
        val runsOn = findProperty("runs_on")?.toString()?.split(",") ?: listOf(minecraft)
        extra["oldest"] = runsOn.first()
        extra["newest"] = runsOn.last()
        extra["java"] = if (minecraft.startsWith("1.")) 21 else 25
        extra["modSources"] = file("$rootDir/plugin/mod/src").listFiles()!!.filter { fits(it.name, minecraft) }.sorted()
    }

    repositories {
        mavenCentral()
        maven("https://repo.papermc.io/repository/maven-public/")
    }

    extensions.configure<JavaPluginExtension> {
        toolchain.languageVersion = JavaLanguageVersion.of(25)
    }

    tasks.withType<JavaCompile>().configureEach {
        options.encoding = "UTF-8"
        options.release = 21
        options.compilerArgs.addAll(listOf("-Xlint:all,-processing,-serial", "-Werror"))
    }

    dependencies {
        "testImplementation"(platform("org.junit:junit-bom:5.13.4"))
        "testImplementation"("org.junit.jupiter:junit-jupiter")
        "testRuntimeOnly"("org.junit.platform:junit-platform-launcher")
    }

    tasks.withType<Test>().configureEach {
        useJUnitPlatform()
    }
}
