import { Injectable } from '@nestjs/common';
import { AppException } from '../../../common/errors/app.exception.js';
import { CareScope } from '../../../generated/prisma/client.js';
import { BeneficiariesRepository, BeneficiaryAccess } from '../repositories/beneficiaries.repository.js';

/**
 * The single place that decides whether a user may act for a beneficiary.
 * Every module that does something on someone's behalf (orders, rentals,
 * appointments) asks here rather than querying relationships itself.
 */
@Injectable()
export class CareAccessPolicy {
  constructor(private readonly beneficiaries: BeneficiariesRepository) {}

  /**
   * Returns the beneficiary and the caller's scopes when the caller holds
   * `scope`. Someone with no relationship gets "not found", so the existence
   * of a profile is not revealed; someone with a relationship but not this
   * scope gets "forbidden".
   */
  async require(caregiverId: string, beneficiaryId: string, scope: CareScope): Promise<BeneficiaryAccess> {
    const access = await this.beneficiaries.findForCaregiver(beneficiaryId, caregiverId);
    if (!access) throw AppException.notFound('Beneficiary not found.');
    if (!access.scopes.includes(scope)) throw AppException.forbidden();
    return access;
  }
}
