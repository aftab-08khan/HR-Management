'use client';
import { tw, twElement } from '@/lib/tailwind';

import { usePreferences } from "@/components/saas/preferences";
import {useEffect, useRef, useState} from 'react';
import { ArrowRight, ArrowUpRight, Building2, Check, Eye, EyeOff, Heart, KeyRound, LoaderCircle, LockKeyhole, Mail, Moon, ShieldCheck, Sun, UserRound, Users } from 'lucide-react';
import { LanguageSwitcher } from '@/components/saas/preferences';
import { AnimatedCard } from '@/components/ui/spotlight-card';
const roles = [{
  id: 'admin',
  title: 'Administrator',
  email: 'alex@peopleos.co',
  Icon: Building2
}, {
  id: 'hr',
  title: 'HR manager',
  email: 'lana@peopleos.co',
  Icon: Users
}, {
  id: 'employee',
  title: 'Employee',
  email: 'olivia@peopleos.co',
  Icon: UserRound
}];
const DEMO_PASSWORD = 'PeopleOS@2026!';
function GoogleMark() {
  const {
    t
  } = usePreferences();
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.38a4.6 4.6 0 0 1-2 3.02v2.51h3.24c1.9-1.75 2.98-4.33 2.98-7.36Z" /><path fill="#34A853" d="M12 22c2.7 0 4.96-.9 6.62-2.41l-3.24-2.51c-.9.6-2.05.96-3.38.96-2.61 0-4.82-1.76-5.61-4.12H3.04v2.59A10 10 0 0 0 12 22Z" /><path fill="#FBBC05" d="M6.39 13.92a6 6 0 0 1 0-3.84V7.49H3.04a10 10 0 0 0 0 9.02l3.35-2.59Z" /><path fill="#EA4335" d="M12 5.96c1.47 0 2.79.51 3.82 1.51l2.86-2.87A9.6 9.6 0 0 0 12 2a10 10 0 0 0-8.96 5.49l3.35 2.59C7.18 7.72 9.39 5.96 12 5.96Z" /></svg>;
}
export function LoginScreen({
  onCredentials,
  onGoogle,
  googleEnabled = false,
  demoEnabled = true,
  credentialsEnabled = false,
  dark = false,
  onToggleTheme,
  loading = false,
  error = ''
}) {
  const {
    t
  } = usePreferences();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedDemo, setSelectedDemo] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMessage, setResetMessage] = useState('');
  const [resetError, setResetError] = useState('');
  const [developmentResetUrl, setDevelopmentResetUrl] = useState('');
  const emailInput = useRef(null);
  const submitLock = useRef(false);
  const busy = loading || submitting;
  const canUseCredentials = typeof onCredentials === 'function' && (credentialsEnabled || demoEnabled);
  const visibleError = error || submitError;
  async function submitCredentials(event) {
    event.preventDefault();
    if (busy || submitLock.current || !canUseCredentials) return;
    submitLock.current = true; setSubmitting(true); setSubmitError('');
    try {await onCredentials({email: email.trim().toLowerCase(), password});}
    catch {setSubmitError('Unable to sign in. Check your email and password and try again.');}
    finally {submitLock.current = false; setSubmitting(false);}
  }
  async function requestPasswordReset() {
    if (!email.trim() || resetBusy) {setResetError('Enter your email address first.'); return;}
    setResetBusy(true); setResetError(''); setResetMessage(''); setDevelopmentResetUrl('');
    try {
      const response = await fetch('/api/credentials/forgot-password', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({email: email.trim().toLowerCase()})});
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Password reset is unavailable right now.');
      setResetMessage(result.message || 'If an active account matches that email, we will send a password reset link.');
      setDevelopmentResetUrl(result.developmentResetUrl || '');
    } catch (cause) {setResetError(cause.message || 'Password reset is unavailable right now.');}
    finally {setResetBusy(false);}
  }
  function chooseDemo(role) {
    setEmail(role.email); setPassword(DEMO_PASSWORD); setSelectedDemo(role.id); setShowPassword(false); setSubmitError('');
    emailInput.current?.focus();
  }
  return <div className={twElement("div", "saas-login has-credentials")}>
    <header className={twElement("header", "saas-login-header")}><a className={twElement("a", "saas-login-brand")} href="/" aria-label={t("PeopleOS home")}><span className={twElement("span", "brand-mark")} aria-hidden="true"><span /><span /><span /><span /></span>people<span>os</span><sup>®</sup></a><div><LanguageSwitcher /><span className={twElement("span", "saas-login-header-note")}>{t("A better day at work starts here.")}</span><button className={twElement("button", "saas-login-theme")} type="button" onClick={onToggleTheme} aria-label={t(dark ? 'Switch to light mode' : 'Switch to dark mode')} title={t(dark ? 'Switch to light mode' : 'Switch to dark mode')}>{dark ? <Sun size={18} /> : <Moon size={18} />}</button></div></header>
    <div className={twElement("div", "saas-login-body")}>
      <section className={twElement("section", "saas-login-story")} aria-label={t("PeopleOS workplace platform")}><div className={twElement("div", "saas-login-story-top")}><span className={twElement("span", "saas-pill")}><i />{t("THE PEOPLE-FIRST WORKSPACE")}</span><h1 className={twElement("h1")}>{t("Great work begins")}<br />{t("with")} <em>{t("your people.")}</em></h1><p className={twElement("p")}>{t("One calm, connected space for the people who make your company, your company.")}</p></div>
        <div className={twElement("div", "saas-login-art")} aria-hidden="true"><div className={twElement("div", "saas-art-ring saas-ring-one")} /><div className={twElement("div", "saas-art-ring saas-ring-two")} /><div className={twElement("div", "saas-art-ring saas-ring-three")} />
          <AnimatedCard className={tw("saas-login-art-card saas-art-main")} delay={0.1}><div className={twElement("div", "saas-art-card-header")}><span className={twElement("span", "saas-art-icon")}><Users size={18} /></span><span>{t("Good things happen together.")}</span><span className={twElement("span", "saas-art-dots")}>···</span></div><div className={twElement("div", "saas-art-people")}>{['OR', 'PB', 'LS', 'DW', 'DC'].map((name, i) => <span key={name} style={{
                '--person-color': ['#e4c7ae', '#bccfbe', '#ddbdc6', '#e3d79e', '#cbc2de'][i]
              }}>{name}</span>)}<span className={twElement("span", "saas-art-person-more")}>+3</span></div><div className={twElement("div", "saas-art-visual")}><div><small>{t("YOUR WORKPLACE, IN SYNC")}</small><strong>{t("A little more")}<br />{t("human.")}</strong></div><div className={twElement("div", "saas-art-bars")}>{[40, 64, 54, 82, 72, 98].map((h, i) => <i key={i} style={{
                  height: `${h}%`
                }} />)}</div></div><div className={twElement("div", "saas-art-bottom")}><span><i />{t("A shared space. A stronger team.")}</span><ArrowUpRight size={14} /></div></AnimatedCard>
          <AnimatedCard className={tw("saas-login-art-card saas-art-floating")} delay={0.3}><span className={twElement("span", "saas-art-check")}><Check size={15} /></span><div><strong>{t("Time off, taken care of.")}</strong><small>{t("A little space to recharge.")}</small></div><span className={twElement("span", "saas-art-spark")}>✦</span></AnimatedCard>
          <span className={twElement("span", "saas-art-flower")}>✳</span><span className={twElement("span", "saas-art-dot")} />
        </div>
        <div className={twElement("div", "saas-login-story-footer")}><span><ShieldCheck size={15} />{t("Access shaped around your role")}</span><span><Heart size={15} />{t("Made for better work")}</span></div>
      </section>
      <section className={twElement("section", "saas-login-form")} aria-labelledby="saas-signin-title"><div className={twElement("div", "saas-login-form-inner")}><span className={twElement("span", "saas-login-form-eyebrow")}><span />{t("YOUR PEOPLE. YOUR WORKPLACE.")}</span><h2 id="saas-signin-title" className={twElement("h2")}>{t("Welcome to your")}<br />{t("workplace.")}</h2><p className={twElement("p", "saas-login-intro")}>{t("Sign in to pick up where your people are.")}</p>
        {visibleError && <div className={twElement("div", "saas-login-error")} id="credentials-error" role="alert">{t(visibleError)}</div>}
        <button type="button" className={twElement("button", "saas-google-button")} onClick={onGoogle} disabled={!googleEnabled || busy}><GoogleMark />{t('Continue with Google')}<ArrowRight size={17} /></button>
        <div className={twElement("div", "login-credentials-divider")}><span/>{t('or sign in with email')}<span/></div>
        <form className={twElement("form", "login-credentials-form")} onSubmit={submitCredentials} aria-busy={busy} aria-describedby={visibleError ? 'credentials-error' : 'credentials-note'}>
          <label htmlFor="signin-email">{t('Email address')}</label><div className={twElement("div", "login-credentials-input")}><Mail size={16} aria-hidden="true"/><input ref={emailInput} id="signin-email" name="email" type="email" autoComplete="username" inputMode="email" dir="ltr" spellCheck={false} placeholder="you@company.com" value={email} onChange={event => {setEmail(event.target.value); setSelectedDemo('');}} required disabled={busy} className={twElement("input")}/></div>
          <label htmlFor="signin-password">{t('Password')}</label><div className={twElement("div", "login-credentials-input login-password-input")}><LockKeyhole size={16} aria-hidden="true"/><input id="signin-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" dir="ltr" placeholder={t('Enter your password')} value={password} onChange={event => {setPassword(event.target.value); setSelectedDemo('');}} required disabled={busy} className={twElement("input")}/><button type="button" className={twElement("button", "login-password-visibility")} onClick={() => setShowPassword(value => !value)} aria-label={t(showPassword ? 'Hide password' : 'Show password')} aria-pressed={showPassword} title={t(showPassword ? 'Hide password' : 'Show password')} disabled={busy}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
          <button type="submit" className={twElement("button", "btn btn-primary login-credentials-submit")} disabled={busy || !canUseCredentials}>{busy ? <LoaderCircle size={16} className={tw("login-credentials-spinner")}/> : <KeyRound size={16}/>}<span>{t(busy ? 'Signing in…' : 'Sign in')}</span>{!busy && <ArrowRight size={16}/>}</button>
          {busy && <span className={twElement("span", "saas-visually-hidden")} role="status">{t('Signing in…')}</span>}
        </form>
        {credentialsEnabled && <button type="button" className={twElement("button", "login-forgot-link")} onClick={requestPasswordReset} disabled={resetBusy}>{resetBusy ? t('Sending reset link…') : t('Forgot password?')}</button>}
        {resetError && <div className={twElement("div", "saas-login-error")} role="alert">{t(resetError)}</div>}
        {resetMessage && <div className={twElement("div", "login-reset-message")} role="status">{t(resetMessage)}{developmentResetUrl && <a href={developmentResetUrl} className={twElement("a")}>{t('Open local reset link')}</a>}</div>}
        <p className={twElement("p", "login-credentials-note")} id="credentials-note"><ShieldCheck size={12}/>{t(credentialsEnabled ? 'Your account opens the workspace and role assigned to you.' : demoEnabled ? 'Choose a demo account below, then select Sign in.' : 'Email sign-in is not configured for this application.')}</p>
        {demoEnabled && <section className={twElement("section", "login-demo-credentials")} aria-label={t('Demo credentials')}><div className={twElement("div", "login-demo-heading")}><span><KeyRound size={14}/>{t('Try a demo account')}</span><small>{t('3 roles. One workspace.')}</small></div><div className={twElement("div", "login-demo-password")}><span>{t('Demo password')}</span><code dir="ltr">{DEMO_PASSWORD}</code></div><div className={twElement("div", "login-demo-accounts")}>{roles.map(role => <button type="button" className={twElement("button", `login-demo-account ${selectedDemo === role.id ? 'selected' : ''}`)} key={role.id} onClick={() => chooseDemo(role)} disabled={busy} aria-label={t('Fill {role} demo credentials', {role: t(role.title)})} aria-pressed={selectedDemo === role.id}><span className={twElement("span", `saas-role-icon saas-role-${role.id}`)}><role.Icon size={16}/></span><span><strong>{t(role.title)}</strong><small dir="ltr">{role.email}</small></span><span className={twElement("span", "login-demo-fill")}>{selectedDemo === role.id ? <Check size={14}/> : <ArrowUpRight size={14}/>}</span></button>)}</div><p className={twElement("p")}>{t('Selecting an account fills the form. Sign in to open its demo workspace.')}</p><span className={twElement("span", "saas-visually-hidden")} role="status">{selectedDemo ? t('Demo credentials filled. Select Sign in to continue.') : ''}</span></section>}
        <div className={twElement("div", "saas-login-trust")}><ShieldCheck size={15} /><span>{t("Your workspace, with the right access for every person.")}</span></div>
      </div></section>
    </div>
  </div>;
}

