import { Entity, Column, PrimaryGeneratedColumn } from 'typeorm';
import { Contact } from './contact.embed';
import { EntityStatus } from './entity-status.enum';

@Entity({ name: 'genericentity' })
export class GenericEntity {
  @PrimaryGeneratedColumn({ name: 'entity_id' })
  id: number;

  @Column()
  name: string;

  @Column({ type: 'int', width: 3 })
  score: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'boolean', default: true })
  active: boolean;

  @Column({ type: 'varchar', length: 20, default: EntityStatus.DRAFT })
  status: EntityStatus;

  @Column({ type: 'varchar', length: 10, nullable: true })
  dueDate: string | null;

  @Column(() => Contact)
  contact: Contact;
}
