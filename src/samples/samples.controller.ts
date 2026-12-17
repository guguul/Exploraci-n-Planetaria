import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { AuditOperation } from '../common/aspects/decorators/audit-operation.decorator';
import { ParseUuidPipe } from '../common/aspects/pipes/parse-uuid.pipe';
import { CreateSampleDto } from './dto/create-sample.dto';
import { FilterSamplesDto } from './dto/filter-samples.dto';
import { UpdateSampleDto } from './dto/update-sample.dto';
import { Sample, SampleStats } from './entities/sample.entity';
import { SamplesService } from './samples.service';

/**
 * Controlador REST para gestionar muestras geológicas y anomalías biológicas.
 *
 * @description
 * Expone los endpoints CRUD bajo el prefijo `/api/samples` integrando aspectos AOP
 * de auditoría ({@link AuditOperation}), validación de parámetros ({@link ParseUuidPipe})
 * y envoltura uniforme de respuestas HTTP.
 */
@Controller('api/samples')
export class SamplesController {
  /**
   * Inyecta el servicio de dominio para delegar las operaciones de negocio.
   *
   * @param samplesService Servicio principal de muestras planetarias.
   */
  constructor(private readonly samplesService: SamplesService) {}

  /**
   * Lista todas las muestras catalogadas con soporte de filtros por query string.
   *
   * @param filter Parámetros opcionales (`status`, `sector`, `property`, `search`).
   * @returns Arreglo de muestras coincidentes.
   */
  @Get()
  @AuditOperation(
    'REST_LIST_SAMPLES',
    'Consulta el listado completo o filtrado de muestras vía REST',
  )
  findAll(@Query() filter: FilterSamplesDto): Promise<Sample[]> {
    return this.samplesService.findAll(filter);
  }

  /**
   * Devuelve estadísticas agregadas del catálogo por estado operativo.
   *
   * @returns Conteo total y desglose por cada estado.
   */
  @Get('stats')
  @AuditOperation(
    'REST_GET_STATS',
    'Obtiene métricas agregadas de muestras vía REST',
  )
  getStats(): Promise<SampleStats> {
    return this.samplesService.getStats();
  }

  /**
   * Obtiene el detalle de una muestra específica mediante su identificador UUID.
   *
   * @param id Identificador único validado mediante {@link ParseUuidPipe}.
   * @returns La muestra encontrada.
   */
  @Get(':id')
  @AuditOperation(
    'REST_GET_SAMPLE',
    'Consulta una muestra individual por UUID vía REST',
  )
  findOne(@Param('id', ParseUuidPipe) id: string): Promise<Sample> {
    return this.samplesService.findOne(id);
  }

  /**
   * Registra una nueva muestra geológica o anomalía biológica.
   *
   * @param createSampleDto Datos validados de la nueva muestra.
   * @returns La muestra recién creada con su UUID asignado.
   */
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @AuditOperation(
    'REST_CREATE_SAMPLE',
    'Registra una nueva muestra planetaria vía REST',
  )
  create(@Body() createSampleDto: CreateSampleDto): Promise<Sample> {
    return this.samplesService.create(createSampleDto);
  }

  /**
   * Edita parcialmente una muestra existente.
   *
   * @param id Identificador UUID de la muestra.
   * @param updateSampleDto Campos a modificar.
   * @returns La muestra actualizada.
   */
  @Patch(':id')
  @AuditOperation(
    'REST_UPDATE_SAMPLE',
    'Actualiza parcialmente una muestra vía REST (PATCH)',
  )
  updatePatch(
    @Param('id', ParseUuidPipe) id: string,
    @Body() updateSampleDto: UpdateSampleDto,
  ): Promise<Sample> {
    return this.samplesService.update(id, updateSampleDto);
  }

  /**
   * Reemplaza o actualiza campos de una muestra existente mediante método PUT.
   *
   * @param id Identificador UUID de la muestra.
   * @param updateSampleDto Datos actualizados de la muestra.
   * @returns La muestra actualizada.
   */
  @Put(':id')
  @AuditOperation(
    'REST_REPLACE_SAMPLE',
    'Actualiza una muestra vía REST (PUT)',
  )
  updatePut(
    @Param('id', ParseUuidPipe) id: string,
    @Body() updateSampleDto: UpdateSampleDto,
  ): Promise<Sample> {
    return this.samplesService.update(id, updateSampleDto);
  }

  /**
   * Elimina permanentemente una muestra del catálogo.
   *
   * @param id Identificador UUID de la muestra a retirar.
   * @returns La muestra eliminada.
   */
  @Delete(':id')
  @AuditOperation(
    'REST_DELETE_SAMPLE',
    'Elimina una muestra del catálogo vía REST',
  )
  remove(@Param('id', ParseUuidPipe) id: string): Promise<Sample> {
    return this.samplesService.remove(id);
  }
}
