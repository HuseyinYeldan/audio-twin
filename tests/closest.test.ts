// "Closest listeners": scoring, free discovery, consent-based matches,
// Music-Taste Overlap Discovery, Taste Rarity, and pick/match flows against memory repo.
import { beforeEach, describe, expect, it } from "vitest";
import {
  buildClosestMessage,
  cardMusic,
  closeness,
  distanceLabel,
  isClosestCandidate,
  listenerMusic,
  musicInCommon,
  musicOverlap,
  MAX_OPEN_PICKS,
} from "@/lib/closest";
import type { SelfDetails, TwinCard } from "@/lib/types";
import {
  endClosestMatch,
  getClosestView,
  pickClosest,
  setClosestOptIn,
  setHideAvatar,
  unpickClosest,
} from "@/server/closest";
import { getRepo } from "@/server/repo";
import { getStatusView } from "@/server/service";
import { ANTWERP, ISTANBUL, LEUVEN, twinCard, twinSelf, youCard, youSelf } from "./helpers";

beforeEach(() => {
  const store = (globalThis as { __twinFinderMemory?: Record<string, unknown> }).__twinFinderMemory;
  if (store) {
    for (const key of ["submissions", "contacts", "matches", "feedback", "closestMatches", "plusEntitlements"]) {
      (store[key] as Map<string, unknown> | undefined)?.clear();
    }
    (store.webhookEvents as Set<string> | undefined)?.clear();
    store.reports = [];
    store.closestPicks = [];
    store.closestReports = [];
  }
});

/** A card about someone else entirely, so nobody here is anyone's twin. */
const elsewhere: TwinCard = { ...twinCard, age: 60, sign: "aries", city: ANTWERP, joinYear: null, joinMonth: null };

async function addUser(
  userId: string,
  self: SelfDetails,
  twin: TwinCard,
  optIn = true,
  plus = false,
  avatarUrl: string | null = `https://lh3.googleusercontent.com/a/${userId}`,
) {
  const repo = getRepo();
  await repo.replaceContacts(userId, [{ platform: "instagram", handle: `${userId}.ig`, isPreferred: true }]);
  const sub = await repo.insertSubmission({
    userId,
    self,
    twin,
    editedFields: [],
    autoReveal: false,
    contactNote: null,
    avatarUrl,
    ocrRaw: null,
  });
  if (plus) await repo.grantPlus({ userId, provider: "polar", providerOrderId: `ord-${userId}` });
  if (optIn) await setClosestOptIn(userId, true);
  return sub;
}

/** Close to "your" card (26, Gemini, Brussels) but not a twin: 27, Gemini, Leuven. */
const nearYourCard: SelfDetails = { ...twinSelf, age: 27, city: LEUVEN, joinYear: null, joinMonth: null };

describe("closeness", () => {
  it("scores an exact fit 100 and drops with age, sign and distance", () => {
    expect(closeness(twinSelf, youCard).score).toBe(100);
    const near = closeness(nearYourCard, youCard);
    expect(near.ageOk).toBe(false);
    expect(near.signOk).toBe(true);
    expect(near.score).toBeLessThan(100);
    expect(near.score).toBeGreaterThan(closeness({ ...nearYourCard, sign: "leo" }, youCard).score);
    expect(near.score).toBeGreaterThan(closeness({ ...nearYourCard, city: ISTANBUL }, youCard).score);
  });

  it("lists only adults within a few years of the card's age", () => {
    expect(isClosestCandidate(nearYourCard, youCard)).toBe(true);
    expect(isClosestCandidate({ ...nearYourCard, age: 30 }, youCard)).toBe(false);
    expect(isClosestCandidate({ ...nearYourCard, age: 17 }, { ...youCard, age: 18 })).toBe(false);
    // Three years off, another sign and far away is not close.
    expect(isClosestCandidate({ ...nearYourCard, age: 29, sign: "leo", city: ISTANBUL }, youCard)).toBe(false);
  });

  it("gives distance as a band, never a city", () => {
    expect(distanceLabel(3, "Brussels")).toBe("within 25 km of Brussels");
    expect(distanceLabel(80, "Brussels")).toBe("within 100 km of Brussels");
    expect(distanceLabel(337, "Brussels")).toBe("about 350 km from Brussels");
    expect(distanceLabel(2200, "Brussels")).toBe("over 1,000 km from Brussels");
  });
});

