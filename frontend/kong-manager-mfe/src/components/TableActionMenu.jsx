import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

const TableActionMenu = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  const toggleMenu = e => {
    e.stopPropagation();
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    const rect = buttonRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const MENU_HEIGHT_ESTIMATE = 260; // Estimate for ~5 items + padding

    // Align right edge of menu with right edge of button
    // Menu width is w-48 (12rem = 192px)
    const leftPos = rect.right - 192;

    if (spaceBelow < MENU_HEIGHT_ESTIMATE) {
      // Position above
      setPosition({
        bottom: `${window.innerHeight - rect.top + 4}px`,
        left: `${leftPos}px`,
        top: "auto",
      });
    } else {
      // Position below
      setPosition({
        top: `${rect.bottom + 4}px`,
        left: `${leftPos}px`,
        bottom: "auto",
      });
    }
    setIsOpen(true);
  };

  useEffect(() => {
    const handleClickOutside = event => {
      if (menuRef.current && !menuRef.current.contains(event.target) && !buttonRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleScroll = () => {
      if (isOpen) setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      window.addEventListener("scroll", handleScroll, true);
      window.addEventListener("resize", handleScroll);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("scroll", handleScroll, true);
      window.removeEventListener("resize", handleScroll);
    };
  }, [isOpen]);

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        onClick={toggleMenu}
        className="text-gray-400 hover:text-gray-600 p-1 rounded-full hover:bg-gray-100 transition-colors"
      >
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
        </svg>
      </button>

      {isOpen &&
        createPortal(
          <div
            ref={menuRef}
            className="fixed bg-white rounded-md shadow-lg z-50 border border-gray-200 py-1 w-48"
            style={position}
            onClick={e => {
              e.stopPropagation();
              setIsOpen(false);
            }}
          >
            {children}
          </div>,
          document.body
        )}
    </div>
  );
};

export default TableActionMenu;
