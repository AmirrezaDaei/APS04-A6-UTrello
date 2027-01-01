import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  BASE_YEAR,
  jalaliMonthLength,
  makeDateKey,
  nextDayKey as nextJalaliDayKey,
  weekdayIndexKey
} from './jalali.mjs';
import { createTimeirCalendar } from './timeir.mjs';
import { buildIcs, parseIcsForImport } from './ics.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webRoot = path.resolve(__dirname, '..');
const dataDir = path.join(webRoot, 'data');
const dbFile = path.join(dataDir, 'db.json');
const distDir = path.join(webRoot, 'dist');
const PORT = Number(process.env.PORT || 8787);

fs.mkdirSync(dataDir, { recursive: true });
const calendar = createTimeirCalendar({ dataDir, csvFile: path.join(__dirname, 'holidays.csv') });

const MAX_NUMBER = 1000000000;
const ERR = {
  BAD_REQUEST: 'Bad Request',
  NOT_FOUND: 'Not Found',
  PERMISSION_DENIED: 'Permission Denied',
  OVERLAP: 'Overlap',
  HOLIDAY: 'Holiday Found',
  EMPTY: 'Empty'
};

const WEEKDAYS = ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const PERIOD_TYPES = ['Daily', 'Weekly', 'Monthly'];
const ACT_TYPES = ['task', 'event', 'periodic_event', 'join_event'];

class DomainError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

const badRequest = () => new DomainError(ERR.BAD_REQUEST, 400);
const notFound = () => new DomainError(ERR.NOT_FOUND, 404);
const permissionDenied = (status = 403) => new DomainError(ERR.PERMISSION_DENIED, status);
const overlapError = () => new DomainError(ERR.OVERLAP, 409);
const holidayError = () => new DomainError(ERR.HOLIDAY, 409);

function emptyDb() {
  return {
    nextUserId: 1,
    nextJoinEventId: 1,
    users: [],
    joinEvents: [],
    sessions: {}
  };
}

function loadDb() {
  try {
    const parsed = JSON.parse(fs.readFileSync(dbFile, 'utf8'));
    return {
      ...emptyDb(),
      ...parsed,
      users: Array.isArray(parsed.users) ? parsed.users : [],
      joinEvents: Array.isArray(parsed.joinEvents) ? parsed.joinEvents : [],
      sessions: parsed.sessions && typeof parsed.sessions === 'object' ? parsed.sessions : {}
    };
  } catch {
    return emptyDb();
  }
}

let db = loadDb();

