const CSV_DIR_PATH = ['workbench', 'csv'] as const

export function opfsSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.storage?.getDirectory === 'function'
}

async function getCsvDir(create: boolean): Promise<FileSystemDirectoryHandle | null> {
  if (!opfsSupported()) return null
  try {
    let dir = await navigator.storage.getDirectory()
    for (const part of CSV_DIR_PATH) {
      dir = await dir.getDirectoryHandle(part, { create })
    }
    return dir
  } catch {
    return null
  }
}

export async function writeOpfsFile(name: string, data: Blob): Promise<void> {
  const dir = await getCsvDir(true)
  if (!dir) throw new Error("This browser can't store files locally")
  const handle = await dir.getFileHandle(name, { create: true })
  const writable = await handle.createWritable()
  await writable.write(data)
  await writable.close()
}

export async function readOpfsFile(name: string): Promise<File | null> {
  const dir = await getCsvDir(false)
  if (!dir) return null
  try {
    const handle = await dir.getFileHandle(name)
    return await handle.getFile()
  } catch {
    return null
  }
}

export async function deleteOpfsFile(name: string): Promise<void> {
  const dir = await getCsvDir(false)
  if (!dir) return
  try {
    await dir.removeEntry(name)
  } catch {
    // already gone
  }
}
