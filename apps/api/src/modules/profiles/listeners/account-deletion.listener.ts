import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { AuditService } from '../../audit/audit.service.js';
import { UserDeletingEvent } from '../../identity/index.js';
import { BeneficiariesRepository } from '../repositories/beneficiaries.repository.js';

/**
 * When a caregiver deletes their account, the profiles nobody else manages
 * are erased with it, and the caregiver's other relationships end.
 */
@Injectable()
export class AccountDeletionListener {
  constructor(
    private readonly beneficiaries: BeneficiariesRepository,
    private readonly audit: AuditService,
  ) {}

  // suppressErrors: false lets a failure here stop the account deletion instead of being only logged.
  @OnEvent(UserDeletingEvent.NAME, { suppressErrors: false })
  async handle(event: UserDeletingEvent): Promise<void> {
    for (const id of await this.beneficiaries.findManagedOnlyBy(event.userId)) {
      await this.beneficiaries.erase(id);
      await this.audit.record({
        actorId: event.userId,
        action: 'beneficiary.deleted',
        targetType: 'beneficiary',
        targetId: id,
        metadata: { reason: 'caregiver_account_deleted' },
        ipAddress: event.ipAddress,
      });
    }
    await this.beneficiaries.revokeAllForCaregiver(event.userId);
  }
}
