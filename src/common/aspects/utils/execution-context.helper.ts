import { ArgumentsHost, ContextType, ExecutionContext } from '@nestjs/common';
import { GqlArgumentsHost, GqlExecutionContext } from '@nestjs/graphql';
import { Request, Response } from 'express';

/**
 * Información normalizada extraída de un contexto HTTP o GraphQL.
 */
export interface NormalizedRequestMeta {
  /** Protocolo de transporte (`HTTP` o `GRAPHQL`). */
  protocol: 'HTTP' | 'GRAPHQL';
  /** Destino invocado (ej. `GET /api/samples` o `Mutation.createSample`). */
  target: string;
  /** Identificador de correlación de la petición. */
  requestId: string;
  /** Referencia al objeto Request de Express si está disponible. */
  req?: Request;
  /** Referencia al objeto Response de Express si está disponible. */
  res?: Response;
}

/**
 * Extrae metadatos unificados de ejecución desde un {@link ExecutionContext}
 * o un {@link ArgumentsHost}, soportando tanto controladores REST como resolvers GraphQL.
 *
 * @param host Contexto o host de argumentos de NestJS.
 * @returns Metadatos normalizados del protocolo, destino y petición asociada.
 */
export function extractRequestMeta(
  host: ExecutionContext | ArgumentsHost,
): NormalizedRequestMeta {
  const type = host.getType<ContextType | 'graphql'>();

  if (type === 'graphql') {
    const isExecCtx = 'getHandler' in host;
    const gqlHost = isExecCtx
      ? GqlExecutionContext.create(host as ExecutionContext)
      : GqlArgumentsHost.create(host);

    const ctx = gqlHost.getContext<{ req?: Request; res?: Response }>();
    const info = gqlHost.getInfo<{
      parentType?: { name?: string };
      fieldName?: string;
    }>();

    const parentName = info?.parentType?.name ?? 'GraphQL';
    const fieldName = info?.fieldName ?? 'operation';
    const req = ctx?.req;
    const requestId =
      (req?.headers?.['x-request-id'] as string | undefined) ?? 'no-trace-id';

    return {
      protocol: 'GRAPHQL',
      target: `${parentName}.${fieldName}`,
      requestId,
      req,
      res: ctx?.res,
    };
  }

  const httpCtx = host.switchToHttp();
  const req = httpCtx.getRequest<Request>();
  const res = httpCtx.getResponse<Response>();
  const requestId =
    (req?.headers?.['x-request-id'] as string | undefined) ?? 'no-trace-id';
  const method = req?.method ?? 'HTTP';
  const url = req?.originalUrl ?? req?.url ?? '/';

  return {
    protocol: 'HTTP',
    target: `${method} ${url}`,
    requestId,
    req,
    res,
  };
}
