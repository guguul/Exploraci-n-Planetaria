import { Args, ID, Mutation, Query, Resolver } from '@nestjs/graphql';
import { AuditOperation } from '../common/aspects/decorators/audit-operation.decorator';
import { ParseUuidPipe } from '../common/aspects/pipes/parse-uuid.pipe';
import { CreateSampleDto } from './dto/create-sample.dto';
import { FilterSamplesDto } from './dto/filter-samples.dto';
import { UpdateSampleDto } from './dto/update-sample.dto';
import { Sample, SampleStats } from './entities/sample.entity';
import { SamplesService } from './samples.service';

/**
 * Resolver GraphQL para consultar, crear, editar y eliminar muestras planetarias.
 *
 * @description
 * Expone Queries y Mutations sobre `/graphql` reutilizando el mismo servicio de dominio,
 * DTOs validados y aspectos AOP transversales (logs, auditoría y manejo de excepciones)
 * que la API REST.
 */
@Resolver(() => Sample)
export class SamplesResolver {
  /**
   * Inyecta el servicio de dominio de muestras planetarias.
   *
   * @param samplesService Servicio centralizado de lógica de negocio.
   */
  constructor(private readonly samplesService: SamplesService) {}

  /**
   * Consulta el listado de muestras con filtros opcionales.
   *
   * @param filter Criterios opcionales (`status`, `sector`, `property`, `search`).
   * @returns Arreglo de muestras coincidentes.
   */
  @Query(() => [Sample], {
    name: 'samples',
    description:
      'Consulta todas las muestras planetarias con filtros opcionales.',
  })
  @AuditOperation(
    'GQL_LIST_SAMPLES',
    'Consulta listado de muestras vía GraphQL',
  )
  findAll(
    @Args('filter', { nullable: true }) filter?: FilterSamplesDto,
  ): Promise<Sample[]> {
    return this.samplesService.findAll(filter);
  }

  /**
   * Consulta una muestra individual por su identificador único UUID.
   *
   * @param id Identificador único validado con {@link ParseUuidPipe}.
   * @returns La muestra encontrada.
   */
  @Query(() => Sample, {
    name: 'sample',
    description: 'Obtiene el detalle de una muestra por su identificador UUID.',
  })
  @AuditOperation(
    'GQL_GET_SAMPLE',
    'Consulta una muestra por UUID vía GraphQL',
  )
  findOne(
    @Args('id', { type: () => ID }, ParseUuidPipe) id: string,
  ): Promise<Sample> {
    return this.samplesService.findOne(id);
  }

  /**
   * Obtiene métricas agregadas del inventario de muestras por estado.
   *
   * @returns Objeto {@link SampleStats} con los totales del catálogo.
   */
  @Query(() => SampleStats, {
    name: 'sampleStats',
    description: 'Devuelve estadísticas globales del catálogo de muestras.',
  })
  @AuditOperation(
    'GQL_GET_STATS',
    'Obtiene estadísticas del catálogo vía GraphQL',
  )
  getStats(): Promise<SampleStats> {
    return this.samplesService.getStats();
  }

  /**
   * Crea y cataloga una nueva muestra planetaria.
   *
   * @param input Carga útil validada con las propiedades de la muestra.
   * @returns La muestra creada con su UUID generado.
   */
  @Mutation(() => Sample, {
    name: 'createSample',
    description: 'Registra una nueva muestra geológica o anomalía biológica.',
  })
  @AuditOperation(
    'GQL_CREATE_SAMPLE',
    'Crea una nueva muestra planetaria vía GraphQL',
  )
  createSample(@Args('input') input: CreateSampleDto): Promise<Sample> {
    return this.samplesService.create(input);
  }

  /**
   * Edita los atributos de una muestra existente.
   *
   * @param id Identificador UUID de la muestra a modificar.
   * @param input Campos parciales a actualizar.
   * @returns La muestra actualizada.
   */
  @Mutation(() => Sample, {
    name: 'updateSample',
    description: 'Actualiza los datos de una muestra existente por su UUID.',
  })
  @AuditOperation(
    'GQL_UPDATE_SAMPLE',
    'Edita una muestra existente vía GraphQL',
  )
  updateSample(
    @Args('id', { type: () => ID }, ParseUuidPipe) id: string,
    @Args('input') input: UpdateSampleDto,
  ): Promise<Sample> {
    return this.samplesService.update(id, input);
  }

  /**
   * Elimina una muestra del catálogo científico.
   *
   * @param id Identificador UUID de la muestra a eliminar.
   * @returns La muestra eliminada.
   */
  @Mutation(() => Sample, {
    name: 'removeSample',
    description: 'Elimina una muestra planetaria por su identificador UUID.',
  })
  @AuditOperation(
    'GQL_DELETE_SAMPLE',
    'Elimina una muestra planetaria vía GraphQL',
  )
  removeSample(
    @Args('id', { type: () => ID }, ParseUuidPipe) id: string,
  ): Promise<Sample> {
    return this.samplesService.remove(id);
  }
}
