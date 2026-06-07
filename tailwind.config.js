export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg0:    '#0A0A0A',
        bg1:    '#111111',
        bg2:    '#1A1A1A',
        bg3:    '#222222',
        t1:     '#F2F2F2',
        t2:     '#888888',
        t3:     '#555555',
        accent: '#3B8FF5',
        green:  '#22C98A',
        orange: '#F5923B',
        purple: '#9F7AFF',
        amber:  '#F5C83B',
        danger: '#F5503B',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'SF Pro Display', 'sans-serif'],
      },
      borderRadius: {
        card: '14px',
        md:   '10px',
        sm:   '7px',
      },
    },
  },
  plugins: [],
}
