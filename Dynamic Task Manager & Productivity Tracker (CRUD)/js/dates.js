'use strict';

(function (global) {
  const TaskFlow = (global.TaskFlow = global.TaskFlow || {});

  const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
  const MIN_YEAR = 1900;
  const MAX_YEAR = 2100;

  const pad2 = (num) => String(num).padStart(2, '0');

  /**
   * Formats a local Date instance as YYYY-MM-DD without UTC timezone drift.
   */
  const toLocalISODate = (date) => {
    const year = date.getFullYear();
    const month = pad2(date.getMonth() + 1);
    const day = pad2(date.getDate());
    return `${year}-${month}-${day}`;
  };

  /**
   * Returns today's calendar date in the user's local timezone (YYYY-MM-DD).
   */
  const getTodayLocalISO = () => toLocalISODate(new Date());

  /**
   * Returns a local calendar date offset by deltaDays from baseISO (defaults to today).
   */
  const addDaysToLocalISO = (deltaDays, baseISO = getTodayLocalISO()) => {
    const parsed = parseLocalISODate(baseISO);
    if (!parsed) return '';
    const dt = new Date(parsed.year, parsed.month - 1, parsed.day + deltaDays);
    return toLocalISODate(dt);
  };

  /**
   * Parses a YYYY-MM-DD string into { year, month, day } if it represents a real calendar date.
   */
  const parseLocalISODate = (value) => {
    if (typeof value !== 'string') return null;
    const match = ISO_DATE_RE.exec(value.trim());
    if (!match) return null;

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (year < MIN_YEAR || year > MAX_YEAR || month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }

    const dt = new Date(year, month - 1, day);
    if (
      dt.getFullYear() !== year ||
      dt.getMonth() !== month - 1 ||
      dt.getDate() !== day
    ) {
      return null;
    }

    return { year, month, day };
  };

  /**
   * Validates whether a date string is either empty (optional) or a valid YYYY-MM-DD calendar date.
   */
  const isValidCalendarDate = (value) => {
    if (value === '' || value === null || value === undefined) return false;
    return parseLocalISODate(value) !== null;
  };

  /**
   * Determines whether an unfinished task's due date is strictly before today's local date.
   * Completed tasks are never overdue.
   */
  const isOverdue = (dueDate, completed = false) => {
    if (completed || !isValidCalendarDate(dueDate)) return false;
    return dueDate < getTodayLocalISO();
  };

  const isDueToday = (dueDate) => {
    if (!isValidCalendarDate(dueDate)) return false;
    return dueDate === getTodayLocalISO();
  };

  const isUpcoming = (dueDate, completed = false) => {
    if (completed || !isValidCalendarDate(dueDate)) return false;
    return dueDate > getTodayLocalISO();
  };

  /**
   * Formats a YYYY-MM-DD date string for readable task cards without timezone shift.
   */
  const formatDisplayDate = (dueDate) => {
    const parsed = parseLocalISODate(dueDate);
    if (!parsed) return '';

    const today = getTodayLocalISO();
    const tomorrow = addDaysToLocalISO(1, today);
    const yesterday = addDaysToLocalISO(-1, today);

    const dt = new Date(parsed.year, parsed.month - 1, parsed.day);
    const formatted = new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(dt);

    if (dueDate === today) return `Today · ${formatted}`;
    if (dueDate === tomorrow) return `Tomorrow · ${formatted}`;
    if (dueDate === yesterday) return `Yesterday · ${formatted}`;
    return formatted;
  };

  /**
   * Formats an ISO timestamp for creation / update metadata.
   */
  const formatTimestamp = (isoString) => {
    if (!isoString) return '';
    const dt = new Date(isoString);
    if (Number.isNaN(dt.getTime())) return '';
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(dt);
  };

  /**
   * Formats today's full header date.
   */
  const formatHeaderDate = () =>
    new Intl.DateTimeFormat(undefined, {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(new Date());

  TaskFlow.Dates = {
    getTodayLocalISO,
    addDaysToLocalISO,
    parseLocalISODate,
    isValidCalendarDate,
    isOverdue,
    isDueToday,
    isUpcoming,
    formatDisplayDate,
    formatTimestamp,
    formatHeaderDate,
  };
})(window);