export function PasswordResetScreen() {
  const {t} = usePreferences();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {setToken(new URLSearchParams(window.location.hash.slice(1)).get('token') || '');}, []);
  async function submit(event) {
    event.preventDefault(); setError(''); setMessage('');
    if (password !== confirmation) {setError('Passwords do not match.'); return;}
    setBusy(true);
    try {
      const response = await fetch('/api/credentials/reset-password', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({token, password})});
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Password reset failed.');
      setMessage(result.message || 'Password updated. You can now sign in.');
    } catch (cause) {setError(cause.message || 'Password reset failed.');}
    finally {setBusy(false);}
  }
  return <main className={twElement("main", "password-reset-page")}><section className={twElement("section", "password-reset-card")}><a className={twElement("a", "saas-login-brand")} href="/" aria-label={t('PeopleOS home')}>people<span>os</span><sup>®</sup></a><h1 className={twElement("h1")}>{t('Choose a new password')}</h1><p className={twElement("p")}>{t('Use a password between 12 and 128 characters.')}</p>{!token && <div className={twElement("div", "saas-login-error")} role="alert">{t('This password reset link is missing or invalid. Request a new link from the sign-in page.')}</div>}{error && <div className={twElement("div", "saas-login-error")} role="alert">{t(error)}</div>}{message ? <div className={twElement("div", "login-reset-message")} role="status">{t(message)}<a href="/" className={twElement("a")}>{t('Return to sign in')}</a></div> : <form className={twElement("form", "login-credentials-form")} onSubmit={submit}><label htmlFor="reset-password">{t('New password')}</label><input id="reset-password" className={twElement("input", "password-reset-input")} type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} disabled={!token || busy}/><label htmlFor="reset-confirmation">{t('Confirm new password')}</label><input id="reset-confirmation" className={twElement("input", "password-reset-input")} type="password" autoComplete="new-password" minLength={12} maxLength={128} required value={confirmation} onChange={event => setConfirmation(event.target.value)} disabled={!token || busy}/><button className={twElement("button", "btn btn-primary login-credentials-submit")} type="submit" disabled={!token || busy}>{busy ? t('Saving…') : t('Update password')}</button></form>}</section></main>;
}
