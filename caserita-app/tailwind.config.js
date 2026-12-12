/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      // Paleta oficial de Caserita (identidad visual, agosto 2026). Los mismos
      // valores que el deck del pitch: la app y la presentación no pueden
      // verse como dos productos distintos.
      colors: {
        brand: '#167A3C', // Verde Casera: marca, botones, precio final
        'brand-dark': '#0E5A2B', // Verde oscuro: hover, sombras, fondos profundos
        'brand-soft': '#E4F3E8', // Verde claro: tarjetas de impacto
        naranja: '#F26522', // Naranja Remate: descuento y cifras clave
        'naranja-soft': '#FFE9DC',
        ink: '#17201A', // Carbón: titulares y texto
        'muted-foreground': '#4A544E', // Gris texto: 7,4 a 1 sobre crema, se lee al sol
        ubicacion: '#1B5FD1', // Azul Carrito: ubicación, íconos de pago
        ambar: '#FFC53D', // Amarillo Aguayo
        'ambar-soft': '#FFF3D6',
        'ambar-ink': '#7A4C14',
        rosa: '#E5397A', // Corazón de favoritos y franja aguayo
        destructive: '#C22D20',
        background: '#FFF7EA', // Crema Marraqueta: nunca blanco puro
        surface: '#F7EEDD', // Crema un punto más profundo, para rellenos suaves
        card: '#FFFFFF',
        'primary-foreground': '#FFF7EA',
        border: '#E8E1D3',
      },
      fontFamily: {
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Un punto más grandes que los de Tailwind: se usa en la calle, con sol y apurado.
        xs: ['0.8125rem', '1.125rem'],
        sm: ['0.9375rem', '1.375rem'],
      },
      boxShadow: {
        // Sombras en carbón (#17201A), no en azul: sobre crema, una sombra fría
        // ensucia el papel. Ninguna se llama como un color (card, ink…): Tailwind
        // la tomaría por el color de la sombra y saldría blanca.
        suave: '0 1px 2px 0 rgb(23 32 26 / 0.06), 0 6px 20px 0 rgb(23 32 26 / 0.06)',
        lift: '0 10px 24px -10px rgb(23 32 26 / 0.35)',
        barra: '0 -1px 0 0 rgb(23 32 26 / 0.06), 0 -8px 24px 0 rgb(23 32 26 / 0.05)',
      },
      keyframes: {
        rise: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'none' },
        },
        pop: {
          '0%': { opacity: '0', transform: 'scale(0.6)' },
          '60%': { transform: 'scale(1.08)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        latido: {
          '0%, 100%': { transform: 'scale(1)' },
          '40%': { transform: 'scale(1.35)' },
        },
        progreso: {
          '0%': { transform: 'scaleX(0)' },
          '60%': { transform: 'scaleX(0.7)' },
          '100%': { transform: 'scaleX(0.92)' },
        },
      },
      animation: {
        rise: 'rise 0.35s ease both',
        pop: 'pop 0.35s ease both',
        latido: 'latido 0.3s ease',
        progreso: 'progreso 4s cubic-bezier(0.1, 0.7, 0.2, 1) both',
      },
    },
  },
  plugins: [],
}
