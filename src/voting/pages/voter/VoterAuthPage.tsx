import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import featuredIdentities from '../../data/seed-identities.json';
import { votingClient } from '../../api/votingClient';
import { AadhaarInput } from '../../components/AadhaarInput';
import { OtpInput } from '../../components/OtpInput';
import { useVoterSessionContext } from '../../contexts/VoterSessionContext';
import type { AgeRange, Gender } from '../../types';

const AGE_OPTIONS: AgeRange[] = ['18-25', '26-35', '36-50', '51-65', '65+'];
const GENDER_OPTIONS: Gender[] = ['male', 'female', 'other'];

export function VoterAuthPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const session = useVoterSessionContext();
  const [aadhaar, setAadhaar] = useState('');
  const [otp, setOtp] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [tempToken, setTempToken] = useState('');
  const [ageRange, setAgeRange] = useState<AgeRange>('26-35');
  const [gender, setGender] = useState<Gender>('male');
  const [constituencyId, setConstituencyId] = useState('1');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const nextPath = useMemo(() => searchParams.get('next') || '/polls', [searchParams]);
  const showDemoPanel = import.meta.env.VITE_DEMO_MODE === 'true';

  const requestOtp = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await votingClient.requestOtp(aadhaar);
      setDemoOtp(response.demoOtp || '');
      setMessage('OTP sent. Enter it below to continue.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to request OTP');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async () => {
    setLoading(true);
    setError('');
    setMessage('');
    try {
      const response = await votingClient.verifyOtp(aadhaar, otp);
      if (response.needsProfile && response.tempToken) {
        setTempToken(response.tempToken);
        setMessage('Profile details required to complete registration.');
      } else {
        await session.refresh();
        navigate(nextPath, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to verify OTP');
    } finally {
      setLoading(false);
    }
  };

  const completeProfile = async () => {
    if (!tempToken) return;
    setLoading(true);
    setError('');
    setMessage('');
    try {
      await votingClient.completeProfile({
        tempToken,
        age_range: ageRange,
        gender,
        constituency_id: Number(constituencyId),
      });
      await session.refresh();
      navigate(nextPath, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">Voter Verification</h1>
        <p className="mt-1 text-sm text-slate-600">Use Aadhaar + OTP to start voting.</p>

        <div className="mt-5 space-y-3">
          <AadhaarInput value={aadhaar} onChange={setAadhaar} disabled={loading} />
          <button
            onClick={requestOtp}
            disabled={loading}
            className="rounded-lg bg-[var(--gov-navy)] px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
          >
            Request OTP
          </button>
          <OtpInput value={otp} onChange={setOtp} disabled={loading} />
          <button
            onClick={verifyOtp}
            disabled={loading}
            className="rounded-lg border border-blue-500 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-700 disabled:opacity-60"
          >
            Verify OTP
          </button>
        </div>

        {demoOtp ? (
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
            Demo OTP: <span className="font-mono font-bold">{demoOtp}</span>
          </div>
        ) : null}

        {tempToken ? (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h2 className="text-base font-semibold text-slate-900">Complete Profile</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <label className="text-sm">
                <span className="mb-1 block text-slate-700">Age Range</span>
                <select
                  value={ageRange}
                  onChange={(e) => setAgeRange(e.target.value as AgeRange)}
                  className="w-full rounded-lg border border-slate-300 px-2 py-2"
                >
                  {AGE_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-700">Gender</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full rounded-lg border border-slate-300 px-2 py-2"
                >
                  {GENDER_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-sm">
                <span className="mb-1 block text-slate-700">Constituency ID</span>
                <input
                  value={constituencyId}
                  onChange={(e) => setConstituencyId(e.target.value.replace(/\D/g, ''))}
                  className="w-full rounded-lg border border-slate-300 px-2 py-2"
                  inputMode="numeric"
                />
              </label>
            </div>
            <button
              onClick={completeProfile}
              disabled={loading}
              className="mt-3 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              Complete Registration
            </button>
          </div>
        ) : null}

        {message ? <div className="mt-3 rounded-lg bg-blue-50 p-3 text-sm text-blue-700">{message}</div> : null}
        {error ? <div className="mt-3 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}
      </div>

      {showDemoPanel ? (
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-semibold text-slate-900">Demo Identities</h2>
          <p className="mt-1 text-xs text-slate-600">Click to auto-fill Aadhaar for quick testing.</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {featuredIdentities.map((identity) => (
              <button
                key={identity.aadhaar}
                onClick={() => setAadhaar(identity.aadhaar)}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs hover:border-blue-400"
              >
                <div className="font-semibold text-slate-800">{identity.label}</div>
                <div className="font-mono text-slate-600">{identity.aadhaar}</div>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  );
}
