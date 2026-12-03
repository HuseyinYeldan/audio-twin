import Link from "next/link";
import { Guide, guideMetadata } from "@/components/Guide";
import { APP_NAME } from "@/lib/constants";

const SLUG = "what-is-a-spotify-audio-twin";
export const metadata = guideMetadata(SLUG);

export default function Page() {
  return (
    <Guide slug={SLUG}>
      <p>
        Somewhere in this year&rsquo;s Wrapped, after your top songs and artists, Spotify introduces you to your{" "}
        <strong>audio twin</strong>: another listener whose taste lines up unusually well with yours. You don&rsquo;t
        get a name or a profile. You get a handful of clues, spread over two story cards, and that&rsquo;s it. This
        guide goes through what those clues mean and what they can and can&rsquo;t tell you.
      </p>

      <h2>The two twin cards</h2>
      <p>The audio twin shows up as two stories in Wrapped. Each has a different job.</p>
      <p>
        <strong>The location card</strong> starts with &ldquo;Your audio twin is close to&rdquo; and a place, like
        &ldquo;Brussels, Belgium&rdquo;. Under it are four facts about your twin:
      </p>
      <ul>
        <li>
          <strong>Age:</strong> how old they are, as a single number.
        </li>
        <li>
          <strong>Star sign:</strong> worked out from their birthday.
        </li>
        <li>
          <strong>Usually listens:</strong> the part of the day they play the most music, from early morning to late
          night.
        </li>
        <li>
          <strong>Joined Spotify:</strong> the month and year they signed up.
        </li>
      </ul>
      <p>
        <strong>The connection card</strong>, &ldquo;How you&rsquo;re connected&rdquo;, is about the music you share.
        It always shows an <em>artist path</em>, a line like &ldquo;you two hop from one artist to another
        without missing a beat&rdquo;. It also picks a couple of these:
      </p>
      <ul>
        <li>a top genre you both have,</li>
        <li>how many of your top artists are the same,</li>
        <li>a song you both played more than a certain number of times,</li>
        <li>your listening age, the decade your taste sounds like it comes from.</li>
      </ul>
      <p>
        Which of those you get varies from person to person, so don&rsquo;t worry if a friend&rsquo;s card shows
        different ones.
      </p>

      <h2>What the card tells you about your twin, and about you</h2>
      <p>
        Here&rsquo;s the part most people miss. The location card describes <strong>your twin</strong>: their age,
        their sign, where they are. But your twin got a card too, and theirs describes <strong>you</strong>. If
        you&rsquo;re 24, a Leo, near Lisbon, joined in 2016 and mostly listen in the evening, that is roughly what your
        twin is looking at right now.
      </p>
      <p>
        The connection card is different: it&rsquo;s about what you share, so both of you see the same artists, genre
        and song. That symmetry is what makes it possible to find each other. It&rsquo;s exactly how {APP_NAME} matches
        people: your details have to fit their card, their details have to fit yours, and the music on both cards
        should agree.
      </p>

      <h2>What it doesn&rsquo;t tell you</h2>
      <ul>
        <li>
          <strong>Who they are.</strong> There&rsquo;s no name, username or photo, and Spotify doesn&rsquo;t offer a
          way to message them.
        </li>
        <li>
          <strong>Exactly where they live.</strong> &ldquo;Close to&rdquo; means near that place, not necessarily in
          it. Our{" "}
          <Link href="/guides/audio-twin-city">guide to the twin&rsquo;s city</Link> explains why it can look off.
        </li>
        <li>
          <strong>How they were picked.</strong> Spotify hasn&rsquo;t published exactly how it chooses a twin. From
          the cards it clearly leans on shared artists, genres and songs, so think of it as &ldquo;the listener whose
          year sounded most like yours&rdquo;, not a personality match.
        </li>
      </ul>

      <h2>Is my audio twin a real person?</h2>
      <p>
        Wrapped presents your twin as a real listener, and the details are specific enough (an exact age, sign, join
        month and nearby place) that they read like one person rather than an average. What isn&rsquo;t guaranteed is
        that your twin is looking for you, or uses any site outside Spotify at all.
      </p>

      <h2>Can I find them?</h2>
      <p>
        Only if they want to be found too. That&rsquo;s the idea behind {APP_NAME}: you upload your two cards and a few
        details about yourself, and when your twin does the same, the cards fit together and we match you. Neither of
        you sees the other&rsquo;s handles until you both say yes. If your twin hasn&rsquo;t joined yet, your card keeps
        searching.
      </p>
      <p>
        Ready to try? Our <Link href="/guides/how-to-find-your-audio-twin">step-by-step guide</Link> shows how to get
        clean screenshots of both cards.
      </p>
    </Guide>
  );
}
