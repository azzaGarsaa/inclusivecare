import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma.service.js';
import { CareScope, Prisma } from '../../../generated/prisma/client.js';

/** A beneficiary together with what one caregiver may do for them. */
export interface BeneficiaryAccess {
  beneficiary: Prisma.BeneficiaryGetPayload<object>;
  scopes: CareScope[];
}

export interface BeneficiaryFields {
  firstName: string;
  lastName: string;
  birthDate: Date | null;
}

/** Relationships that currently grant something: not revoked, on a profile that still exists. */
const active = { revokedAt: null, beneficiary: { deletedAt: null } } satisfies Prisma.CareRelationshipWhereInput;

@Injectable()
export class BeneficiariesRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listForCaregiver(caregiverId: string): Promise<BeneficiaryAccess[]> {
    const relationships = await this.prisma.careRelationship.findMany({
      where: { caregiverId, ...active },
      include: { beneficiary: true },
      orderBy: [{ beneficiary: { firstName: 'asc' } }, { beneficiary: { lastName: 'asc' } }],
    });
    return relationships.map(({ beneficiary, scopes }) => ({ beneficiary, scopes }));
  }

  async findForCaregiver(beneficiaryId: string, caregiverId: string): Promise<BeneficiaryAccess | null> {
    const relationship = await this.prisma.careRelationship.findFirst({
      where: { beneficiaryId, caregiverId, ...active },
      include: { beneficiary: true },
    });
    return relationship && { beneficiary: relationship.beneficiary, scopes: relationship.scopes };
  }

  /** Creates the profile and gives its creator the listed scopes, in one transaction. */
  async create(fields: BeneficiaryFields, caregiverId: string, scopes: CareScope[]): Promise<BeneficiaryAccess> {
    const beneficiary = await this.prisma.beneficiary.create({
      data: { ...fields, careRelationships: { create: { caregiverId, scopes } } },
    });
    return { beneficiary, scopes };
  }

  update(id: string, data: Partial<BeneficiaryFields>): Promise<BeneficiaryAccess['beneficiary']> {
    return this.prisma.beneficiary.update({ where: { id }, data });
  }

  /**
   * Overwrites what identifies the person and ends every relationship. The
   * row stays so that later records (orders, bookings) keep a valid subject.
   */
  async erase(id: string): Promise<void> {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.beneficiary.update({
        where: { id },
        data: { firstName: 'Deleted', lastName: 'Profile', birthDate: null, deletedAt: now },
      }),
      this.prisma.careRelationship.updateMany({
        where: { beneficiaryId: id, revokedAt: null },
        data: { revokedAt: now },
      }),
    ]);
  }

  /** Profiles this caregiver manages and no other active caregiver does. */
  async findManagedOnlyBy(caregiverId: string): Promise<string[]> {
    const rows = await this.prisma.beneficiary.findMany({
      where: {
        deletedAt: null,
        careRelationships: {
          some: { caregiverId, revokedAt: null, scopes: { has: CareScope.MANAGE } },
          none: {
            caregiverId: { not: caregiverId },
            revokedAt: null,
            scopes: { has: CareScope.MANAGE },
            caregiver: { deletedAt: null },
          },
        },
      },
      select: { id: true },
    });
    return rows.map((row) => row.id);
  }

  async revokeAllForCaregiver(caregiverId: string): Promise<void> {
    await this.prisma.careRelationship.updateMany({
      where: { caregiverId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
