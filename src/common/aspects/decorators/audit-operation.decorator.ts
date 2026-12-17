import { SetMetadata } from '@nestjs/common';

/**
 * Clave de metadatos utilizada por los aspectos AOP para identificar
 * el nombre lógico de la operación ejecutada.
 */
export const AUDIT_OPERATION_KEY = 'aop:audit_operation';

/**
 * Estructura de metadatos asociada a un punto de corte (join point) de auditoría.
 */
export interface AuditOperationMetadata {
  /** Identificador canónico de la operación (ej. `CREATE_SAMPLE`). */
  operation: string;
  /** Descripción breve de la acción de dominio. */
  description?: string;
}

/**
 * Decorador AOP personalizado para etiquetar endpoints REST y resolvers GraphQL
 * con metadatos de auditoría y trazabilidad.
 *
 * @param operation Nombre único de la operación de negocio.
 * @param description Descripción legible opcional para los registros de auditoría.
 * @returns Decorador aplicable a métodos de controladores o resolvers.
 * @example
 * ```ts
 * @AuditOperation('CREATE_SAMPLE', 'Registra una nueva muestra planetaria')
 * ```
 */
export const AuditOperation = (
  operation: string,
  description?: string,
): MethodDecorator =>
  SetMetadata(AUDIT_OPERATION_KEY, {
    operation,
    description,
  } satisfies AuditOperationMetadata);
