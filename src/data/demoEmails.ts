import type { ProcessedEmail } from '../types/email';

/**
 * DEMO MODE / SAMPLE DATA
 * All people, companies and addresses below are fictional.
 * Addresses use the reserved example.* domains (RFC 2606).
 * No real email data is used anywhere in Demo Mode.
 */
const DEMO_INBOX = { name: 'Jordan Reyes', email: 'jordan.reyes@example.com' };

export const demoEmails: ProcessedEmail[] = [
  {
    id: 'demo-001',
    providerMessageId: 'demo-msg-18f3a1c0',
    from: { name: 'Priya Natarajan', email: 'priya.natarajan@northwind.example' },
    to: [DEMO_INBOX],
    subject: 'Contract renewal — signature needed by Friday',
    receivedAt: '2026-12-04T09:12:00Z',
    body: `Hi Jordan,

Our current service agreement expires on December 12. I've attached the renewal draft with the updated pricing we discussed last month (the annual rate stays the same; the support tier moves to Business).

Could you review it and send back a signed copy by Friday? If anything needs to change, let me know by Wednesday so legal has time to revise.

Thanks,
Priya Natarajan
Account Manager, Northwind Services`,
    analysis: {
      status: 'completed',
      result: {
        summary:
          'Service agreement expires Dec 12. Priya asks Jordan to review the renewal draft and return a signed copy by Friday; requested changes are due by Wednesday.',
        importance: 'Important',
        replyRequired: 'Yes',
        sentiment: 'Neutral',
      },
    },
  },
  {
    id: 'demo-002',
    providerMessageId: 'demo-msg-18f3a2d4',
    from: { name: 'Cloud Status', email: 'no-reply@status.example.net' },
    to: [DEMO_INBOX],
    subject: 'Scheduled maintenance completed',
    receivedAt: '2026-12-04T06:30:00Z',
    body: `Scheduled maintenance for the EU-West region was completed successfully at 05:58 UTC.

No action is required. All services are operating normally.

This is an automated message. Please do not reply.`,
    analysis: {
      status: 'completed',
      result: {
        summary: 'Automated notice: EU-West maintenance finished at 05:58 UTC, all services normal, no action needed.',
        importance: 'Not important',
        replyRequired: 'No',
        sentiment: 'Positive',
      },
    },
  },
  {
    id: 'demo-003',
    providerMessageId: 'demo-msg-18f3a3e9',
    from: { name: 'Marcus Lindqvist', email: 'marcus@lindqvist-design.example' },
    to: [DEMO_INBOX, { name: 'Elena Park', email: 'elena.park@example.com' }],
    subject: 'Homepage mockups v2 — feedback?',
    receivedAt: '2026-12-03T16:45:00Z',
    body: `Hi Jordan, hi Elena,

Version 2 of the homepage mockups is ready. Main changes:
- simplified hero section with a single call to action
- pricing table moved above the testimonials
- darker footer to match the new brand palette

Could you share feedback before Tuesday's review? A quick "looks good" is fine if there are no changes.

Best,
Marcus`,
    analysis: {
      status: 'completed',
      result: {
        summary:
          'Marcus shared homepage mockups v2 (simplified hero, pricing moved up, darker footer) and asks for feedback before Tuesday’s review.',
        importance: 'Important',
        replyRequired: 'Yes',
        sentiment: 'Positive',
      },
    },
  },
  {
    id: 'demo-004',
    providerMessageId: 'demo-msg-18f3a4b7',
    from: { name: 'The Weekly Byte', email: 'newsletter@weeklybyte.example.org' },
    to: [DEMO_INBOX],
    subject: 'This week: edge databases, CSS anchor positioning, and more',
    receivedAt: '2026-12-03T08:00:00Z',
    body: `Hello reader,

In this issue:
1. Why teams are moving read-heavy workloads to edge databases
2. A practical guide to CSS anchor positioning
3. Five lessons from a year of running scheduled background jobs

Read the full issue on our website.

You are receiving this because you subscribed to The Weekly Byte. Unsubscribe at any time.`,
    analysis: {
      status: 'completed',
      result: {
        summary: 'Weekly tech newsletter covering edge databases, CSS anchor positioning and background jobs.',
        importance: 'Not important',
        replyRequired: 'No',
        sentiment: 'Neutral',
      },
    },
  },
  {
    id: 'demo-005',
    providerMessageId: 'demo-msg-18f3a5c2',
    from: { name: 'Hannah Okafor', email: 'hannah.okafor@example.com' },
    to: [DEMO_INBOX],
    subject: 'Invoice #2026-114 overdue',
    receivedAt: '2026-12-02T13:20:00Z',
    body: `Hello Jordan,

Our records show that invoice #2026-114 (issued November 3, net 30) has not been paid yet. Could you confirm whether payment is already in progress, or let me know if there is an issue with the invoice?

I'm happy to resend the PDF if needed.

Kind regards,
Hannah Okafor
Finance, Okafor & Partners`,
    analysis: {
      status: 'completed',
      result: {
        summary:
          'Invoice #2026-114 (issued Nov 3, net 30) is unpaid. Hannah asks Jordan to confirm payment status or report any issue with the invoice.',
        importance: 'Important',
        replyRequired: 'Yes',
        sentiment: 'Negative',
      },
    },
  },
  {
    id: 'demo-006',
    providerMessageId: 'demo-msg-18f3a6f1',
    from: { name: 'Elena Park', email: 'elena.park@example.com' },
    to: [DEMO_INBOX],
    subject: 'Re: Team lunch on Thursday',
    receivedAt: '2026-12-02T11:05:00Z',
    body: `Sounds good — Thursday at 12:30 works for me. I booked a table for six at the usual place.

See you there!
Elena`,
    analysis: {
      status: 'completed',
      result: {
        summary: 'Elena confirms Thursday 12:30 team lunch and has booked a table for six.',
        importance: 'Not important',
        replyRequired: 'No',
        sentiment: 'Positive',
      },
    },
  },
  {
    id: 'demo-007',
    providerMessageId: 'demo-msg-18f3a7a8',
    from: { name: 'Security Alerts', email: 'security@accounts.example.net' },
    to: [DEMO_INBOX],
    subject: 'New sign-in to your workspace account',
    receivedAt: '2026-12-01T22:47:00Z',
    body: `We noticed a new sign-in to your workspace account.

Device: Firefox on Linux
Location: Lisbon, Portugal (approximate)
Time: December 1, 22:41 UTC

If this was you, you can ignore this message. If you don't recognise this activity, review your account security settings.`,
    analysis: {
      status: 'completed',
      result: {
        summary:
          'Security notice: new sign-in from Firefox on Linux, Lisbon, Dec 1 22:41 UTC. Review account security if this was not Jordan.',
        importance: 'Important',
        replyRequired: 'No',
        sentiment: 'Negative',
      },
    },
  },
  {
    id: 'demo-008',
    providerMessageId: 'demo-msg-18f3a8d0',
    from: { name: 'Tomás Herrera', email: 'tomas.herrera@example.org' },
    to: [DEMO_INBOX],
    subject: 'Question about the API rate limits',
    receivedAt: '2026-12-01T15:10:00Z',
    body: `Hi Jordan,

We're planning to sync about 40,000 records per day through your API. Is that within the standard plan limits, or do we need to request a higher quota?

Thanks in advance,
Tomás`,
    // Demonstrates the failure path: the original is kept, no analysis is invented.
    analysis: {
      status: 'failed',
      reason: 'AI service unavailable (sample failure). Original email preserved; analysis can be retried.',
    },
  },
];
