import { randomUUID } from "node:crypto";
import { CLOSEST_MIN_AGE, musicOverlap } from "@/lib/closest";
import type { Contact } from "@/lib/contacts";
import { normalizeText } from "@/lib/text";
import type { ClosestMatch, Match, Report, Submission, SubmissionStatus, TasteRarity } from "@/lib/types";
import type { GrantPlusInput, MatchPatch, NewClosestMatch, NewMatch, NewSubmission, Repo } from "./types";

interface MemoryPlusRecord {
  unlockedAt: string;
  revokedAt: string | null;
  providerOrderId: string | null;
}

interface MemoryState {
  submissions: Map<string, Submission>;
  contacts: Map<string, Contact[]>;
  matches: Map<string, Match>;
  /** Reports about twin matches and closest matches alike. */
  reports: Report[];
  feedback: Map<string, boolean>;
  closestPicks: Array<{ from: string; to: string }>;
  closestMatches: Map<string, ClosestMatch>;
  plusEntitlements: Map<string, MemoryPlusRecord>;
  webhookEvents: Set<string>;
}

// Survives dev-server hot reloads; resets when the server restarts.
const globalStore = globalThis as typeof globalThis & { __twinFinderMemory?: MemoryState };
const state: MemoryState = (globalStore.__twinFinderMemory ??= {
  submissions: new Map(),
  contacts: new Map(),
  matches: new Map(),
  reports: [],
  feedback: new Map(),
  closestPicks: [],
  closestMatches: new Map(),
  plusEntitlements: new Map(),
  webhookEvents: new Set(),
});
// A store from before newer fields existed (dev hot reload).
state.closestPicks ??= [];
state.closestMatches ??= new Map();
state.plusEntitlements ??= new Map();
state.webhookEvents ??= new Set();
// Reports stored before they had ids and could be resolved.
state.reports = state.reports.map((r) => ({
  ...r,
  id: r.id ?? randomUUID(),
  matchId: r.matchId ?? null,
  closestMatchId: r.closestMatchId ?? null,
  createdAt: r.createdAt ?? new Date().toISOString(),
  resolvedAt: r.resolvedAt ?? null,
  resolution: r.resolution ?? null,
}));

function newReport(fields: Pick<Report, "matchId" | "closestMatchId" | "reporterId" | "reason">): Report {
  return { ...fields, id: randomUUID(), createdAt: new Date().toISOString(), resolvedAt: null, resolution: null };
}
// Submissions stored before newer fields existed.
for (const sub of state.submissions.values()) {
  sub.closestOptIn ??= false;
  sub.selfChanges ??= 0;
}

const clone = <T>(value: T): T => structuredClone(value);

