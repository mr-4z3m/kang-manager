import EmptyState from "./EmptyState";
import TableSkeleton from "./TableSkeleton";

const EntityTable = ({ columns, data, loading, actions, emptyMessage = "No records found", emptyState }) => {
  if (loading) {
    return <TableSkeleton columns={columns} />;
  }

  if (!data || data.length === 0) {
    if (emptyState) {
      return <EmptyState {...emptyState} />;
    }

    return (
      <div className="w-full bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <div className="text-4xl mb-4">📭</div>
        <h3 className="text-lg font-medium text-gray-900 mb-2">{emptyMessage}</h3>
        <p className="text-gray-500">Create a new record to get started.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full">
        <thead>
          <tr className="border-b border-gray-200">
            {columns.map((col, idx) => (
              <th key={idx} scope="col" className="px-4 py-4 text-left text-sm font-bold text-gray-500">
                {col.label}
              </th>
            ))}
            {actions && (
              <th scope="col" className="relative px-4 py-4">
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="bg-white">
          {data.map((row, rowIdx) => (
            <tr key={row.id || rowIdx} className="hover:bg-gray-50 transition-colors">
              {columns.map((col, colIdx) => (
                <td key={colIdx} className="px-4 py-4 whitespace-nowrap text-sm text-gray-900">
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
              {actions && (
                <td className="px-4 py-4 whitespace-nowrap text-right text-sm font-medium">{actions(row)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default EntityTable;
