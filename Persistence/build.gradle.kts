plugins {
    id("java")
    id("jacoco")
}

group = "com.example"
version = "1.0-SNAPSHOT"

repositories {
    mavenCentral()
}

dependencies {
    // 1. Importam BOM-ul Spring Boot care defineste automat versiunile tuturor pachetelor
    implementation(platform("org.springframework.boot:spring-boot-dependencies:3.2.3"))

    // 2. Modulul de Model
    implementation(project(":Model"))

    // 3. Dependintele Spring (fara versiune scrisa manual, sunt preluate automat din BOM)
    implementation("org.springframework.boot:spring-boot-starter-data-jpa")
    runtimeOnly("org.postgresql:postgresql")

    // 4. Testare
    testImplementation("org.springframework.boot:spring-boot-starter-test")
    testRuntimeOnly("org.junit.platform:junit-platform-launcher")
}

java {
    toolchain {
        languageVersion.set(JavaLanguageVersion.of(21))
    }
}

jacoco {
    toolVersion = "0.8.12"
}

tasks.test {
    useJUnitPlatform()
    finalizedBy(tasks.jacocoTestReport)
}

tasks.jacocoTestReport {
    dependsOn(tasks.test)

    reports {
        xml.required.set(true)
        html.required.set(true)
    }
}