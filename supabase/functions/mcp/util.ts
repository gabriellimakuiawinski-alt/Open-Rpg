// Ajudantes comuns das ferramentas do conector (leitura e escrita).
import { z } from 'npm:zod@^4.1.13'

const MAX_TEXTO = 60000

export function limitar(texto: string): string {
  if (texto.length <= MAX_TEXTO) return texto
  return texto.slice(0, MAX_TEXTO) + `\n…cortado (${texto.length} letras no total). Peça menos dados.`
}

export const ok = (valor: unknown) => ({ content: [{ type: 'text' as const, text: limitar(JSON.stringify(valor)) }] })
export const falha = (mensagem: string) => ({ isError: true, content: [{ type: 'text' as const, text: mensagem }] })

// deno-lint-ignore no-explicit-any
export async function ler<T = any>(consulta: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await consulta
  if (error) throw new Error(error.message)
  return (data ?? []) as T
}

export const uuid = z.string().uuid()

// Envolve a ferramenta: erro do banco vira resposta de erro legível, sem derrubar a conexão.
// deno-lint-ignore no-explicit-any
export function seguro(fn: (args: any) => Promise<unknown>) {
  // deno-lint-ignore no-explicit-any
  return async (args: any) => {
    try {
      return ok(await fn(args))
    } catch (e) {
      return falha('Não consegui: ' + (e instanceof Error ? e.message : String(e)))
    }
  }
}

