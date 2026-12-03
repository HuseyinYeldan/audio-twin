import "server-only";
import type { Contact, Platform } from "@/lib/contacts";
import { countryName } from "@/lib/country";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { City, ClosestMatch, ListenTime, Match, Report, Sign, Submission, TasteRarity } from "@/lib/types";
import type { GrantPlusInput, MatchPatch, NewClosestMatch, NewMatch, NewSubmission, Repo, UserEmail } from "./types";

// All access goes through the service-role client, after the server has
// authorised the user. RLS (supabase/migrations) blocks direct client access.
const db = () => createSupabaseAdminClient();

type Row = Record<string, unknown>;

function check<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(`Database error: ${result.error.message}`);
  return result.data;
}

/** Like check(), for list queries: no error means a (possibly empty) array. */
function rowsOf<T>(result: { data: T[] | null; error: { message: string } | null }): T[] {
  return check(result) ?? [];
}

function cityFrom(row: Row, prefix: "self" | "twin"): City {
  const country = String(row[`${prefix}_country`]);
  return {
    id: Number(row[`${prefix}_city_id`]),
    name: String(row[`${prefix}_city_name`]),
    country,
    countryName: countryName(country),
    lat: Number(row[`${prefix}_lat`]),
    lng: Number(row[`${prefix}_lng`]),
  };
}

function cityTo(city: City, prefix: "self" | "twin"): Row {
  return {
    [`${prefix}_city_id`]: city.id,
    [`${prefix}_city_name`]: city.name,
    [`${prefix}_country`]: city.country,
    [`${prefix}_lat`]: city.lat,
    [`${prefix}_lng`]: city.lng,
  };
}

const n = (value: unknown) => (value === null || value === undefined ? null : Number(value));
const s = (value: unknown) => (value === null || value === undefined ? null : String(value));

function toSubmission(row: Row): Submission {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    self: {
      age: Number(row.self_age),
      sign: row.self_sign as Sign,
      city: cityFrom(row, "self"),
      joinYear: n(row.self_join_year),
      joinMonth: n(row.self_join_month),
      listenTime: s(row.self_listen_time) as ListenTime | null,
    },
    twin: {
      city: cityFrom(row, "twin"),
      age: Number(row.twin_age),
      sign: row.twin_sign as Sign,
      listenTime: s(row.twin_listen_time) as ListenTime | null,
      joinYear: n(row.twin_join_year),
      joinMonth: n(row.twin_join_month),
      artistA: s(row.artist_a),
      artistB: s(row.artist_b),
      genre: s(row.genre),
      listeningAgeDecade: n(row.listening_age_decade),
      sharedArtistCount: n(row.shared_artist_count),
      songTitle: s(row.song_title),
      songArtist: s(row.song_artist),
      songPlays: n(row.song_plays),
      lang: s(row.card_lang) ?? "en",
    },
    editedFields: (row.edited_fields as string[] | null) ?? [],
    autoReveal: Boolean(row.auto_reveal),
    status: row.status as Submission["status"],
    contactNote: s(row.contact_note),
    closestOptIn: Boolean(row.closest_opt_in),
    selfChanges: Number(row.self_changes ?? 0),
    plusUnlockedAt: s(row.plus_unlocked_at),
    avatarUrl: s(row.avatar_url),
    hideAvatar: Boolean(row.hide_avatar),
    createdAt: String(row.created_at),
  };
}

function toMatch(row: Row): Match {
  return {
    id: String(row.id),
    subA: String(row.sub_a),
    subB: String(row.sub_b),
    userA: String(row.user_a),
    userB: String(row.user_b),
    score: Number(row.score),
    kind: row.kind as Match["kind"],
    code: String(row.code),
    status: row.status as Match["status"],
    aAccepted: Boolean(row.a_accepted),
    bAccepted: Boolean(row.b_accepted),
    createdAt: String(row.created_at),
    expiresAt: String(row.expires_at),
  };
}

