import { useState } from 'react'
import type { InputHTMLAttributes } from 'react'
import { Eye, EyeOff, LockKeyhole } from 'lucide-react'

/** La contraseña, con un ojito para verla: en el celular es fácil equivocarse con una letra. */
export function CasilleroClave(props: InputHTMLAttributes<HTMLInputElement> & { etiqueta: string }) {
  const { etiqueta, ...rest } = props
  const [ver, setVer] = useState(false)
  return (
    <label className="flex min-h-14 items-center gap-3 rounded-2xl border border-border bg-card pl-4 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/25">
      <LockKeyhole className="size-5 shrink-0 text-brand-dark" aria-hidden />
      <span className="sr-only">{etiqueta}</span>
      <input
        type={ver ? 'text' : 'password'}
        className="min-h-12 w-full min-w-0 bg-transparent text-base font-semibold text-ink placeholder:font-normal placeholder:text-muted-foreground focus:outline-none"
        {...rest}
      />
      <button
        type="button"
        onClick={() => setVer((v) => !v)}
        aria-label={ver ? 'Ocultar la contraseña' : 'Ver la contraseña'}
        className="tap grid size-12 shrink-0 place-items-center rounded-2xl text-muted-foreground hover:text-ink"
      >
        {ver ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
      </button>
    </label>
  )
}
