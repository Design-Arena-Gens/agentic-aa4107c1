import '../styles/globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'AI Sheet Agent',
  description: 'AI agents that write to spreadsheets automatically.'
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="header">
            <h1>AI Sheet Agent</h1>
            <p className="subtitle">Extract structured data and append rows automatically</p>
          </header>
          <main>{children}</main>
          <footer className="footer">? {new Date().getFullYear()} AI Sheet Agent</footer>
        </div>
      </body>
    </html>
  );
}
