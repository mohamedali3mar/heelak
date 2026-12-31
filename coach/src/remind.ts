import { WEEKDAYS, WEEKS } from './coach'
import { native, save } from './native'
import { t } from './lang'

const CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA']
const two = (n: number) => String(n).padStart(2, '0')

/** A calendar file that repeats for the 12 weeks, half an hour ahead. The phone's own calendar rings, no server is needed. */
export function calendar(weekdays: number[], time: string, now: number) {
  const [hour, minute] = time.split(':').map(Number)
  const first = new Date(now)
  first.setHours(hour, minute, 0, 0)
  while (!weekdays.includes(first.getDay()) || first.getTime() <= now) first.setDate(first.getDate() + 1)
  const stamp = (d: Date) => `${d.getFullYear()}${two(d.getMonth() + 1)}${two(d.getDate())}T${two(d.getHours())}${two(d.getMinutes())}00`
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Heelak//AR', 'BEGIN:VEVENT',
    `UID:heelak-${now}@heelak`,
    `DTSTAMP:${new Date(now).toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART:${stamp(first)}`, 'DURATION:PT1H',
    `RRULE:FREQ=WEEKLY;WKST=SA;BYDAY=${weekdays.map((d) => CODES[d]).join(',')};COUNT=${WEEKS * weekdays.length}`,
    t('SUMMARY:تمرينة حيلك'),
    'BEGIN:VALARM', 'ACTION:DISPLAY', t('DESCRIPTION:شد حيلك.. تمرينتك كمان نص ساعة'), 'TRIGGER:-PT30M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n')
}

/** Sets the reminders and says what happened. */
export async function remind(weekdays: number[], time: string): Promise<string> {
  const names = weekdays.map((d) => WEEKDAYS[d]).join(t(' و'))
  if (native()) {
    const { LocalNotifications } = await import('@capacitor/local-notifications')
    const { display } = await LocalNotifications.requestPermissions()
    if (display !== 'granted') return t('الإشعارات مقفولة. افتحها للتطبيق من إعدادات الموبايل.')
    const { notifications } = await LocalNotifications.getPending()
    if (notifications.length) await LocalNotifications.cancel({ notifications })
    const [hour, minute] = time.split(':').map(Number)
    await LocalNotifications.schedule({
      // The plugin counts Sunday as 1. An exact alarm would send people to the system's settings first, and a few minutes do not matter here.
      notifications: weekdays.map((d) => ({ id: d + 1, title: t('شد حيلك!'), body: t('ميعاد تمرينتك دلوقتي. الأوزان جاهزة ومستنياك.'), isExactNotification: false, schedule: { on: { weekday: d + 1, hour, minute }, allowWhileIdle: true } })),
    })
    return t`هفكرك يوم ${names} حوالي الساعة ${time}.`
  }
  await save(new File([calendar(weekdays, time, Date.now())], 'heelak.ics', { type: 'text/calendar' }))
  return t('نزل ملف المواعيد. افتحه وهيتضاف للتقويم، وهيفكرك قبلها بنص ساعة.')
}
