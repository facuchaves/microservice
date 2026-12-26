import { EntityDto } from './dtos/entity.dto';
import { GenericEntity } from './entities/generic-entity.entity';

export function toEntityDto(entity: GenericEntity): EntityDto {
  return {
    id: entity.id,
    name: entity.name,
    score: entity.score,
    description: entity.description ?? null,
    active: entity.active,
    status: entity.status,
    dueDate: entity.dueDate ?? null,
    contact: {
      email: entity.contact?.email,
      phone: entity.contact?.phone ?? null,
    },
  };
}
