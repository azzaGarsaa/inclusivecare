/** Outcome passed to the list page in the router's navigation state after a save or delete. */
export type BeneficiaryNotice = 'created' | 'deleted';

export interface BeneficiaryNoticeState {
  beneficiaryNotice?: BeneficiaryNotice;
}
