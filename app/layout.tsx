import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'IdeaSparraaja | Sitra',
  description: 'Guided pitch deck sparring tool - refine your ideas slide by slide',
};

const RootLayout = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  return (
    <html lang="fi">
      <body className="antialiased bg-sitra-white text-sitra-black">
        {children}
      </body>
    </html>
  );
};

export default RootLayout;
