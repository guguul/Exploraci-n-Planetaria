import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';

/**
 * Expresión regular estricta para validar identificadores UUID v4 (u otros UUID estándar).
 */
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Pipe AOP de validación para parámetros de identificación única de muestras.
 *
 * @description
 * Intercepta el argumento `id` antes de entrar al controlador o resolver,
 * verificando que cumpla con el formato UUID estándar para evitar consultas
 * inválidas en la capa de dominio.
 */
@Injectable()
export class ParseUuidPipe implements PipeTransform<string, string> {
  /**
   * Valida y normaliza una cadena UUID.
   *
   * @param value Valor recibido en la ruta REST o argumento GraphQL.
   * @returns El identificador UUID normalizado en minúsculas.
   * @throws {BadRequestException} Si el valor está vacío o no tiene formato UUID válido.
   */
  transform(value: string): string {
    if (typeof value !== 'string' || !UUID_REGEX.test(value.trim())) {
      throw new BadRequestException(
        `El identificador '${value}' no tiene un formato UUID válido.`,
      );
    }

    return value.trim().toLowerCase();
  }
}
