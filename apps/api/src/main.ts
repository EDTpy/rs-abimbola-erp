import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { AppModule } from "./app.module";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
    }),
  );

  app.enableCors({
    origin: "*",
    credentials: true,
  });

  app.setGlobalPrefix("api/v1");

  const port = 3001;

  await app.listen(port, "0.0.0.0");
  console.log(
    `\n🚀 RS Abimbola ERP API running on: http://localhost:${port}/api/v1\n`,
  );
}

bootstrap().catch((err) => {
  console.error("❌ Failed to start server:", err);
  process.exit(1);
});