describe("music on a closest match", () => {
  it("reads the music off a card, and nothing when there's none", () => {
    expect(cardMusic(youCard, "night")).toEqual({
      artistPath: ["Paper Moths", "Velvet Coast"],
      genre: "Shoegaze",
      song: null,
      listeningAge: 30,
      listenTime: "night",
    });
    const bare = { ...youCard, artistA: null, artistB: null, genre: null, listeningAgeDecade: null };
    expect(cardMusic(bare, "night")).toBeNull();
  });

  it("finds artists and a genre both cards mention", () => {
    const theirs: TwinCard = { ...elsewhere, artistA: "velvet  coast", artistB: "Other", genre: "shoegaze", songArtist: "Paper Moths" };
    expect(musicInCommon(youCard, theirs)).toEqual(["velvet  coast", "Paper Moths", "shoegaze"]);
    // Genres are translated, so another language doesn't count.
    expect(musicInCommon(youCard, { ...theirs, lang: "de" })).toEqual(["velvet  coast", "Paper Moths"]);
    expect(buildClosestMessage("CLOSE-1234", "TwinFinder", ["Paper Moths"])).toContain("we both like Paper Moths");
  });

  it("scores music overlap across artists, genre, song, and listening age", () => {
    const theirs: TwinCard = {
      ...elsewhere,
      artistA: "Paper Moths",
      artistB: "Other",
      genre: "Shoegaze",
      listeningAgeDecade: 30,
    };
    const overlap = musicOverlap(youCard, theirs);
    expect(overlap.hasCoreMatch).toBe(true);
    expect(overlap.score).toBe(85);
    expect(overlap.tags).toEqual(["Paper Moths", "Shoegaze", "30s listening age"]);

    const decadeOnly: TwinCard = {
      ...elsewhere,
      artistA: "Nobody",
      artistB: "Else",
      genre: "Jazz",
      listeningAgeDecade: 30,
    };
    expect(musicOverlap(youCard, decadeOnly).hasCoreMatch).toBe(false);
  });
});

