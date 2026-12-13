import React, { useRef, useState } from 'react';

// 3x3 node coordinates in SVG viewBox 0..240
const NODES = [
  { id: 0, x: 40, y: 40 },
  { id: 1, x: 120, y: 40 },
  { id: 2, x: 200, y: 40 },
  { id: 3, x: 40, y: 120 },
  { id: 4, x: 120, y: 120 },
  { id: 5, x: 200, y: 120 },
  { id: 6, x: 40, y: 200 },
  { id: 7, x: 120, y: 200 },
  { id: 8, x: 200, y: 200 },
];

// Intermediate dot bridging (e.g., 0 -> 2 crosses 1; 0 -> 8 crosses 4)
function getMiddleNode(a, b) {
  const r1 = Math.floor(a / 3);
  const c1 = a % 3;
  const r2 = Math.floor(b / 3);
  const c2 = b % 3;
  if ((r1 + r2) % 2 === 0 && (c1 + c2) % 2 === 0) {
    const midR = (r1 + r2) / 2;
    const midC = (c1 + c2) / 2;
    const midId = midR * 3 + midC;
    if (midId !== a && midId !== b) return midId;
  }
  return null;
}

export default function PatternGrid({
  onComplete,
  error = false,
  disabled = false,
  dark = true,
  minPoints = 4,
  hintText = '',
}) {
  const svgRef = useRef(null);
  const pathRef = useRef([]);
  const [path, setPath] = useState([]);
  const [isDrawing, setIsDrawing] = useState(false);
  const [pointerPos, setPointerPos] = useState(null);

  const updatePath = (nextPath) => {
    pathRef.current = nextPath;
    setPath(nextPath);
  };

  const getSvgCoords = (clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    return {
      x: ((clientX - rect.left) / rect.width) * 240,
      y: ((clientY - rect.top) / rect.height) * 240,
    };
  };

  const hitTestNode = (x, y) => {
    const hitRadius = 24;
    for (const node of NODES) {
      const dx = x - node.x;
      const dy = y - node.y;
      if (dx * dx + dy * dy <= hitRadius * hitRadius) {
        return node.id;
      }
    }
    return null;
  };

  const appendNode = (currentPath, nextId) => {
    if (nextId === null || currentPath.includes(nextId)) return currentPath;
    const updated = [...currentPath];
    if (updated.length > 0) {
      const prevId = updated[updated.length - 1];
      const midId = getMiddleNode(prevId, nextId);
      if (midId !== null && !updated.includes(midId)) {
        updated.push(midId);
      }
    }
    updated.push(nextId);
    return updated;
  };

  const handlePointerDown = (e) => {
    if (disabled) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    const coords = getSvgCoords(e.clientX, e.clientY);
    if (!coords) return;
    setIsDrawing(true);
    setPointerPos(coords);
    const hit = hitTestNode(coords.x, coords.y);
    updatePath(hit !== null ? [hit] : []);
  };

  const handlePointerMove = (e) => {
    if (!isDrawing || disabled) return;
    const coords = getSvgCoords(e.clientX, e.clientY);
    if (!coords) return;
    setPointerPos(coords);
    const hit = hitTestNode(coords.x, coords.y);
    if (hit !== null) {
      const next = appendNode(pathRef.current, hit);
      if (next !== pathRef.current) {
        updatePath(next);
      }
    }
  };

  const finishDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    setPointerPos(null);
    const completed = pathRef.current;
    if (completed.length >= minPoints && onComplete) {
      onComplete(completed.join('-'));
    }
    setTimeout(() => updatePath([]), 260);
  };

  const strokeColor = error ? '#EF4444' : '#E5C158';
  const nodeRingDefault = dark ? 'rgba(255,255,255,0.22)' : 'rgba(15,23,42,0.18)';
  const nodeDotDefault = dark ? 'rgba(255,255,255,0.65)' : '#334155';

  return (
    <div className="flex flex-col items-center select-none">
      <div
        className={`relative rounded-2xl border p-3 transition ${
          error
            ? 'border-red-500 bg-red-500/10'
            : dark
            ? 'border-[#C8A24A]/40 bg-[#081529]/80'
            : 'border-slate-200 bg-slate-50'
        }`}
      >
        <svg
          ref={svgRef}
          viewBox="0 0 240 240"
          className="h-56 w-56 touch-none cursor-pointer sm:h-64 sm:w-64"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrawing}
          onPointerCancel={finishDrawing}
        >
          {/* Connected line segments */}
          {path.length > 1 &&
            path.slice(1).map((nodeId, idx) => {
              const from = NODES[path[idx]];
              const to = NODES[nodeId];
              return (
                <line
                  key={`${from.id}-${to.id}`}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={strokeColor}
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.9"
                />
              );
            })}

          {/* Elastic trailing line to finger/pointer */}
          {isDrawing && path.length > 0 && pointerPos && (
            <line
              x1={NODES[path[path.length - 1]].x}
              y1={NODES[path[path.length - 1]].y}
              x2={pointerPos.x}
              y2={pointerPos.y}
              stroke={strokeColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray="4 4"
              opacity="0.7"
            />
          )}

          {/* 9 Grid Nodes */}
          {NODES.map((node) => {
            const active = path.includes(node.id);
            return (
              <g key={node.id}>
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={active ? 20 : 15}
                  fill={active ? (error ? 'rgba(239,68,68,0.22)' : 'rgba(229,193,88,0.22)') : 'transparent'}
                  stroke={active ? strokeColor : nodeRingDefault}
                  strokeWidth={active ? '2.5' : '1.5'}
                />
                <circle
                  cx={node.x}
                  cy={node.y}
                  r={active ? 7.5 : 5}
                  fill={active ? strokeColor : nodeDotDefault}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {hintText && (
        <p className={`mt-2 text-center text-[11px] font-bold ${error ? 'text-red-400' : dark ? 'text-sky-200/80' : 'text-slate-500'}`}>
          {hintText}
        </p>
      )}
    </div>
  );
}
