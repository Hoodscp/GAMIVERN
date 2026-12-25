import {previewAvailable} from '../admin/available'
import Site from '../Site'

export const metadata = { title: 'For Testers | GAMIVERN' }

export default async function Page({searchParams}){
  const preview=(await searchParams).preview==='1' && await previewAvailable()
  return <Site page="testers" preview={preview}/>
}
