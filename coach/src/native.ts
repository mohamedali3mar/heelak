import { t } from './lang'

/** What differs between the page in a browser and the apps for Android and iPhone. The parts of the app are only fetched there. */
export const SITE = 'https://mohamedali3mar.github.io/heelak/'

const shell = () => (window as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } }).Capacitor
export const native = () => Boolean(shell()?.isNativePlatform?.())

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

/** A pattern of milliseconds: on, off, on. Safari cannot vibrate, so the iPhone app asks the system. */
export function buzz(pattern: number | number[]) {
  if (shell()?.getPlatform?.() !== 'ios') return void navigator.vibrate?.(pattern)
  void import('@capacitor/haptics').then(async ({ Haptics, ImpactStyle }) => {
    for (const [i, ms] of [pattern].flat().entries()) {
      if (i % 2 === 0) await (ms < 100 ? Haptics.impact({ style: ms < 30 ? ImpactStyle.Light : ImpactStyle.Medium }) : Haptics.vibrate({ duration: ms }))
      if (Array.isArray(pattern)) await wait(ms)
    }
  }).catch(() => {})
}

const COPY = 'heelak.json'

/** The system may clear what a web view stores when space runs out, so the app also keeps a file of its own. */
export async function readCopy() {
  const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem')
  return Filesystem.readFile({ path: COPY, directory: Directory.Library, encoding: Encoding.UTF8 }).then((f) => String(f.data), () => null)
}

let writing: Promise<unknown> = Promise.resolve()
export function writeCopy(data: string) {
  writing = writing.then(async () => {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem')
    await Filesystem.writeFile({ path: COPY, data, directory: Directory.Library, encoding: Encoding.UTF8 })
  }).catch(() => {})
}

const closed = (e: unknown) => /cancel|abort/i.test(`${(e as Error).name} ${(e as Error).message}`)

const base64 = (file: Blob) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result).split(',')[1])
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(file)
  })

/** Saves a file on the device. An app has no downloads of its own, so the person picks where it goes. */
export async function save(file: File) {
  if (native()) {
    const [{ Filesystem, Directory }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')])
    const { uri } = await Filesystem.writeFile({ path: file.name, data: await base64(file), directory: Directory.Cache })
    return void (await Share.share({ files: [uri] }).catch((e) => { if (!closed(e)) throw e }))
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}

/** Opens the share menu with a picture, or saves it where there is no such menu. */
export async function shareFile(file: File) {
  if (native() || !navigator.canShare?.({ files: [file] })) return save(file)
  // Closing the menu without sharing is not a failure.
  return navigator.share({ files: [file] }).catch((e) => (closed(e) ? undefined : save(file)))
}

/** Returns false where the text could only be copied. */
export async function shareText(text: string, url: string) {
  try {
    if (native()) {
      const { Share } = await import('@capacitor/share')
      await Share.share({ text, url })
      return true
    }
    if (navigator.share) {
      await navigator.share({ text, url })
      return true
    }
  } catch (e) {
    if (closed(e)) return true
  }
  await navigator.clipboard.writeText(`${text}\n${url}`)
  return false
}

const REST = 100
/** Asks once, at the first rest. In a browser there is nothing to ask for. */
export async function askToNotify() {
  if (!native()) return
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  const { display } = await LocalNotifications.checkPermissions()
  if (display.startsWith('prompt')) await LocalNotifications.requestPermissions()
}
/** Calls back when the app goes out of sight and when it returns. The system says so more surely than the page does. */
export function whenAway(tell: (away: boolean) => void) {
  if (!native()) return
  const listeners = import('@capacitor/app').then(({ App }) => Promise.all([App.addListener('pause', () => tell(true)), App.addListener('resume', () => tell(false))]))
  return () => void listeners.then((all) => all.forEach((l) => void l.remove()))
}
/** Android holds notifications back up to a minute until the person allows exact ones. */
export async function restIsLate() {
  if (shell()?.getPlatform?.() !== 'android') return false
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  return (await LocalNotifications.checkExactNotificationSetting()).exact_alarm !== 'granted'
}
/** Opens the page of the phone's settings where exact notifications are allowed. */
export async function allowExact() {
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  return (await LocalNotifications.changeExactNotificationSetting()).exact_alarm !== 'granted'
}
/** Tells when the rest is over, while the app is out of sight. Zero takes it back. */
export async function restNotice(at: number, next: string) {
  if (!native()) return
  const { LocalNotifications } = await import('@capacitor/local-notifications')
  await LocalNotifications.cancel({ notifications: [{ id: REST }] })
  if (at > Date.now() + 1000) await LocalNotifications.schedule({ notifications: [{ id: REST, title: t('الراحة خلصت!'), body: next, isExactNotification: !(await restIsLate()), schedule: { at: new Date(at), allowWhileIdle: true } }] }).catch(() => {})
}

/** The back button of an Android phone: one step back, and out of the app from the first screen. An iPhone has a swipe from the edge instead, which the app sends here. */
export async function backButton(first: () => boolean) {
  addEventListener('swipeback', () => { if (!first()) history.back() })
  const { App } = await import('@capacitor/app')
  await App.addListener('backButton', () => {
    if (first()) void App.minimizeApp()
    else history.back()
  })
}
