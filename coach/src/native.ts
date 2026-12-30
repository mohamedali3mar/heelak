/** What differs between the page in a browser and the Android app. The parts of the app are only fetched there. */
export const SITE = 'https://mohamedali3mar.github.io/heelak/'

export const native = () => Boolean((window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.())

const closed = (e: unknown) => /cancel|abort/i.test(`${(e as Error).name} ${(e as Error).message}`)

const base64 = (file: Blob) =>
  new Promise<string>((done, fail) => {
    const reader = new FileReader()
    reader.onload = () => done(String(reader.result).split(',')[1])
    reader.onerror = () => fail(reader.error)
    reader.readAsDataURL(file)
  })

/** Saves a file on the device. An Android app has no downloads of its own, so the person picks where it goes. */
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

/** The phone's back button: one step back, and out of the app from the first screen. */
export async function backButton(first: () => boolean) {
  const { App } = await import('@capacitor/app')
  await App.addListener('backButton', () => {
    if (first()) void App.minimizeApp()
    else history.back()
  })
}
