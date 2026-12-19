'use client';
import { tw, twElement } from '@/lib/tailwind';

import {useRef,useState} from 'react';
import {KeyRound,ShieldCheck,LoaderCircle,Mail,Check,Send} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {usePreferences} from '@/components/saas/preferences';

export function CredentialForm({member,onSaved,onCancel,emailConfigured=false}){
  const {t}=usePreferences();
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  const [mode,setMode]=useState('email'); // 'manual' | 'email'
  const [emailSent,setEmailSent]=useState(false);
  const pending=useRef(false);

  async function submitManual(event){
    event.preventDefault();if(pending.current)return;
    const form=event.currentTarget;
    const values=new FormData(form);
    if(values.get('password')!==values.get('confirmPassword')){setError('Passwords do not match');return;}
    pending.current=true;setBusy(true);setError('');
    try {
      const response=await fetch('/api/credentials',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:member.email,password:values.get('password')})});
      const result=await response.json();if(!response.ok)throw Error(result.error||'The password could not be saved');
      form.reset();onSaved?.();
    } catch(cause){setError(cause.message||'The password could not be saved');}
    finally{pending.current=false;setBusy(false);}
  }

  async function sendWelcome(){
    if(pending.current)return;
    pending.current=true;setBusy(true);setError('');
    try {
      const response=await fetch('/api/credentials/send-welcome',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:member.email})});
      const result=await response.json();
      if(!response.ok)throw Error(result.error||'Could not send welcome email');
      setEmailSent(true);
      setTimeout(()=>onSaved?.(),2500);
    } catch(cause){setError(cause.message||'Could not send welcome email');}
    finally{pending.current=false;setBusy(false);}
  }

  if(emailSent){
    return <div className={twElement("div", "credential-email-sent")}>
      <div className={twElement("div", "credential-email-sent-icon")}><Check size={28}/></div>
      <h3 className={twElement("h3")}>{t('Sign-in link sent!')}</h3>
      <p className={twElement("p")}>{t('{name} will receive a secure sign-in link at {email}.', {name: member.name || member.email, email: member.email})}</p>
      <p className={twElement("p", "credential-email-sent-note")}><ShieldCheck size={13}/>{t('The link expires in 30 minutes. Resending it will not change their current password.')}</p>
    </div>;
  }

  return <div className={twElement("div", "credential-setup-container")}>
    {/* Mode selector */}
    <div className={twElement("div", "credential-mode-selector")}>
      <button type="button" className={twElement("button", `credential-mode-tab ${mode==='email'?'active':''}`)} onClick={()=>{setMode('email');setError('');}}>
        <Mail size={15}/>{t('Email sign-in link')}
      </button>
      <button type="button" className={twElement("button", `credential-mode-tab ${mode==='manual'?'active':''}`)} onClick={()=>{setMode('manual');setError('');}}>
        <KeyRound size={15}/>{t('Set password manually')}
      </button>
    </div>

    {mode==='email' ? (
      <div className={twElement("div", "credential-email-mode")}>
        <div className={twElement("div", "export-summary")}>
          <span className={twElement("span", "form-icon")}><Mail size={23}/></span>
          <div>
            <strong>{member.name||member.email}</strong>
            <p className={twElement("p")}>{t('Send a secure link so this member can set or reset their password.')}</p>
          </div>
        </div>
        <div className={twElement("div", "credential-email-preview")}>
          <div className={twElement("div", "credential-email-preview-header")}>
            <Send size={14}/>
            <span>{t('Email preview')}</span>
          </div>
          <div className={twElement("div", "credential-email-preview-body")}>
            <p className={twElement("p")}><strong>{t('To:')}</strong> {member.email}</p>
            <p className={twElement("p")}><strong>{t('Subject:')}</strong> {t('Your secure PeopleOS sign-in link')}</p>
            <p className={twElement("p", "credential-email-preview-content")}>{t('The email will include a one-time link to set their password and sign in.')}</p>
          </div>
        </div>
        <p className={twElement("p", "export-privacy")}><ShieldCheck size={15}/>{t('The link expires in 30 minutes and can be resent at any time.')}</p>
        {error&&<p className={twElement("p", "form-error")} role="alert">{t(error)}</p>}
        <div className={twElement("div", "modal-actions")}>
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>{t('Cancel')}</Button>
          <Button disabled={busy} onClick={sendWelcome}>
            {busy?<LoaderCircle size={15} className={tw("login-credentials-spinner")}/>:<Mail size={15}/>} {t(busy?'Sending…':'Send sign-in link')}
          </Button>
        </div>
      </div>
    ) : (
      <form onSubmit={submitManual} className={twElement("form", "credential-setup-form")} aria-busy={busy}>
        <div className={twElement("div", "export-summary")}>
          <span className={twElement("span", "form-icon")}><KeyRound size={23}/></span>
          <div>
            <strong>{member.name||member.email}</strong>
            <p className={twElement("p")}>{t('Set the sign-in password for this workspace member.')}</p>
          </div>
        </div>
        <div className={twElement("div", "form-grid")}>
          <label className={twElement("label", "field form-full")}>{t('Email address')}<input type="email" value={member.email} readOnly autoComplete="off" dir="ltr" className={twElement("input")}/></label>
          <label className={twElement("label", "field form-full")}>{t('New password')}<input name="password" type="password" minLength={12} maxLength={128} autoComplete="new-password" required disabled={busy} className={twElement("input")}/></label>
          <label className={twElement("label", "field form-full")}>{t('Confirm password')}<input name="confirmPassword" type="password" minLength={12} maxLength={128} autoComplete="new-password" required disabled={busy} className={twElement("input")}/></label>
        </div>
        <p className={twElement("p", "export-privacy")}><ShieldCheck size={15}/>{t('Use 12 to 128 characters.')}</p>
        {error&&<p className={twElement("p", "form-error")} role="alert">{t(error)}</p>}
        <div className={twElement("div", "modal-actions")}>
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>{t('Cancel')}</Button>
          <Button disabled={busy} type="submit">{busy?<LoaderCircle size={15} className={tw("login-credentials-spinner")}/>:<KeyRound size={15}/>} {t(busy?'Saving…':'Save password')}</Button>
        </div>
      </form>
    )}
  </div>;
}
