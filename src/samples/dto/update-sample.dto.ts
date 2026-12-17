import { InputType, PartialType } from '@nestjs/graphql';
import { CreateSampleDto } from './create-sample.dto';

/**
 * DTO de actualización parcial para editar cualquier atributo permitido
 * de una muestra existente en REST (`PATCH`/`PUT`) y GraphQL (`updateSample`).
 */
@InputType({
  description: 'Campos opcionales para actualizar una muestra existente.',
})
export class UpdateSampleDto extends PartialType(CreateSampleDto) {}
