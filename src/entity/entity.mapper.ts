import { EntityDto } from './dtos/entity.dto';
import { GenericEntity } from './entities/generic-entity.entity';
import { StorageAdapter } from '../storage/storage.adapter';

function toDateOnly(value: string | Date | null | undefined): string | null {
  if (!value) {
    return null;
  }

  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }

  return String(value).slice(0, 10);
}

export function toEntityDto(
  entity: GenericEntity,
  storage?: StorageAdapter,
): EntityDto {
  return {
    id: entity.id,
    name: entity.name,
    score: entity.score,
    description: entity.description ?? null,
    active: entity.active,
    status: entity.status,
    dueDate: toDateOnly(entity.dueDate),
    contact: {
      email: entity.contact?.email,
      phone: entity.contact?.phone ?? null,
    },
    imageUrl:
      entity.imageKey && storage ? storage.getUrl(entity.imageKey) : null,
  };
}
