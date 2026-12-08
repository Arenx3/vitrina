import { Geist } from 'next/font/google';
import './globals.css';
import { Sidebar } from '@/components/sidebar';

const geist = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });

export const metadata = { title: 'Recurra' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${geist.variable} font-sans`}>
        <div className="flex min-h-screen">
          <Sidebar />
          <main className="flex-1 p-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
