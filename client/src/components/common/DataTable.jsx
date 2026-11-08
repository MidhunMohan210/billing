export function DataTable({ columns, rows, emptyTitle, emptyDescription }) {
  return (
    <div className="data-table-wrap">
      <div className="data-table-scroll">
        <table className="data-table">
          <thead>
            <tr>{columns.map((column) => <th key={column.key} scope="col">{column.label}</th>)}</tr>
          </thead>
          <tbody>
            {rows.length ? rows.map((row, index) => (
              <tr key={row._id ?? row.id ?? row.code ?? index}>
                {columns.map((column) => <td key={column.key} className={column.emphasis ? "cell-emphasis" : ""}>
                  {column.badge ? <span className={`status-badge ${String(row[column.key]).toLowerCase() === "active" ? "is-active" : "is-inactive"}`}>{row[column.key]}</span> : row[column.key] == null || row[column.key] === "" ? "—" : String(row[column.key])}
                </td>)}
              </tr>
            )) : (
              <tr><td className="empty-cell" colSpan={columns.length}>
                <div className="table-empty-state">
                  <strong>{emptyTitle}</strong>
                  <span>{emptyDescription}</span>
                </div>
              </td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
