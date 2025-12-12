import { useEffect, useRef, useState } from "react";

const MultiSelect = ({ value = [], onChange, options = [], placeholder = "Select...", className = "" }) => {
  const [inputValue, setInputValue] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = event => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = e => {
    setInputValue(e.target.value);
    setIsOpen(true);
  };

  const handleKeyDown = e => {
    if (e.key === "Enter" && inputValue.trim()) {
      e.preventDefault();
      const newValue = inputValue.trim().toUpperCase();
      if (!value.includes(newValue)) {
        onChange([...value, newValue]);
      }
      setInputValue("");
    } else if (e.key === "Backspace" && !inputValue && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  };

  const toggleOption = option => {
    if (value.includes(option)) {
      onChange(value.filter(v => v !== option));
    } else {
      onChange([...value, option]);
    }
    setInputValue("");
    inputRef.current?.focus();
  };

  const removeValue = valToRemove => {
    onChange(value.filter(v => v !== valToRemove));
  };

  const filteredOptions = options.filter(option => option.toLowerCase().includes(inputValue.toLowerCase()));

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <div
        className="min-h-[42px] border border-gray-300 rounded-md p-1 flex flex-wrap gap-2 bg-white focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500 cursor-text"
        onClick={() => {
          inputRef.current?.focus();
          setIsOpen(true);
        }}
      >
        {value.map(val => (
          <span
            key={val}
            className="bg-blue-50 text-blue-700 px-2 py-1 rounded flex items-center gap-1 text-sm font-medium"
          >
            {val}
            <button
              type="button"
              onClick={e => {
                e.stopPropagation();
                removeValue(val);
              }}
              className="text-blue-400 hover:text-blue-600 focus:outline-none"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" viewBox="0 0 20 20" fill="currentColor">
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </span>
        ))}
        <input
          ref={inputRef}
          type="text"
          className="flex-grow min-w-[120px] outline-none border-none p-1 text-sm text-gray-700 placeholder-gray-400 focus:ring-0"
          placeholder={value.length === 0 ? placeholder : ""}
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
        />
      </div>

      {isOpen && (
        <div className="absolute left-0 mt-1 w-full bg-white border border-blue-100 rounded-md shadow-lg z-20 max-h-60 overflow-y-auto">
          {filteredOptions.length > 0 ? (
            <div className="py-1">
              {filteredOptions.map(option => (
                <div
                  key={option}
                  onClick={() => toggleOption(option)}
                  className={`px-4 py-2 text-sm cursor-pointer hover:bg-blue-50 ${
                    value.includes(option) ? "bg-blue-50 text-blue-700 font-medium" : "text-gray-700"
                  }`}
                >
                  {option}
                </div>
              ))}
            </div>
          ) : (
            <div className="px-4 py-2 text-sm text-gray-500">Press Enter to add "{inputValue}"</div>
          )}
        </div>
      )}
    </div>
  );
};

export default MultiSelect;
