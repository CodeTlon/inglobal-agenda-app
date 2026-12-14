// Mismo formato que valida el backend (telefonoOpcional en
// inglobal-site/lib/validations/agenda.ts). Vacío es válido: el teléfono es opcional.
export function errorTelefono(tel: string): string | null {
  if (!tel.trim()) return null
  if (!/^[\d\s()+-]+$/.test(tel)) return 'El teléfono tiene caracteres inválidos.'
  // El regex de arriba solo filtra caracteres: "1" o "-" solos lo pasaban.
  if (tel.replace(/\D/g, '').length < 6) return 'El teléfono parece incompleto.'
  return null
}
