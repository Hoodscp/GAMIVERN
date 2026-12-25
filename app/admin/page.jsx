import {previewAvailable} from './available'
import Desk from './Desk'

export const metadata={title:'GAMIVERN | 운영 관리',robots:{index:false,follow:false}}
export default async function Admin(){return <Desk showPreview={await previewAvailable()}/>}
