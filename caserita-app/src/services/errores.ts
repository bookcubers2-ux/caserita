/** Error uniforme para toda la capa de datos (remota o local). */
export class ErrorApi extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

/** Por qué no se pudo cargar algo: no hay señal, o Caserita contestó mal. A la gente se le dice distinto. */
export type Falla = 'sin-senal' | 'servidor'
export const fallaDe = (e: unknown): Falla => (e instanceof ErrorApi && e.status !== 0 ? 'servidor' : 'sin-senal')
