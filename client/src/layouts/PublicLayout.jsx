import { Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/Navbar.jsx';
import { Footer } from '../components/Footer.jsx';
import { ColdStartBanner } from '../components/ColdStartBanner.jsx';

export function PublicLayout() {
  const { pathname } = useLocation();
  const isHome = pathname === '/';

  return (
    <div className="flex min-h-screen flex-col bg-[#080808] text-[#F5F5EB]">
      <ColdStartBanner />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      {isHome && <Footer />}
    </div>
  );
}
