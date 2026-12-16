import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowRight, HeartPulse, ShieldCheck } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../features/authentication/authService';
import { portalHomePath, selectablePortalRoles } from '../features/authentication/portalAccess';

type AuthMode = 'login' | 'register' | 'reset';

function titleCase(value: string) {
  return value.replace(/\b\w/g, character => character.toUpperCase());
}

export default function Auth() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const requestedMode = params.get('mode');
  const [mode, setMode] = useState<AuthMode>(requestedMode === 'register' || requestedMode === 'reset' ? requestedMode : 'login');
  const [name, setName] = useState('');
  const demoRequested = import.meta.env.DEV && params.get('demo') === '1';
  const [email, setEmail] = useState(demoRequested ? 'demo@saied.local' : '');
  const [password, setPassword] = useState(demoRequested ? 'Demo1234' : '');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [assignedRole, setAssignedRole] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [recoveryReady, setRecoveryReady] = useState(false);
  const requestedRole = params.get('role');
  const adminLogin = requestedRole === 'admin' && mode === 'login';
  const roleLocked = adminLogin || selectablePortalRoles.includes(requestedRole as typeof selectablePortalRoles[number]);
  const initialRole = adminLogin ? 'admin' : roleLocked ? requestedRole as string : 'patient';
  const [role, setRole] = useState(initialRole);
  const requestedDestination = params.get('next');
  const safeDestination = requestedDestination?.startsWith('/') && !requestedDestination.startsWith('//') ? requestedDestination : '';

  useEffect(() => {
    if (mode !== 'reset') return;
    let active = true;
    authService.getCurrentUser().then(user => {
      if (active) setRecoveryReady(Boolean(user));
    }).catch(() => {
      if (active) setRecoveryReady(false);
    });
    return () => { active = false; };
  }, [mode]);

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError('');
    setNotice('');
    setAssignedRole('');
    setPassword('');
    setConfirmPassword('');
    if (requestedRole === 'admin') setRole(nextMode === 'login' ? 'admin' : 'patient');
    else if (selectablePortalRoles.includes(requestedRole as typeof selectablePortalRoles[number])) setRole(requestedRole as string);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    setError('');
    setNotice('');
    setAssignedRole('');

    if (mode === 'reset' && recoveryReady) {
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }
    if (mode === 'register' && role === 'admin') {
      setError('Admin accounts are created by an administrator.');
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'reset' && !recoveryReady) {
        await authService.resetPassword(email);
        setNotice('If an account uses this email, a password reset link has been sent.');
        return;
      }
      if (mode === 'reset' && recoveryReady) {
        await authService.updatePassword(password);
        setNotice('Your password has been updated. Sign in with your new password.');
        setRecoveryReady(false);
        setMode('login');
        return;
      }

      const user = mode === 'register'
        ? await authService.register(name, email, password, role)
        : await authService.signIn(email, password, role);

      if (!user && mode === 'register') {
        setNotice('Check your email to confirm your account. Portal access is assigned after your account is verified.');
        return;
      }
      if (!user) throw new Error('No authenticated account was returned.');

      if (mode === 'register' && user.role !== role) {
        setAssignedRole(user.role);
        setNotice(`Your account is assigned to the ${user.role} portal. Access to the ${role} portal requires approval.`);
        return;
      }
      if (mode === 'login' && user.role !== role) {
        setAssignedRole(user.role);
        setError(`This account is assigned to the ${user.role} portal. You can only open your assigned portal.`);
        return;
      }

      const roleDestination = portalHomePath(user.role);
      navigate(safeDestination || roleDestination, { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'We could not complete this request. Check the details and try again.');
    } finally {
      setSubmitting(false);
    }
  }

  const isRecovery = mode === 'reset' && recoveryReady;

  return (
    <main className="auth-page">
      <section className="auth-art">
        <Link className="logo auth-logo" to="/">
          <span className="logo-mark"><HeartPulse size={20} /></span>
          <span>SAIED<small>CONNECTED CARE</small></span>
        </Link>
        <div className="auth-art-copy">
          <span className="eyebrow">YOUR CARE NETWORK</span>
          <h1>Healthcare that knows where to meet you.</h1>
          <p>One secure place for appointments, records, prescriptions, conversations and care teams.</p>
          <div className="auth-art-note"><ShieldCheck size={18} /><span><strong>Private by design</strong><small>Your care stays connected to the people you choose.</small></span></div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-form-wrap">
          <span className="eyebrow">{mode === 'register' ? 'CREATE YOUR ACCOUNT' : mode === 'reset' ? 'ACCOUNT RECOVERY' : 'WELCOME BACK'}</span>
          <h2>{mode === 'register' ? 'Start with SAIED.' : mode === 'reset' ? isRecovery ? 'Choose a new password.' : 'Reset your password.' : 'Sign in to continue.'}</h2>
          <p className="auth-subtitle">
            {roleLocked && mode !== 'reset'
              ? `${titleCase(role)} portal access. Your account role is verified at sign in.`
              : mode === 'register'
                ? 'Create your account and select the workspace you need.'
                : mode === 'reset'
                  ? isRecovery ? 'Choose a new password for your SAIED account.' : 'Enter your account email and we’ll send a secure reset link.'
                  : 'Choose your portal and sign in to your assigned workspace.'}
          </p>

          {mode !== 'reset' ? (
            <div className="auth-switch" role="tablist" aria-label="Account options">
              <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => changeMode('login')}>Sign in</button>
              <button type="button" role="tab" aria-selected={mode === 'register'} className={mode === 'register' ? 'active' : ''} onClick={() => changeMode('register')}>Register</button>
            </div>
          ) : (
            <button className="auth-back-link" type="button" onClick={() => changeMode('login')}>Back to sign in</button>
          )}

          <form onSubmit={submit}>
            {mode === 'register' && <label>Full name<input autoComplete="name" required value={name} onChange={event => setName(event.target.value)} placeholder="Your full name" /></label>}
            {!isRecovery && <label>Email address<input autoComplete="email" required type="email" value={email} onChange={event => setEmail(event.target.value)} placeholder="you@example.com" /></label>}
            {(mode !== 'reset' || isRecovery) && <label>{isRecovery ? 'New password' : 'Password'}<input autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required minLength={8} type="password" value={password} onChange={event => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>}
            {(mode === 'register' || isRecovery) && <label>Confirm password<input autoComplete="new-password" required minLength={8} type="password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} placeholder="Repeat your password" /></label>}
            {mode !== 'reset' && !roleLocked && <label>Portal<select value={role} onChange={event => setRole(event.target.value)}>{selectablePortalRoles.map(option => <option value={option} key={option}>{titleCase(option)}</option>)}</select></label>}
            {mode === 'register' && role !== 'patient' && <p className="auth-portal-note">Clinical and organization access requires verification. Selecting a portal does not grant that role.</p>}
            {mode === 'login' && <button className="auth-forgot" type="button" onClick={() => changeMode('reset')}>Forgot password?</button>}
            {error && <p className="form-error" role="alert">{error}</p>}
            {notice && <p className="auth-success" role="status">{notice}</p>}
            {assignedRole && <Link className="red-btn auth-submit assigned-portal-link" to={portalHomePath(assignedRole)}>Continue to {titleCase(assignedRole)} portal <ArrowRight size={18} /></Link>}
            {!assignedRole && <button className="red-btn auth-submit" type="submit" disabled={submitting}>{submitting ? 'Please wait…' : mode === 'register' ? 'Create account' : mode === 'reset' && !isRecovery ? 'Send reset link' : mode === 'reset' ? 'Update password' : 'Sign in'} <ArrowRight size={18} /></button>}
          </form>

          <p className="auth-legal">Passwords must be at least 8 characters and include a letter and a number. Portal access follows your verified account role.</p>
        </div>
      </section>
    </main>
  );
}
