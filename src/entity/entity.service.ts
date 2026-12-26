import { Injectable, NotFoundException } from '@nestjs/common';
import { GenericEntityRepository } from './entity.repository';
import { EntityDto } from './dtos/entity.dto';
import { CreateGenericEntityDto } from './dtos/create-generic-entity.dto';
import { ReplaceGenericEntityDto } from './dtos/replace-generic-entity.dto';
import { UpdateGenericEntityDto } from './dtos/update-generic-entity.dto';
import { UpdateGenericEntityResponseDto } from './dtos/update-generic-entity.response.dto';
import { CreateGenericEntityResponseDto } from './dtos/create-generic-entity.response.dto';
import { DeleteGenericEntityResponseDto } from './dtos/delete-generic-entity.response.dto';
import { toEntityDto } from './entity.mapper';
import { validateDto } from './entity.validation';

@Injectable()
export class EntityService {
  constructor(private genericEntityRepository: GenericEntityRepository) {}

  async getAllEntities(): Promise<EntityDto[]> {
    const entities = await this.genericEntityRepository.find();
    return entities.map(toEntityDto);
  }

  async getEntityById(entityIdToSearch: number): Promise<EntityDto> {
    const entity = await this.genericEntityRepository.findOne({
      where: { id: entityIdToSearch },
    });
    return entity ? toEntityDto(entity) : undefined;
  }

  async createNewEntity(
    newEntity: CreateGenericEntityDto,
  ): Promise<CreateGenericEntityResponseDto> {
    const dto = await validateDto(CreateGenericEntityDto, newEntity);
    const res = await this.genericEntityRepository.insert(dto);
    return this.getEntityById(res.identifiers[0].id);
  }

  async replaceEntityById(
    id: number,
    entityDto: ReplaceGenericEntityDto,
  ): Promise<EntityDto> {
    const dto = await validateDto(ReplaceGenericEntityDto, entityDto);
    const entity = await this.genericEntityRepository.findOne({
      where: { id },
    });

    if (!entity) {
      throw new NotFoundException(`Entity ${id} not found`);
    }

    entity.name = dto.name;
    entity.score = dto.score;
    entity.description = dto.description ?? null;
    entity.active = dto.active;
    entity.status = dto.status;
    entity.dueDate = dto.dueDate ?? null;
    entity.contact = {
      email: dto.contact.email,
      phone: dto.contact.phone ?? null,
    };

    const saved = await this.genericEntityRepository.save(entity);
    return toEntityDto(saved);
  }

  async editEntityById(
    id: number,
    entityDto: UpdateGenericEntityDto,
  ): Promise<UpdateGenericEntityResponseDto> {
    const dto = await validateDto(UpdateGenericEntityDto, entityDto);
    const entity = await this.genericEntityRepository.preload({
      id,
      ...dto,
    });

    if (!entity) {
      return { updated: false };
    }

    await this.genericEntityRepository.save(entity);
    return { updated: true };
  }

  async deleteEntityById(
    entityId: number,
  ): Promise<DeleteGenericEntityResponseDto> {
    await this.genericEntityRepository.delete(entityId);

    const exists = await this.genericEntityRepository.findOne({
      where: { id: entityId },
    });

    return { deleted: !exists };
  }
}
