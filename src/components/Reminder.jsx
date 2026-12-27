import { useTranslation } from 'react-i18next';

// Saves a calendar event for the moment the wishes open, with the tree's link.
export default function Reminder({ at, slug }) {
  const { t } = useTranslation();
  function add() {
    const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
    const start = Date.parse(at), url = `${location.origin}/u/${slug}`;
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Everwish//EN', 'BEGIN:VEVENT', `UID:${slug}-${start}@everwish`,
      `DTSTAMP:${stamp(Date.now())}`, `DTSTART:${stamp(start)}`, `DTEND:${stamp(start + 3600000)}`,
      `SUMMARY:${t('remind.event')}`, `DESCRIPTION:${url}`, `URL:${url}`,
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', `DESCRIPTION:${t('remind.event')}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: 'everwish-reminder.ics' });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  }
  return <button type="button" className="link" onClick={add}>{t('remind.button')}</button>;
}
