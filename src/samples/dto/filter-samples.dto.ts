import { Field, InputType } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import {
  DetectedProperty,
  ExplorationSector,
  normalizeSectorInput,
  SampleStatus,
} from '../enums/sample.enums';

/**
 * Criterios opcionales de filtrado para consultar muestras por estado,
 * sector, propiedad detectada o texto libre.
 */
@InputType({
  description: 'Filtros opcionales para consultar muestras catalogadas.',
})
export class FilterSamplesDto {
  /** Filtrar por estado actual de la muestra. */
  @Field(() => SampleStatus, { nullable: true })
  @IsOptional()
  @IsEnum(SampleStatus, {
    message:
      'El filtro status debe ser Quarantined, Scanning, Cataloged o Decommissioned.',
  })
  status?: SampleStatus;

  /** Filtrar por sector o bioma planetario. */
  @Field(() => ExplorationSector, { nullable: true })
  @IsOptional()
  @Transform(({ value }) => normalizeSectorInput(value))
  @IsEnum(ExplorationSector, {
    message:
      'El filtro sector debe ser Cráter Norte, Subsuelo Alpha o Zona Abisal.',
  })
  sector?: ExplorationSector;

  /** Filtrar muestras que posean una propiedad detectada específica. */
  @Field(() => DetectedProperty, { nullable: true })
  @IsOptional()
  @IsEnum(DetectedProperty, {
    message:
      'El filtro property debe ser Radioactive, Organic, Crystalline o Volatile.',
  })
  property?: DetectedProperty;

  /** Búsqueda insensible a mayúsculas por título o descripción. */
  @Field(() => String, { nullable: true })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  search?: string;
}
