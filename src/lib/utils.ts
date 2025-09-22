import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatDate(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleDateString('pt-BR')
}

export function formatTime(time: string): string {
  return time.slice(0, 5) // Remove os segundos se houver
}

export function formatDateTime(date: Date | string): string {
  const d = new Date(date)
  return d.toLocaleString('pt-BR')
}

export function generateQRData(matricula: string, atividadeId: string): string {
  return JSON.stringify({
    matricula,
    atividadeId,
    timestamp: Date.now()
  })
}

export function parseQRData(qrData: string): { matricula: string; atividadeId: string; timestamp: number } | null {
  try {
    return JSON.parse(qrData)
  } catch {
    return null
  }
}

export function getDayLabel(day: number): string {
  return day === 1 ? 'Dia 1 (22/09)' : 'Dia 2 (23/09)'
}

export function getTurnoLabel(turno: 'matutino' | 'noturno'): string {
  return turno === 'matutino' ? 'Matutino' : 'Noturno'
}

export function getStatusColor(status: string): string {
  switch (status) {
    case 'finalizada':
      return 'bg-ti-success'
    case 'ao_vivo':
      return 'bg-ti-warning'
    case 'em_breve':
      return 'bg-ti-gray'
    case 'aprovado':
      return 'bg-ti-success'
    case 'pendente':
      return 'bg-ti-warning'
    case 'rejeitado':
      return 'bg-red-500'
    default:
      return 'bg-ti-gray'
  }
}

export function isActivityLive(atividade: { horario_inicio: string; horario_fim: string }): 'em_breve' | 'ao_vivo' | 'finalizada' {
  const now = new Date()
  const currentTime = now.getHours() * 60 + now.getMinutes()
  
  const [inicioHora, inicioMin] = atividade.horario_inicio.split(':').map(Number)
  const [fimHora, fimMin] = atividade.horario_fim.split(':').map(Number)
  
  const inicioMinutos = inicioHora * 60 + inicioMin
  const fimMinutos = fimHora * 60 + fimMin
  
  if (currentTime < inicioMinutos) {
    return 'em_breve'
  } else if (currentTime >= inicioMinutos && currentTime <= fimMinutos) {
    return 'ao_vivo'
  } else {
    return 'finalizada'
  }
}

export function validateMatricula(matricula: string): boolean {
  // Formato UC seguido de 8 dígitos
  const regex = /^UC\d{8}$/
  return regex.test(matricula)
}

export function validateEmail(email: string): boolean {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return regex.test(email)
}

export function debounce<T extends (...args: any[]) => any>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null
  
  return (...args: Parameters<T>) => {
    if (timeout) {
      clearTimeout(timeout)
    }
    
    timeout = setTimeout(() => {
      func(...args)
    }, wait)
  }
}
