type AadhaarInputProps = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

function formatAadhaar(raw: string) {
  const onlyDigits = raw.replace(/\D/g, '').slice(0, 12);
  return onlyDigits.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function AadhaarInput({ value, onChange, disabled = false }: AadhaarInputProps) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">Aadhaar Number</span>
      <input
        value={value}
        onChange={(e) => onChange(formatAadhaar(e.target.value))}
        placeholder="1234 5678 9012"
        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
        inputMode="numeric"
        autoComplete="off"
        disabled={disabled}
      />
    </label>
  );
}
