import { useLocalSearchParams, useRouter } from 'expo-router'
import { EventoForm } from '@/components/EventoForm'

// `fecha` y `hora` llegan al tocar un día o una franja horaria del calendario.
export default function NuevoEventoScreen() {
  const router = useRouter()
  const { fecha, hora } = useLocalSearchParams<{ fecha?: string; hora?: string }>()
  const fechaValida = fecha && /^\d{4}-\d{2}-\d{2}$/.test(fecha) ? fecha : undefined
  const horaValida = hora && /^\d{2}:\d{2}$/.test(hora) ? hora : undefined
  return <EventoForm fechaInicial={fechaValida} horaInicial={horaValida} onDone={() => router.back()} />
}
