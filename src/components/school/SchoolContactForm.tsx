'use client';

import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail, Phone, Send } from 'lucide-react';
import { firstContactFormError, submitContactForm, validateContactForm } from '@adwiise/site-features/contact-form';

type Status = 'idle' | 'sending' | 'sent' | 'failed';

export default function SchoolContactForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const values = {
      name: String(data.get('name') || ''),
      email: String(data.get('email') || ''),
      phone: String(data.get('phone') || ''),
      subject: String(data.get('subject') || ''),
      message: String(data.get('message') || ''),
      consent: Boolean(data.get('consent')),
    };
    const errors = validateContactForm(values);
    if (errors.consent && Object.keys(errors).length === 1) {
      setError('Please tick the box to agree that the school may store your details, then send again.');
      setStatus('failed');
      return;
    }
    const invalid = firstContactFormError(errors);
    if (invalid) {
      setError(invalid);
      setStatus('failed');
      return;
    }

    setStatus('sending');
    setError('');
    try {
      const result = await submitContactForm(values);
      if (!result.ok) throw new Error(`Send failed (${result.status}): ${result.detail}`);
      form.reset();
      setStatus('sent');
    } catch (cause) {
      console.error('[school contact]', cause);
      setError('Your message could not be sent. Please try again, or phone the school office.');
      setStatus('failed');
    }
  }

  if (status === 'sent') {
    return (
      <div className="mt-6">
        <div role="status" className="form-msg form-msg--ok">
          <CheckCircle2 className="form-msg-icon" aria-hidden="true" />
          <div>
            <strong className="form-msg-title">Message sent</strong>
            <p>Thank you. The school office will reply to the email address you gave.</p>
          </div>
        </div>
        <button type="button" onClick={() => setStatus('idle')} className="btn btn-text mt-4">
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-5 sm:grid-cols-2">
      <div className="field">
        <label htmlFor="contact-name">Full name</label>
        <input id="contact-name" name="name" type="text" required autoComplete="name" className="input" />
      </div>
      <div className="field">
        <label htmlFor="contact-email">Email</label>
        <span className="input-icon">
          <Mail aria-hidden="true" />
          <input id="contact-email" name="email" type="email" required autoComplete="email" className="input" />
        </span>
      </div>
      <div className="field">
        <label htmlFor="contact-phone">
          Phone <span className="muted font-normal">(optional)</span>
        </label>
        <span className="input-icon">
          <Phone aria-hidden="true" />
          <input id="contact-phone" name="phone" type="tel" autoComplete="tel" className="input" />
        </span>
      </div>
      <div className="field">
        <label htmlFor="contact-subject">Subject</label>
        <input id="contact-subject" name="subject" type="text" required className="input" />
      </div>
      <div className="field sm:col-span-2">
        <label htmlFor="contact-message">Message</label>
        <textarea id="contact-message" name="message" required rows={6} className="input" />
      </div>
      <label className="check-lg sm:col-span-2">
        <input type="checkbox" name="consent" value="yes" />
        <span>I agree that my submitted data is collected and stored by the school office.</span>
      </label>
      <div className="sm:col-span-2">
        {status === 'failed' && (
          <div role="alert" className="form-msg form-msg--err mb-5">
            <AlertCircle className="form-msg-icon" aria-hidden="true" />
            <div>
              <strong className="form-msg-title">Please check the form</strong>
              <p>{error}</p>
            </div>
          </div>
        )}
        <button
          type="submit"
          disabled={status === 'sending'}
          aria-busy={status === 'sending'}
          className="btn btn-primary"
        >
          {status === 'sending' ? (
            <Loader2 className="btn-icon spin" aria-hidden="true" />
          ) : (
            <Send className="btn-icon" aria-hidden="true" />
          )}
          {status === 'sending' ? 'Sending…' : 'Send message'}
        </button>
      </div>
    </form>
  );
}
