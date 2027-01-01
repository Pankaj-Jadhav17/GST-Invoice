FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /app
COPY backend/pom.xml ./pom.xml
COPY backend/src ./src
RUN mvn -B package

FROM eclipse-temurin:17-jre
WORKDIR /app
ENV SERVER_PORT=8080
EXPOSE 8080
COPY --from=build /app/target/gst-invoice-backend-1.0.0.jar app.jar
ENTRYPOINT ["java", "-jar", "app.jar"]