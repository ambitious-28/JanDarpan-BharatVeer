export function VoteReceipt({ receiptHash }: { receiptHash: string }) {
  return (
    <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-900">
      <div className="font-semibold">Vote Recorded</div>
      <div className="mt-1 break-all font-mono text-xs">{receiptHash}</div>
    </div>
  );
}