function toClosestMatch(row: Row): ClosestMatch {
  return {
    id: String(row.id),
    subA: String(row.sub_a),
    subB: String(row.sub_b),
    userA: String(row.user_a),
    userB: String(row.user_b),
    code: String(row.code),
    status: row.status as ClosestMatch["status"],
    createdAt: String(row.created_at),
  };
}

function toReport(row: Row): Report {
  return {
    id: String(row.id),
    matchId: s(row.match_id),
    closestMatchId: s(row.closest_match_id),
    reporterId: String(row.reporter_id),
    reason: String(row.reason),
    createdAt: String(row.created_at),
    resolvedAt: s(row.resolved_at),
    resolution: s(row.resolution) as Report["resolution"],
  };
}

export const supabaseRepo: Repo = {
  async getSubmissionByUser(userId) {
    const row = check(await db().from("submissions").select("*").eq("user_id", userId).maybeSingle());
    return row ? toSubmission(row) : null;
  },

  async getSubmission(id) {
    const row = check(await db().from("submissions").select("*").eq("id", id).maybeSingle());
    return row ? toSubmission(row) : null;
  },

  async getSubmissions(ids) {
    if (ids.length === 0) return [];
    const rows = rowsOf(await db().from("submissions").select("*").in("id", ids));
    return rows.map(toSubmission);
  },

  async insertSubmission(input: NewSubmission) {
    const ent = check(
      await db()
        .from("plus_entitlements")
        .select("unlocked_at")
        .eq("user_id", input.userId)
        .is("revoked_at", null)
        .maybeSingle(),
    );
    const row = check(
      await db()
        .from("submissions")
        .insert({
          user_id: input.userId,
          self_age: input.self.age,
          self_sign: input.self.sign,
          ...cityTo(input.self.city, "self"),
          self_join_year: input.self.joinYear,
          self_join_month: input.self.joinMonth,
          self_listen_time: input.self.listenTime,
          twin_age: input.twin.age,
          twin_sign: input.twin.sign,
          ...cityTo(input.twin.city, "twin"),
          twin_join_year: input.twin.joinYear,
          twin_join_month: input.twin.joinMonth,
          twin_listen_time: input.twin.listenTime,
          artist_a: input.twin.artistA,
          artist_b: input.twin.artistB,
          genre: input.twin.genre,
          listening_age_decade: input.twin.listeningAgeDecade,
          shared_artist_count: input.twin.sharedArtistCount,
          song_title: input.twin.songTitle,
          song_artist: input.twin.songArtist,
          song_plays: input.twin.songPlays,
          card_lang: input.twin.lang,
          contact_note: input.contactNote,
          ocr_raw: input.ocrRaw,
          edited_fields: input.editedFields,
          auto_reveal: input.autoReveal,
          plus_unlocked_at: ent?.unlocked_at ?? null,
          avatar_url: input.avatarUrl ?? null,
        })
        .select("*")
        .single(),
    );
    return toSubmission(row);
  },

  async setSubmissionStatus(id, status) {
    check(await db().from("submissions").update({ status, updated_at: new Date().toISOString() }).eq("id", id));
  },

  async updateSelf(id, self, selfChanges) {
    check(
      await db()
        .from("submissions")
        .update({
          self_age: self.age,
          self_sign: self.sign,
          ...cityTo(self.city, "self"),
          self_join_year: self.joinYear,
          self_join_month: self.joinMonth,
          self_listen_time: self.listenTime,
          self_changes: selfChanges,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id),
    );
  },

  async transitionSubmission(id, from, to) {
    const rows = rowsOf(
      await db()
        .from("submissions")
        .update({ status: to, updated_at: new Date().toISOString() })
        .eq("id", id)
        .eq("status", from)
        .select("id"),
    );
    return rows.length === 1;
  },

  async findCandidates(subject) {
    // Run the two indexed lookup directions in parallel so neither branch can
    // starve the other, and apply the lossless join-year filter (null or equal)
    // to keep each bucket tiny even at tens of thousands of submissions.
    let fitsMyCard = db()
      .from("submissions")
      .select("*")
      .eq("status", "searching")
      .neq("user_id", subject.userId)
      .eq("self_age", subject.twin.age)
      .eq("self_sign", subject.twin.sign);
    if (subject.twin.joinYear !== null) {
      fitsMyCard = fitsMyCard.or(`self_join_year.is.null,self_join_year.eq.${subject.twin.joinYear}`);
    }

    let fitsTheirCard = db()
      .from("submissions")
      .select("*")
      .eq("status", "searching")
      .neq("user_id", subject.userId)
      .eq("twin_age", subject.self.age)
      .eq("twin_sign", subject.self.sign);
    if (subject.self.joinYear !== null) {
      fitsTheirCard = fitsTheirCard.or(`twin_join_year.is.null,twin_join_year.eq.${subject.self.joinYear}`);
    }

    const [aRows, bRows] = await Promise.all([fitsMyCard.limit(1000), fitsTheirCard.limit(1000)]);
    const byId = new Map<string, Submission>();
    for (const row of [...rowsOf(aRows), ...rowsOf(bRows)]) {
      const sub = toSubmission(row);
      byId.set(sub.id, sub);
    }
    return [...byId.values()];
  },

  async listSearchingSubmissions() {
    // PostgREST returns at most 1000 rows a request, so page through.
    const PAGE = 1000;
    const all: Submission[] = [];
    for (let from = 0; ; from += PAGE) {
      const rows = rowsOf(
        await db().from("submissions").select("*").eq("status", "searching").order("created_at").range(from, from + PAGE - 1),
      );
      all.push(...rows.map(toSubmission));
      if (rows.length < PAGE) return all;
    }
  },

  async setClosestOptIn(id, on) {
    check(await db().from("submissions").update({ closest_opt_in: on, updated_at: new Date().toISOString() }).eq("id", id));
  },

  async setHideAvatar(id, hide) {
    check(await db().from("submissions").update({ hide_avatar: hide, updated_at: new Date().toISOString() }).eq("id", id));
  },

  async syncAvatarUrl(userId, avatarUrl) {
    const existing = check(
      await db().from("submissions").select("id, avatar_url").eq("user_id", userId).maybeSingle(),
    );
    if (!existing || existing.avatar_url === avatarUrl) return;
    check(
      await db()
        .from("submissions")
        .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
        .eq("id", existing.id),
    );
  },

  async findClosestCandidates(subject, minAge, maxAge) {
    const rows = rowsOf<Row>(
      await db().rpc("find_closest_candidates", {
        p_exclude_user_id: subject.userId,
        p_min_age: minAge,
        p_max_age: maxAge,
        p_card_age: subject.twin.age,
        p_card_sign: subject.twin.sign,
        p_card_lat: subject.twin.city.lat,
        p_card_lng: subject.twin.city.lng,
        p_card_join_year: subject.twin.joinYear,
        p_card_join_month: subject.twin.joinMonth,
        p_limit: 150,
      }),
    );
    return rows.map(toSubmission);
  },

  async findMusicOverlapCandidates(subject, limit = 200) {
    const artists = [subject.twin.artistA, subject.twin.artistB, subject.twin.songArtist].filter(
      (a): a is string => Boolean(a?.trim()),
    );
    if (artists.length === 0 && !subject.twin.genre?.trim() && !subject.twin.songTitle?.trim()) return [];
    const rows = rowsOf<Row>(
      await db().rpc("find_music_overlap_candidates", {
        p_exclude_user_id: subject.userId,
        p_artists: artists,
        p_genre: subject.twin.genre,
        p_song_title: subject.twin.songTitle,
        p_card_lang: subject.twin.lang,
        p_limit: limit,
      }),
    );
    return rows.map(toSubmission);
  },

  async getTasteRarity(subject): Promise<TasteRarity> {
    const rows = rowsOf<Row>(
      await db().rpc("get_taste_rarity", {
        p_self_age: subject.self.age,
        p_self_sign: subject.self.sign,
        p_artist_a: subject.twin.artistA,
        p_artist_b: subject.twin.artistB,
        p_genre: subject.twin.genre,
        p_song_title: subject.twin.songTitle,
        p_listening_age: subject.twin.listeningAgeDecade,
        p_card_lang: subject.twin.lang,
      }),
    );
    const r = rows[0] ?? {};
    return {
      totalCards: Number(r.total_cards ?? 0),
      artistACount: Number(r.artist_a_count ?? 0),
      artistBCount: Number(r.artist_b_count ?? 0),
      artistBridgeCount: Number(r.artist_bridge_count ?? 0),
      genreCount: Number(r.genre_count ?? 0),
      songCount: Number(r.song_count ?? 0),
      listeningAgeCount: Number(r.listening_age_count ?? 0),
      lookingForMeCount: Number(r.looking_for_me_count ?? 0),
    };
  },

  async hasPlus(userId) {
    const row = check(
      await db()
        .from("plus_entitlements")
        .select("user_id")
        .eq("user_id", userId)
        .is("revoked_at", null)
        .maybeSingle(),
    );
    return Boolean(row);
  },

  async grantPlus(input: GrantPlusInput) {
    const now = new Date().toISOString();
    check(
      await db()
        .from("plus_entitlements")
        .upsert(
          {
            user_id: input.userId,
            provider: input.provider,
            provider_order_id: input.providerOrderId ?? null,
            provider_customer_id: input.providerCustomerId ?? null,
            amount_cents: input.amountCents ?? null,
            currency: input.currency ?? null,
            unlocked_at: now,
            revoked_at: null,
          },
          { onConflict: "user_id" },
        ),
    );
    check(
      await db()
        .from("submissions")
        .update({ plus_unlocked_at: now, updated_at: now })
        .eq("user_id", input.userId),
    );
  },

  async revokePlusByOrder(providerOrderId) {
    const now = new Date().toISOString();
    const rows = rowsOf<{ user_id: string }>(
      await db()
        .from("plus_entitlements")
        .update({ revoked_at: now })
        .eq("provider_order_id", providerOrderId)
        .is("revoked_at", null)
        .select("user_id"),
    );
    const userIds = rows.map((r) => String(r.user_id));
    if (userIds.length > 0) {
      check(
        await db()
          .from("submissions")
          .update({ plus_unlocked_at: null, updated_at: now })
          .in("user_id", userIds),
      );
    }
  },

  async hasWebhookEvent(webhookId) {
    const row = check(
      await db().from("webhook_events").select("webhook_id").eq("webhook_id", webhookId).maybeSingle(),
    );
    return Boolean(row);
  },

  async recordWebhookEvent(webhookId, provider, eventType) {
    const res = await db()
      .from("webhook_events")
      .insert({ webhook_id: webhookId, provider, event_type: eventType });
    if (res.error?.code === "23505") return false;
    check(res);
    return true;
  },

  async listClosestPicks(id) {
    const rows = rowsOf(await db().from("closest_picks").select("from_sub, to_sub").or(`from_sub.eq.${id},to_sub.eq.${id}`));
    return {
      outgoing: rows.filter((r) => r.from_sub === id).map((r) => String(r.to_sub)),
      incoming: rows.filter((r) => r.to_sub === id).map((r) => String(r.from_sub)),
    };
  },

  async insertClosestPick(from, to) {
    check(await db().from("closest_picks").upsert({ from_sub: from, to_sub: to }, { ignoreDuplicates: true }));
  },

  async deleteClosestPick(from, to) {
    check(await db().from("closest_picks").delete().eq("from_sub", from).eq("to_sub", to));
  },

  async deleteClosestPicksFor(id) {
    check(await db().from("closest_picks").delete().or(`from_sub.eq.${id},to_sub.eq.${id}`));
  },

  async insertClosestMatch(input: NewClosestMatch) {
    const result = await db()
      .from("closest_matches")
      .insert({ sub_a: input.subA, sub_b: input.subB, user_a: input.userA, user_b: input.userB, code: input.code })
      .select("*")
      .single();
    // 23505: the pair already has a row (both picked at the same moment, or matched before).
    if (result.error?.code === "23505") return null;
    return toClosestMatch(check(result));
  },

  async getClosestMatch(id) {
    const row = check(await db().from("closest_matches").select("*").eq("id", id).maybeSingle());
    return row ? toClosestMatch(row) : null;
  },

  async listClosestMatches(id) {
    const rows = rowsOf(
      await db()
        .from("closest_matches")
        .select("*")
        .or(`sub_a.eq.${id},sub_b.eq.${id}`)
        .order("created_at", { ascending: false }),
    );
    return rows.map(toClosestMatch);
  },

  async setClosestMatchStatus(id, status) {
    check(await db().from("closest_matches").update({ status }).eq("id", id));
  },

  async insertClosestReport(closestMatchId, reporterId, reason) {
    check(await db().from("reports").insert({ closest_match_id: closestMatchId, reporter_id: reporterId, reason }));
  },

  async getContacts(userId) {
    const rows = rowsOf(
      await db().from("contacts").select("platform, handle, is_preferred").eq("user_id", userId).order("created_at"),
    );
    return rows.map((r) => ({ platform: r.platform as Platform, handle: r.handle, isPreferred: r.is_preferred }));
  },

  async replaceContacts(userId, contacts: Contact[]) {
    check(await db().from("contacts").delete().eq("user_id", userId));
    if (contacts.length === 0) return;
    check(
      await db()
        .from("contacts")
        .insert(contacts.map((c) => ({ user_id: userId, platform: c.platform, handle: c.handle, is_preferred: c.isPreferred }))),
    );
  },

  async setContactNote(id, note) {
    check(await db().from("submissions").update({ contact_note: note, updated_at: new Date().toISOString() }).eq("id", id));
  },

  async insertMatch(input: NewMatch) {
    const row = check(
      await db()
        .from("matches")
        .insert({
          sub_a: input.subA,
          sub_b: input.subB,
          user_a: input.userA,
          user_b: input.userB,
          score: input.score,
          kind: input.kind,
          code: input.code,
          status: input.status,
          a_accepted: input.aAccepted,
          b_accepted: input.bAccepted,
          expires_at: input.expiresAt,
        })
        .select("*")
        .single(),
    );
    return toMatch(row);
  },

  async getMatch(id) {
    const row = check(await db().from("matches").select("*").eq("id", id).maybeSingle());
    return row ? toMatch(row) : null;
  },

  async getActiveMatchForUser(userId) {
    const rows = rowsOf(
      await db()
        .from("matches")
        .select("*")
        .or(`user_a.eq.${userId},user_b.eq.${userId}`)
        .in("status", ["pending", "revealed"])
        .order("created_at", { ascending: false })
        .limit(1),
    );
    return rows[0] ? toMatch(rows[0]) : null;
  },

  async updateMatch(id, patch: MatchPatch) {
    const row: Row = {};
    if (patch.status !== undefined) row.status = patch.status;
    if (patch.aAccepted !== undefined) row.a_accepted = patch.aAccepted;
    if (patch.bAccepted !== undefined) row.b_accepted = patch.bAccepted;
    check(await db().from("matches").update(row).eq("id", id));
  },

  async acceptMatchSide(id, side) {
    // Only patch the caller's own boolean so concurrent accepts never overwrite each other.
    const patch = side === "a" ? { a_accepted: true } : { b_accepted: true };
    const updated = rowsOf<{ a_accepted: boolean; b_accepted: boolean }>(
      await db()
        .from("matches")
        .update(patch)
        .eq("id", id)
        .eq("status", "pending")
        .select("a_accepted, b_accepted"),
    );
    const row = updated[0];
    if (!row) return null;
    if (row.a_accepted && row.b_accepted) {
      check(await db().from("matches").update({ status: "revealed" }).eq("id", id).eq("status", "pending"));
      return { revealed: true };
    }
    return { revealed: false };
  },

  async closeMatchIfStatus(id, status, allowedFrom) {
    const rows = rowsOf(
      await db().from("matches").update({ status }).eq("id", id).in("status", allowedFrom).select("id"),
    );
    return rows.length === 1;
  },

  async listOverdueMatches(now, limit) {
    const rows = rowsOf(
      await db()
        .from("matches")
        .select("*")
        .eq("status", "pending")
        .lt("expires_at", now)
        .order("expires_at")
        .limit(limit),
    );
    return rows.map(toMatch);
  },

  async listRecentMatches(limit) {
    const rows = rowsOf(await db().from("matches").select("*").order("created_at", { ascending: false }).limit(limit));
    return rows.map(toMatch);
  },

  async countOverview() {
    const count = async (table: "submissions" | "matches" | "closest_matches", column: string, value: string | boolean) => {
      const { count: n, error } = await db().from(table).select("id", { count: "exact", head: true }).eq(column, value);
      if (error) throw new Error(`Database error: ${error.message}`);
      return n ?? 0;
    };
    const [searching, matched, pending, revealed, declined, expired, reported, optedIn, active, ended, closestReported] =
      await Promise.all([
        count("submissions", "status", "searching"),
        count("submissions", "status", "matched"),
        ...(["pending", "revealed", "declined", "expired", "reported"] as const).map((s) => count("matches", "status", s)),
        count("submissions", "closest_opt_in", true),
        ...(["active", "ended", "reported"] as const).map((s) => count("closest_matches", "status", s)),
      ]);
    return {
      submissions: { searching, matched },
      matches: { pending, revealed, declined, expired, reported },
      closest: { optedIn, matches: { active, ended, reported: closestReported } },
    };
  },

  async pastPartnerIds(submissionId) {
    const rows = rowsOf(
      await db().from("matches").select("sub_a, sub_b").or(`sub_a.eq.${submissionId},sub_b.eq.${submissionId}`),
    );
    return rows.map((r) => (r.sub_a === submissionId ? r.sub_b : r.sub_a));
  },

  async insertReport(matchId, reporterId, reason) {
    check(await db().from("reports").insert({ match_id: matchId, reporter_id: reporterId, reason }));
  },

  async listReports(state, limit) {
    const query = db().from("reports").select("*");
    const rows = rowsOf(
      state === "open"
        ? await query.is("resolved_at", null).order("created_at").limit(limit)
        : await query.not("resolved_at", "is", null).order("resolved_at", { ascending: false }).limit(limit),
    );
    return rows.map(toReport);
  },

  async resolveReports(ids, resolution) {
    if (ids.length === 0) return;
    check(
      await db()
        .from("reports")
        .update({ resolved_at: new Date().toISOString(), resolution })
        .in("id", ids)
        .is("resolved_at", null),
    );
  },

  async listUserEmails() {
    // GoTrue caps listUsers at 1000 per page, and auth-js's nextPage parser
    // truncates multi-digit page numbers, so step page numbers ourselves.
    const PAGE = 1000;
    const all: UserEmail[] = [];
    for (let page = 1; ; page++) {
      const { data, error } = await db().auth.admin.listUsers({ page, perPage: PAGE });
      if (error) throw new Error(`Could not list users: ${error.message}`);
      for (const user of data.users) {
        const email = user.email?.trim();
        if (email) all.push({ email, createdAt: user.created_at });
      }
      if (data.users.length < PAGE) return all;
    }
  },

  async upsertFeedback(matchId, userId, wasTwin) {
    check(await db().from("feedback").upsert({ match_id: matchId, user_id: userId, was_twin: wasTwin }));
  },

  async deleteUser(userId) {
    // Deleting the auth user cascades to every table (see the migration).
    const { error } = await db().auth.admin.deleteUser(userId);
    if (error) throw new Error(`Could not delete user: ${error.message}`);
  },
};
