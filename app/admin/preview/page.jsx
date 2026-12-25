import {notFound} from 'next/navigation'
import {previewAvailable} from '../available'
import Preview from './Preview'

export const metadata={title:'관리자 미리보기 | GAMIVERN',robots:{index:false,follow:false}}
export default async function Page(){
  if(!await previewAvailable())notFound()
  return <Preview/>
}
