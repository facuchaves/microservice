import { BadRequestException } from '@nestjs/common';
import { plainToClass } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';

function flattenErrors(errors: ValidationError[]): string[] {
  return errors.reduce((messages: string[], error) => {
    const current = error.constraints ? Object.values(error.constraints) : [];
    const nested = error.children ? flattenErrors(error.children) : [];
    return messages.concat(current, nested);
  }, []);
}

export async function validateDto<T extends object>(
  cls: new () => T,
  payload: unknown,
): Promise<T> {
  const instance = plainToClass(cls, payload);
  const errors = await validate(instance, {
    whitelist: true,
    forbidNonWhitelisted: false,
  });

  if (errors.length > 0) {
    throw new BadRequestException(flattenErrors(errors));
  }

  return instance;
}
