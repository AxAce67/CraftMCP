import { describe, expect, it } from 'vitest';
import { LANGS } from '../src/cloud/lang.js';
import { mails } from '../src/cloud/mail.js';

describe('emails', () => {
  it('puts the code in the subject, the HTML and the text', () => {
    for (const lang of LANGS) {
      const m = mails.signIn(lang, 'https://craftmcp.example', 'a@example.com', '123456');
      expect(m.subject).toContain('123456');
      expect(m.html).toContain('>123456<');
      expect(m.html).toContain('https://craftmcp.example/brand/logo-mail.png');
      expect(m.text).toContain('123456');
      expect(m.html).toContain(`lang="${lang}"`);
      for (const other of [mails.confirmChange(lang, 'https://x.example', 'a@example.com', '1'), mails.emailChanged(lang, 'https://x.example', 'a@example.com', 'b@example.com')]) {
        expect(other.subject.length).toBeGreaterThan(5);
        expect(other.html).not.toContain('undefined');
      }
    }
  });

  it('escapes what users and AI apps write', () => {
    const m = mails.notification('en', 'https://craftmcp.example', {
      title: 'Waiting for approval: <b>srv</b>', body: 'x', details: [['Action', '"><script>alert(1)</script>']],
      button: { label: 'Open', path: '/dashboard/approvals' },
    });
    expect(m.html).not.toContain('<script>');
    expect(m.html).not.toContain('<b>srv');
    expect(m.html).toContain('&lt;script&gt;');
    expect(m.text).toContain('Open: https://craftmcp.example/dashboard/approvals');
  });
});
