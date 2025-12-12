import { useEffect, useMemo, useRef, useState } from "react";
import EmptyState from "./EmptyState";
import TableSkeleton from "./TableSkeleton";

const AdvancedTable = ({
  columns,
  data,
  loading,
  actions,
  emptyMessage = "No records found",
  emptyState,
  layoutMode = "table", // 'table' | 'flex'
}) => {
  // Initialize column widths if provided, otherwise auto
  const [columnWidths, setColumnWidths] = useState({});
  const tableRef = useRef(null);
  const resizingRef = useRef(null);

  useEffect(() => {
    // Initialize widths from props if available
    const initialWidths = {};
    columns.forEach(col => {
      if (col.width) {
        initialWidths[col.key] = col.width;
      }
    });
    setColumnWidths(prev => ({ ...initialWidths, ...prev }));
  }, [columns]);

  // Calculate dynamic column styles for flex mode
  const flexColumnStyles = useMemo(() => {
    if (layoutMode !== "flex") return {};

    const styles = {};
    const CHAR_WIDTH = 9;
    const PADDING = 48; // px-6 * 2

    columns.forEach(col => {
      // Check for manual width first
      if (columnWidths[col.key]) {
        styles[col.key] = {
          flexBasis: `${columnWidths[col.key]}px`,
          minWidth: `${columnWidths[col.key]}px`,
          maxWidth: `${columnWidths[col.key]}px`,
          flexGrow: 0,
          flexShrink: 0,
        };
        return;
      }

      // Calculate Header Width
      const headerWidth = col.label.length * 10 + PADDING; // Slightly wider char for bold header

      // Calculate Max Content Width
      let maxContentLen = 0;
      data.forEach(row => {
        let val = row[col.key];
        // Use format function if available for accurate measurement (e.g. dates)
        if (col.format) {
          val = col.format(row);
        } else if (Array.isArray(val)) {
          val = val.join(", ");
        }

        if (val) {
          maxContentLen = Math.max(maxContentLen, String(val).length);
        }
      });

      const contentWidth = maxContentLen * CHAR_WIDTH + PADDING;
      const targetWidth = Math.max(headerWidth, contentWidth);

      styles[col.key] = {
        flexBasis: `${targetWidth}px`,
        minWidth: `${headerWidth}px`, // Protect header from truncation
        flexGrow: col.flexGrow ?? 1,
        flexShrink: col.flexShrink ?? 1,
      };
    });

    return styles;
  }, [columns, data, layoutMode, columnWidths]);

  const handleMouseDown = (e, key) => {
    e.preventDefault();
    const startX = e.pageX;
    const startWidth = columnWidths[key] || e.target.parentElement.offsetWidth;

    resizingRef.current = { key, startX, startWidth };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
    document.body.style.cursor = "col-resize";
  };

  const handleMouseMove = e => {
    if (!resizingRef.current) return;

    const { key, startX, startWidth } = resizingRef.current;
    const diff = e.pageX - startX;
    const newWidth = Math.max(50, startWidth + diff); // Minimum width 50px

    setColumnWidths(prev => ({
      ...prev,
      [key]: newWidth,
    }));
  };

  const handleMouseUp = () => {
    resizingRef.current = null;
    document.removeEventListener("mousemove", handleMouseMove);
    document.removeEventListener("mouseup", handleMouseUp);
    document.body.style.cursor = "";
  };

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

  if (layoutMode === "flex") {
    return (
      <div className="w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex border-b border-gray-200">
          {columns.map(col => (
            <div
              key={col.key}
              className="px-4 py-4 text-left text-sm font-bold text-gray-500 select-none flex items-center relative group"
              style={{
                ...flexColumnStyles[col.key],
                overflow: "hidden",
              }}
            >
              <span className="whitespace-nowrap">{col.label}</span>
              {/* Resizer handle */}
              <div
                className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 group-hover:bg-gray-300 transition-colors z-10"
                onMouseDown={e => handleMouseDown(e, col.key)}
              />
            </div>
          ))}
          {actions && (
            <div className="px-4 py-4 w-16 flex-none">
              <span className="sr-only">Actions</span>
            </div>
          )}
        </div>

        {/* Body */}
        <div className="flex flex-col bg-white">
          {data.map((row, rowIdx) => (
            <div
              key={row.id || rowIdx}
              className="flex border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors items-center"
            >
              {columns.map(col => (
                <div
                  key={col.key}
                  className="px-4 py-4 text-sm text-gray-900"
                  style={{
                    ...flexColumnStyles[col.key],
                    overflow: "hidden",
                  }}
                  title={!col.render && ["string", "number"].includes(typeof row[col.key]) ? row[col.key] : undefined}
                >
                  {col.render ? col.render(row) : <div className="truncate">{row[col.key]}</div>}
                </div>
              ))}
              {actions && <div className="px-4 py-4 w-16 flex-none text-right text-sm">{actions(row)}</div>}
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-full" ref={tableRef}>
        <thead>
          <tr className="border-b border-gray-200">
            {columns.map(col => (
              <th
                key={col.key}
                scope="col"
                className="relative px-4 py-4 text-left text-sm font-bold text-gray-500 select-none group"
                style={{ width: columnWidths[col.key] }}
              >
                <div className="flex items-center justify-between">
                  <span>{col.label}</span>
                </div>
                {/* Resizer handle */}
                <div
                  className="absolute right-0 top-0 bottom-0 w-1 cursor-col-resize hover:bg-blue-400 group-hover:bg-gray-300 transition-colors z-10"
                  onMouseDown={e => handleMouseDown(e, col.key)}
                />
              </th>
            ))}
            {actions && (
              <th scope="col" className="relative px-4 py-4 w-16">
                <span className="sr-only">Actions</span>
              </th>
            )}
          </tr>
        </thead>
        <tbody className="bg-white">
          {data.map((row, rowIdx) => (
            <tr
              key={row.id || rowIdx}
              className="border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors"
            >
              {columns.map(col => (
                <td
                  key={col.key}
                  className="px-4 py-4 whitespace-nowrap text-sm text-gray-900 truncate"
                  style={{ maxWidth: columnWidths[col.key] }}
                  title={!col.render && ["string", "number"].includes(typeof row[col.key]) ? row[col.key] : undefined}
                >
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

export default AdvancedTable;