function saveDb() {
  const tmp = `${dbFile}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmp, dbFile);
}

function publicUser(user) {
  return { id: user.id, username: user.username };
}

function getUser(username) {
  return db.users.find((user) => user.username === username);
}

function createSession(user) {
  const token = crypto.randomBytes(24).toString('hex');
  db.sessions[token] = user.username;
  saveDb();
  return token;
}

function tokenFromRequest(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  const alt = req.headers['x-session-token'];
  return typeof alt === 'string' ? alt : '';
}

function currentUser(req) {
  const token = tokenFromRequest(req);
  if (!token) return null;
  const username = db.sessions[token];
  if (!username) return null;
  return getUser(username) || null;
}

function requireUser(req) {
  const user = currentUser(req);
  if (!user) throw permissionDenied(401);
  return user;
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function parseDate(value) {
  if (typeof value !== 'string') throw badRequest();
  const trimmed = value.trim();
  if (!/^\d+\/\d+\/\d+$/.test(trimmed)) throw badRequest();
  const parts = trimmed.split('/');
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) throw badRequest();
  if (year < BASE_YEAR || year > 9999 || month < 1 || month > 12) throw badRequest();
  if (day < 1 || day > jalaliMonthLength(year, month)) throw badRequest();
  return { year, month, day, key: `${year}/${pad2(month)}/${pad2(day)}` };
}

function dateFromParts(year, month, day) {
  return `${year}/${pad2(month)}/${pad2(day)}`;
}

function parseDateKey(value) {
  return parseDate(value).key;
}

function compareDateKeys(a, b) {
  const pa = a.split('/').map(Number);
  const pb = b.split('/').map(Number);
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] - pb[i];
  }
  return 0;
}

function nextDayKey(key) {
  return nextJalaliDayKey(key);
}

function weekdayIndex(key) {
  return weekdayIndexKey(key);
}

function parseHour(value) {
  const number = typeof value === 'number' ? value : (/^\d+$/.test(String(value).trim()) ? Number(value) : NaN);
  if (!Number.isInteger(number) || number < 0 || number > 23) throw badRequest();
  return number;
}

function parsePositiveInt(value, min = 1, max = MAX_NUMBER) {
  const number = typeof value === 'number' ? value : (/^\d+$/.test(String(value).trim()) ? Number(value) : NaN);
  if (!Number.isInteger(number) || number < min || number > max) throw badRequest();
  return number;
}

function parseId(value) {
  return parsePositiveInt(value, 0, MAX_NUMBER);
}

function requireString(value) {
  if (typeof value !== 'string') throw badRequest();
  return value;
}

function optionalString(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') throw badRequest();
  return value;
}

function isHoliday(key) {
  return calendar.isHoliday(key);
}

function joinEventIsActiveForUser(event, username) {
  if (event.host === username) {
    return Object.values(event.responses || {}).includes('confirmed');
  }
  return event.responses?.[username] === 'confirmed';
}

function userEventsForOverlap(user) {
  const ranges = [];
  for (const event of user.events) {
    ranges.push({ date: event.date, start: event.start_time, end: event.start_time + event.duration });
  }
  for (const periodic of user.periodicEvents) {
    for (const date of periodic.dates) {
      ranges.push({ date, start: periodic.start_time, end: periodic.start_time + periodic.duration });
    }
  }
  for (const joinEvent of db.joinEvents) {
    if (joinEventIsActiveForUser(joinEvent, user.username)) {
      ranges.push({ date: joinEvent.date, start: joinEvent.start_time, end: joinEvent.end_time });
    }
  }
  return ranges;
}

function hasOverlap(user, date, start, end) {
  return userEventsForOverlap(user).some((range) => range.date === date && start < range.end && range.start < end);
}

function assertNoOverlap(user, date, start, end) {
  if (hasOverlap(user, date, start, end)) throw overlapError();
}

function assertNotHoliday(date) {
  if (isHoliday(date)) throw holidayError();
}

function parseGuests(value) {
  const guestsString = requireString(value);
  if (guestsString.trim() === '') throw badRequest();
  const guests = guestsString.split(',').map((name) => name.trim());
  if (guests.some((name) => name.length === 0)) throw badRequest();
  return [...new Set(guests)];
}

function parseWeekdays(value) {
  let names;
  if (Array.isArray(value)) {
    names = value.map((name) => requireString(name).trim());
  } else {
    const weekdaysString = requireString(value);
    if (weekdaysString.trim() === '') throw badRequest();
    names = weekdaysString.split(',').map((name) => name.trim());
  }
  if (names.length === 0 || names.some((name) => !WEEKDAYS.includes(name))) throw badRequest();
  return [...new Set(names)];
}

const app = express();
app.use(express.json({ limit: '5mb' }));

function route(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.status).json({ error: error.message });
      } else {
        console.error(error);
        res.status(500).json({ error: ERR.BAD_REQUEST });
      }
    }
  };
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/calendar', route(async (req, res) => {
  const today = calendar.getToday();
  const currentYear = Number(today.split('/')[0]);
  const year = req.query.year !== undefined
    ? parsePositiveInt(String(req.query.year), BASE_YEAR, 9999)
    : currentYear;
  const entry = await calendar.ensureYear(year);
  res.json(calendar.publicYear(entry));
}));

app.get('/api/holidays', route(async (req, res) => {
  if (req.query.year !== undefined) {
    const year = parsePositiveInt(String(req.query.year), BASE_YEAR, 9999);
    await calendar.ensureYear(year);
    res.json({ year, holidays: calendar.getHolidaysForYear(year) });
    return;
  }
  const currentYear = Number(calendar.getToday().split('/')[0]);
  await calendar.ensureYear(currentYear);
  res.json({ year: currentYear, holidays: calendar.allHolidays() });
}));

app.post('/api/auth/signup', route((req, res) => {
  if (currentUser(req)) throw permissionDenied();
  const username = requireString(req.body?.username).trim();
  const password = requireString(req.body?.password);
  if (!username || !password) throw badRequest();
  if (getUser(username)) throw badRequest();
  const user = {
    id: db.nextUserId++,
    username,
    password,
    nextTaskId: 1,
    nextNormalEventId: 1,
    nextPeriodicEventId: 1,
    tasks: [],
    events: [],
    periodicEvents: []
  };
  db.users.push(user);
  const token = createSession(user);
  res.status(201).json({ token, user: publicUser(user) });
}));

app.post('/api/auth/login', route((req, res) => {
  if (currentUser(req)) throw permissionDenied();
  const username = requireString(req.body?.username).trim();
  const password = requireString(req.body?.password);
  const user = getUser(username);
  if (!user) throw notFound();
  if (user.password !== password) throw permissionDenied();
  const token = createSession(user);
  res.json({ token, user: publicUser(user) });
}));

app.post('/api/auth/logout', route((req, res) => {
  requireUser(req);
  const token = tokenFromRequest(req);
  delete db.sessions[token];
  saveDb();
  res.json({ ok: true });
}));

app.get('/api/auth/me', route((req, res) => {
  const user = requireUser(req);
  res.json({ user: publicUser(user) });
}));

app.get('/api/users', route((req, res) => {
  requireUser(req);
  res.json({ users: db.users.map((user) => user.username) });
}));

// Tasks
app.get('/api/tasks', route((req, res) => {
  const user = requireUser(req);
  const tasks = [...user.tasks].sort((a, b) => {
    const dateCompare = compareDateKeys(a.date, b.date);
    return dateCompare !== 0 ? dateCompare : a.time - b.time || a.id - b.id;
  });
  res.json({ tasks });
}));

app.post('/api/tasks', route((req, res) => {
  const user = requireUser(req);
  const date = parseDateKey(req.body?.date);
  const time = parseHour(req.body?.time);
  const title = requireString(req.body?.title);
  const description = optionalString(req.body?.description);
  const task = { id: user.nextTaskId++, title, description, date, time };
  user.tasks.push(task);
  saveDb();
  res.status(201).json({ ok: true, task });
}));

app.put('/api/tasks/:id', route((req, res) => {
  const user = requireUser(req);
  const id = parseId(req.params.id);
  const body = req.body || {};
  const hasDate = Object.prototype.hasOwnProperty.call(body, 'date');
  const hasTime = Object.prototype.hasOwnProperty.call(body, 'time');
  const hasTitle = Object.prototype.hasOwnProperty.call(body, 'title');
  const hasDescription = Object.prototype.hasOwnProperty.call(body, 'description');
  if (!hasDate && !hasTime && !hasTitle && !hasDescription) throw badRequest();
  const date = hasDate ? parseDateKey(body.date) : undefined;
  const time = hasTime ? parseHour(body.time) : undefined;
  const title = hasTitle ? requireString(body.title) : undefined;
  const description = hasDescription ? optionalString(body.description) : undefined;
  const task = user.tasks.find((item) => item.id === id);
  if (!task) throw notFound();
  if (hasDate) task.date = date;
  if (hasTime) task.time = time;
  if (hasTitle) task.title = title;
  if (hasDescription) task.description = description;
  saveDb();
  res.json({ ok: true, task });
}));

app.delete('/api/tasks/:id', route((req, res) => {
  const user = requireUser(req);
  const id = parseId(req.params.id);
  const index = user.tasks.findIndex((item) => item.id === id);
  if (index === -1) throw notFound();
  user.tasks.splice(index, 1);
  saveDb();
  res.json({ ok: true });
}));

// Normal events
app.get('/api/events', route((req, res) => {
  const user = requireUser(req);
  const events = [...user.events].sort((a, b) => {
    const dateCompare = compareDateKeys(a.date, b.date);
    return dateCompare !== 0 ? dateCompare : a.start_time - b.start_time || a.id - b.id;
  });
  res.json({ events });
}));

app.post('/api/events', route(async (req, res) => {
  const user = requireUser(req);
  const date = parseDateKey(req.body?.date);
  const start_time = parseHour(req.body?.start_time);
  const duration = parsePositiveInt(req.body?.duration, 1, MAX_NUMBER);
  const title = requireString(req.body?.title);
  const description = optionalString(req.body?.description);
  assertNoOverlap(user, date, start_time, start_time + duration);
  await calendar.ensureYear(Number(date.split('/')[0]));
  assertNotHoliday(date);
  const event = { id: user.nextNormalEventId++, title, description, date, start_time, duration };
  user.events.push(event);
  saveDb();
  res.status(201).json({ ok: true, event });
}));

// Periodic events
app.get('/api/periodic-events', route((req, res) => {
  const user = requireUser(req);
  const periodicEvents = [...user.periodicEvents].sort((a, b) => compareDateKeys(a.start_date, b.start_date) || a.id - b.id);
  res.json({ periodicEvents });
}));

app.post('/api/periodic-events', route(async (req, res) => {
  const user = requireUser(req);
  const body = req.body || {};
  const type = requireString(body.type);
  if (!PERIOD_TYPES.includes(type)) throw badRequest();
  const startDateObj = parseDate(body.start_date);
  const endDateObj = parseDate(body.end_date);
  if (compareDateKeys(startDateObj.key, endDateObj.key) > 0) throw badRequest();
  const start_time = parseHour(body.start_time);
  const duration = parsePositiveInt(body.duration, 1, MAX_NUMBER);
  const title = requireString(body.title);
  const description = optionalString(body.description);
  let weekdays = null;
  let day = null;
  if (type === 'Weekly') weekdays = parseWeekdays(body.week_days);
  if (type === 'Monthly') day = parsePositiveInt(body.day, 1, 31);

  const candidateDates = [];
  let cursor = startDateObj.key;
  while (compareDateKeys(cursor, endDateObj.key) <= 0) {
    let matches = false;
    if (type === 'Daily') matches = true;
    else if (type === 'Weekly') matches = weekdays.includes(WEEKDAYS[weekdayIndex(cursor)]);
    else if (type === 'Monthly') matches = Number(cursor.split('/')[2]) === day;
    if (matches) candidateDates.push(cursor);
    if (cursor === endDateObj.key) break;
    cursor = nextDayKey(cursor);
  }

  const endTime = start_time + duration;
  for (const date of candidateDates) {
    assertNoOverlap(user, date, start_time, endTime);
  }
  await calendar.ensureYearsForRange(startDateObj.key, endDateObj.key);

  const dates = [];
  let holidayFound = false;
  for (const date of candidateDates) {
    if (isHoliday(date)) holidayFound = true;
    else dates.push(date);
  }

  const periodicEvent = {
    id: user.nextPeriodicEventId++,
    title,
    description,
    start_date: startDateObj.key,
    end_date: endDateObj.key,
    start_time,
    duration,
    type,
    week_days: weekdays || undefined,
    day: day || undefined,
    dates
  };
  user.periodicEvents.push(periodicEvent);
  saveDb();
  if (holidayFound) {
    res.status(200).json({ ok: true, warning: ERR.HOLIDAY, periodicEvent });
  } else {
    res.status(201).json({ ok: true, periodicEvent });
  }
}));

// Join events
function joinEventView(event, viewer) {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    host: event.host,
    date: event.date,
    start_time: event.start_time,
    end_time: event.end_time,
    guests: event.guests,
    responses: event.responses,
    role: event.host === viewer ? 'host' : 'guest',
    my_response: event.host === viewer ? undefined : (event.responses?.[viewer] || 'pending'),
    host_accepted: Object.values(event.responses || {}).includes('confirmed')
  };
}

app.get('/api/join-events', route((req, res) => {
  const user = requireUser(req);
  const joinEvents = db.joinEvents
    .filter((event) => event.host === user.username || event.guests.includes(user.username))
    .sort((a, b) => a.id - b.id)
    .map((event) => joinEventView(event, user.username));
  res.json({ joinEvents });
}));

app.post('/api/join-events', route(async (req, res) => {
  const user = requireUser(req);
  const body = req.body || {};
  const guests = parseGuests(body.guests);
  const date = parseDateKey(body.date);
  const start_time = parseHour(body.start_time);
  const end_time = parseHour(body.end_time);
  const title = requireString(body.title);
  const description = optionalString(body.description);
  if (start_time >= end_time) throw badRequest();
  for (const guestName of guests) {
    if (!getUser(guestName)) throw notFound();
  }
  assertNoOverlap(user, date, start_time, end_time);
  await calendar.ensureYear(Number(date.split('/')[0]));
  assertNotHoliday(date);
  const joinEvent = {
    id: db.nextJoinEventId++,
    title,
    description,
    host: user.username,
    date,
    start_time,
    end_time,
    guests,
    responses: {}
  };
  db.joinEvents.push(joinEvent);
  saveDb();
  res.status(201).json({ ok: true, joinEvent: joinEventView(joinEvent, user.username) });
}));

app.get('/api/invitations', route((req, res) => {
  const user = requireUser(req);
  const invitations = db.joinEvents
    .filter((event) => event.guests.includes(user.username) && !event.responses?.[user.username])
    .sort((a, b) => a.id - b.id)
    .map((event) => joinEventView(event, user.username));
  res.json({ invitations });
}));

app.post('/api/invitations/:id/confirm', route((req, res) => {
  const user = requireUser(req);
  const id = parseId(req.params.id);
  const event = db.joinEvents.find((item) => item.id === id && item.guests.includes(user.username) && !item.responses?.[user.username]);
  if (!event) throw notFound();
  const conflicts = hasOverlap(user, event.date, event.start_time, event.end_time);
  if (conflicts) {
    event.responses[user.username] = 'rejected';
    saveDb();
    throw overlapError();
  }
  event.responses[user.username] = 'confirmed';
  saveDb();
  res.json({ ok: true });
}));

app.post('/api/invitations/:id/reject', route((req, res) => {
  const user = requireUser(req);
  const id = parseId(req.params.id);
  const event = db.joinEvents.find((item) => item.id === id && item.guests.includes(user.username) && !item.responses?.[user.username]);
  if (!event) throw notFound();
  event.responses[user.username] = 'rejected';
  saveDb();
  res.json({ ok: true });
}));

// Activities / reports
function buildActivities(user, fromKey, toKey, onlyType) {
  const items = [];
  if (!onlyType || onlyType === 'task') {
    for (const task of user.tasks) {
      if (compareDateKeys(fromKey, task.date) <= 0 && compareDateKeys(task.date, toKey) <= 0) {
        items.push({ id: task.id, type: 'task', title: task.title, description: task.description, date: task.date, time: task.time });
      }
    }
  }
  if (!onlyType || onlyType === 'event') {
    for (const event of user.events) {
      if (compareDateKeys(fromKey, event.date) <= 0 && compareDateKeys(event.date, toKey) <= 0) {
        items.push({
          id: event.id,
          type: 'event',
          title: event.title,
          description: event.description,
          date: event.date,
          start_time: event.start_time,
          end_time: event.start_time + event.duration,
          duration: event.duration,
          time: event.start_time
        });
      }
    }
  }
  if (!onlyType || onlyType === 'periodic_event') {
    for (const periodic of user.periodicEvents) {
      for (const date of periodic.dates) {
        if (compareDateKeys(fromKey, date) <= 0 && compareDateKeys(date, toKey) <= 0) {
          items.push({
            id: periodic.id,
            type: 'periodic_event',
            title: periodic.title,
            description: periodic.description,
            date,
            start_time: periodic.start_time,
            end_time: periodic.start_time + periodic.duration,
            duration: periodic.duration,
            period_type: periodic.type,
            time: periodic.start_time
          });
        }
      }
    }
  }
  if (!onlyType || onlyType === 'join_event') {
    for (const joinEvent of db.joinEvents) {
      if (!joinEventIsActiveForUser(joinEvent, user.username)) continue;
      if (compareDateKeys(fromKey, joinEvent.date) <= 0 && compareDateKeys(joinEvent.date, toKey) <= 0) {
        items.push({
          id: joinEvent.id,
          type: 'join_event',
          title: joinEvent.title,
          description: joinEvent.description,
          date: joinEvent.date,
          start_time: joinEvent.start_time,
          end_time: joinEvent.end_time,
          host: joinEvent.host,
          time: joinEvent.start_time
        });
      }
    }
  }
  const priority = { periodic_event: 1, event: 2, join_event: 3, task: 4 };
  items.sort((a, b) => {
    const dateCompare = compareDateKeys(a.date, b.date);
    if (dateCompare !== 0) return dateCompare;
    if (a.time !== b.time) return a.time - b.time;
    if (priority[a.type] !== priority[b.type]) return priority[a.type] - priority[b.type];
    return a.id - b.id;
  });
  return items;
}

app.get('/api/activities', route((req, res) => {
  const user = requireUser(req);
  const today = calendar.getToday();
  const currentYear = Number(today.split('/')[0]);
  const fromKey = req.query.from ? parseDateKey(String(req.query.from)) : makeDateKey(BASE_YEAR, 1, 1);
  const toKey = req.query.to
    ? parseDateKey(String(req.query.to))
    : makeDateKey(currentYear, 12, jalaliMonthLength(currentYear, 12));
  const type = req.query.type ? String(req.query.type) : '';
  if (type && !ACT_TYPES.includes(type)) throw badRequest();
  if (compareDateKeys(fromKey, toKey) > 0) {
    res.json({ activities: [] });
    return;
  }
  const activities = buildActivities(user, fromKey, toKey, type || null);
  res.json({ activities });
}));

app.get('/api/report', route((req, res) => {
  const user = requireUser(req);
  const fromKey = req.query.from ? parseDateKey(String(req.query.from)) : makeDateKey(BASE_YEAR, 1, 1);
  const toKey = parseDateKey(String(req.query.to));
  const type = req.query.type ? String(req.query.type) : '';
  if (type && !ACT_TYPES.includes(type)) throw badRequest();
  const activities = compareDateKeys(fromKey, toKey) > 0 ? [] : buildActivities(user, fromKey, toKey, type || null);
  res.json({ activities, empty: activities.length === 0 });
}));

// Calendar backup (ICS compatible with Google Calendar / Apple Calendar)
app.get('/api/backup/export', route((req, res) => {
  const user = requireUser(req);
  const fromKey = makeDateKey(BASE_YEAR, 1, 1);
  const toKey = makeDateKey(9999, 12, jalaliMonthLength(9999, 12));
  const activities = buildActivities(user, fromKey, toKey, null);
  const ics = buildIcs(activities, { calendarName: `UTrello - ${user.username}` });
  const safeName = user.username.replace(/[^a-zA-Z0-9._-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40) || `user-${user.id}`;
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="utrello-${safeName}.ics"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(ics);
}));

const icsTextBody = express.text({ type: ['text/calendar', 'text/plain', 'application/octet-stream'], limit: '5mb' });

app.post('/api/backup/import', icsTextBody, route(async (req, res) => {
  const user = requireUser(req);
  const rawIcs = typeof req.body === 'string' ? req.body : req.body?.ics;
  if (typeof rawIcs !== 'string' || !rawIcs.trim()) throw badRequest();

  let parsed;
  try {
    parsed = parseIcsForImport(rawIcs);
  } catch {
    throw badRequest();
  }
  if (!parsed.foundCalendar) throw badRequest();

  let importedTasks = 0;
  let importedEvents = 0;
  const skipped = [...parsed.skipped];

  for (const item of parsed.items) {
    let parsedDate;
    try {
      parsedDate = parseDate(item.date);
    } catch {
      skipped.push({ title: item.title, reason: ERR.BAD_REQUEST });
      continue;
    }

    if (item.kind === 'task') {
      user.tasks.push({
        id: user.nextTaskId++,
        title: item.title,
        description: item.description,
        date: parsedDate.key,
        time: item.hour
      });
      importedTasks += 1;
      continue;
    }

    const end = item.hour + item.duration;
    if (hasOverlap(user, parsedDate.key, item.hour, end)) {
      skipped.push({ title: item.title, reason: ERR.OVERLAP });
      continue;
    }
    await calendar.ensureYear(parsedDate.year);
    if (isHoliday(parsedDate.key)) {
      skipped.push({ title: item.title, reason: ERR.HOLIDAY });
      continue;
    }
    user.events.push({
      id: user.nextNormalEventId++,
      title: item.title,
      description: item.description,
      date: parsedDate.key,
      start_time: item.hour,
      duration: item.duration
    });
    importedEvents += 1;
  }

  if (importedTasks + importedEvents > 0) saveDb();
  res.json({
    ok: true,
    imported: { tasks: importedTasks, events: importedEvents, total: importedTasks + importedEvents },
    skipped
  });
}));

if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api')) return next();
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.use((err, _req, res, _next) => {
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: ERR.BAD_REQUEST });
    return;
  }
  console.error(err);
  res.status(500).json({ error: ERR.BAD_REQUEST });
});

app.listen(PORT, () => {
  console.log(`UTrello server running on http://localhost:${PORT}`);
  const currentYear = Number(calendar.getToday().split('/')[0]);
  calendar.ensureYear(currentYear)
    .then(() => Promise.allSettled([
      calendar.ensureYear(currentYear - 1),
      calendar.ensureYear(currentYear + 1)
    ]))
    .catch((error) => console.error(`[time.ir] warm-up failed: ${error.message}`));
});
