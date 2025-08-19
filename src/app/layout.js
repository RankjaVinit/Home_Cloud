// app/layout.jsx
import './globals.css';

export const metadata = {
  title: 'Home Cloud',
  description: 'Cloud Storage',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}