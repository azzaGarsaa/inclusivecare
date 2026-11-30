import { Module } from '@nestjs/common';
import { BeneficiariesController } from './controllers/beneficiaries.controller.js';
import { AccountDeletionListener } from './listeners/account-deletion.listener.js';
import { BeneficiariesRepository } from './repositories/beneficiaries.repository.js';
import { BeneficiariesService } from './services/beneficiaries.service.js';
import { CareAccessPolicy } from './services/care-access.policy.js';

@Module({
  controllers: [BeneficiariesController],
  providers: [BeneficiariesRepository, CareAccessPolicy, BeneficiariesService, AccountDeletionListener],
  exports: [CareAccessPolicy],
})
export class ProfilesModule {}
