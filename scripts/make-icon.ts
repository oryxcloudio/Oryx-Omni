// Copies Oryx Omni's 256x256 icon to resources/icon.png and native/setup/ui/logo.png.
import { copyFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(__dirname, '..')
const src = join(root, 'src', 'renderer', 'src', 'assets', 'logos', 'oryx.png')
for (const dst of [join(root, 'resources', 'icon.png'), join(root, 'native', 'setup', 'ui', 'logo.png')]) {
  copyFileSync(src, dst)
  console.log(`wrote ${dst}`)
}
