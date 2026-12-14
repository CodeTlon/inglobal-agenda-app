import { useState } from 'react'
import { Modal, View, Pressable, ActivityIndicator, KeyboardAvoidingView, ScrollView } from 'react-native'
import Ionicons from '@expo/vector-icons/Ionicons'
import { Text } from '@/components/Text'
import { TextInput } from '@/components/TextInput'
import { normalizar } from '@/components/SearchInput'
import { ErrorBanner } from '@/components/ErrorBanner'
import { createEmpresaAgenda } from '@/lib/agenda-api'
import { ApiError } from '@/lib/api'
import { errorTelefono } from '@/lib/telefono'
import { colors } from '@/lib/colors'
import type { EmpresaAgenda } from '@/lib/types'

type Tipo = 'frecuente' | 'particular'
const TIPOS: { key: Tipo; label: string }[] = [
  { key: 'frecuente', label: 'Cliente frecuente' },
  { key: 'particular', label: 'Particular' },
]

// Alta rápida de una empresa sin salir del formulario de evento. Solo los datos
// mínimos (nombre, tipo, contacto, teléfono); el logo y las notas se cargan
// después desde Catálogos. El alta completa sigue en EmpresasScreen.
export function EmpresaRapidaModal({
  visible,
  nombreInicial,
  empresas,
  onClose,
  onCreada,
  onElegirExistente,
}: {
  visible: boolean
  nombreInicial: string
  // Las ya cargadas, para no duplicar una empresa por mayúsculas/acentos.
  empresas: EmpresaAgenda[]
  onClose: () => void
  onCreada: (id: string) => void
  onElegirExistente: (id: string) => void
}) {
  const [nombre, setNombre] = useState(nombreInicial)
  const [tipo, setTipo] = useState<Tipo>('particular')
  const [contacto, setContacto] = useState('')
  const [telefono, setTelefono] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Comparación sin mayúsculas ni acentos: "Fadea" y "FADEA" son la misma empresa.
  const existente = nombre.trim() ? empresas.find((e) => normalizar(e.nombre) === normalizar(nombre)) : undefined

  async function handleGuardar() {
    if (existente) return
    // Mismo mínimo que empresaAgendaSchema del backend.
    if (nombre.trim().length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.')
      return
    }
    const errTel = errorTelefono(telefono)
    if (errTel) {
      setError(errTel)
      return
    }
    setSaving(true)
    setError(null)
    try {
      const { id } = await createEmpresaAgenda({
        nombre: nombre.trim(),
        tipo,
        contacto: contacto.trim() || null,
        telefono: telefono.trim() || null,
      })
      onCreada(id)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'No se pudo crear la empresa. Revisá tu conexión.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" className="flex-1">
        <View className="flex-1 bg-black/50 justify-center px-5">
          <View className="bg-white rounded-lg" style={{ maxHeight: '90%' }}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20 }}>
              <View className="flex-row items-center justify-between mb-4">
                <Text className="font-headline text-lg text-igb-on-surface">Nueva empresa</Text>
                <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel="Cerrar">
                  <Ionicons name="close" size={22} color={colors.secondary} />
                </Pressable>
              </View>

              <Text className="text-igb-on-surface mb-1 font-medium">Nombre</Text>
              <TextInput
                value={nombre}
                onChangeText={setNombre}
                autoFocus
                accessibilityLabel="Nombre de la empresa"
                className="border border-igb-outline rounded-lg px-4 py-3 mb-4 bg-white text-igb-on-surface"
                placeholder="Ej: Transportes SRL"
              />

              <Text className="text-igb-on-surface mb-1 font-medium">Tipo de cliente</Text>
              <View className="flex-row gap-2 mb-4">
                {TIPOS.map((t) => (
                  <Pressable
                    key={t.key}
                    onPress={() => setTipo(t.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: tipo === t.key }}
                    className={`flex-1 py-2.5 items-center rounded-lg border ${tipo === t.key ? 'bg-igb-navy border-igb-navy' : 'bg-white border-igb-outline'}`}
                  >
                    <Text className={`text-sm font-medium ${tipo === t.key ? 'text-white' : 'text-igb-on-surface'}`}>{t.label}</Text>
                  </Pressable>
                ))}
              </View>

              <Text className="text-igb-on-surface mb-1 font-medium">Contacto (opcional)</Text>
              <TextInput
                value={contacto}
                onChangeText={setContacto}
                accessibilityLabel="Contacto"
                className="border border-igb-outline rounded-lg px-4 py-3 mb-4 bg-white text-igb-on-surface"
                placeholder="Nombre del contacto"
              />

              <Text className="text-igb-on-surface mb-1 font-medium">Teléfono (opcional)</Text>
              <TextInput
                value={telefono}
                onChangeText={setTelefono}
                keyboardType="phone-pad"
                accessibilityLabel="Teléfono"
                className="border border-igb-outline rounded-lg px-4 py-3 mb-4 bg-white text-igb-on-surface"
                placeholder="011 1234-5678"
              />

              {existente && (
                <View className="bg-igb-navy/5 border border-igb-navy/20 rounded-lg p-3 mb-4">
                  <Text className="text-igb-on-surface text-sm">
                    Ya existe la empresa <Text className="font-semibold">{existente.nombre}</Text>
                    {!existente.activo ? ' (inactiva)' : ''}.
                  </Text>
                  <Pressable
                    onPress={() => onElegirExistente(existente.id)}
                    accessibilityRole="button"
                    className="mt-2 self-start border border-igb-navy rounded-lg px-3 py-2 active:opacity-70"
                  >
                    <Text className="text-igb-navy text-sm font-semibold">Elegir la existente</Text>
                  </Pressable>
                </View>
              )}

              {error && <ErrorBanner message={error} />}

              <Pressable
                onPress={handleGuardar}
                disabled={saving || !!existente}
                className={`bg-igb-yellow rounded-lg py-3.5 items-center ${saving || existente ? 'opacity-60' : ''}`}
              >
                {saving ? <ActivityIndicator color={colors.onYellow} /> : <Text className="text-igb-on-yellow font-bold">Crear y elegir</Text>}
              </Pressable>
              <Text className="text-igb-secondary text-xs text-center mt-3">
                El logo y las notas se agregan después desde Catálogos.
              </Text>
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}
