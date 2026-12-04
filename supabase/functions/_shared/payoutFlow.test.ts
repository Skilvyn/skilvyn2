/// <reference lib="deno.ns" />
// Orchestration tests with a fake store (mirrors the SQL state machine's rules) and a fake gateway.
// Run: deno test supabase/functions/_shared/payoutFlow.test.ts
import { assertEquals, assertRejects } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import { CashfreeApiError, CashfreeNetworkError, type TransferResult } from './cashfreePayouts.ts';
import { handlePayoutWebhook, type PayoutGateway, type PayoutRow, type PayoutStore, runWithdrawal, syncPayout } from './payoutFlow.ts';
const TRANSFER = 'pw_0123456789abcdef0123456789abcdef';
const VPA = 'riya@upi';

/** In-memory store: one payout, reservation rules and duplicate event keys like the SQL function. */
function fakeStore(opts: { rpcError?: string; existingTransfer?: PayoutRow | null } = {}) {
  const calls: Array<{ fn: string; args: any }> = [];
  const seenKeys = new Set<string>();
  let status = 'requested';
  const store: PayoutStore & { status: () => string } = {
    status: () => status,
    async requestPayout(args) {
      calls.push({ fn: 'requestPayout', args });
      if (opts.rpcError) throw new Error(opts.rpcError);
      return 'payout-1';
    },
    async applyStatus(args) {
      calls.push({ fn: 'applyStatus', args });
      if (args.eventKey && seenKeys.has(args.eventKey)) return { outcome: 'duplicate', status };
      if (args.eventKey) seenKeys.add(args.eventKey);
      const previous = status;
      if (previous === 'requested' || previous === 'processing') {
        status = args.target === 'processing' ? 'processing' : args.target;
      } else if (previous === 'success' && args.target === 'reversed') {
        status = 'reversed';
      } else if (previous === 'failed' && args.target === 'success') {
        return { outcome: 'conflict_review', status };
      }
      return { outcome: previous === status ? 'no_change' : 'applied', status };
    },
    async findPayoutByTransferId(id) {
      if (opts.existingTransfer === undefined) {
        return { id: 'payout-1', status, cashfree_transfer_id: id };
      }
      return opts.existingTransfer;
    },
  };
  return { store, calls };
}

interface GatewayScript {
  validate?: () => Promise<any>;
  process?: () => Promise<TransferResult>;
  lookup?: () => Promise<TransferResult | null>;
}
function fakeGateway(s: GatewayScript) {
  const calls: string[] = [];
  const gateway: PayoutGateway = {
    async validateUpi(tid, vpa) {
      calls.push(`validate:${tid}:${vpa}`);
      return s.validate ? s.validate() : { transfer_token: 'tok_1', account_status: 'VALID', name_at_bank: 'RIYA VERMA' };
    },
    async processValidatedUpiTransfer(args) {
      calls.push(`process:${args.transferId}:${args.amountPaise}`);
      return s.process ? s.process() : { status: 'RECEIVED', status_code: null, cf_transfer_id: 'cf_1' };
    },
    async getTransferStatus(tid) {
      calls.push(`lookup:${tid}`);
      return s.lookup ? s.lookup() : { status: 'SUCCESS', status_code: 'COMPLETED', cf_transfer_id: 'cf_1', transfer_utr: 'UTR1' };
    },
  };
  return { gateway, calls };
}

const input = { affiliateId: 'aff-1', amountPaise: 20000, payeeVpa: VPA, transferId: TRANSFER };
const api = (status: number, code: string | null = null) => new CashfreeApiError(status, code, `HTTP ${status}`);

// ─── Valid UPI payout end-to-end ───────────────────────────────────────────

Deno.test('valid UPI payout: reserve, validate, process, confirm success by lookup', async () => {
  const { store, calls: sc } = fakeStore();
  const { gateway, calls: gc } = fakeGateway({});
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'success');
  assertEquals(store.status(), 'success');
  assertEquals(gc, [`validate:${TRANSFER}:${VPA}`, `process:${TRANSFER}:20000`, `lookup:${TRANSFER}`]);
  assertEquals(sc[0].fn, 'requestPayout', 'reservation happens before any Cashfree call');
  assertEquals(sc[0].args.payeeVpa, VPA);
});

