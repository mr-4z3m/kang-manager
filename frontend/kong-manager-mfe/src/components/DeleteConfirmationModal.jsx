import { useEffect, useState } from 'react';
import Button from './Button';

const DeleteConfirmationModal = ({ 
  isOpen, 
  onClose, 
  onConfirm, 
  entityName, 
  entityType = 'Gateway Service', 
  isLoading = false,
  requireTyping = true,
  description,
  warning,
  title
}) => {
  const [confirmationText, setConfirmationText] = useState('');
  const [isValid, setIsValid] = useState(!requireTyping);

  useEffect(() => {
    if (isOpen) {
      setConfirmationText('');
      setIsValid(!requireTyping);
    }
  }, [isOpen, requireTyping]);

  const handleInputChange = (e) => {
    const value = e.target.value;
    setConfirmationText(value);
    setIsValid(value === entityName);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto" aria-labelledby="modal-title" role="dialog" aria-modal="true">
      <div className="flex items-end justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        {/* Background overlay */}
        <div className="fixed inset-0 bg-gray-500 bg-opacity-75 transition-opacity" aria-hidden="true" onClick={!isLoading ? onClose : undefined}></div>

        {/* Modal panel */}
        <span className="hidden sm:inline-block sm:align-middle sm:h-screen" aria-hidden="true">&#8203;</span>
        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          
          {/* Header */}
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4 border-b border-gray-200">
            <div className="flex justify-between items-center">
              <h3 className="text-lg leading-6 font-bold text-gray-900" id="modal-title">
                {title || `Delete ${entityType.startsWith('a ') || entityType.startsWith('an ') ? entityType : `a ${entityType}`}`}
              </h3>
              <button
                type="button"
                className="bg-white rounded-md text-gray-400 hover:text-gray-500 focus:outline-none"
                onClick={onClose}
                disabled={isLoading}
              >
                <span className="sr-only">Close</span>
                <svg className="h-6 w-6" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="bg-white px-4 pt-5 pb-4 sm:p-6">
            <div className="mt-2">
              <p className="text-sm text-gray-500 mb-4">
                {description || (
                  <>Are you sure you want to delete this {entityType.toLowerCase()} <span className="font-bold text-gray-900">{entityName}</span>?</>
                )}
              </p>
              <p className="text-sm text-gray-500 mb-6">
                {warning || `Deleting this ${entityType} will also remove any associated routes and plugins. This action cannot be reversed.`}
              </p>
              
              {requireTyping && (
                <>
                  <label htmlFor="confirmation-input" className="block text-sm text-gray-700 mb-2">
                    Type "<span className="font-bold text-gray-900">{entityName}</span>" to confirm your action.
                  </label>
                  <input
                    type="text"
                    id="confirmation-input"
                    className="shadow-sm focus:ring-blue-500 focus:border-blue-500 block w-full sm:text-sm border-gray-300 rounded-md p-2 border"
                    value={confirmationText}
                    onChange={handleInputChange}
                    autoComplete="off"
                    disabled={isLoading}
                  />
                </>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="bg-white px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse border-t border-gray-200 gap-3">
            <Button
              variant={isValid ? 'danger' : 'secondary'}
              onClick={onConfirm}
              disabled={!isValid || isLoading}
              className={`w-full sm:w-auto sm:ml-3 ${!isValid || isLoading ? 'bg-gray-200 text-gray-400 border-gray-200 cursor-not-allowed hover:bg-gray-200' : ''}`}
            >
              {isLoading ? 'Deleting...' : 'Yes, delete'}
            </Button>
            <Button
              variant="secondary"
              onClick={onClose}
              disabled={isLoading}
              className="mt-3 w-full sm:mt-0 sm:w-auto border-blue-600 text-blue-600 font-bold hover:bg-blue-50"
            >
              Cancel
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DeleteConfirmationModal;
