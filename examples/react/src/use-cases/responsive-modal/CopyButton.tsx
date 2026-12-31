import { useEffect, useRef, useState } from 'react'
import { copyText } from './copy'

interface CopyButtonProps {
  text: string
  label: string
  primary?: boolean
}

export function CopyButton({ text, label, primary }: CopyButtonProps) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    setCopied(await copyText(text))
    clearTimeout(timer.current)
    timer.current = setTimeout(setCopied, 2000, false)
  }

  return (
    <>
      <button type="button" className={primary ? 'button button--primary copy' : 'button copy'} data-copied={copied || undefined} onClick={copy}>
        <span>
          <i className="icon icon--copy" />
          {label}
        </span>
        <span>
          <i className="icon icon--check" />
          Copied
        </span>
      </button>
      <span className="visually-hidden" role="status">{copied && 'Copied'}</span>
    </>
  )
}
