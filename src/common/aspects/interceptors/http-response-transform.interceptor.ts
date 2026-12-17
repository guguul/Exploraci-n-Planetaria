import {
  CallHandler,
  ContextType,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { map, Observable } from 'rxjs';
import {
  AUDIT_OPERATION_KEY,
  AuditOperationMetadata,
} from '../decorators/audit-operation.decorator';

/**
 * Formato estándar de respuesta exitosa para la API REST.
 */
export interface ApiResponseEnvelope<T> {
  /** Indica si la petición fue procesada correctamente. */
  success: true;
  /** Marca de tiempo ISO 8601 de generación de la respuesta. */
  timestamp: string;
  /** Ruta HTTP invocada. */
  path: string;
  /** Identificador de operación AOP asociado al endpoint. */
  operation: string;
  /** Identificador de correlación de la petición. */
  requestId: string;
  /** Carga útil devuelta por el controlador. */
  data: T;
}

/**
 * Interceptor AOP encargado de envolver uniformemente todas las respuestas REST
 * en un contrato estándar {@link ApiResponseEnvelope}.
 *
 * @description
 * Respeta el esquema tipado de GraphQL omitiendo la transformación cuando el
 * contexto de ejecución corresponde a `'graphql'`.
 */
@Injectable()
export class HttpResponseTransformInterceptor<T>
  implements NestInterceptor<T, ApiResponseEnvelope<T> | T>
{
  /**
   * Crea una instancia del interceptor de transformación de respuestas HTTP.
   *
   * @param reflector Utilidad para leer metadatos `@AuditOperation`.
   */
  constructor(private readonly reflector: Reflector) {}

  /**
   * Transforma las respuestas HTTP salientes agregando metadatos de trazabilidad.
   *
   * @param context Contexto de ejecución NestJS.
   * @param next Siguiente manipulador en el pipeline.
   * @returns Respuesta envuelta en {@link ApiResponseEnvelope} para HTTP o intacta para GraphQL.
   */
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponseEnvelope<T> | T> {
    if (context.getType<ContextType | 'graphql'>() !== 'http') {
      return next.handle();
    }

    const req = context.switchToHttp().getRequest<Request>();
    const auditMeta = this.reflector.getAllAndOverride<
      AuditOperationMetadata | undefined
    >(AUDIT_OPERATION_KEY, [context.getHandler(), context.getClass()]);

    const requestId =
      (req.headers['x-request-id'] as string | undefined) ?? 'no-trace-id';

    return next.handle().pipe(
      map((data) => ({
        success: true as const,
        timestamp: new Date().toISOString(),
        path: req.originalUrl ?? req.url,
        operation: auditMeta?.operation ?? 'HTTP_OPERATION',
        requestId,
        data,
      })),
    );
  }
}
