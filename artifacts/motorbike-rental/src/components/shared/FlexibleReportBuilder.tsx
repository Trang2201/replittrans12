import { useState, useEffect, useCallback } from "react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import { Play, Code2, Plus, X, ArrowUpDown, BarChart2, TrendingUp, PieChart as PieIcon, Download } from "lucide-react";

const BASE = import.meta.env.BASE_URL.replace(/\/$/, "");
const API = `${BASE}/api`;

// ── Types ─────────────────────────────────────────────────────────────────────
type FieldType = "integer" | "numeric" | "text" | "timestamp";
interface FieldDef  { label: string; type: FieldType; }
interface ModuleDef { label: string; table: string; alias: string; fields: Record<string, FieldDef>; }

type Agg = "COUNT" | "SUM" | "AVG";
type ChartType = "bar" | "line" | "pie";
type SortOrder = "asc" | "desc";

// ── Colors ────────────────────────────────────────────────────────────────────
const CHART_COLORS = ["#6366f1","#f59e0b","#10b981","#ef4444","#3b82f6","#8b5cf6","#ec4899","#14b8a6","#f97316","#84cc16"];

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmtValue(v: any, type?: string) {
  if (v == null) return "—";
  const n = Number(v);
  if (!isNaN(n) && type && ["integer","numeric"].includes(type)) {
    return n % 1 === 0 ? n.toLocaleString("vi-VN") : n.toLocaleString("vi-VN", { minimumFractionDigits: 1, maximumFractionDigits: 2 });
  }
  if (typeof v === "string" && v.includes("T") && v.includes(":")) {
    try { return new Date(v).toLocaleDateString("vi-VN"); } catch { return v; }
  }
  return String(v);
}

