
import React from 'react';
import type { Page } from '../types';
import { ICONS } from '../constants';


interface SidebarProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  isCollapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
  navItems?: Page[];
}

const NavItem: React.FC<{
  page: Page;
  isCollapsed: boolean;
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  Icon: React.FC<{ className?: string }>;
}> = ({ page, currentPage, setCurrentPage, Icon, isCollapsed }) => {
  const isActive = currentPage === page;
  return (
    <a
      href="#"
      onClick={(e) => {
        e.preventDefault();
        setCurrentPage(page);
      }}
      className={`relative flex items-center px-4 py-3.5 rounded-xl transition-all duration-300 group overflow-hidden ${
        isActive
          ? 'bg-gradient-to-r from-sky-500 via-purple-500 to-pink-500 text-white shadow-lg shadow-sky-500/30'
          : 'text-gray-600 dark:text-gray-300 hover:bg-gradient-to-r hover:from-sky-500/10 hover:to-purple-500/10 hover:text-sky-600 dark:hover:text-sky-400'
      } ${isCollapsed ? 'justify-center' : ''}`}
      title={isCollapsed ? page : ''}
    >
      {isActive && (
        <>
          <div className="absolute inset-0 bg-gradient-to-r from-sky-400 via-purple-500 to-pink-500 opacity-0 group-hover:opacity-100 transition-opacity"></div>
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-white rounded-r-full shadow-lg shadow-white/50"></div>
        </>
      )}
      <Icon className={`h-5 w-5 relative z-10 transition-transform duration-300 ${isActive ? '' : 'group-hover:scale-110'}`} />
      <span className={`mx-4 font-semibold relative z-10 transition-all duration-300 ${isCollapsed ? 'hidden' : 'block'}`}>{page}</span>
      {isActive && !isCollapsed && (
        <div className="absolute right-3 w-2 h-2 bg-white rounded-full animate-pulse shadow-lg shadow-white/50"></div>
      )}
    </a>
  );
};

const defaultNavItems: Page[] = ['Dashboard', 'Patients', 'Doctors', 'Appointments', 'Pharmacy', 'My Location'];

const Sidebar: React.FC<SidebarProps> = ({ currentPage, setCurrentPage, isCollapsed, setCollapsed, navItems = defaultNavItems }) => {

  const CollapseIcon = isCollapsed ? ICONS['ChevronRight'] : ICONS['ChevronLeft'];

  return (
    <aside className={`hidden md:flex flex-col bg-white/80 dark:bg-gray-900/90 backdrop-blur-xl border-r border-gray-200/50 dark:border-gray-700/50 transition-all duration-500 ease-out ${isCollapsed ? 'w-20' : 'w-72'}`}>
      {/* Logo Section */}
      <div className="flex items-center justify-center h-24 border-b border-gray-200/50 dark:border-gray-700/50 flex-shrink-0 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-sky-500/10 via-purple-500/10 to-pink-500/10"></div>
        <div className={`relative transition-all duration-500 ${isCollapsed ? 'scale-75' : 'scale-100'}`}>
          {!isCollapsed ? (
            <div className="flex flex-col items-center">
              <h1 className="font-display text-2xl font-bold bg-gradient-to-r from-sky-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
                RuralCare
              </h1>
              <span className="text-[10px] font-medium text-gray-500 dark:text-gray-400 tracking-widest uppercase mt-1">
                Healthcare System
              </span>
            </div>
          ) : (
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 via-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-sky-500/30">
              <ICONS.Dashboard className="h-5 w-5 text-white" />
            </div>
          )}
        </div>
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto py-6">
        <nav className="px-3 space-y-2">
          {!isCollapsed && (
            <p className="px-4 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-4">
              Main Menu
            </p>
          )}
          {navItems.map((item, index) => (
            <div key={item} className="animate-slide-in" style={{ animationDelay: `${index * 50}ms` }}>
              <NavItem
                page={item}
                currentPage={currentPage}
                setCurrentPage={setCurrentPage}
                Icon={ICONS[item]}
                isCollapsed={isCollapsed}
              />
            </div>
          ))}
        </nav>
      </div>

      {/* Settings & Collapse */}
      <div className="p-3 border-t border-gray-200/50 dark:border-gray-700/50 space-y-2 flex-shrink-0">
        {!isCollapsed && (
          <p className="px-4 text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2">
            System
          </p>
        )}
        <NavItem
          page={'Settings'}
          currentPage={currentPage}
          setCurrentPage={setCurrentPage}
          Icon={ICONS['Settings']}
          isCollapsed={isCollapsed}
        />
      </div>
      
      {/* Collapse Button */}
      <button 
        onClick={() => setCollapsed(!isCollapsed)} 
        className="group relative bg-gradient-to-r from-gray-100 to-gray-50 dark:from-gray-800 dark:to-gray-900 border-t border-gray-200/50 dark:border-gray-700/50 py-4 flex items-center justify-center hover:from-sky-50 hover:to-purple-50 dark:hover:from-gray-700 dark:hover:to-gray-800 transition-all duration-300"
      >
        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-purple-500 flex items-center justify-center shadow-lg group-hover:shadow-sky-500/30 transition-all duration-300 group-hover:scale-110">
          <CollapseIcon className="h-4 w-4 text-white" />
        </div>
      </button>
    </aside>
  );
};

export default Sidebar;