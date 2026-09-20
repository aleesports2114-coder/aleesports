import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './common/Sidebar';
import Navbar from './common/Navbar';

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const location = useLocation();

  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const toggleMobile = () => setMobileOpen(!mobileOpen);
  const closeMobile = () => setMobileOpen(false);
  const toggleCollapse = () => setIsCollapsed(!isCollapsed);

  return (
    <div className={`app-layout ${isCollapsed ? 'sidebar-collapsed' : ''}`}>
      <Sidebar isOpen={mobileOpen} isCollapsed={isCollapsed} onClose={closeMobile} />
      
      {/* Mobile overlay */}
      <div 
        className={`sidebar-overlay ${mobileOpen ? 'visible' : ''}`}
        onClick={closeMobile}
      ></div>
      
      <Navbar onMobileToggle={toggleMobile} onCollapseToggle={toggleCollapse} isCollapsed={isCollapsed} />
      
      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
