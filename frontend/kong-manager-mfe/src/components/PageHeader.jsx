
const PageHeader = ({ title, description, action }) => {
  return (
    <div className="mb-8">
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-xl font-bold text-kong-text mb-2">{title}</h1>
          {description && (
            <p className="text-gray-600 max-w-3xl">
              {description}
            </p>
          )}
        </div>
        {action && (
          <div>
            {action}
          </div>
        )}
      </div>
    </div>
  );
};

export default PageHeader;
