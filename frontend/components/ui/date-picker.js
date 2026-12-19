"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

function parseDate(value) {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3]) ? date : null;
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function shiftMonth(date, amount) {
  const next = new Date(date.getFullYear(), date.getMonth() + amount, 1);
  const day = Math.min(date.getDate(), new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate());
  return new Date(next.getFullYear(), next.getMonth(), day);
}

function monthDays(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay());
  return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
}

export function DatePicker({ name, label, defaultValue = "", locale = "en", t = (value) => value }) {
  const initialDate = parseDate(defaultValue);
  const today = new Date();
  const [selected, setSelected] = useState(initialDate);
  const [month, setMonth] = useState(() => {
    const date = initialDate || today;
    return new Date(date.getFullYear(), date.getMonth(), 1);
  });
  const [focusedDate, setFocusedDate] = useState(initialDate || today);
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState(null);
  const triggerRef = useRef(null);
  const rootRef = useRef(null);
  const popoverRef = useRef(null);

  const days = useMemo(() => monthDays(month), [month]);
  const weekdays = useMemo(() => Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(2023, 0, 1 + index)),
  ), [locale]);
  const monthTitle = useMemo(() => new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(month), [locale, month]);
  const displayValue = selected
    ? new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(selected)
    : "";
  const numberFormat = useMemo(() => new Intl.NumberFormat(locale, { useGrouping: false }), [locale]);
  const rtl = locale === "ar";

  useLayoutEffect(() => {
    if (!open) return;
    const placePopover = () => {
      const trigger = triggerRef.current;
      const popover = popoverRef.current;
      if (!trigger || !popover) return;
      const rect = trigger.getBoundingClientRect();
      const dialog = trigger.closest('[role="dialog"]');
      const boundary = dialog?.getBoundingClientRect();
      const gutter = 12;
      const leftEdge = (boundary?.left || 0) + gutter;
      const rightEdge = (boundary?.right || window.innerWidth) - gutter;
      popover.style.width = `${Math.max(180, Math.min(324, rightEdge - leftEdge))}px`;
      const bounds = popover.getBoundingClientRect();
      const leftViewport = Math.max(leftEdge, Math.min(rect.left, rightEdge - bounds.width));
      const topEdge = (boundary?.top || 0) + gutter;
      const bottomEdge = (boundary?.bottom || window.innerHeight) - gutter;
      const below = bottomEdge - rect.bottom;
      const above = rect.top - topEdge;
      const topViewport = below >= bounds.height + 8 || below >= above
        ? rect.bottom + 8
        : Math.max(topEdge, rect.top - bounds.height - 8);
      const top = boundary ? topViewport - boundary.top + dialog.scrollTop - dialog.clientTop : topViewport;
      const left = boundary ? leftViewport - boundary.left + dialog.scrollLeft - dialog.clientLeft : leftViewport;
      setPosition({ top, left });
    };
    placePopover();
    window.addEventListener("resize", placePopover);
    window.addEventListener("scroll", placePopover, true);
    return () => {
      window.removeEventListener("resize", placePopover);
      window.removeEventListener("scroll", placePopover, true);
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const frame = window.requestAnimationFrame(() => {
      popoverRef.current?.querySelector(`[data-calendar-day="${dateKey(focusedDate)}"]`)?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [focusedDate, month, open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target) && !popoverRef.current?.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function changeMonth(amount) {
    const next = shiftMonth(focusedDate, amount);
    setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
    setFocusedDate(next);
  }

  function chooseDate(date) {
    setSelected(date);
    setFocusedDate(date);
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    setOpen(false);
    triggerRef.current?.focus();
  }

  function moveFocus(event, date) {
    const rtlStep = rtl ? 1 : -1;
    const next = new Date(date);
    switch (event.key) {
      case "ArrowLeft": next.setDate(next.getDate() + rtlStep); break;
      case "ArrowRight": next.setDate(next.getDate() - rtlStep); break;
      case "ArrowUp": next.setDate(next.getDate() - 7); break;
      case "ArrowDown": next.setDate(next.getDate() + 7); break;
      case "Home": next.setDate(next.getDate() - next.getDay()); break;
      case "End": next.setDate(next.getDate() + 6 - next.getDay()); break;
      case "PageUp": return event.preventDefault(), changeMonth(event.shiftKey ? -12 : -1);
      case "PageDown": return event.preventDefault(), changeMonth(event.shiftKey ? 12 : 1);
      default: return;
    }
    event.preventDefault();
    setFocusedDate(next);
    setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
  }

  const portalTarget = typeof document === "undefined" ? null : rootRef.current?.closest('[role="dialog"]') || document.body;
  const calendar = open && portalTarget ? createPortal(
    <div
      ref={popoverRef}
      className="peopleos-date-popover"
      role="dialog"
      aria-label={`${label} · ${monthTitle}`}
      style={{ top: position?.top ?? -10000, left: position?.left ?? -10000, visibility: position ? "visible" : "hidden" }}
    >
      <div className="peopleos-date-popover-header">
        <div className="peopleos-date-month" aria-live="polite">{monthTitle}</div>
        <div className="peopleos-date-month-nav">
          <button type="button" aria-label={t("Previous month")} onClick={() => changeMonth(-1)}><ChevronLeft size={17} /></button>
          <button type="button" aria-label={t("Next month")} onClick={() => changeMonth(1)}><ChevronRight size={17} /></button>
        </div>
      </div>
      <table className="peopleos-date-calendar" role="grid" aria-label={monthTitle}>
        <thead><tr>{weekdays.map((weekday, index) => <th key={`${weekday}-${index}`} scope="col">{weekday}</th>)}</tr></thead>
        <tbody>
          {Array.from({ length: 6 }, (_, week) => <tr key={week}>
            {days.slice(week * 7, week * 7 + 7).map((date) => {
              const key = dateKey(date);
              const selectedDay = selected && dateKey(selected) === key;
              const todayDay = dateKey(today) === key;
              const outside = date.getMonth() !== month.getMonth();
              const classes = ["peopleos-date-day", selectedDay && "is-selected", todayDay && "is-today", outside && "is-outside"].filter(Boolean).join(" ");
              return <td key={key}>
                <button
                  type="button"
                  className={classes}
                  data-calendar-day={key}
                  tabIndex={dateKey(focusedDate) === key ? 0 : -1}
                  aria-label={new Intl.DateTimeFormat(locale, { dateStyle: "full" }).format(date)}
                  aria-selected={!!selectedDay}
                  aria-current={todayDay ? "date" : undefined}
                  onClick={() => chooseDate(date)}
                  onKeyDown={(event) => moveFocus(event, date)}
                >{numberFormat.format(date.getDate())}</button>
              </td>;
            })}
          </tr>)}
        </tbody>
      </table>
      <div className="peopleos-date-popover-footer">
        <button type="button" className="peopleos-date-clear" onClick={() => setSelected(null)}>{t("Clear date")}</button>
        <button type="button" className="peopleos-date-today" onClick={() => chooseDate(new Date())}>{t("Today")}</button>
      </div>
    </div>,
    portalTarget,
  ) : null;

  return <>
    <div className="peopleos-date-picker" ref={rootRef}>
      <button
        ref={triggerRef}
        type="button"
        className={`peopleos-date-trigger${selected ? " has-value" : ""}`}
        data-date-picker={name}
        aria-label={`${label}: ${displayValue || t("Select date")}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-required="true"
        onClick={() => {
          if (open) { setOpen(false); return; }
          setPosition(null);
          setOpen(true);
        }}
      >
        <span>{displayValue || t("Select date")}</span>
        <CalendarDays size={17} aria-hidden="true" />
      </button>
      <input type="hidden" name={name} value={selected ? dateKey(selected) : ""} />
    </div>
    {calendar}
  </>;
}
