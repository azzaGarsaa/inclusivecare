import { Injectable } from '@nestjs/common';
import { CareScope } from '../../../generated/prisma/client.js';
import { AuditService } from '../../audit/audit.service.js';
import type { AuthenticatedUser, RequestOrigin } from '../../identity/index.js';
import { BeneficiaryDto, CreateBeneficiaryDto, UpdateBeneficiaryDto } from '../dto/beneficiary.dto.js';
import { BeneficiariesRepository, BeneficiaryFields } from '../repositories/beneficiaries.repository.js';
import { CareAccessPolicy } from './care-access.policy.js';

/** Whoever creates a profile can do everything for that person. */
const CREATOR_SCOPES = [CareScope.VIEW, CareScope.ORDER, CareScope.BOOK, CareScope.MANAGE];

const toDate = (value: string | null | undefined) => (value ? new Date(`${value}T00:00:00Z`) : null);

/** Beneficiary profiles, as seen by their caregivers. */
@Injectable()
export class BeneficiariesService {
  constructor(
    private readonly beneficiaries: BeneficiariesRepository,
    private readonly policy: CareAccessPolicy,
    private readonly audit: AuditService,
  ) {}

  async list(user: AuthenticatedUser): Promise<BeneficiaryDto[]> {
    return (await this.beneficiaries.listForCaregiver(user.id)).map((access) => BeneficiaryDto.from(access));
  }

  async get(user: AuthenticatedUser, id: string): Promise<BeneficiaryDto> {
    return BeneficiaryDto.from(await this.policy.require(user.id, id, CareScope.VIEW));
  }

  async create(user: AuthenticatedUser, dto: CreateBeneficiaryDto, origin: RequestOrigin): Promise<BeneficiaryDto> {
    const fields: BeneficiaryFields = {
      firstName: dto.firstName,
      lastName: dto.lastName,
      birthDate: toDate(dto.birthDate),
    };
    const access = await this.beneficiaries.create(fields, user.id, CREATOR_SCOPES);
    await this.audit.record({
      actorId: user.id,
      action: 'beneficiary.created',
      targetType: 'beneficiary',
      targetId: access.beneficiary.id,
      ipAddress: origin.ipAddress,
    });
    return BeneficiaryDto.from(access);
  }

  async update(
    user: AuthenticatedUser,
    id: string,
    dto: UpdateBeneficiaryDto,
    origin: RequestOrigin,
  ): Promise<BeneficiaryDto> {
    const { scopes } = await this.policy.require(user.id, id, CareScope.MANAGE);

    const changes: Partial<BeneficiaryFields> = {};
    if (dto.firstName !== undefined) changes.firstName = dto.firstName;
    if (dto.lastName !== undefined) changes.lastName = dto.lastName;
    if (dto.birthDate !== undefined) changes.birthDate = toDate(dto.birthDate);

    const beneficiary = await this.beneficiaries.update(id, changes);
    await this.audit.record({
      actorId: user.id,
      action: 'beneficiary.updated',
      targetType: 'beneficiary',
      targetId: id,
      // Which fields changed, never their values: the log must not become a copy of personal data.
      metadata: { fields: Object.keys(changes) },
      ipAddress: origin.ipAddress,
    });
    return BeneficiaryDto.from({ beneficiary, scopes });
  }

  async delete(user: AuthenticatedUser, id: string, origin: RequestOrigin): Promise<void> {
    await this.policy.require(user.id, id, CareScope.MANAGE);
    await this.beneficiaries.erase(id);
    await this.audit.record({
      actorId: user.id,
      action: 'beneficiary.deleted',
      targetType: 'beneficiary',
      targetId: id,
      ipAddress: origin.ipAddress,
    });
  }
}
