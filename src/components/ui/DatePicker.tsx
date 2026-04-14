import React, { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDaysIcon, XMarkIcon } from "./icons";

type DatePickerProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  min?: string;
  max?: string;
};

function parseYmd(dateStr: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  return { year, month, day };
}

function toDayNumber(dateStr: string) {
  const ymd = parseYmd(dateStr);
  if (!ymd) return null;
  return Math.floor(Date.UTC(ymd.year, ymd.month - 1, ymd.day) / 86400000);
}

function formatYmd(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toLocalDateFromYmd(dateStr: string) {
  const ymd = parseYmd(dateStr);
  if (!ymd) return null;
  return new Date(ymd.year, ymd.month - 1, ymd.day);
}

export function DatePicker({ value, onChange, placeholder, min, max }: DatePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const selectedDate = useMemo(() => (value ? toLocalDateFromYmd(value) : null), [value]);

  const [monthCursor, setMonthCursor] = useState<Date>(() => {
    if (selectedDate) return new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1);
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  useEffect(() => {
    if (!selectedDate) return;
    setMonthCursor(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
  }, [selectedDate?.getFullYear(), selectedDate?.getMonth()]);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (!isOpen) return;
      const el = containerRef.current;
      if (!el) return;
      if (e.target instanceof Node && !el.contains(e.target)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "Escape") setIsOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const selectedDayNumber = value ? toDayNumber(value) : null;
  const minDayNumber = min ? toDayNumber(min) : null;
  const maxDayNumber = max ? toDayNumber(max) : null;

  const displayValue = useMemo(() => {
    if (!value) return "";
    const d = toLocalDateFromYmd(value);
    if (!d) return value;
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  }, [value]);

  const monthLabel = monthCursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  const grid = useMemo(() => {
    const firstOfMonth = new Date(monthCursor.getFullYear(), monthCursor.getMonth(), 1);
    const startDow = firstOfMonth.getDay(); // 0..6 (Sun..Sat)
    const gridStart = new Date(firstOfMonth);
    gridStart.setDate(firstOfMonth.getDate() - startDow);

    const cells: Array<{
      date: Date;
      ymd: string;
      inMonth: boolean;
      isToday: boolean;
      isSelected: boolean;
      isDisabled: boolean;
    }> = [];

    const now = new Date();
    const todayYmd = formatYmd(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
    const todayNumber = toDayNumber(todayYmd);

    for (let i = 0; i < 42; i++) {
      const cellDate = new Date(gridStart);
      cellDate.setDate(gridStart.getDate() + i);
      const ymd = formatYmd(cellDate);
      const dayNumber = toDayNumber(ymd);
      const isDisabled =
        (minDayNumber !== null && dayNumber !== null && dayNumber < minDayNumber) ||
        (maxDayNumber !== null && dayNumber !== null && dayNumber > maxDayNumber);

      cells.push({
        date: cellDate,
        ymd,
        inMonth: cellDate.getMonth() === monthCursor.getMonth(),
        isToday: todayNumber !== null && dayNumber === todayNumber,
        isSelected: selectedDayNumber !== null && dayNumber === selectedDayNumber,
        isDisabled,
      });
    }
    return cells;
  }, [monthCursor, minDayNumber, maxDayNumber, selectedDayNumber]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full bg-background border border-border rounded px-2 py-1.5 text-xs text-foreground flex items-center justify-between gap-2 hover:bg-secondary/20 transition-colors"
      >
        <span className={displayValue ? "" : "text-muted-foreground"}>
          {displayValue || placeholder || "Select date"}
        </span>
        <CalendarDaysIcon className="w-4 h-4 text-muted-foreground" />
      </button>

      {value && (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onChange("");
          }}
          className="absolute right-8 top-1/2 -translate-y-1/2 p-1 rounded hover:bg-secondary text-muted-foreground"
          title="Clear date"
          aria-label="Clear date"
        >
          <XMarkIcon className="w-3.5 h-3.5" />
        </button>
      )}

      {isOpen && (
        <div className="absolute z-50 mt-2 w-[280px] rounded-xl border border-border bg-card shadow-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={() =>
                setMonthCursor(
                  new Date(monthCursor.getFullYear(), monthCursor.getMonth() - 1, 1),
                )
              }
              className="px-2 py-1 text-sm rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
              aria-label="Previous month"
            >
              ←
            </button>
            <div className="text-sm font-semibold">{monthLabel}</div>
            <button
              type="button"
              onClick={() =>
                setMonthCursor(
                  new Date(monthCursor.getFullYear(), monthCursor.getMonth() + 1, 1),
                )
              }
              className="px-2 py-1 text-sm rounded hover:bg-secondary text-muted-foreground hover:text-foreground"
              aria-label="Next month"
            >
              →
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-[10px] text-muted-foreground mb-1">
            {["S", "M", "T", "W", "T", "F", "S"].map((d) => (
              <div key={d} className="text-center py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {grid.map((cell) => (
              <button
                key={cell.ymd}
                type="button"
                disabled={cell.isDisabled}
                onClick={() => {
                  if (cell.isDisabled) return;
                  onChange(cell.ymd);
                  setIsOpen(false);
                }}
                className={[
                  "h-9 rounded-lg text-xs flex items-center justify-center transition-colors",
                  cell.inMonth ? "text-foreground" : "text-muted-foreground/50",
                  cell.isSelected ? "bg-primary text-primary-foreground" : "hover:bg-secondary",
                  cell.isToday && !cell.isSelected ? "border border-primary/40" : "border border-transparent",
                  cell.isDisabled ? "opacity-40 cursor-not-allowed hover:bg-transparent" : "",
                ].join(" ")}
                title={cell.ymd}
              >
                {cell.date.getDate()}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
