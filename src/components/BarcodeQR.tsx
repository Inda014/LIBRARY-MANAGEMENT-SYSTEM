/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { Check, Clipboard, QrCode, Sliders } from "lucide-react";

interface BarcodeProps {
  value: string;
  width?: number;
  height?: number;
}

export function BarcodeGenerator({ value, width = 180, height = 50 }: BarcodeProps) {
  // Generate a mock barcode pattern based on string hashing
  const getPattern = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    const binary = Math.abs(hash).toString(2).padStart(30, "1");
    return binary.split("").map(bit => (bit === "1" ? "w-1" : "w-0.5"));
  };

  const pattern = getPattern(value || "BK-1001");

  return (
    <div className="flex flex-col items-center bg-white p-3 rounded-lg border border-slate-200 shadow-sm inline-block">
      <div className="flex items-end justify-center h-12 space-x-[2px] bg-white">
        {pattern.map((barClass, i) => (
          <div
            key={i}
            className={`h-full ${barClass === "w-1" ? "bg-slate-900 w-[2px]" : "bg-transparent w-[1px]"} rounded-[1px]`}
          />
        ))}
      </div>
      <span className="mt-1 font-mono text-[10px] tracking-widest text-slate-500 font-semibold">
        {value.toUpperCase()}
      </span>
    </div>
  );
}

export function QRCodeGenerator({ value, size = 120 }: { value: string; size?: number }) {
  // Pure SVG simulated QR code matrix based on string char hashes
  const getMatrixDims = () => {
    const dim = 15;
    const blocks: boolean[][] = [];
    const seedStr = value || "lms-book-code";
    
    for (let y = 0; y < dim; y++) {
      const row: boolean[] = [];
      for (let x = 0; x < dim; x++) {
        // Finders at corners
        const isFinder =
          (y < 4 && x < 4) ||
          (y < 4 && x >= dim - 4) ||
          (y >= dim - 4 && x < 4);
        
        if (isFinder) {
          // Draw standard finder ring layout
          const ring =
            y === 0 || y === 3 || x === 0 || x === 3 ||
            y === dim - 1 || y === dim - 4 || x === dim - 1 || x === dim - 4 ||
            (y < 4 && x < 4 && (y === 0 || y === 3 || x === 0 || x === 3)) ||
            (y >= dim - 4 && x < 4 && (y === dim - 1 || y === dim - 4 || x === 0 || x === 3));

          const innerFill =
            (y === 1.5 || y === 2 || x === 1.5 || x === 2) ||
            (y === 1 && x === 1) || (y === 2 && x === 2) || (y === 1 && x === 2) || (y === 2 && x === 1);
          row.push(true);
        } else {
          // Pseudorandom static hash-based block pattern
          const charCode = seedStr.charCodeAt((y * dim + x) % seedStr.length) || 45;
          const matrixVal = ((charCode * (x + 3) * (y + 7)) % 7) > 2;
          row.push(matrixVal);
        }
      }
      blocks.push(row);
    }
    return { dim, blocks };
  };

  const { dim, blocks } = getMatrixDims();
  const blockSize = size / dim;

  return (
    <div className="flex flex-col items-center bg-white p-3 rounded-lg border border-slate-200 shadow-sm inline-block">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="bg-white">
        {blocks.map((row, y) =>
          row.map((active, x) => (
            <rect
              key={`${x}-${y}`}
              x={x * blockSize}
              y={y * blockSize}
              width={blockSize}
              height={blockSize}
              fill={active ? "#0f172a" : "#ffffff"}
            />
          ))
        )}
      </svg>
      <span className="mt-1 font-mono text-[9px] text-slate-400 select-all">
        {value}
      </span>
    </div>
  );
}

export function BarcodeScannerModal({
  onScan,
  onClose
}: {
  onScan: (code: string) => void;
  onClose: () => void;
}) {
  const [scanning, setScanning] = useState(true);
  const [scannedCode, setScannedCode] = useState<string | null>(null);
  const [manualCode, setManualCode] = useState("");

  const sampleCodes = ["BK-1001", "BK-1002", "BK-1003", "STU-5001", "STU-5002"];

  const handleTriggerMockScan = (code: string) => {
    setScanning(false);
    setScannedCode(code);
    setTimeout(() => {
      onScan(code);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-slate-900 border border-slate-800 text-white rounded-xl shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-950">
          <div className="flex items-center space-x-2">
            <QrCode className="w-5 h-5 text-emerald-400 animate-pulse" />
            <h3 className="font-semibold text-sm tracking-wide text-slate-100">AI VISUAL CODE SCANNER</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white hover:bg-slate-800 p-1 rounded-lg text-xs"
          >
            ✕
          </button>
        </div>

        <div className="p-6 flex flex-col items-center">
          {scanning ? (
            <div className="relative w-64 h-48 bg-black rounded-lg border-2 border-dashed border-emerald-500/70 overflow-hidden flex flex-col items-center justify-center group mb-4">
              {/* Animated laser line */}
              <div className="absolute w-full h-0.5 bg-emerald-400 shadow-[0_0_10px_#10b981] animate-bounce top-0 left-0" style={{ animationDuration: "2s" }} />

              <div className="text-center p-4">
                <p className="text-xs text-slate-400 mb-1">Simulating Camera Access...</p>
                <p className="text-[10px] text-emerald-400/80 animate-pulse">Position code within frame</p>
              </div>

              {/* Sample codes helper buttons */}
              <div className="absolute bottom-2 flex flex-wrap justify-center gap-1.5 px-3">
                {sampleCodes.map(code => (
                  <button
                    key={code}
                    onClick={() => handleTriggerMockScan(code)}
                    className="bg-slate-800 hover:bg-slate-700 hover:border-emerald-500 text-[10px] text-slate-200 font-mono px-2 py-0.5 rounded border border-slate-700"
                  >
                    Scan {code}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="w-64 h-48 bg-slate-950 rounded-lg flex flex-col items-center justify-center p-4 mb-4 border border-emerald-500/30">
              <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mb-2 animate-bounce">
                <Check className="w-6 h-6" />
              </div>
              <p className="text-xs text-slate-300 font-medium">Scanned Code Detected!</p>
              <p className="text-sm font-mono font-bold text-white mt-1 uppercase tracking-wider">{scannedCode}</p>
              <p className="text-[10px] text-slate-500 mt-2">Checking system inventory...</p>
            </div>
          )}

          <div className="w-full flex items-center text-xs text-slate-500 py-2">
            <div className="flex-1 h-px bg-slate-800" />
            <span className="px-2">OR ENTER MANUALLY</span>
            <div className="flex-1 h-px bg-slate-800" />
          </div>

          <div className="w-full flex space-x-2 mt-2">
            <input
              type="text"
              placeholder="e.g. BK-1001 or STU-5001"
              value={manualCode}
              onChange={e => setManualCode(e.target.value)}
              className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 font-mono text-sm uppercase text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500"
              onKeyDown={e => {
                if (e.key === "Enter" && manualCode) {
                  onScan(manualCode.toUpperCase().trim());
                }
              }}
            />
            <button
              onClick={() => manualCode && onScan(manualCode.toUpperCase().trim())}
              className="bg-indigo-600 hover:bg-indigo-500 text-xs px-4 py-1.5 font-medium rounded-lg text-white"
            >
              Verify
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
