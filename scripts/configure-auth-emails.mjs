import dotenv from 'dotenv';
import { mkdir, writeFile } from 'node:fs/promises';

dotenv.config({ path: ['.env.local', '.env'], quiet: true });
const directory = new URL('../supabase/email-templates/', import.meta.url);
const messages = {
  confirmation: {
    subject: 'Подтвердите регистрацию — Sketo',
    label: 'РЕГИСТРАЦИЯ', title: 'Добро пожаловать<br>в Sketo.',
    text: 'Подтвердите ваш email, чтобы завершить регистрацию и войти в личный кабинет. Доступ к партнёрской бонусной программе подключается отдельно после одобрения менеджером.',
    button: 'ПОДТВЕРДИТЬ EMAIL',
    note: 'Если вы не регистрировались на сайте Sketo, просто проигнорируйте это письмо.',
  },
  recovery: {
    subject: 'Восстановление пароля — Sketo',
    label: 'ДОСТУП К АККАУНТУ', title: 'Новый пароль.<br>Тот же Sketo.',
    text: 'Мы получили запрос на восстановление доступа к вашему аккаунту. Нажмите кнопку ниже, чтобы задать новый пароль.',
    button: 'СМЕНИТЬ ПАРОЛЬ',
    note: 'Если вы не запрашивали смену пароля, ничего делать не нужно. Ваш текущий пароль останется прежним.',
  },
  email_change: {
    subject: 'Подтвердите смену email — Sketo',
    label: 'НАСТРОЙКИ АККАУНТА', title: 'Подтвердите<br>новый email.',
    text: 'Вы запросили изменение email в аккаунте Sketo. Нажмите кнопку ниже, чтобы подтвердить смену адреса. Если подтверждение требуется на обоих адресах, откройте также второе письмо.',
    button: 'ПОДТВЕРДИТЬ СМЕНУ EMAIL',
    note: 'Если вы не запрашивали изменение email, не подтверждайте его и свяжитесь с нами.',
  },
};

function render(message) {
  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${message.subject}</title></head>
<body style="margin:0;padding:0;background-color:#f2f0eb;color:#2d3134;font-family:Arial,Helvetica,sans-serif;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${message.subject}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#f2f0eb"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;">
<tr><td style="padding:0 0 30px;border-bottom:1px solid #c9c7c1;"><a href="https://www.sketo.coffee" style="text-decoration:none;"><img src="https://www.sketo.coffee/logo.PNG" width="150" alt="Sketo — coffee and all about" style="display:block;width:150px;max-width:100%;height:auto;border:0;"></a></td></tr>
<tr><td style="padding:32px 0 16px;font-family:'Courier New',monospace;font-size:12px;line-height:18px;letter-spacing:1px;color:#777873;">${message.label}</td></tr>
<tr><td><h1 style="margin:0;font-size:36px;line-height:40px;font-weight:700;letter-spacing:-1px;color:#2d3134;">${message.title}</h1></td></tr>
<tr><td style="padding:24px 0;font-size:16px;line-height:26px;">${message.text}</td></tr>
<tr><td style="padding:4px 0 28px;"><table role="presentation" cellspacing="0" cellpadding="0" border="0"><tr><td bgcolor="#ce1616" style="background-color:#ce1616;"><a href="{{ .ConfirmationURL }}" style="display:inline-block;border:16px solid #ce1616;background-color:#ce1616;color:#ffffff;text-decoration:none;font-family:'Courier New',monospace;font-size:14px;line-height:20px;font-weight:700;">${message.button} &#8599;</a></td></tr></table></td></tr>
<tr><td style="padding:0 0 24px;font-size:13px;line-height:21px;color:#666866;">Откройте ссылку в том же браузере, где отправили запрос. Если срок действия ссылки истёк, запросите новое письмо на сайте.</td></tr>
<tr><td style="padding:24px 0;border-top:1px solid #c9c7c1;font-size:13px;line-height:21px;color:#666866;">${message.note}<br><br>Кнопка не работает? <a href="{{ .ConfirmationURL }}" style="color:#2d3134;text-decoration:underline;">Открыть ссылку подтверждения</a>.</td></tr>
<tr><td style="padding:20px 0 0;border-top:1px solid #c9c7c1;font-family:'Courier New',monospace;font-size:12px;line-height:21px;color:#777873;">SKETO · COFFEE AND ALL ABOUT<br>Нужна помощь? <a href="mailto:sketo.coffeeast@gmail.com" style="color:#2d3134;">sketo.coffeeast@gmail.com</a></td></tr>
</table></td></tr></table></body></html>\n`;
}

await mkdir(directory, { recursive: true });
const patch = {};
for (const [kind, message] of Object.entries(messages)) {
  const html = render(message);
  await writeFile(new URL(`${kind}.html`, directory), html);
  patch[`mailer_subjects_${kind}`] = message.subject;
  patch[`mailer_templates_${kind}_content`] = html;
}
if (!process.argv.includes('--apply')) {
  console.log('Generated three email templates. Use --apply to install in Supabase.');
} else {
  const token = process.env.SUPABASE_ACCESS_TOKEN;
  if (!token) throw new Error('SUPABASE_ACCESS_TOKEN missing');
  const ref = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname.split('.')[0];
  const endpoint = `https://api.supabase.com/v1/projects/${ref}/config/auth`;
  const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
  const request = async (options = {}) => {
    const response = await fetch(endpoint, { headers, signal: AbortSignal.timeout(30000), ...options });
    if (!response.ok) throw new Error(`Supabase HTTP ${response.status}`);
    return response.json();
  };
  const before = await request();
  // Back up only the affected templates, never SMTP secrets or other auth settings.
  const backup = Object.fromEntries(Object.keys(patch).map(key => [key, before[key] ?? null]));
  await writeFile(`/private/tmp/sketo-auth-email-backup-${Date.now()}.json`, JSON.stringify(backup, null, 2), { mode: 0o600 });
  await request({ method: 'PATCH', body: JSON.stringify(patch) });
  const after = await request();
  for (const key of Object.keys(patch)) {
    if (after[key] !== patch[key]) throw new Error(`Verification mismatch: ${key}`);
  }
  console.log('Installed and verified all three templates and subjects.');
}
