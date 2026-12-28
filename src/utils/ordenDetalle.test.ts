import { describe, expect, it } from 'vitest'
import { enlaceWhatsApp, nombreAlumno, nombreCurso } from './ordenDetalle'

describe('nombreAlumno', () => {
  it('junta nombres y apellidos, sin espacios sobrantes si falta el materno', () => {
    expect(nombreAlumno({ nombres: 'Ana', apellido_paterno: 'Quispe', apellido_materno: 'Mamani' })).toBe('Ana Quispe Mamani')
    expect(nombreAlumno({ nombres: 'Ana', apellido_paterno: 'Quispe', apellido_materno: null })).toBe('Ana Quispe')
  })
})

describe('nombreCurso', () => {
  const programas = new Map([['p1', 'Inseminación Artificial']])
  const combos = new Map([['c1', 'Combo Agro']])

  it('usa el nombre del programa o del combo al que apunta el concepto', () => {
    expect(nombreCurso({ programa_id: 'p1', combo_id: null, descripcion: 'x' }, programas, combos)).toBe('Inseminación Artificial')
    expect(nombreCurso({ programa_id: null, combo_id: 'c1', descripcion: 'x' }, programas, combos)).toBe('Combo Agro')
  })

  it('sin destino conocido usa la descripción del concepto, y si no hay nada devuelve null', () => {
    expect(nombreCurso({ programa_id: 'p9', combo_id: null, descripcion: 'Matrícula' }, programas, combos)).toBe('Matrícula')
    expect(nombreCurso({ programa_id: null, combo_id: null, descripcion: null }, programas, combos)).toBeNull()
    expect(nombreCurso(undefined, programas, combos)).toBeNull()
  })
})

describe('enlaceWhatsApp', () => {
  it('un celular peruano de 9 dígitos recibe el prefijo 51', () => {
    expect(enlaceWhatsApp('987 654 321')).toBe('https://wa.me/51987654321')
  })

  it('respeta un número que ya trae el código de país', () => {
    expect(enlaceWhatsApp('+51 987654321')).toBe('https://wa.me/51987654321')
  })

  it('sin un número usable no arma enlace', () => {
    expect(enlaceWhatsApp('')).toBeNull()
    expect(enlaceWhatsApp('123')).toBeNull()
  })
})
