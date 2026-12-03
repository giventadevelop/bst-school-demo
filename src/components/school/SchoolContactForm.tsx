'use client';

import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Mail, Phone, Send } from 'lucide-react';
import { buildContactFormPayload } from '@/lib/contactForm';

type Status = 'idle' | 'sending' | 'sent' | 'failed';

export default function SchoolContactForm() {
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === 'sending') return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const phone = String(data.get('phone') || '').trim();
    const subject = String(data.get('subject') || '').trim();
    const message = String(data.get('message') || '').trim();

    if (!data.get('consent')) {
      setError('Please tick the box to agree that the school may store your details, then send again.');
      setStatus('failed');
      return;
    }

    const [firstName, ...rest] = name.split(/\s+/);
    // The existing contact endpoint has no subject or phone field, so both travel in the message body.
    const messageBody = [subject && `Subject: ${subject}`, phone && `Phone: ${phone}`, message].filter(Boolean).join('\n\n');

    setStatus('sending');
    setError('');
    try {
      const response = await fetch('/api/proxy/contact-form-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          buildContactFormPayload({
            firstName: firstName || name,
            lastName: rest.join(' ') || 'N/A',
            messageBody,
            senderEmail: email,
          })
        ),
      });
      if (!response.ok) throw new Error(`Request failed (${response.status})`);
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