Deno.test('success is never recorded from the process response alone', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({
    process: async () => ({ status: 'SUCCESS', status_code: 'COMPLETED', cf_transfer_id: 'cf_1' }),
    lookup: async () => ({ status: 'PENDING', status_code: null, cf_transfer_id: 'cf_1' }),
  });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'processing', 'lookup is the source of truth');
});

// ─── Invalid UPI / insufficient balance / amounts / duplicates ─────────────

Deno.test('invalid UPI: Cashfree marks INVALID -> payout failed and balance released', async () => {
  const { store } = fakeStore();
  const { gateway, calls } = fakeGateway({
    validate: async () => ({ transfer_token: '', account_status: 'INVALID', name_at_bank: null }),
  });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'failed');
  assertEquals(calls.filter((c) => c.startsWith('process')).length, 0, 'no transfer is processed');
});

Deno.test('insufficient balance: database refusal stops before Cashfree is called', async () => {
  const { store } = fakeStore({ rpcError: 'PAYOUT_INSUFFICIENT_BALANCE: amount is more than your available balance.' });
  const { gateway, calls } = fakeGateway({});
  await assertRejects(() => runWithdrawal({ store, gateway }, input), Error, 'PAYOUT_INSUFFICIENT_BALANCE');
  assertEquals(calls.length, 0);
});

Deno.test('duplicate / in-progress request: refused before Cashfree is called', async () => {
  const { store } = fakeStore({ rpcError: 'PAYOUT_IN_PROGRESS: a withdrawal is already being processed.' });
  const { gateway, calls } = fakeGateway({});
  await assertRejects(() => runWithdrawal({ store, gateway }, input), Error, 'PAYOUT_IN_PROGRESS');
  assertEquals(calls.length, 0);
});

Deno.test('invalid transfer id is rejected before anything is reserved', async () => {
  const { store, calls: sc } = fakeStore();
  const { gateway } = fakeGateway({});
  await assertRejects(() => runWithdrawal({ store, gateway }, { ...input, transferId: 'bad-id!' }), Error, 'Invalid transfer id');
  assertEquals(sc.length, 0);
});

// ─── Cashfree API failures ─────────────────────────────────────────────────

Deno.test('Cashfree payouts not activated (422 on validate): failed, nothing sent', async () => {
  const { store } = fakeStore();
  const { gateway, calls } = fakeGateway({ validate: async () => { throw api(422); } });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'failed');
  assertEquals(calls.some((c) => c.startsWith('process')), false);
});

Deno.test('Cashfree 5xx on validate: outcome unknown, stays requested for the sweeper', async () => {
  const { store } = fakeStore();
  const { gateway, calls } = fakeGateway({ validate: async () => { throw api(503); } });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'requested');
  assertEquals(calls.some((c) => c.startsWith('process')), false);
});

Deno.test('network timeout during process: lookup decides (success)', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({ process: async () => { throw new CashfreeNetworkError('timeout'); } });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'success');
});

Deno.test('Cashfree rejects transfer with 400 (token expired): failed and balance restored', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({ process: async () => { throw api(400, 'transfer_token_expired'); } });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'failed');
  assertEquals(store.status(), 'failed');
});

Deno.test('token already used (422 on process): lookup decides, not released blindly', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({
    process: async () => { throw api(422); },
    lookup: async () => ({ status: 'PENDING', status_code: null, cf_transfer_id: 'cf_1' }),
  });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'processing');
});

// ─── Pending, failed, reversed ─────────────────────────────────────────────

Deno.test('pending transfer: stays processing, reservation kept', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({ lookup: async () => ({ status: 'QUEUED', status_code: null }) });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'processing');
  assertEquals(store.status(), 'processing');
});

Deno.test('failed transfer at lookup: failed, reservation released', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({
    lookup: async () => ({ status: 'FAILED', status_code: 'BENE_BANK_DECLINED', status_description: 'Bank declined' }),
  });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'failed');
});

Deno.test('reversed transfer: reversed (balance restored by compensating ledger entry)', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({ lookup: async () => ({ status: 'REVERSED', status_code: null }) });
  const out = await runWithdrawal({ store, gateway }, input);
  assertEquals(out.status, 'reversed');
});

// ─── Webhooks ──────────────────────────────────────────────────────────────

Deno.test('successful transfer webhook: confirmed by lookup, recorded once', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({});
  const r = await handlePayoutWebhook({ store, gateway }, { type: 'TRANSFER_SUCCESS', data: { transfer_id: TRANSFER } }, 'wh:abc');
  assertEquals(r.handled, true);
  assertEquals(store.status(), 'success');
});

