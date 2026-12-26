import { validateDto } from '../../src/entity/entity.validation';
import { CreateGenericEntityDto } from '../../src/entity/dtos/create-generic-entity.dto';
import { ReplaceGenericEntityDto } from '../../src/entity/dtos/replace-generic-entity.dto';
import { PatchGenericEntityDto } from '../../src/entity/dtos/patch-generic-entity.dto';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { buildCreateEntityDto } from '../helpers/entity.fixture';
import { BadRequestException } from '@nestjs/common';

describe('Entity DTOs', () => {
  it('create and replace do not accept id in the payload contract', async () => {
    const payload = { ...buildCreateEntityDto(), id: 99 };

    const created = await validateDto(CreateGenericEntityDto, payload);
    const replaced = await validateDto(ReplaceGenericEntityDto, payload);

    expect(created).not.toHaveProperty('id');
    expect(replaced).not.toHaveProperty('id');
  });

  it('replace requires the full writable model', async () => {
    await expect(
      validateDto(ReplaceGenericEntityDto, { name: 'Solo nombre' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('patch accepts a single field and rejects an invalid enum', async () => {
    const patched = await validateDto(PatchGenericEntityDto, {
      status: EntityStatus.ARCHIVED,
    });

    expect(patched.status).toBe(EntityStatus.ARCHIVED);

    await expect(
      validateDto(PatchGenericEntityDto, { status: 'NOPE' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
