# Stage 1: Build the application
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

COPY pom.xml .
COPY .mvn .mvn
COPY mvnw .
COPY mvnw.cmd .

RUN mvn dependency:go-offline -B

COPY src src

RUN mvn clean verify

# Stage 2: Create the runtime image
FROM eclipse-temurin:21-jre
WORKDIR /app

COPY --from=build /app/target/*.jar app.jar

RUN groupadd --system app && useradd --system --gid app app
USER app

EXPOSE 8080

ENTRYPOINT ["java", "-jar", "app.jar"]