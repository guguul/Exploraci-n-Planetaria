import { Field, InputType } from '@nestjs/graphql';
import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsISO8601,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import {
  DetectedProperty,
  ExplorationSector,
  normalizeSectorInput,
  SampleStatus,
} from '../enums/sample.enums';

/**
 * DTO de entrada compartido entre la API REST y la API GraphQL para registrar
 * una nueva muestra geológica o anomalía biológica.
 */
@InputType({
  description: 'Datos requeridos para registrar una nueva muestra planetaria.',
})
export class CreateSampleDto {
  /** Título identificativo de la muestra (entre 3 y 120 caracteres). */
  @Field(() => String, {
    description: 'Título de la muestra (3 a 120 caracteres).',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'El título debe ser una cadena de texto.' })
  @MinLength(3, {
    message: 'El título debe contener al menos 3 caracteres.',
  })
  @MaxLength(120, {
    message: 'El título no puede superar los 120 caracteres.',
  })
  title!: string;

  /** Descripción científica detallada de la muestra (entre 10 y 1000 caracteres). */
  @Field(() => String, {
    description: 'Descripción científica detallada (10 a 1000 caracteres).',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString({ message: 'La descripción debe ser una cadena de texto.' })
  @MinLength(10, {
    message: 'La descripción debe contener al menos 10 caracteres.',
  })
  @MaxLength(1000, {
    message: 'La descripción no puede superar los 1000 caracteres.',
  })
  description!: string;

  /** Estado actual de procesamiento de la muestra. */
  @Field(() => SampleStatus, {
    description: 'Estado actual de la muestra.',
  })
  @IsEnum(SampleStatus, {
    message:
      'El estado debe ser uno de: Quarantined, Scanning, Cataloged, Decommissioned.',
  })
  status!: SampleStatus;

  /** Lista de propiedades detectadas (mínimo una propiedad válida y sin duplicados). */
  @Field(() => [DetectedProperty], {
    description:
      'Propiedades detectadas (Radioactive, Organic, Crystalline, Volatile).',
  })
  @IsArray({
    message: 'detectedProperties debe ser un arreglo de propiedades.',
  })
  @ArrayMinSize(1, {
    message: 'Debe especificar al menos una propiedad detectada.',
  })
  @ArrayUnique({
    message: 'Las propiedades detectadas no deben repetirse.',
  })
  @IsEnum(DetectedProperty, {
    each: true,
    message:
      'Cada propiedad debe ser: Radioactive, Organic, Crystalline o Volatile.',
  })
  detectedProperties!: DetectedProperty[];

  /** Fecha de recolección en formato estándar ISO 8601. */
  @Field(() => String, {
    description: 'Fecha de recolección en formato ISO 8601.',
  })
  @IsISO8601(
    { strict: true },
    {
      message:
        'La fecha de recolección debe cumplir el formato ISO 8601 (ej. 2026-12-10T14:30:00Z).',
    },
  )
  collectionDate!: string;

  /** Sector o bioma planetario donde se extrajo la muestra. */
  @Field(() => ExplorationSector, {
    description:
      'Sector o bioma de exploración (Cráter Norte, Subsuelo Alpha, Zona Abisal).',
  })
  @Transform(({ value }) => normalizeSectorInput(value))
  @IsEnum(ExplorationSector, {
    message:
      'El sector debe ser uno de: Cráter Norte, Subsuelo Alpha o Zona Abisal.',
  })
  sector!: ExplorationSector;
}
