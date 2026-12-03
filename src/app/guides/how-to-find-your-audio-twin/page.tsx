import Link from "next/link";
import { Guide, guideMetadata } from "@/components/Guide";
import { APP_NAME } from "@/lib/constants";

const SLUG = "how-to-find-your-audio-twin";
export const metadata = guideMetadata(SLUG);

export default function Page() {
  return (
    <Guide slug={SLUG}>
      <p>
        Finding your audio twin takes about a minute once you have the two screenshots. Most problems come from a
        cropped screenshot or one detail typed slightly differently, so here&rsquo;s how to get it right the first
        time.
      </p>

      <h2>1. Find the twin stories in Wrapped</h2>
      <p>
        Open Wrapped in the Spotify app and tap through until you reach your audio twin. There are two stories in a
        row:
      </p>
      <ul>
        <li>
          the <strong>location card</strong>, starting &ldquo;Your audio twin is close to&rdquo;, with their age,
          star sign, when they usually listen and when they joined Spotify;
        </li>
        <li>
          the <strong>connection card</strong>, &ldquo;How you&rsquo;re connected&rdquo;, with the artist path and a
          couple of other things you share.
        </li>
      </ul>
      <p>
        If you already tapped past them, go back into Wrapped from the Spotify app and swipe to the same spot. Holding
        your finger on the screen pauses a story, which makes screenshotting easier.
      </p>

      <h2>2. Screenshot both cards</h2>
      <p>Either of these works:</p>
      <ul>
        <li>
          <strong>A normal screenshot</strong> while the story is paused.
        </li>
        <li>
          <strong>&ldquo;Share this story&rdquo;</strong> and save the image. The shared version has a slightly
          different layout, and {APP_NAME} reads that one too.
        </li>
      </ul>
      <p>A few things make the text read cleanly:</p>
      <ul>
        <li>Wait until the animation finishes, so all the text is on screen.</li>
        <li>Don&rsquo;t crop. The headings (&ldquo;Your audio twin is close to&rdquo;) tell us which card is which.</li>
        <li>Keep the screenshot in the language your Spotify app uses. Translated cards are fine.</li>
      </ul>

      <h2>3. Upload them and check every field</h2>
      <p>
        On <Link href="/find">Find my twin</Link>, add both screenshots. They&rsquo;re read{" "}
        <strong>on your phone</strong>, and the images are never uploaded. Then you&rsquo;ll see what we read next to
        each field. Anything we weren&rsquo;t sure about is outlined in yellow.
      </p>
      <p>
        Take ten seconds to compare each field with your screenshot. Some details have to be{" "}
        <strong>exactly</strong> right, or your twin can&rsquo;t be found:
      </p>
      <ul>
        <li>
          <strong>Age and star sign</strong> must match exactly.
        </li>
        <li>
          <strong>Joined Spotify</strong> must match exactly, if the card shows it.
        </li>
      </ul>
      <p>Other details help confirm the match but are more forgiving:</p>
      <ul>
        <li>
          <strong>The place.</strong> Being within about 25 km counts fully, within 100 km counts half. See{" "}
          <Link href="/guides/audio-twin-city">why the city can look wrong</Link> if yours won&rsquo;t show up.
        </li>
        <li>
          <strong>The artist path, genre and listening age</strong>, which should be the same on both of your cards.
        </li>
        <li>
          <strong>Usually listens</strong>, where a neighbouring time of day still gets some credit.
        </li>
      </ul>

      <h2>4. Tell us about you</h2>
      <p>
        Your twin&rsquo;s card describes you, so we need the same details about you: your birthday (we keep only your
        age and star sign, never the date), your city, when you joined Spotify and when you usually listen. If
        you&rsquo;re not sure about the join date or listening time, choose &ldquo;Not sure&rdquo;. A wrong guess
        hurts more than leaving it out.
      </p>
      <p>
        <strong>Not sure when you joined?</strong> Search your inbox for the welcome email Spotify sent when you
        signed up. Its date is your join month. If you only remember the year, give just the year.
      </p>

      <h2>5. Choose how your twin can reach you</h2>
      <p>
        Add one or more handles, like Instagram, TikTok or your Spotify profile, and star the one you check most. Only
        your match ever sees them, and only after you&rsquo;re matched. Avoid putting a phone number unless
        you&rsquo;re comfortable with a stranger having it.
      </p>

      <h2>6. Wait for your twin, and share the idea</h2>
      <p>
        If your twin is already on {APP_NAME}, you&rsquo;ll be matched straight away. If not, your card keeps
        searching and we match you the moment they join. Matching needs both of you, so sharing the site where people
        post their Wrapped is the best way to reach your twin.
      </p>
      <p>
        While you wait, legal adults can optionally turn on <strong>closest listeners</strong> to discover music fans
        whose Wrapped cards come closest to yours. They&rsquo;re clearly marked &ldquo;Not Twin&rdquo;, and social
        handles and shared Wrapped music are only revealed when both listeners mutually opt in to connect.
      </p>
    </Guide>
  );
}