Deno.test('failed transfer webhook: failed', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({ lookup: async () => ({ status: 'FAILED', status_code: 'INVALID_BENE_VPA' }) });
  await handlePayoutWebhook({ store, gateway }, { type: 'TRANSFER_FAILED', data: { transfer_id: TRANSFER } }, 'wh:def');
  assertEquals(store.status(), 'failed');
});

Deno.test('duplicate webhook delivery: second delivery is a no-op', async () => {
  const { store, calls } = fakeStore();
  const { gateway } = fakeGateway({});
  await handlePayoutWebhook({ store, gateway }, { type: 'TRANSFER_SUCCESS', data: { transfer_id: TRANSFER } }, 'wh:same');
  const second = await handlePayoutWebhook({ store, gateway }, { type: 'TRANSFER_SUCCESS', data: { transfer_id: TRANSFER } }, 'wh:same');
  assertEquals(second.reason, 'duplicate');
  assertEquals(store.status(), 'success');
  assertEquals(calls.filter((c) => c.fn === 'applyStatus').length, 2, 'both deliveries were evaluated; money moved once');
});

Deno.test('out-of-order webhook: late failure after success is not applied silently', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({});
  await handlePayoutWebhook({ store, gateway }, { type: 'TRANSFER_SUCCESS', data: { transfer_id: TRANSFER } }, 'wh:1');
  // A later FAILED delivery is confirmed by lookup as SUCCESS, so nothing changes.
  const late = await handlePayoutWebhook({ store, gateway }, { type: 'TRANSFER_FAILED', data: { transfer_id: TRANSFER } }, 'wh:2');
  assertEquals(late.handled, true);
  assertEquals(store.status(), 'success');
});

Deno.test('webhook for an unknown transfer is acknowledged but changes nothing', async () => {
  const { store } = fakeStore({ existingTransfer: null });
  const { gateway } = fakeGateway({});
  const r = await handlePayoutWebhook({ store, gateway }, { type: 'TRANSFER_SUCCESS', data: { transfer_id: 'pw_unknown' } }, 'wh:x');
  assertEquals(r.reason, 'unknown_transfer');
  assertEquals(store.status(), 'requested');
});

Deno.test('webhook that Cashfree cannot confirm yet: throws so Cashfree retries', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({ lookup: async () => null });
  await assertRejects(() => handlePayoutWebhook({ store, gateway }, { type: 'TRANSFER_SUCCESS', data: { transfer_id: TRANSFER } }, 'wh:r'), Error, 'retry');
});

Deno.test('ignored webhook types do not touch payouts', async () => {
  const { store, calls } = fakeStore();
  const { gateway } = fakeGateway({});
  const r = await handlePayoutWebhook({ store, gateway }, { type: 'LOW_BALANCE_ALERT', data: {} }, 'wh:l');
  assertEquals(r.reason, 'ignored_event_type');
  assertEquals(calls.length, 0);
});

// ─── Sweeper / admin sync ──────────────────────────────────────────────────

Deno.test('sweeper: requested payout that Cashfree never created is failed (balance restored)', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({ lookup: async () => null });
  const r = await syncPayout({ store, gateway }, { id: 'payout-1', status: 'requested', cashfree_transfer_id: TRANSFER });
  assertEquals(r.status, 'failed');
});

Deno.test('sweeper: processing payout with no Cashfree record is left for manual review, never released', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({ lookup: async () => null });
  const r = await syncPayout({ store, gateway }, { id: 'payout-1', status: 'processing', cashfree_transfer_id: TRANSFER });
  assertEquals(r.outcome, 'manual_review');
  assertEquals(store.status(), 'requested', 'store untouched');
});

Deno.test('sweeper: payout without transfer reference is never sent to Cashfree', async () => {
  const { store } = fakeStore();
  const { gateway, calls } = fakeGateway({});
  const r = await syncPayout({ store, gateway }, { id: 'payout-1', status: 'processing', cashfree_transfer_id: null });
  assertEquals(r.outcome, 'manual_review');
  assertEquals(calls.length, 0);
});

Deno.test('sweeper: success found by lookup is applied', async () => {
  const { store } = fakeStore();
  const { gateway } = fakeGateway({});
  const r = await syncPayout({ store, gateway }, { id: 'payout-1', status: 'processing', cashfree_transfer_id: TRANSFER });
  assertEquals(r.status, 'success');
});
