import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, ValidateIf } from 'class-validator';
import { BirthDateField } from '../../../common/dto/birth-date.field.js';
import { NameField } from '../../../common/dto/fields.js';
import { CareScope } from '../../../generated/prisma/client.js';
import type { BeneficiaryAccess } from '../repositories/beneficiaries.repository.js';

export class BeneficiaryDto {
  id: string;
  firstName: string;
  lastName: string;

  @ApiProperty({ type: String, format: 'date', nullable: true, example: '2016-04-21' })
  birthDate: string | null;

  /** What the signed-in user may do for this person. */
  @ApiProperty({ enum: CareScope, enumName: 'CareScope', isArray: true })
  scopes: CareScope[];

  createdAt: Date;

  static from({ beneficiary, scopes }: BeneficiaryAccess): BeneficiaryDto {
    return {
      id: beneficiary.id,
      firstName: beneficiary.firstName,
      lastName: beneficiary.lastName,
      birthDate: beneficiary.birthDate?.toISOString().slice(0, 10) ?? null,
      scopes,
      createdAt: beneficiary.createdAt,
    };
  }
}

export class CreateBeneficiaryDto {
  @NameField()
  firstName: string;

  @NameField()
  lastName: string;

  @ApiProperty({ type: String, format: 'date', required: false, nullable: true, example: '2016-04-21' })
  @IsOptional()
  @BirthDateField()
  birthDate?: string | null;
}

export class UpdateBeneficiaryDto {
  // ValidateIf rather than IsOptional: a name can be left out, but not set to null.
  @ValidateIf((dto: UpdateBeneficiaryDto) => dto.firstName !== undefined)
  @NameField()
  firstName?: string;

  @ValidateIf((dto: UpdateBeneficiaryDto) => dto.lastName !== undefined)
  @NameField()
  lastName?: string;

  /** Null removes the date of birth. */
  @ApiProperty({ type: String, format: 'date', required: false, nullable: true, example: '2016-04-21' })
  @IsOptional()
  @BirthDateField()
  birthDate?: string | null;
}
