import { CareScope } from '../src/generated/prisma/client.js';
import { bearer, createTestApp, PASSWORD, TestApp } from './support/test-app.js';

const URL = '/api/v1/beneficiaries';

describe('Beneficiary profiles', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  beforeEach(() => t.reset());
  afterAll(() => t.close());

  async function caregiver() {
    const user = await t.createUser();
    const { browser, accessToken } = await t.signIn(user.email);
    return { ...user, browser, auth: bearer(accessToken) };
  }

  it('requires a signed-in user', async () => {
    await t.browser().get(URL).expect(401);
    await t.browser().post(URL).send({ firstName: 'Rayan', lastName: 'Trabelsi' }).expect(401);
  });

  it('creates, lists, shows, updates and deletes a profile', async () => {
    const amina = await caregiver();

    const created = await amina.browser
      .post(URL)
      .set(amina.auth)
      .send({ firstName: ' Rayan ', lastName: 'Trabelsi', birthDate: '2016-04-21' })
      .expect(201);
    expect(created.body.data).toMatchObject({
      firstName: 'Rayan',
      lastName: 'Trabelsi',
      birthDate: '2016-04-21',
      scopes: ['VIEW', 'ORDER', 'BOOK', 'MANAGE'],
    });
    const id = created.body.data.id as string;

    await amina.browser.post(URL).set(amina.auth).send({ firstName: 'Ines', lastName: 'Trabelsi' }).expect(201);

    const list = await amina.browser.get(URL).set(amina.auth).expect(200);
    expect(list.body.data.map((b: { firstName: string }) => b.firstName)).toEqual(['Ines', 'Rayan']);
    expect(list.body.data[0].birthDate).toBeNull();

    const shown = await amina.browser.get(`${URL}/${id}`).set(amina.auth).expect(200);
    expect(shown.body.data.id).toBe(id);

    const renamed = await amina.browser.patch(`${URL}/${id}`).set(amina.auth).send({ firstName: 'Rayane' }).expect(200);
    expect(renamed.body.data).toMatchObject({ firstName: 'Rayane', lastName: 'Trabelsi', birthDate: '2016-04-21' });

    const cleared = await amina.browser.patch(`${URL}/${id}`).set(amina.auth).send({ birthDate: null }).expect(200);
    expect(cleared.body.data.birthDate).toBeNull();

    await amina.browser.delete(`${URL}/${id}`).set(amina.auth).expect(204);
    await amina.browser.get(`${URL}/${id}`).set(amina.auth).expect(404);
    expect((await amina.browser.get(URL).set(amina.auth).expect(200)).body.data).toHaveLength(1);

    // The row stays for later records, without the person's name or date of birth.
    const row = await t.prisma.beneficiary.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({ firstName: 'Deleted', lastName: 'Profile', birthDate: null });
    expect(row.deletedAt).not.toBeNull();

    const actions = await t.prisma.auditLog.findMany({ where: { targetId: id }, orderBy: { createdAt: 'asc' } });
    expect(actions.map((a) => a.action)).toEqual([
      'beneficiary.created',
      'beneficiary.updated',
      'beneficiary.updated',
      'beneficiary.deleted',
    ]);
    expect(actions[1].metadata).toEqual({ fields: ['firstName'] });
  });

  it('validates the profile', async () => {
    const amina = await caregiver();
    const send = (body: object) => amina.browser.post(URL).set(amina.auth).send(body);

    await send({ firstName: '', lastName: 'Trabelsi' }).expect(400);
    await send({ firstName: 'Rayan' }).expect(400);
    await send({ firstName: 'x'.repeat(81), lastName: 'Trabelsi' }).expect(400);
    await send({ firstName: 'Rayan', lastName: 'Trabelsi', birthDate: '2016-02-30' }).expect(400);
    await send({ firstName: 'Rayan', lastName: 'Trabelsi', birthDate: '21/04/2016' }).expect(400);
    await send({ firstName: 'Rayan', lastName: 'Trabelsi', birthDate: '2999-01-01' }).expect(400);
    // Health or disability details are not collected in Phase 1.
    await send({ firstName: 'Rayan', lastName: 'Trabelsi', diagnosis: 'anything' }).expect(400);

    const created = await send({ firstName: 'Rayan', lastName: 'Trabelsi' }).expect(201);
    await amina.browser.patch(`${URL}/${created.body.data.id}`).set(amina.auth).send({ firstName: null }).expect(400);
  });

  it("does not reveal or change someone else's profiles", async () => {
    const amina = await caregiver();
    const james = await caregiver();
    const created = await amina.browser.post(URL).set(amina.auth).send({ firstName: 'Rayan', lastName: 'Trabelsi' });
    const id = created.body.data.id as string;

    expect((await james.browser.get(URL).set(james.auth).expect(200)).body.data).toEqual([]);
    await james.browser.get(`${URL}/${id}`).set(james.auth).expect(404);
    await james.browser.patch(`${URL}/${id}`).set(james.auth).send({ firstName: 'Mallory' }).expect(404);
    await james.browser.delete(`${URL}/${id}`).set(james.auth).expect(404);

    // Same answer as for a profile that does not exist at all.
    await james.browser.get(`${URL}/00000000-0000-4000-8000-000000000000`).set(james.auth).expect(404);
    await james.browser.get(`${URL}/not-a-uuid`).set(james.auth).expect(400);

    const row = await t.prisma.beneficiary.findUniqueOrThrow({ where: { id } });
    expect(row.firstName).toBe('Rayan');
  });

  it('lets a caregiver with VIEW only see the profile but not change it', async () => {
    const amina = await caregiver();
    const james = await caregiver();
    const created = await amina.browser.post(URL).set(amina.auth).send({ firstName: 'Rayan', lastName: 'Trabelsi' });
    const id = created.body.data.id as string;
    // Sharing is built with care relationships; until then the row is written directly.
    await t.prisma.careRelationship.create({
      data: { beneficiaryId: id, caregiverId: james.id, scopes: [CareScope.VIEW] },
    });

    const shown = await james.browser.get(`${URL}/${id}`).set(james.auth).expect(200);
    expect(shown.body.data.scopes).toEqual(['VIEW']);

    const refused = await james.browser.patch(`${URL}/${id}`).set(james.auth).send({ firstName: 'X' }).expect(403);
    expect(refused.body.error.code).toBe('FORBIDDEN');
    await james.browser.delete(`${URL}/${id}`).set(james.auth).expect(403);
  });

  it('erases the profiles a caregiver managed alone when they delete their account', async () => {
    const amina = await caregiver();
    const james = await caregiver();
    const alone = await amina.browser.post(URL).set(amina.auth).send({ firstName: 'Rayan', lastName: 'Trabelsi' });
    const shared = await amina.browser.post(URL).set(amina.auth).send({ firstName: 'Ines', lastName: 'Trabelsi' });
    await t.prisma.careRelationship.create({
      data: { beneficiaryId: shared.body.data.id, caregiverId: james.id, scopes: Object.values(CareScope) },
    });

    await amina.browser.post('/api/v1/me/delete').set(amina.auth).send({ password: PASSWORD }).expect(204);

    const aloneRow = await t.prisma.beneficiary.findUniqueOrThrow({ where: { id: alone.body.data.id } });
    expect(aloneRow).toMatchObject({ firstName: 'Deleted', birthDate: null });
    expect(aloneRow.deletedAt).not.toBeNull();

    // The profile another caregiver still manages stays, without Amina.
    const remaining = await james.browser.get(URL).set(james.auth).expect(200);
    expect(remaining.body.data.map((b: { firstName: string }) => b.firstName)).toEqual(['Ines']);
    expect(await t.prisma.careRelationship.count({ where: { caregiverId: amina.id, revokedAt: null } })).toBe(0);

    const erased = await t.prisma.auditLog.findFirstOrThrow({
      where: { targetId: alone.body.data.id, action: 'beneficiary.deleted' },
    });
    expect(erased.metadata).toEqual({ reason: 'caregiver_account_deleted' });
  });
});
