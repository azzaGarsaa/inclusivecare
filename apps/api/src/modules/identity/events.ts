/**
 * Emitted, and awaited, after a user has confirmed the deletion of their
 * account and before their personal data is erased. Listeners in other
 * modules erase what belongs to the account; a failing listener stops the
 * deletion.
 */
export class UserDeletingEvent {
  static readonly NAME = 'identity.user.deleting';

  constructor(
    readonly userId: string,
    readonly ipAddress?: string,
  ) {}
}
