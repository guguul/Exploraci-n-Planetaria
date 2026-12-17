import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import {
  MiddlewareConsumer,
  Module,
  NestModule,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, HttpAdapterHost } from '@nestjs/core';
import { GraphQLModule } from '@nestjs/graphql';
import express, { Express, Request, Response } from 'express';
import { join } from 'node:path';
import { AllExceptionsFilter } from './common/aspects/filters/all-exceptions.filter';
import { HttpResponseTransformInterceptor } from './common/aspects/interceptors/http-response-transform.interceptor';
import { LoggingInterceptor } from './common/aspects/interceptors/logging.interceptor';
import { RequestContextMiddleware } from './common/aspects/middleware/request-context.middleware';
import { LoggerModule } from './common/logger/logger.module';
import { SamplesModule } from './samples/samples.module';

/**
 * Módulo raíz de la aplicación NestJS.
 *
 * @description
 * Integra la configuración global, el registro centralizado de logs,
 * el motor GraphQL (Apollo), el módulo de muestras planetarias, los archivos
 * estáticos de la interfaz web (incluyendo el modelo 3D y Three.js)
 * y los aspectos AOP transversales.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    LoggerModule,
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: true,
      sortSchema: true,
      graphiql: true,
      introspection: true,
      context: ({ req, res }: { req: Request; res: Response }) => ({
        req,
        res,
      }),
    }),
    SamplesModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpResponseTransformInterceptor,
    },
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
  ],
})
export class AppModule implements NestModule, OnModuleInit {
  /**
   * Inyecta el adaptador HTTP subyacente para exponer la interfaz web estática.
   *
   * @param httpAdapterHost Contenedor del adaptador HTTP activo en NestJS.
   */
  constructor(private readonly httpAdapterHost: HttpAdapterHost) {}

  /**
   * Registra los middlewares transversales de trazabilidad sobre todas las rutas.
   *
   * @param consumer Constructor de configuración de middlewares de NestJS.
   */
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('{*path}');
  }

  /**
   * Monta la carpeta `public/` y los módulos ESM de Three.js para la escena 3D.
   */
  onModuleInit(): void {
    const adapter = this.httpAdapterHost.httpAdapter;
    if (!adapter) return;

    const expressApp = adapter.getInstance<Express>();
    expressApp.use(
      '/vendor/three',
      express.static(join(process.cwd(), 'node_modules', 'three')),
    );
    expressApp.use(
      express.static(join(process.cwd(), 'public'), {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.glb')) {
            res.setHeader('Content-Type', 'model/gltf-binary');
          }
        },
      }),
    );
  }
}
