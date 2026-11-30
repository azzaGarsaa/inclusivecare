import { HttpStatus } from '@nestjs/common';
import { AppException } from '../../../common/errors/app.exception.js';
import { CareScope } from '../../../generated/prisma/client.js';
import type { BeneficiariesRepository, BeneficiaryAccess } from '../repositories/beneficiaries.repository.js';
import { CareAccessPolicy } from './care-access.policy.js';

describe('CareAccessPolicy', () => {
  const access = (scopes: CareScope[]): BeneficiaryAccess => ({
    beneficiary: {
      id: 'b1',
      firstName: 'Rayan',
      lastName: 'Trabelsi',
      birthDate: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      deletedAt: null,
    },
    scopes,
  });

  const policyReturning = (result: BeneficiaryAccess | null) => {
    const repository = { findForCaregiver: vi.fn().mockResolvedValue(result) };
    return { policy: new CareAccessPolicy(repository as unknown as BeneficiariesRepository), repository };
  };

  const statusOf = async (promise: Promise<unknown>) => {
    const error: unknown = await promise.catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppException);
    return (error as AppException).getStatus();
  };

  it('grants access when the caregiver holds the scope', async () => {
    const { policy, repository } = policyReturning(access([CareScope.VIEW, CareScope.MANAGE]));
    await expect(policy.require('u1', 'b1', CareScope.MANAGE)).resolves.toMatchObject({ scopes: ['VIEW', 'MANAGE'] });
    expect(repository.findForCaregiver).toHaveBeenCalledWith('b1', 'u1');
  });

  it('answers "not found" when there is no active relationship', async () => {
    const { policy } = policyReturning(null);
    expect(await statusOf(policy.require('u1', 'b1', CareScope.VIEW))).toBe(HttpStatus.NOT_FOUND);
  });

  it('answers "forbidden" when the relationship lacks the scope', async () => {
    const { policy } = policyReturning(access([CareScope.VIEW]));
    expect(await statusOf(policy.require('u1', 'b1', CareScope.MANAGE))).toBe(HttpStatus.FORBIDDEN);
  });
});
