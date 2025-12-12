import Button from "./Button";

/**
 * Reusable empty state component for consistent styling across all list pages.
 *
 * @param {Object} props
 * @param {React.ReactNode} [props.icon] - Custom icon (optional, has default)
 * @param {string} props.title - Main heading text
 * @param {string} [props.description] - Descriptive text (optional)
 * @param {string} props.actionLabel - Primary button text
 * @param {Function} props.onAction - Primary button click handler
 * @param {string} [props.secondaryActionLabel] - Secondary button text (optional)
 * @param {Function} [props.onSecondaryAction] - Secondary button click handler (optional)
 * @param {React.ReactNode} [props.secondaryActionIcon] - Icon for secondary button (optional)
 */
const EmptyState = ({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  secondaryActionIcon,
}) => {
  return (
    <div className="w-full bg-white rounded-lg shadow-sm border border-gray-200 p-16 text-center flex flex-col items-center justify-center min-h-[400px]">
      <div className="mb-6 p-4 bg-cyan-50 rounded-lg">
        {icon || (
          <svg className="w-8 h-8 text-cyan-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        )}
      </div>
      <h3 className={`text-xl font-bold text-[#000933] ${description ? "mb-3" : "mb-8"}`}>{title}</h3>
      {description && <p className="text-gray-500 max-w-lg mb-8 leading-relaxed">{description}</p>}
      <div className="flex items-center gap-3">
        <Button onClick={onAction}>+ {actionLabel}</Button>
        {onSecondaryAction && secondaryActionLabel && (
          <button
            onClick={onSecondaryAction}
            className="bg-white hover:bg-gray-50 text-blue-600 font-medium py-2 px-6 rounded-lg transition-colors flex items-center gap-2 border border-blue-600"
          >
            {secondaryActionIcon}
            {secondaryActionLabel}
          </button>
        )}
      </div>
    </div>
  );
};

export default EmptyState;
