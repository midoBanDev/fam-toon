import {useEffect, useLayoutEffect, useState} from 'react'
import {Icon} from './tutor/Icons'
import './theme.css'

const storageKey = 'famtoon.theme'
const options = [
  {mode: 'light', label: '라이트', icon: 'sun'},
  {mode: 'dark', label: '다크', icon: 'moon'},
] as const
type Mode = typeof options[number]['mode']
const modeOf = (value?: string | null): Mode => value === 'dark' ? 'dark' : 'light'

export function ThemeSwitch() {
  const [selected, setSelected] = useState(() => modeOf(document.documentElement.dataset.theme))

  useLayoutEffect(() => {
    document.documentElement.dataset.theme = selected
    const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    if (bar) bar.content = selected === 'dark' ? '#172426' : '#f7f4eb'
  }, [selected])

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === storageKey || event.key === null) setSelected(modeOf(event.newValue))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [])

  function choose(mode: Mode) {
    setSelected(mode)
    try {
      localStorage.setItem(storageKey, mode)
    } catch {
      // The current page can still switch when browser storage is blocked.
    }
  }

  return (
    <div className="theme-switch" role="group" aria-label="화면 모드">
      {options.map(({mode, label, icon}) => (
        <button key={mode} type="button" aria-pressed={selected === mode}
          aria-label={label + ' 모드'} title={label + ' 모드'} onClick={() => choose(mode)}>
          <Icon id={icon} size={18}/><span>{label}</span>
        </button>
      ))}
    </div>
  )
}
