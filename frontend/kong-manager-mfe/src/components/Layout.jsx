import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { menuItems } from '../constants/menuItems';
import Sidebar from './Sidebar';

const Layout = ({ children }) => {
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const userMenuRef = useRef(null);
  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setShowResults(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setShowUserMenu(false);
      }
    };

    const handleKeyDown = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSearch = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    if (query.trim()) {
      const flattenedItems = menuItems.flatMap(item => 
        item.group ? item.items : item
      );
      const results = flattenedItems.filter(item => 
        item.name.toLowerCase().includes(query.toLowerCase())
      );
      setSearchResults(results);
      setShowResults(true);
    } else {
      setSearchResults([]);
      setShowResults(false);
    }
  };

  const handleResultClick = (path) => {
    navigate(path);
    setSearchQuery('');
    setShowResults(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  const handleCopyUsername = () => {
    navigator.clipboard.writeText('Zaidan');
    // Optional: Add toast notification here
  };

  return (
    <div className="flex h-screen bg-[#000933]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-16 bg-[#000933] flex justify-between items-center px-8 shadow-md z-10 relative">
          {/* Centered Search Bar */}
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl" ref={searchRef}>
            <div className="relative">
              <input
                ref={inputRef}
                type="text"
                placeholder="Quick search..."
                value={searchQuery}
                onChange={handleSearch}
                onFocus={() => searchQuery && setShowResults(true)}
                className="w-full bg-[#1C2041] text-white placeholder-gray-400 rounded-lg py-2 pl-10 pr-16 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                <span className="text-gray-400 text-xs bg-[#2C3051] px-2 py-1 rounded">Ctrl K</span>
              </div>
            </div>

            {/* Search Results Dropdown */}
            {showResults && searchResults.length > 0 && (
              <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-20">
                <ul className="py-2">
                  {searchResults.map((result) => (
                    <li key={result.path}>
                      <button
                        onClick={() => handleResultClick(result.path)}
                        className="w-full text-left px-4 py-3 hover:bg-gray-50 flex items-center gap-3 transition-colors"
                      >
                        <span className="text-gray-500">{result.icon}</span>
                        <span className="font-medium text-gray-800">{result.name}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            
            {showResults && searchQuery && searchResults.length === 0 && (
               <div className="absolute top-full left-0 w-full mt-2 bg-white rounded-lg shadow-xl border border-gray-200 p-4 text-center text-gray-500 z-20">
                 No results found for "{searchQuery}"
               </div>
            )}
          </div>

          {/* Spacer for Flex Layout (to keep right icons pushed to right) */}
          <div className="w-20"></div> {/* Placeholder to balance if needed, or just rely on absolute positioning of search */}

          {/* Right Side Icons */}
          <div className="flex items-center gap-4 ml-auto"> {/* Added ml-auto to ensure it stays right */}
            <button className="text-gray-400 hover:text-white transition-colors">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
              </svg>
            </button>
            <div className="relative" ref={userMenuRef}>
              <div 
                className="h-8 w-8 rounded-full bg-[#8B8DFF] flex items-center justify-center text-[#000933] font-bold cursor-pointer hover:opacity-90 transition-opacity"
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                Z
              </div>

              {/* User Dropdown */}
              {showUserMenu && (
                <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-20">
                  <div className="p-4 border-b border-gray-100">
                    <div className="font-bold text-gray-900 truncate">zaidanmuhammad169@...</div>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-sm text-gray-500">Zaidan</span>
                      <button 
                        className="text-gray-400 hover:text-gray-600"
                        onClick={handleCopyUsername}
                        title="Copy Username"
                      >
                        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <ul className="py-1">
                    <li>
                      <button className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-blue-600">
                        My Account
                      </button>
                    </li>
                    <li>
                      <button 
                        className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-blue-600"
                        onClick={handleLogout}
                      >
                        Log Out
                      </button>
                    </li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto text-sm bg-gray-50">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
