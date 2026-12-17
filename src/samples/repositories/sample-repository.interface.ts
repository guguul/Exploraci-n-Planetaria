import { FilterSamplesDto } from '../dto/filter-samples.dto';
import { Sample } from '../entities/sample.entity';

/**
 * Token de inyección de dependencias para desacoplar el servicio de muestras
 * de la implementación concreta de almacenamiento.
 */
export const SAMPLE_REPOSITORY_TOKEN = Symbol('SAMPLE_REPOSITORY_TOKEN');

/**
 * Contrato de persistencia para el catálogo de muestras planetarias.
 */
export interface ISampleRepository {
  /**
   * Obtiene todas las muestras almacenadas aplicando filtros opcionales.
   *
   * @param filter Criterios opcionales de búsqueda.
   * @returns Lista de muestras coincidentes.
   */
  findAll(filter?: FilterSamplesDto): Promise<Sample[]>;

  /**
   * Busca una muestra por su identificador único.
   *
   * @param id Identificador UUID de la muestra.
   * @returns La muestra encontrada o `null` si no existe.
   */
  findById(id: string): Promise<Sample | null>;

  /**
   * Persiste una nueva muestra en el almacén de datos.
   *
   * @param sample Entidad completa de la muestra a guardar.
   * @returns La muestra almacenada.
   */
  create(sample: Sample): Promise<Sample>;

  /**
   * Actualiza los datos de una muestra existente.
   *
   * @param id Identificador único de la muestra a modificar.
   * @param updated Muestra con los campos actualizados.
   * @returns La muestra actualizada o `null` si no existe.
   */
  update(id: string, updated: Sample): Promise<Sample | null>;

  /**
   * Elimina permanentemente una muestra del catálogo.
   *
   * @param id Identificador único de la muestra a eliminar.
   * @returns La muestra eliminada o `null` si no se encontró.
   */
  delete(id: string): Promise<Sample | null>;
}
