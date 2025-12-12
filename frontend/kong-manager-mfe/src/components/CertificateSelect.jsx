import { useEffect, useRef, useState } from "react";

const CertificateSelect = ({
  value,
  onChange,
  options = [],
  disabled = false,
  placeholder = "Select a certificate",
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = event => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  const safeOptions = Array.isArray(options) ? options : [];
  const selectedOption = safeOptions.find(opt => opt.id === value);

  const filteredOptions = safeOptions.filter(option => {
    if (!searchTerm) return true;
    const lowerSearch = searchTerm.toLowerCase();
    const id = (option.id || "").toLowerCase();
    // Assuming certificates might have tags or SNIs to search by
    const snis = (option.snis || []).join(" ").toLowerCase();
    return id.includes(lowerSearch) || snis.includes(lowerSearch);
  });

  return (
    <div className="relative" ref={containerRef}>
      <div
        className={`w-full border rounded-md px-3 py-2 bg-white flex justify-between items-center cursor-pointer ${
          isOpen ? "border-blue-500 ring-1 ring-blue-500" : "border-gray-300"
        } ${disabled ? "bg-gray-100 cursor-not-allowed" : "hover:border-gray-400"}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <span className={`block truncate ${selectedOption ? "text-gray-900" : "text-gray-500"}`}>
          {selectedOption ? selectedOption.id : placeholder}
        </span>
        <svg
          className={`h-4 w-4 text-gray-500 transition-transform duration-200 flex-shrink-0 ml-2 ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </div>

      {isOpen && !disabled && (
        <div className="absolute left-0 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg z-20">
          {/* Search Input */}
          <div className="p-2 border-b border-gray-100">
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
              </div>
              <input
                ref={searchInputRef}
                type="text"
                className="block w-full pl-9 pr-3 py-2 border border-gray-200 rounded-md text-sm placeholder-gray-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                placeholder="Filter by ID or SNI"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                onClick={e => e.stopPropagation()}
              />
            </div>
          </div>

          {/* Options List */}
          <div className="max-h-60 overflow-y-auto">
            {filteredOptions.length > 0 ? (
              <div className="py-1">
                {filteredOptions.map(option => (
                  <div
                    key={option.id}
                    onClick={() => {
                      onChange(option.id);
                      setIsOpen(false);
                      setSearchTerm("");
                    }}
                    className={`px-4 py-3 cursor-pointer hover:bg-gray-50 border-b border-gray-50 last:border-0 ${
                      value === option.id ? "bg-blue-50" : ""
                    }`}
                  >
                    <div className="text-sm mb-1">
                      <span className="font-bold text-gray-900 block truncate" title={option.id}>
                        {option.id}
                      </span>
                      {option.snis && option.snis.length > 0 && (
                        <span
                          className="text-gray-500 font-normal text-xs block truncate"
                          title={option.snis.join(", ")}
                        >
                          SNIs: {option.snis.join(", ")}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="px-4 py-3 text-sm text-gray-500 text-center">
                {searchTerm ? "No certificates match your search" : "No certificates found"}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CertificateSelect;