// ── Selectors ─────────────────────────────────────────────────────────────────
function ModuleFieldSelect({
  label, modules, modVal, fieldVal,
  onMod, onField, disabled = false, className = "",
}: {
  label: string; modules: Record<string, ModuleDef>;
  modVal: string; fieldVal: string;
  onMod: (v: string) => void; onField: (v: string) => void;
  disabled?: boolean; className?: string;
}) {
  const fields = modVal ? modules[modVal]?.fields || {} : {};
  return (
    <div className={`space-y-2 ${className}`}>
      <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{label}</label>
      <div className="flex gap-2">
        <select
          value={modVal}
          onChange={e => { onMod(e.target.value); onField(""); }}
          disabled={disabled}
          className="flex-1 text-sm rounded-lg px-3 py-2 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50"
        >
          <option value="">-- Chọn module --</option>
          {Object.entries(modules).map(([k, m]) => (
            <option key={k} value={k}>{m.label}</option>
          ))}
        </select>
        <select
          value={fieldVal}
          onChange={e => onField(e.target.value)}
          disabled={!modVal || disabled}
          className="flex-1 text-sm rounded-lg px-3 py-2 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/40 disabled:opacity-50"
        >
          <option value="">-- Chọn trường --</option>
          {Object.entries(fields).map(([k, f]) => (
            <option key={k} value={k}>{f.label} ({f.type})</option>
          ))}
        </select>
      </div>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function FlexibleReportBuilder() {
  const [modules, setModules] = useState<Record<string, ModuleDef>>({});

  // Dimension 1
  const [dimMod,   setDimMod]   = useState("");
  const [dimField, setDimField] = useState("");
  // Dimension 2
  const [useDim2,    setUseDim2]    = useState(false);
  const [dim2Mod,    setDim2Mod]    = useState("");
  const [dim2Field,  setDim2Field]  = useState("");
  // Measure
  const [measMod,   setMeasMod]   = useState("");
  const [measField, setMeasField] = useState("");
  const [agg,       setAgg]       = useState<Agg>("COUNT");
  // Options
  const [dateFrom,   setDateFrom]   = useState("");
  const [dateTo,     setDateTo]     = useState("");
  const [sortOrder,  setSortOrder]  = useState<SortOrder>("desc");
  const [chartType,  setChartType]  = useState<ChartType>("bar");
  // Results
  const [result,    setResult]    = useState<any>(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState<string | null>(null);
  const [showSQL,   setShowSQL]   = useState(false);

  // Load schema
  useEffect(() => {
    fetch(`${API}/flexible-report/schema`, { credentials: "include" })
      .then(r => r.json())
      .then(d => setModules(d.modules || {}))
      .catch(() => {});
  }, []);

  // Auto-set aggregation based on field type
  useEffect(() => {
    if (!measMod || !measField) return;
    const ftype = modules[measMod]?.fields[measField]?.type;
    if (!ftype) return;
    if (ftype === "integer" || ftype === "numeric") setAgg("SUM");
    else setAgg("COUNT");
  }, [measMod, measField, modules]);

  const canRun = dimMod && dimField && measMod && measField;

  const runReport = useCallback(async () => {
    if (!canRun) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const params = new URLSearchParams({
      dim_module: dimMod, dim_field: dimField,
      measure_module: measMod, measure_field: measField,
      aggregation: agg,
      sort_order: sortOrder,
    });
    if (useDim2 && dim2Mod && dim2Field) {
      params.set("dim2_module", dim2Mod);
      params.set("dim2_field", dim2Field);
    }
    if (dateFrom) params.set("date_from", dateFrom);
    if (dateTo)   params.set("date_to",   dateTo);

    try {
      const res = await fetch(`${API}/flexible-report?${params}`, { credentials: "include" });
      const data = await res.json();
      if (!res.ok) { setError(data.error || "Lỗi không xác định"); }
      else setResult(data);
    } catch (e: any) {
      setError("Không thể kết nối server");
    } finally {
      setLoading(false);
    }
  }, [canRun, dimMod, dimField, dim2Mod, dim2Field, measMod, measField, agg, sortOrder, useDim2, dateFrom, dateTo]);

  // Derive available aggregations for selected measure field
  const measFieldType = measMod && measField ? modules[measMod]?.fields[measField]?.type : null;
  const availableAggs: Agg[] = ["COUNT", ...( ["integer","numeric"].includes(measFieldType || "") ? (["SUM","AVG"] as Agg[]) : [])];

  // Chart data prep
  const chartData = result?.data || [];
  const dimCol    = result?.meta?.dim_col?.split(".")[1];
  const dim2Col   = result?.meta?.dim2_col?.split(".")[1];
  const dimLabel  = result?.meta?.dim_label || "Dimension";
  const measLabel = result?.meta?.measure_label || "Measure";

  // For pie: group by dim, sum measure_value
  const pieData = chartData.slice(0, 10).map((row: any, i: number) => ({
    name: fmtValue(row[dimCol]),
    value: Number(row.measure_value) || 0,
    fill: CHART_COLORS[i % CHART_COLORS.length],
  }));

  return (
    <div className="space-y-5">
      {/* ── Config Panel ── */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5 space-y-5">
        <h3 className="text-sm font-bold text-gray-700 dark:text-gray-200 flex items-center gap-2">
          <BarChart2 className="w-4 h-4 text-primary" />
          Cấu hình báo cáo
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Dimensions */}
          <div className="space-y-3">
            <ModuleFieldSelect
              label="Chiều (Dimension)"
              modules={modules}
              modVal={dimMod} fieldVal={dimField}
              onMod={setDimMod} onField={setDimField}
            />
            {useDim2 ? (
              <div className="relative">
                <ModuleFieldSelect
                  label="Chiều thứ 2 (tùy chọn)"
                  modules={modules}
                  modVal={dim2Mod} fieldVal={dim2Field}
                  onMod={setDim2Mod} onField={setDim2Field}
                />
                <button onClick={() => { setUseDim2(false); setDim2Mod(""); setDim2Field(""); }}
                  className="absolute top-0 right-0 text-gray-400 hover:text-red-500 transition-colors">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button onClick={() => setUseDim2(true)}
                className="flex items-center gap-1.5 text-xs text-primary hover:underline">
                <Plus className="w-3.5 h-3.5" /> Thêm chiều thứ 2
              </button>
            )}
          </div>

          {/* Measure */}
          <div className="space-y-3">
            <ModuleFieldSelect
              label="Chỉ số (Measure)"
              modules={modules}
              modVal={measMod} fieldVal={measField}
              onMod={setMeasMod} onField={setMeasField}
            />
            <div>
              <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Tổng hợp (Aggregation)</label>
              <div className="flex gap-2">
                {availableAggs.map(a => (
                  <button key={a} onClick={() => setAgg(a)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                      agg === a ? "bg-primary text-white border-primary" : "border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary/60"
                    }`}>
                    {a}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Date filter + options */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-gray-100 dark:border-gray-700">
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Từ ngày</label>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              className="w-full text-sm rounded-lg px-3 py-2 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Đến ngày</label>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              className="w-full text-sm rounded-lg px-3 py-2 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-2 focus:ring-primary/40" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide mb-1.5">Sắp xếp theo chỉ số</label>
            <button onClick={() => setSortOrder(s => s === "asc" ? "desc" : "asc")}
              className="flex items-center gap-2 w-full text-sm rounded-lg px-3 py-2 border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-200 hover:border-primary/60 transition-colors">
              <ArrowUpDown className="w-4 h-4 text-primary" />
              {sortOrder === "desc" ? "Giảm dần (↓)" : "Tăng dần (↑)"}
            </button>
          </div>
        </div>

        {/* Chart type + Run */}
        <div className="flex items-center justify-between pt-3 border-t border-gray-100 dark:border-gray-700">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">Loại biểu đồ</span>
            {([
              { type: "bar",  Icon: BarChart2,  label: "Cột" },
              { type: "line", Icon: TrendingUp,  label: "Đường" },
              { type: "pie",  Icon: PieIcon,     label: "Tròn" },
            ] as const).map(({ type, Icon, label }) => (
              <button key={type} onClick={() => setChartType(type)}
                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  chartType === type ? "bg-primary text-white border-primary" : "border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-primary/60"
                }`}>
                <Icon className="w-3.5 h-3.5" />{label}
              </button>
            ))}
          </div>
          <button
            onClick={runReport}
            disabled={!canRun || loading}
            className="flex items-center gap-2 px-5 py-2 bg-primary text-white rounded-lg text-sm font-semibold shadow-sm hover:bg-primary/90 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Play className="w-4 h-4" />
            {loading ? "Đang chạy..." : "Chạy báo cáo"}
          </button>
        </div>
      </div>

      {/* ── Error ── */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-700 rounded-xl p-4 text-sm text-red-700 dark:text-red-300">
          ⚠️ {error}
        </div>
      )}

      {/* ── Results ── */}
      {result && (
        <div className="space-y-4">
          {/* SQL toggle */}
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500 dark:text-gray-400">
              <strong className="text-gray-700 dark:text-gray-200">{chartData.length}</strong> kết quả
            </p>
            <button onClick={() => setShowSQL(s => !s)}
              className="flex items-center gap-1.5 text-xs text-primary hover:underline">
              <Code2 className="w-3.5 h-3.5" />
              {showSQL ? "Ẩn SQL" : "Xem SQL đã tạo"}
            </button>
          </div>

          {showSQL && (
            <pre className="bg-gray-900 text-green-400 text-xs rounded-xl p-4 overflow-x-auto border border-gray-700 leading-relaxed">
              {result.sql}
            </pre>
          )}

          {/* Chart */}
          {chartData.length > 0 && (
            <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-5">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">
                {measLabel} theo {dimLabel}
              </h4>
              <ResponsiveContainer width="100%" height={320}>
                {chartType === "bar" ? (
                  <BarChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 60 }}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey={dimCol} tick={{ fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: any) => fmtValue(v, "numeric")} />
                    {dim2Col && <Legend />}
                    <Bar dataKey="measure_value" name={measLabel} fill={CHART_COLORS[0]} radius={[4,4,0,0]}>
                      {chartData.map((_: any, i: number) => (
                        <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                ) : chartType === "line" ? (
                  <LineChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 60 }}>
                    <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                    <XAxis dataKey={dimCol} tick={{ fontSize: 11 }} angle={-35} textAnchor="end" interval={0} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(v: any) => fmtValue(v, "numeric")} />
                    <Line type="monotone" dataKey="measure_value" name={measLabel} stroke={CHART_COLORS[0]} strokeWidth={2} dot={{ r: 4 }} />
                  </LineChart>
                ) : (
                  <PieChart>
                    <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={120} label={({ name, percent }) => `${name} ${(percent*100).toFixed(1)}%`}>
                      {pieData.map((entry: any, i: number) => (
                        <Cell key={i} fill={entry.fill} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(v: any) => fmtValue(v, "numeric")} />
                    <Legend />
                  </PieChart>
                )}
              </ResponsiveContainer>
            </div>
          )}

          {/* Table */}
          <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-gray-700">
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-200">Dữ liệu chi tiết</h4>
              <button
                onClick={() => {
                  const headers = [dimLabel, ...(dim2Col ? [result.meta.dim2_label] : []), measLabel];
                  const rows = chartData.map((row: any) => [
                    row[dimCol], ...(dim2Col ? [row[dim2Col]] : []), row.measure_value
                  ]);
                  const csv = [headers, ...rows].map(r => r.join(",")).join("\n");
                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement("a"); a.href = url; a.download = "bao-cao.csv"; a.click();
                  URL.revokeObjectURL(url);
                }}
                className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-primary transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Xuất CSV
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 dark:bg-gray-700/50">
                    <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{dimLabel}</th>
                    {dim2Col && <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{result.meta.dim2_label}</th>}
                    <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{measLabel}</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.map((row: any, i: number) => (
                    <tr key={i} className="border-t border-gray-100 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/30 transition-colors">
                      <td className="px-4 py-2.5 font-medium text-gray-800 dark:text-gray-200">{fmtValue(row[dimCol])}</td>
                      {dim2Col && <td className="px-4 py-2.5 text-gray-600 dark:text-gray-400">{fmtValue(row[dim2Col])}</td>}
                      <td className="px-4 py-2.5 text-right font-semibold text-primary">
                        {fmtValue(row.measure_value, result.meta.measure_type)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {chartData.length === 0 && (
                <div className="text-center py-10 text-sm text-gray-400">Không có dữ liệu</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {!result && !loading && !error && (
        <div className="text-center py-16 text-sm text-gray-400 dark:text-gray-500 bg-white dark:bg-gray-800 rounded-xl border border-dashed border-gray-200 dark:border-gray-700">
          <BarChart2 className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="font-medium mb-1">Chọn Chiều và Chỉ số, rồi bấm Chạy báo cáo</p>
          <p className="text-xs">Hệ thống sẽ tự động xác định bảng gốc và tạo JOIN phù hợp</p>
        </div>
      )}
    </div>
  );
}
