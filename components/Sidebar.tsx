
import React from 'react';
import type { Page } from '../types';
import { ICONS } from '../constants';


interface SidebarProps {
  currentPage: Page;
  setCurrentPage: (page: Page) => void;
  isCollapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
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
      className={`relative flex items-center px-4 py-3 text-gray-700 dark:text-gray-200 rounded-lg transition-all duration-300 group ${
        isActive
          ? 'bg-sky-500 text-white dark:bg-sky-600 shadow-lg'
          : 'hover:bg-gray-200 dark:hover:bg-gray-700'
      } ${isCollapsed ? 'justify-center' : ''}`}
      title={isCollapsed ? page : ''}
    >
      {isActive && <div className="absolute left-0 top-2 bottom-2 w-1 bg-white dark:bg-sky-300 rounded-r-full"></div>}
      <Icon className="h-6 w-6" />
      <span className={`mx-4 font-semibold transition-all duration-300 ${isCollapsed ? 'hidden' : 'block'}`}>{page}</span>
    </a>
  );
};

const Sidebar: React.FC<SidebarProps> = ({ currentPage, setCurrentPage, isCollapsed, setCollapsed }) => {
  const navItems: Page[] = ['Dashboard', 'Patients', 'Doctors', 'Appointments', 'Pharmacy', 'My Location'];

  const CollapseIcon = isCollapsed ? ICONS['ChevronRight'] : ICONS['ChevronLeft'];

  return (
    <aside className={`hidden md:flex flex-col bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-all duration-300 ease-in-out ${isCollapsed ? 'w-20' : 'w-64'}`}>
      <div className="flex items-center justify-center h-20 border-b border-gray-200 dark:border-gray-700 flex-shrink-0">
        <h1 className={`font-display text-2xl font-bold text-sky-600 dark:text-sky-400 transition-all duration-300 ${isCollapsed ? 'hidden' : 'block'}`}>RuralCare</h1>
        <ICONS.Dashboard className={`h-8 w-8 text-sky-600 dark:text-sky-400 transition-all duration-300 ${!isCollapsed ? 'hidden' : 'block'}`} />
      </div>
      <div className="flex-1 overflow-y-auto">
        <nav className="p-4 space-y-2">
          {navItems.map((item) => (
            <NavItem
              key={item}
              page={item}
              currentPage={currentPage}
              setCurrentPage={setCurrentPage}
              Icon={ICONS[item]}
              isCollapsed={isCollapsed}
            />
          ))}
        </nav>
      </div>
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 space-y-2 flex-shrink-0">
          <NavItem
                page={'Settings'}
                currentPage={currentPage}
                setCurrentPage={setCurrentPage}
                Icon={ICONS['Settings']}
                isCollapsed={isCollapsed}
          />
      </div>
      <button onClick={() => setCollapsed(!isCollapsed)} className="bg-gray-100 dark:bg-gray-900 border-t border-r border-gray-200 dark:border-gray-700 py-2 flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
        <CollapseIcon className="h-6 w-6 text-gray-600 dark:text-gray-400" />
      </button>
    </aside>
  );
};

export default Sidebar;