describe("closest listeners (demo store)", () => {
  it("shows free users full closest and music lists and allows match requests", async () => {
    await addUser("demo-alex", youSelf, youCard, false, false);
    const sam = await addUser("demo-sam", nearYourCard, elsewhere, true, true);
    for (let i = 0; i < 10; i += 1) {
      await addUser(`demo-near-${i}`, nearYourCard, elsewhere);
    }

    expect((await getClosestView("demo-alex")).state).toBe("off");
    await setClosestOptIn("demo-alex", true);
    const freeView = await getClosestView("demo-alex");
    if (freeView.state !== "on") throw new Error("expected on");
    expect(freeView.isPlus).toBe(false);
    expect(freeView.people).toHaveLength(11);
    expect(freeView.people.find((person) => person.id === sam.id)).toMatchObject({
      id: sam.id,
      age: nearYourCard.age,
      avatarUrl: "https://lh3.googleusercontent.com/a/demo-sam",
    });
    expect(freeView.musicMatches.length).toBeGreaterThan(0);
    expect(freeView.maxPicks).toBe(MAX_OPEN_PICKS);
    expect((await pickClosest("demo-alex", sam.id)).ok).toBe(true);
  });

  it("keeps music overlap, rarity stats, and legacy supporter badges for past buyers", async () => {
    await addUser("demo-alex", youSelf, youCard, true, true);
    await addUser("demo-sam", nearYourCard, elsewhere, true, true);
    await addUser("demo-robin", { ...nearYourCard, age: 26 }, elsewhere, false, false);

    const view = await getClosestView("demo-alex");
    if (view.state !== "on") throw new Error("expected on");
    expect(view.isPlus).toBe(true);
    expect(view.people).toHaveLength(1);
    expect(view.people[0]).toMatchObject({
      age: 27,
      sign: "gemini",
      signOk: true,
      distance: "within 25 km of Brussels",
      isSupporter: true,
    });
    expect(view.people[0].youFit).toBeUndefined();
    // Lists show their card's music, so people can decide, but never contacts, city or listening habits.
    const text = JSON.stringify(view.people);
    expect(text).toContain("Paper Moths");
    expect(text).not.toContain("demo-sam.ig");
    expect(text).not.toContain("Leuven");
    expect(text).not.toContain("listeningAge");
    expect(text).not.toContain("listenTime");

    // Music-taste overlap finds shared artists/genre/listening-age tags.
    expect(view.musicMatches).toHaveLength(1);
    expect(view.musicMatches[0].musicTags).toContain("Paper Moths");
    expect(view.rarity.totalCards).toBe(3);
  });

  it("lets free users match back and reveals contacts only after mutual consent", async () => {
    await addUser("demo-alex", youSelf, youCard, true, true);
    // Sam is FREE (plus = false), and Sam's card fits Alex.
    const sam = await addUser(
      "demo-sam",
      nearYourCard,
      { ...elsewhere, age: 24, sign: "sagittarius", city: ISTANBUL },
      true,
      false,
    );
    const alex = await getRepo().getSubmissionByUser("demo-alex");

    expect(await pickClosest("demo-alex", sam.id)).toEqual({ ok: true, matched: false });
    const samView = await getClosestView("demo-sam");
    if (samView.state !== "on") throw new Error("expected on");
    expect(samView.isPlus).toBe(false);
    // Sam sees Alex under Picked you with Supporter badge, and can match back for FREE!
    expect(samView.pickedMe.map((p) => p.id)).toEqual([alex!.id]);
    expect(samView.pickedMe[0].isSupporter).toBe(true);
    expect(samView.pickedMe[0].youFit).toBe(closeness(nearYourCard, youCard).score);
    expect(JSON.stringify(samView)).not.toContain("demo-alex.ig");

    expect(await pickClosest("demo-sam", alex!.id)).toEqual({ ok: true, matched: true });
    const alexView = await getClosestView("demo-alex");
    if (alexView.state !== "on") throw new Error("expected on");
    expect(alexView.matches).toHaveLength(1);
    expect(alexView.matches[0].contacts.map((c) => c.display)).toEqual(["@demo-sam.ig"]);
    expect(alexView.matches[0].code).toMatch(/^CLOSE-\d{4}$/);
    expect(alexView.matches[0].person.closeness).toBe(closeness(nearYourCard, youCard).score);
    expect(alexView.matches[0].person.youFit).toBe(closeness(youSelf, sam.twin).score);
    expect(alexView.matches[0].music?.artistPath).toEqual(["Paper Moths", "Velvet Coast"]);
    expect(alexView.matches[0].inCommon).toEqual(["Paper Moths", "Velvet Coast", "Shoegaze"]);
    expect(alexView.people).toHaveLength(0);

    // Free user Sam ALSO keeps seeing their active match.
    const samAfter = await getClosestView("demo-sam");
    if (samAfter.state !== "on") throw new Error("expected on");
    expect(samAfter.matches).toHaveLength(1);

    // The twin search carries on: a closest match isn't a twin match.
    const status = await getStatusView("demo-alex");
    expect(status.state).toBe("searching");
    if (status.state === "searching") expect(status.closest).toMatchObject({ on: true, isPlus: true, matched: 1 });
  });

  it("never lists a pair again after an unmatch", async () => {
    await addUser("demo-alex", youSelf, youCard, true, true);
    const sam = await addUser("demo-sam", nearYourCard, elsewhere, true, false);
    const alex = (await getRepo().getSubmissionByUser("demo-alex"))!;
    expect(await pickClosest("demo-alex", sam.id)).toEqual({ ok: true, matched: false });
    expect(await pickClosest("demo-sam", alex.id)).toEqual({ ok: true, matched: true });
    const view = await getClosestView("demo-alex");
    if (view.state !== "on") throw new Error("expected on");
    expect((await endClosestMatch("demo-alex", view.matches[0].id)).ok).toBe(true);

    const after = await getClosestView("demo-alex");
    if (after.state !== "on") throw new Error("expected on");
    expect(after.matches).toHaveLength(0);
    expect(after.people).toHaveLength(0);
    expect((await pickClosest("demo-alex", sam.id)).ok).toBe(false);
  });

  it("leaves every list and drops requests when turned off", async () => {
    await addUser("demo-alex", youSelf, youCard, true, true);
    const sam = await addUser("demo-sam", nearYourCard, elsewhere, true, false);
    await pickClosest("demo-alex", sam.id);
    await setClosestOptIn("demo-sam", false);

    const view = await getClosestView("demo-alex");
    if (view.state !== "on") throw new Error("expected on");
    expect(view.people).toHaveLength(0);
    expect(view.openPicks).toBe(0);
    expect((await pickClosest("demo-alex", sam.id)).ok).toBe(false);
  });

  it("is for adults only", async () => {
    await addUser("demo-alex", { ...youSelf, age: 16 }, youCard, false, true);
    expect((await setClosestOptIn("demo-alex", true)).ok).toBe(false);
    expect((await getClosestView("demo-alex")).state).toBe("not_allowed");
    const status = await getStatusView("demo-alex");
    if (status.state === "searching") expect(status.closest.allowed).toBe(false);
  });

  it("refuses ineligible targets, caps free requests at 25, and revokes legacy supporter records", async () => {
    const repo = getRepo();
    await addUser("demo-alex", youSelf, youCard, true, false);
    const farNoMusic = await addUser(
      "far",
      { ...nearYourCard, age: 40 },
      { ...elsewhere, artistA: "Unrelated A", artistB: "Unrelated B", genre: "Classical", songTitle: null },
    );
    expect((await pickClosest("demo-alex", farNoMusic.id)).ok).toBe(false);

    const people = [];
    for (let i = 0; i <= MAX_OPEN_PICKS; i += 1) {
      people.push(await addUser(`near-${i}`, nearYourCard, elsewhere));
    }
    for (const p of people.slice(0, MAX_OPEN_PICKS)) {
      expect((await pickClosest("demo-alex", p.id)).ok).toBe(true);
    }
    expect((await pickClosest("demo-alex", people[MAX_OPEN_PICKS].id)).ok).toBe(false);
    await unpickClosest("demo-alex", people[0].id);
    expect((await pickClosest("demo-alex", people[MAX_OPEN_PICKS].id)).ok).toBe(true);

    // Webhook idempotency + order refund revokes Plus cleanly.
    expect(await repo.recordWebhookEvent("wh_1", "polar", "order.paid")).toBe(true);
    expect(await repo.recordWebhookEvent("wh_1", "polar", "order.paid")).toBe(false);
    await repo.revokePlusByOrder("ord-demo-alex");
    expect(await repo.hasPlus("demo-alex")).toBe(false);
  });

  it("shows avatars to all viewers while respecting the listener's hideAvatar opt-out", async () => {
    await addUser("demo-alex", youSelf, youCard, true, true);
    const sam = await addUser("demo-sam", nearYourCard, elsewhere, true, false);
    const alex = (await getRepo().getSubmissionByUser("demo-alex"))!;

    // Plus user Alex sees Sam's avatar URL.
    const alexView = await getClosestView("demo-alex");
    if (alexView.state !== "on") throw new Error("expected on");
    expect(alexView.people[0].avatarUrl).toBe("https://lh3.googleusercontent.com/a/demo-sam");

    // Sam sees Alex's avatar in Picked you without needing an entitlement.
    await pickClosest("demo-alex", sam.id);
    const samView = await getClosestView("demo-sam");
    if (samView.state !== "on") throw new Error("expected on");
    expect(samView.pickedMe[0].id).toBe(alex.id);
    expect(samView.pickedMe[0].avatarUrl).toBe("https://lh3.googleusercontent.com/a/demo-alex");
    expect(JSON.stringify(samView)).toContain("googleusercontent.com");

    // Turning on hideAvatar removes the avatar for every viewer.
    await setHideAvatar("demo-alex", true);
    const samAfterHide = await getClosestView("demo-sam");
    if (samAfterHide.state !== "on") throw new Error("expected on");
    expect(samAfterHide.pickedMe[0].avatarUrl).toBeNull();
    await setHideAvatar("demo-alex", false);

    // Once Sam matches back, the revealed match includes Alex's avatar.
    await pickClosest("demo-sam", alex.id);
    const samMatched = await getClosestView("demo-sam");
    if (samMatched.state !== "on") throw new Error("expected on");
    expect(samMatched.matches[0].person.avatarUrl).toBe("https://lh3.googleusercontent.com/a/demo-alex");

    // Turning on hideAvatar removes Alex's avatar immediately.
    await setHideAvatar("demo-alex", true);
    const afterHide = await getClosestView("demo-sam");
    if (afterHide.state !== "on") throw new Error("expected on");
    expect(afterHide.matches[0].person.avatarUrl).toBeNull();

    // Syncing a refreshed Google avatar updates the stored URL.
    await getRepo().syncAvatarUrl("demo-alex", "https://lh3.googleusercontent.com/a/demo-alex-v2=s96-c");
    await setHideAvatar("demo-alex", false);
    const afterSync = await getClosestView("demo-sam");
    if (afterSync.state !== "on") throw new Error("expected on");
    expect(afterSync.matches[0].person.avatarUrl).toBe("https://lh3.googleusercontent.com/a/demo-alex-v2=s96-c");
  });
});

describe("listenerMusic", () => {
  const mine = { ...youCard, artistA: "Paper Moths", artistB: "Velvet Coast", genre: "Shoegaze", songTitle: "Glow", lang: "en" };

  it("lists their card's music and marks what's on mine too", () => {
    const music = listenerMusic(mine, { ...twinCard, artistA: "Velvet Coast", artistB: "Neon Harbor", genre: "Dream pop", songTitle: "glow", songArtist: "Mira", lang: "en" });
    expect(music?.artistPath).toEqual([
      { name: "Velvet Coast", shared: true },
      { name: "Neon Harbor", shared: false },
    ]);
    expect(music?.genre).toEqual({ name: "Dream pop", shared: false });
    expect(music?.song).toEqual({ name: "glow", artist: "Mira", shared: true });
  });

  it("only counts a genre as shared in the same language, and skips empty cards", () => {
    expect(listenerMusic(mine, { ...twinCard, genre: "Shoegaze", lang: "de" })?.genre?.shared).toBe(false);
    const empty = { ...twinCard, artistA: null, artistB: null, genre: null, songTitle: null };
    expect(listenerMusic(mine, empty)).toBeNull();
  });
});