/** Demo-mode storage in server memory. Not for production. */
export const memoryRepo: Repo = {
  async getSubmissionByUser(userId) {
    for (const sub of state.submissions.values()) if (sub.userId === userId) return clone(sub);
    return null;
  },

  async getSubmission(id) {
    const sub = state.submissions.get(id);
    return sub ? clone(sub) : null;
  },

  async getSubmissions(ids) {
    return ids.flatMap((id) => {
      const sub = state.submissions.get(id);
      return sub ? [clone(sub)] : [];
    });
  },

  async insertSubmission(input: NewSubmission) {
    const { ocrRaw: _ocrRaw, ...rest } = input;
    void _ocrRaw;
    const ent = state.plusEntitlements.get(input.userId);
    const sub: Submission = {
      ...clone(rest),
      id: randomUUID(),
      status: "searching",
      closestOptIn: false,
      selfChanges: 0,
      plusUnlockedAt: ent && !ent.revokedAt ? ent.unlockedAt : null,
      avatarUrl: rest.avatarUrl ?? null,
      hideAvatar: false,
      createdAt: new Date().toISOString(),
    };
    state.submissions.set(sub.id, sub);
    return clone(sub);
  },

  async setSubmissionStatus(id, status) {
    const sub = state.submissions.get(id);
    if (sub) sub.status = status;
  },

  async updateSelf(id, self, selfChanges) {
    const sub = state.submissions.get(id);
    if (sub) Object.assign(sub, { self: clone(self), selfChanges });
  },

  async transitionSubmission(id, from: SubmissionStatus, to: SubmissionStatus) {
    const sub = state.submissions.get(id);
    if (!sub || sub.status !== from) return false;
    sub.status = to;
    return true;
  },

  async findCandidates(subject) {
    return [...state.submissions.values()]
      .filter(
        (s) =>
          s.status === "searching" &&
          s.userId !== subject.userId &&
          ((s.self.age === subject.twin.age && s.self.sign === subject.twin.sign) ||
            (s.twin.age === subject.self.age && s.twin.sign === subject.self.sign)),
      )
      .map(clone);
  },

  async listSearchingSubmissions() {
    return [...state.submissions.values()].filter((s) => s.status === "searching").map(clone);
  },

  async setClosestOptIn(id, on) {
    const sub = state.submissions.get(id);
    if (sub) sub.closestOptIn = on;
  },

  async setHideAvatar(id, hide) {
    const sub = state.submissions.get(id);
    if (sub) sub.hideAvatar = hide;
  },

  async syncAvatarUrl(userId, avatarUrl) {
    for (const sub of state.submissions.values()) {
      if (sub.userId === userId && sub.avatarUrl !== avatarUrl) sub.avatarUrl = avatarUrl;
    }
  },

  async findClosestCandidates(subject, minAge, maxAge) {
    return [...state.submissions.values()]
      .filter(
        (s) =>
          s.closestOptIn &&
          s.status === "searching" &&
          s.userId !== subject.userId &&
          s.self.age >= minAge &&
          s.self.age <= maxAge,
      )
      .map(clone);
  },

  async findMusicOverlapCandidates(subject, limit = 200) {
    return [...state.submissions.values()]
      .filter(
        (s) =>
          s.closestOptIn &&
          s.status === "searching" &&
          s.userId !== subject.userId &&
          s.self.age >= CLOSEST_MIN_AGE &&
          musicOverlap(subject.twin, s.twin).hasCoreMatch,
      )
      .slice(0, limit)
      .map(clone);
  },

  async getTasteRarity(subject): Promise<TasteRarity> {
    const all = [...state.submissions.values()];
    const normA = subject.twin.artistA ? normalizeText(subject.twin.artistA) : "";
    const normB = subject.twin.artistB ? normalizeText(subject.twin.artistB) : "";
    const normG = subject.twin.genre ? normalizeText(subject.twin.genre) : "";
    const normS = subject.twin.songTitle ? normalizeText(subject.twin.songTitle) : "";
    let artistACount = 0;
    let artistBCount = 0;
    let artistBridgeCount = 0;
    let genreCount = 0;
    let songCount = 0;
    let listeningAgeCount = 0;
    let lookingForMeCount = 0;
    for (const sub of all) {
      const sa = sub.twin.artistA ? normalizeText(sub.twin.artistA) : "";
      const sb = sub.twin.artistB ? normalizeText(sub.twin.artistB) : "";
      if (normA && (sa === normA || sb === normA)) artistACount += 1;
      if (normB && (sa === normB || sb === normB)) artistBCount += 1;
      if (normA && normB && ((sa === normA && sb === normB) || (sa === normB && sb === normA))) artistBridgeCount += 1;
      if (normG && sub.twin.lang === subject.twin.lang && sub.twin.genre && normalizeText(sub.twin.genre) === normG) genreCount += 1;
      if (normS && sub.twin.songTitle && normalizeText(sub.twin.songTitle) === normS) songCount += 1;
      if (subject.twin.listeningAgeDecade !== null && sub.twin.listeningAgeDecade === subject.twin.listeningAgeDecade) listeningAgeCount += 1;
      if (sub.status === "searching" && sub.twin.age === subject.self.age && sub.twin.sign === subject.self.sign) lookingForMeCount += 1;
    }
    return {
      totalCards: all.length,
      artistACount,
      artistBCount,
      artistBridgeCount,
      genreCount,
      songCount,
      listeningAgeCount,
      lookingForMeCount,
    };
  },

  async hasPlus(userId) {
    const ent = state.plusEntitlements.get(userId);
    return Boolean(ent && !ent.revokedAt);
  },

  async grantPlus(input: GrantPlusInput) {
    const unlockedAt = new Date().toISOString();
    state.plusEntitlements.set(input.userId, {
      unlockedAt,
      revokedAt: null,
      providerOrderId: input.providerOrderId ?? null,
    });
    for (const sub of state.submissions.values()) {
      if (sub.userId === input.userId) sub.plusUnlockedAt = unlockedAt;
    }
  },

  async revokePlusByOrder(providerOrderId) {
    const now = new Date().toISOString();
    for (const [userId, ent] of state.plusEntitlements) {
      if (ent.providerOrderId === providerOrderId) {
        ent.revokedAt = now;
        for (const sub of state.submissions.values()) {
          if (sub.userId === userId) sub.plusUnlockedAt = null;
        }
      }
    }
  },

  async hasWebhookEvent(webhookId) {
    return state.webhookEvents.has(webhookId);
  },

  async recordWebhookEvent(webhookId) {
    if (state.webhookEvents.has(webhookId)) return false;
    state.webhookEvents.add(webhookId);
    return true;
  },

  async listClosestPicks(id) {
    return {
      outgoing: state.closestPicks.filter((p) => p.from === id).map((p) => p.to),
      incoming: state.closestPicks.filter((p) => p.to === id).map((p) => p.from),
    };
  },

  async insertClosestPick(from, to) {
    if (!state.closestPicks.some((p) => p.from === from && p.to === to)) state.closestPicks.push({ from, to });
  },

  async deleteClosestPick(from, to) {
    state.closestPicks = state.closestPicks.filter((p) => !(p.from === from && p.to === to));
  },

  async deleteClosestPicksFor(id) {
    state.closestPicks = state.closestPicks.filter((p) => p.from !== id && p.to !== id);
  },

  async insertClosestMatch(input: NewClosestMatch) {
    for (const m of state.closestMatches.values()) {
      if ((m.subA === input.subA && m.subB === input.subB) || (m.subA === input.subB && m.subB === input.subA)) return null;
    }
    const match: ClosestMatch = { ...input, id: randomUUID(), status: "active", createdAt: new Date().toISOString() };
    state.closestMatches.set(match.id, match);
    return clone(match);
  },

  async getClosestMatch(id) {
    const match = state.closestMatches.get(id);
    return match ? clone(match) : null;
  },

  async listClosestMatches(id) {
    return [...state.closestMatches.values()]
      .filter((m) => m.subA === id || m.subB === id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map(clone);
  },

  async setClosestMatchStatus(id, status) {
    const match = state.closestMatches.get(id);
    if (match) match.status = status;
  },

  async insertClosestReport(closestMatchId, reporterId, reason) {
    state.reports.push(newReport({ matchId: null, closestMatchId, reporterId, reason }));
  },

  async getContacts(userId) {
    return clone(state.contacts.get(userId) ?? []);
  },

  async replaceContacts(userId, contacts) {
    state.contacts.set(userId, clone(contacts));
  },

  async setContactNote(id, note) {
    const sub = state.submissions.get(id);
    if (sub) sub.contactNote = note;
  },

  async insertMatch(input: NewMatch) {
    const match: Match = { ...input, id: randomUUID(), createdAt: new Date().toISOString() };
    state.matches.set(match.id, match);
    return clone(match);
  },

  async getMatch(id) {
    const match = state.matches.get(id);
    return match ? clone(match) : null;
  },

  async getActiveMatchForUser(userId) {
    const active = [...state.matches.values()]
      .filter((m) => (m.userA === userId || m.userB === userId) && (m.status === "pending" || m.status === "revealed"))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return active[0] ? clone(active[0]) : null;
  },

  async updateMatch(id, patch: MatchPatch) {
    const match = state.matches.get(id);
    if (match) Object.assign(match, patch);
  },

  async acceptMatchSide(id, side) {
    const match = state.matches.get(id);
    if (!match || match.status !== "pending") return null;
    if (side === "a") match.aAccepted = true;
    else match.bAccepted = true;
    if (match.aAccepted && match.bAccepted) {
      match.status = "revealed";
      return { revealed: true };
    }
    return { revealed: false };
  },

  async closeMatchIfStatus(id, status, allowedFrom) {
    const match = state.matches.get(id);
    if (!match || !allowedFrom.includes(match.status)) return false;
    match.status = status;
    return true;
  },

  async listOverdueMatches(now, limit) {
    return [...state.matches.values()]
      .filter((m) => m.status === "pending" && m.expiresAt < now)
      .sort((a, b) => a.expiresAt.localeCompare(b.expiresAt))
      .slice(0, limit)
      .map(clone);
  },

  async listRecentMatches(limit) {
    return [...state.matches.values()]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit)
      .map(clone);
  },

  async countOverview() {
    const submissions = { searching: 0, matched: 0 };
    for (const sub of state.submissions.values()) submissions[sub.status] += 1;
    const matches = { pending: 0, revealed: 0, declined: 0, expired: 0, reported: 0 };
    for (const m of state.matches.values()) matches[m.status] += 1;
    const closest = { optedIn: 0, matches: { active: 0, ended: 0, reported: 0 } };
    for (const sub of state.submissions.values()) if (sub.closestOptIn) closest.optedIn += 1;
    for (const m of state.closestMatches.values()) closest.matches[m.status] += 1;
    return { submissions, matches, closest };
  },

  async pastPartnerIds(submissionId) {
    const ids: string[] = [];
    for (const m of state.matches.values()) {
      if (m.subA === submissionId) ids.push(m.subB);
      if (m.subB === submissionId) ids.push(m.subA);
    }
    return ids;
  },

  async insertReport(matchId, reporterId, reason) {
    state.reports.push(newReport({ matchId, closestMatchId: null, reporterId, reason }));
  },

  async listReports(which, limit) {
    const open = which === "open";
    return state.reports
      .filter((r) => (r.resolvedAt === null) === open)
      .sort((a, b) => (open ? a.createdAt.localeCompare(b.createdAt) : b.resolvedAt!.localeCompare(a.resolvedAt!)))
      .slice(0, limit)
      .map(clone);
  },

  async resolveReports(ids, resolution) {
    const now = new Date().toISOString();
    for (const r of state.reports) {
      if (ids.includes(r.id) && r.resolvedAt === null) Object.assign(r, { resolvedAt: now, resolution });
    }
  },

  async listUserEmails() {
    const byUser = new Map<string, string>();
    for (const sub of state.submissions.values()) {
      const existing = byUser.get(sub.userId);
      if (!existing || sub.createdAt < existing) byUser.set(sub.userId, sub.createdAt);
    }
    return [...byUser.entries()].map(([userId, createdAt]) => ({
      email: `${userId}@demo.local`,
      createdAt,
    }));
  },

  async upsertFeedback(matchId, userId, wasTwin) {
    state.feedback.set(`${matchId}:${userId}`, wasTwin);
  },

  async deleteUser(userId) {
    const subIds = new Set([...state.submissions.values()].filter((s) => s.userId === userId).map((s) => s.id));
    state.closestPicks = state.closestPicks.filter((p) => !subIds.has(p.from) && !subIds.has(p.to));
    for (const [id, m] of state.closestMatches) if (m.userA === userId || m.userB === userId) state.closestMatches.delete(id);
    for (const [id, sub] of state.submissions) if (sub.userId === userId) state.submissions.delete(id);
    state.contacts.delete(userId);
    for (const [id, m] of state.matches) if (m.userA === userId || m.userB === userId) state.matches.delete(id);
    // Like the database: their own reports go; reports about their matches stay, unlinked.
    state.reports = state.reports
      .filter((r) => r.reporterId !== userId)
      .map((r) => ({
        ...r,
        matchId: r.matchId && state.matches.has(r.matchId) ? r.matchId : null,
        closestMatchId: r.closestMatchId && state.closestMatches.has(r.closestMatchId) ? r.closestMatchId : null,
      }));
    for (const key of state.feedback.keys()) if (key.endsWith(`:${userId}`)) state.feedback.delete(key);
    state.plusEntitlements.delete(userId);
  },
};
