
const Checkbox = ({ 
  checked, 
  onChange, 
  label, 
  description,
  name,
  disabled = false,
  className = ''
}) => {
  return (
    <label className={`flex items-start gap-3 cursor-pointer group ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}>
      <div className="relative flex items-center h-5">
        <input
          type="checkbox"
          name={name}
          checked={checked}
          onChange={onChange}
          disabled={disabled}
          className="sr-only" // Hide the default checkbox
        />
        <div 
          className={`w-5 h-5 border rounded transition-all duration-200 flex items-center justify-center
            ${checked 
              ? 'bg-blue-600 border-blue-600 text-white' 
              : 'bg-white border-gray-300 group-hover:border-blue-400'
            }
            ${!disabled && 'group-focus-within:ring-2 group-focus-within:ring-blue-500 group-focus-within:ring-offset-2'}
          `}
        >
          <svg 
            className={`w-3.5 h-3.5 transition-transform duration-200 ${checked ? 'scale-100' : 'scale-0'}`} 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor" 
            strokeWidth={3}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </div>
      </div>
      {(label || description) && (
        <div className="flex flex-col">
          {label && (
            <span className={`text-sm font-medium ${checked ? 'text-gray-900' : 'text-gray-700'}`}>
              {label}
            </span>
          )}
          {description && (
            <span className="text-xs text-gray-500 mt-0.5">
              {description}
            </span>
          )}
        </div>
      )}
    </label>
  );
};

export default Checkbox;
