import {createRoot} from 'react-dom/client'
import {Home} from '../domains/studio/ui/tutor/Home'

const root=createRoot(document.getElementById('root')!)
if (new URLSearchParams(location.search).has('studio')) {
  import('../domains/studio/ui/App').then(({App})=>root.render(<App/>))
} else {
  document.title='FamToon · 영어 수업'
  root.render(<Home/>)
}
