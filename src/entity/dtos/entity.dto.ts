import { EntityStatus } from '../entities/entity-status.enum';
import { ContactDto } from './contact.dto';

export class EntityDto {
  id: number;
  name: string;
  score: number;
  description: string | null;
  active: boolean;
  status: EntityStatus;
  dueDate: string | null;
  contact: ContactDto;
  imageUrl: string | null;
}
