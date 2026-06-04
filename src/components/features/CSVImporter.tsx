"use client";

import React, { useState, useRef } from "react";
import Papa from "papaparse";

interface CSVImporterProps {
  projectId: string;
  entityName: string;
  fields: Array<{ name: string; label?: string; type: string }>;
  onComplete?: (results: ImportResults) => void;
}

interface ImportResults {
  total: number;
  imported: number;
  failed: number;
  errors: Array<{ row: number; errors: Array<{ field: string; message: string }> }>;
}

export default function CSVImporter({ projectId, entityName, fields, onComplete }: CSVImporterProps) {
  const [step, setStep] = useState<"upload" | "mapping" | "importing" | "results">("upload");
  const [csvData, setCsvData] = useState<string>("");
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [previewRows, setPreviewRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<ImportResults | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      setCsvData(text);

      const parsed = Papa.parse(text, {
        header: true,
        skipEmptyLines: true,
        preview: 5,
      });

      setCsvHeaders(parsed.meta.fields || []);
      setPreviewRows(parsed.data as Record<string, unknown>[]);

      // Auto-map matching columns
      const autoMapping: Record<string, string> = {};
      for (const field of fields) {
        const match = (parsed.meta.fields || []).find(
          (h) => h.toLowerCase() === field.name.toLowerCase() || h.toLowerCase() === (field.label || "").toLowerCase()
        );
        if (match) autoMapping[field.name] = match;
      }
      setMapping(autoMapping);
      setStep("mapping");
    };
    reader.readAsText(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    if (file && file.name.endsWith(".csv")) {
      handleFile(file);
    }
  };

  const startImport = async () => {
    setStep("importing");
    setImporting(true);
    setProgress(10);

    try {
      setProgress(30);

      const res = await fetch(
        `/api/projects/${projectId}/entities/${entityName}/import`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ csv: csvData, mapping }),
        }
      );

      setProgress(80);
      const data = await res.json();

      if (data.success) {
        setResults(data.data);
        onComplete?.(data.data);
      }

      setProgress(100);
      setStep("results");
    } catch (err) {
      console.error("Import error:", err);
    } finally {
      setImporting(false);
    }
  };

  const reset = () => {
    setStep("upload");
    setCsvData("");
    setCsvHeaders([]);
    setPreviewRows([]);
    setMapping({});
    setResults(null);
    setProgress(0);
  };

  return (
    <div className="glass-card rounded-2xl p-6">
      <h3 className="text-lg font-semibold text-white mb-4">
        Import CSV → {entityName}
      </h3>

      {/* Step: Upload */}
      {step === "upload" && (
        <div
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          onClick={() => fileRef.current?.click()}
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/10 
                     p-12 cursor-pointer transition-all hover:border-indigo-500/30 hover:bg-indigo-500/5"
        >
          <svg className="h-12 w-12 text-gray-500 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p className="text-sm text-gray-300 font-medium">Drop CSV file here or click to browse</p>
          <p className="mt-1 text-xs text-gray-500">Supports .csv files</p>
          <input
            ref={fileRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </div>
      )}

      {/* Step: Column Mapping */}
      {step === "mapping" && (
        <div className="space-y-6">
          <div>
            <h4 className="text-sm font-semibold text-gray-300 mb-3">Column Mapping</h4>
            <div className="space-y-2">
              {fields.map((field) => (
                <div key={field.name} className="flex items-center gap-4">
                  <span className="w-32 text-sm text-gray-400 truncate">{field.label || field.name}</span>
                  <svg className="h-4 w-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                  <select
                    value={mapping[field.name] || ""}
                    onChange={(e) => setMapping((prev) => ({ ...prev, [field.name]: e.target.value }))}
                    className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-white 
                               focus:border-indigo-500/50 focus:outline-none"
                  >
                    <option value="">— Skip —</option>
                    {csvHeaders.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          </div>

          {/* Preview */}
          {previewRows.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-gray-300 mb-2">Preview (first {previewRows.length} rows)</h4>
              <div className="overflow-x-auto rounded-xl border border-white/5">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-white/5">
                      {csvHeaders.map((h) => (
                        <th key={h} className="px-3 py-2 text-left text-gray-400">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, i) => (
                      <tr key={i} className="border-b border-white/5">
                        {csvHeaders.map((h) => (
                          <td key={h} className="px-3 py-2 text-gray-300 truncate max-w-[150px]">
                            {String(row[h] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button onClick={reset} className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm text-gray-300">
              Cancel
            </button>
            <button
              onClick={startImport}
              className="rounded-xl bg-gradient-to-r from-indigo-500 to-violet-600 px-5 py-2 text-sm font-semibold text-white shadow-lg"
            >
              Import Data
            </button>
          </div>
        </div>
      )}

      {/* Step: Importing */}
      {step === "importing" && (
        <div className="py-8 text-center">
          <div className="mx-auto h-12 w-12 animate-spin rounded-full border-4 border-indigo-500/20 border-t-indigo-500" />
          <p className="mt-4 text-sm text-gray-300">Importing records...</p>
          <div className="mx-auto mt-4 h-2 max-w-xs overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-600 transition-all duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Step: Results */}
      {step === "results" && results && (
        <div className="space-y-4 animate-fadeIn">
          <div className="grid grid-cols-3 gap-4">
            <div className="rounded-xl bg-white/5 p-4 text-center">
              <p className="text-2xl font-bold text-white">{results.total}</p>
              <p className="text-xs text-gray-400">Total Rows</p>
            </div>
            <div className="rounded-xl bg-emerald-500/10 p-4 text-center">
              <p className="text-2xl font-bold text-emerald-400">{results.imported}</p>
              <p className="text-xs text-gray-400">Imported</p>
            </div>
            <div className="rounded-xl bg-red-500/10 p-4 text-center">
              <p className="text-2xl font-bold text-red-400">{results.failed}</p>
              <p className="text-xs text-gray-400">Failed</p>
            </div>
          </div>

          {results.errors.length > 0 && (
            <div className="max-h-48 overflow-auto rounded-xl border border-red-500/10 bg-red-500/5 p-4">
              <h4 className="text-sm font-semibold text-red-300 mb-2">Errors</h4>
              <ul className="space-y-1 text-xs text-red-400/80">
                {results.errors.map((err, i) => (
                  <li key={i}>Row {err.row}: {err.errors.map((e) => e.message).join(", ")}</li>
                ))}
              </ul>
            </div>
          )}

          <button onClick={reset} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-gray-300 hover:bg-white/10">
            Import Another File
          </button>
        </div>
      )}
    </div>
  );
}
