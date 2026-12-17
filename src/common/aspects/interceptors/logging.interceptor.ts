import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, tap } from 'rxjs';
import { AppLoggerService } from '../../logger/app-logger.service';
import {
  AUDIT_OPERATION_KEY,
  AuditOperationMetadata,
} from '../decorators/audit-operation.decorator';
import { extractRequestMeta } from '../utils/execution-context.helper';

/**
 * Interceptor AOP transversal de auditoría y medición de rendimiento.
 *
 * @description
 * Envuelve la ejecución de cada endpoint REST y cada operación GraphQL para:
 * 1. Leer metadatos declarativos del decorador {@link AuditOperation}.
 * 2. Registrar el inicio de la petición con su `requestId`.
 * 3. Medir la latencia exacta en milisegundos al completar o fallar la ejecución.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  /**
   * Crea una instancia del interceptor de registro.
   *
   * @param logger Servicio centralizado de logs del servidor.
   * @param reflector Utilidad para leer metadatos AOP en tiempo de ejecución.
   */
  constructor(
    private readonly logger: AppLoggerService,
    private readonly reflector: Reflector,
  ) {}

  /**
   * Intercepta la invocación del handler objetivo aplicando trazabilidad antes y después.
   *
   * @param context Contexto actual de ejecución (REST o GraphQL).
   * @param next Flujo observable del controlador/resolver siguiente.
   * @returns Observable con el resultado del handler instrumentado.
   */
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const startTime = performance.now();
    const meta = extractRequestMeta(context);
    const auditMeta = this.reflector.getAllAndOverride<
      AuditOperationMetadata | undefined
    >(AUDIT_OPERATION_KEY, [context.getHandler(), context.getClass()]);

    const operationTag = auditMeta?.operation
      ? ` op=${auditMeta.operation}`
      : '';
    const clientIp = meta.req?.ip ?? 'local';

    this.logger.log(
      `[REQ] [${meta.protocol}] ${meta.target}${operationTag} | trace=${meta.requestId} | ip=${clientIp}`,
      LoggingInterceptor.name,
    );

    return next.handle().pipe(
      tap({
        next: () => {
          const durationMs = (performance.now() - startTime).toFixed(2);
          const status =
            meta.protocol === 'HTTP' && meta.res ? meta.res.statusCode : 200;
          this.logger.log(
            `[RES] [${meta.protocol}] ${meta.target}${operationTag} | status=${status} | ${durationMs}ms | trace=${meta.requestId}`,
            LoggingInterceptor.name,
          );
        },
        error: (err: Error) => {
          const durationMs = (performance.now() - startTime).toFixed(2);
          this.logger.warn(
            `[FAIL] [${meta.protocol}] ${meta.target}${operationTag} | ${durationMs}ms | reason=${err.message} | trace=${meta.requestId}`,
            LoggingInterceptor.name,
          );
        },
      }),
    );
  }
}
