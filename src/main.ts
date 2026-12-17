import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AppLoggerService } from './common/logger/app-logger.service';

/**
 * Punto de entrada principal del servidor de catalogación planetaria.
 *
 * @description
 * Inicializa la instancia NestJS con el logger personalizado, habilita CORS,
 * configura el {@link ValidationPipe} global (AOP de validación de entradas)
 * e inicia la escucha HTTP para la interfaz web, la API REST y la API GraphQL.
 */
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });

  const logger = app.get(AppLoggerService);
  app.useLogger(logger);

  app.enableCors();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
    }),
  );

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);

  const baseUrl = `http://localhost:${port}`;
  logger.log(`Interfaz Web disponible en: ${baseUrl}`, 'Bootstrap');
  logger.log(`API REST disponible en: ${baseUrl}/api/samples`, 'Bootstrap');
  logger.log(`API GraphQL (y GraphiQL) en: ${baseUrl}/graphql`, 'Bootstrap');
}

void bootstrap();
