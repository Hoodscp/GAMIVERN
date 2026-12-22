import '@fontsource/manrope/800.css'
import '@fontsource/dm-sans/400.css'
import '@fontsource/dm-sans/600.css'
import '@fontsource/dm-sans/700.css'
import '@fontsource/ibm-plex-sans-kr/400.css'
import '@fontsource/ibm-plex-sans-kr/700.css'
import './style.css'

export const metadata = {
  title: 'GAMIVERN — Product Research Studio',
  description: 'Product testing, localization and market research in Korea for independent teams.',
  icons: { icon: '/img/logo.png' }
}

export default function Layout({ children }) {
  return <html lang="en"><body>{children}</body></html>
}
