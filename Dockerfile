# Etapa 1: Compilarea proiectului multi-modul
FROM eclipse-temurin:21-jdk-alpine AS build
WORKDIR /app
COPY . .
RUN chmod +x gradlew && ./gradlew :API:bootJar --no-daemon && rm -f /app/API/build/libs/*-plain.jar

# Etapa 2: Rulare ușoară (consum mic de RAM)
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app
COPY --from=build /app/API/build/libs/*.jar app.jar
EXPOSE 8080
ENTRYPOINT ["java", "-Xmx384m", "-jar", "app.jar"]