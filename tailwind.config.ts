import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: ['class'],
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
  	extend: {
  		borderRadius: {
  			sm: 'calc(var(--radius) - 4px)',
  			md: 'calc(var(--radius) - 2px)',
  			lg: 'var(--radius)',
  			xl: '16px'
  		},
  		boxShadow: {
  			sm: '0 6px 16px -12px rgba(0, 0, 0, 0.7)',
  			md: '0 10px 18px -16px rgba(0, 0, 0, 0.6)',
  			lg: '0 14px 28px -24px rgba(0, 0, 0, 0.65)',
  			xl: '0 20px 28px -22px rgba(0, 0, 0, 0.7)',
  			'glow-good': '0 0 12px rgba(16, 185, 129, 0.2)',
  			'glow-warn': '0 0 12px rgba(249, 115, 22, 0.18)',
  			'luxury': '0 4px 20px rgba(0, 0, 0, 0.8), 0 8px 30px rgba(0, 0, 0, 0.6)',
  			'luxury-hover': '0 8px 30px rgba(0, 0, 0, 0.9), 0 12px 40px rgba(0, 0, 0, 0.7)'
  		},
  		transitionDuration: {
  			fast: '150ms',
  			normal: '200ms',
  			slow: '300ms'
  		},
  		fontSize: {
  			xs: [
  				'12px',
  				{
  					lineHeight: '1.5'
  				}
  			],
  			sm: [
  				'13px',
  				{
  					lineHeight: '1.5'
  				}
  			],
  			base: [
  				'14px',
  				{
  					lineHeight: '1.5'
  				}
  			],
  			md: [
  				'15px',
  				{
  					lineHeight: '1.5'
  				}
  			],
  			lg: [
  				'17px',
  				{
  					lineHeight: '1.3'
  				}
  			],
  			xl: [
  				'22px',
  				{
  					lineHeight: '1.3'
  				}
  			],
  			'2xl': [
  				'24px',
  				{
  					lineHeight: '1.3'
  				}
  			],
  			'3xl': [
  				'30px',
  				{
  					lineHeight: '1.2'
  				}
  			]
  		},
  		fontFamily: {
  			sans: [
  				'var(--font-sans)',
  				'Inter',
  				'ui-sans-serif',
  				'system-ui',
  				'sans-serif'
  			],
  			serif: [
  				'var(--font-serif)',
  				'Playfair Display',
  				'ui-serif',
  				'Georgia',
  				'Cambria',
  				'Times New Roman',
  				'Times',
  				'serif'
  			],
  			mono: [
  				'var(--font-mono)',
  				'JetBrains Mono',
  				'ui-monospace',
  				'monospace'
  			]
  		},
  		colors: {
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			metric: {
  				hr: 'hsl(var(--metric-hr))',
  				steps: 'hsl(var(--metric-steps))',
  				sleep: 'hsl(var(--metric-sleep))',
  				hrv: 'hsl(var(--metric-hrv))',
  				spo2: 'hsl(var(--metric-spo2))',
  				temp: 'hsl(var(--metric-temp))',
  				pain: 'hsl(var(--metric-pain))'
  			},
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sleep: {
  				deep: 'hsl(var(--sleep-deep))',
  				rem: 'hsl(var(--sleep-rem))',
  				light: 'hsl(var(--sleep-light))',
  				wake: 'hsl(var(--sleep-wake))'
  			},
  			luxury: {
  				gold: 'hsl(var(--luxury-gold))',
  				silver: 'hsl(var(--luxury-silver))',
  				platinum: 'hsl(var(--luxury-platinum))',
  				emerald: 'hsl(var(--luxury-emerald))'
  			}
  		},
  		keyframes: {
  			fadeSlideIn: {
  				'0%': {
  					opacity: '0',
  					transform: 'translateY(6px)'
  				},
  				'100%': {
  					opacity: '1',
  					transform: 'translateY(0)'
  				}
  			},
  			gradientShift: {
  				'0%': { backgroundPosition: '0% 50%' },
  				'50%': { backgroundPosition: '100% 50%' },
  				'100%': { backgroundPosition: '0% 50%' }
  			}
  		},
  		animation: {
  			'fade-slide-in': 'fadeSlideIn 0.35s ease-out both',
  			'gradient-shift': 'gradientShift 4s ease infinite'
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
