import Link from "next/link";
import { Guide, guideMetadata } from "@/components/Guide";
import { APP_NAME } from "@/lib/constants";

const SLUG = "audio-twin-city";
export const metadata = guideMetadata(SLUG);

export default function Page() {
  return (
    <Guide slug={SLUG}>
      <p>
        The place on your twin&rsquo;s location card is the clue people argue about most. It can name a city
        you&rsquo;ve never heard of, a city hours away from where you&rsquo;d expect, or a name your map app spells
        differently. Usually nothing is wrong. Here&rsquo;s what&rsquo;s going on and how to enter it.
      </p>

      <h2>&ldquo;Close to&rdquo; doesn&rsquo;t mean &ldquo;lives in&rdquo;</h2>
      <p>
        The card says your twin is <strong>close to</strong> a place. Someone in a suburb or a small town is often
        shown near the nearest bigger city instead. So &ldquo;close to Manchester&rdquo; can mean Salford, Stockport or
        a village outside it.
      </p>
      <p>
        That&rsquo;s why {APP_NAME} matches on distance, not on the name: anyone within about 25 km of the place on the
        card counts as a full match on location, and within 100 km as half. So when you enter{" "}
        <strong>your own city</strong>, pick where you actually live. A neighbouring town still matches.
      </p>

      <h2>The name is in your app&rsquo;s language</h2>
      <p>
        Wrapped writes the place in the language your Spotify app uses. Your twin might see &ldquo;Vienna&rdquo; while
        you see &ldquo;Wien&rdquo;, or &ldquo;Milano&rdquo; instead of &ldquo;Milan&rdquo;, &ldquo;Lucerna&rdquo;
        instead of &ldquo;Luzern&rdquo;. Our city search knows the names of each place in many languages, so type
        it the way your card shows it and pick the suggestion. The match uses the location, so the spelling never
        matters after that.
      </p>

      <h2>&ldquo;City&rdquo; in the name</h2>
      <p>
        Some places are written with &ldquo;City&rdquo; and some without, depending on who&rsquo;s writing:
        &ldquo;Marikina City&rdquo; or &ldquo;Marikina&rdquo;, &ldquo;Pasig&rdquo; or &ldquo;Pasig City&rdquo;,
        &ldquo;Kuwait City&rdquo; or &ldquo;Kuwait&rdquo;. Search either way. Both find the same place.
      </p>

      <h2>When your city won&rsquo;t show up</h2>
      <p>Try these in order:</p>
      <ol>
        <li>
          <strong>Type just the start</strong> of the name, like &ldquo;Marik&rdquo;, and look through the suggestions.
          Small typos are forgiven too.
        </li>
        <li>
          <strong>Add the country</strong> after a comma, like &ldquo;San Jose, Costa Rica&rdquo;, when a name exists
          in several countries.
        </li>
        <li>
          <strong>Check the region.</strong> Same-named towns in one country show their state or region, like
          &ldquo;Lisbon, OH, United States&rdquo;.
        </li>
        <li>
          <strong>Pick the nearest town that is listed.</strong> Our list covers every place with about 500 or more
          people. Since matching works on distance, the nearest listed town works just as well.
        </li>
      </ol>

      <h2>When the screenshot was read wrong</h2>
      <p>
        Long names can wrap onto two lines on the card, and the reader can split them, like &ldquo;San Pedro&rdquo; and
        &ldquo;Sula&rdquo; for San Pedro Sula. If the suggested place looks wrong, clear the field and type the name
        from your screenshot yourself.
      </p>

      <h2>Does a far-away place mean the twin is wrong?</h2>
      <p>
        Not necessarily. Your twin&rsquo;s card describes them, not you, so it&rsquo;s normal for their place to be in
        another city or even another country. What matters for finding each other is that your details fit their card
        and theirs fit yours. See <Link href="/guides/what-is-a-spotify-audio-twin">what the audio twin is</Link> for
        how the two cards fit together.
      </p>
    </Guide>
  );
}
