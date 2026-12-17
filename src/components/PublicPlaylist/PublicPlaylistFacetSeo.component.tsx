import classNames from "classnames";
import accessibilityStyles from "src/styles/modules/accessibility.module.css";
import styles from "./PublicPlaylist.module.css";

type PublicPlaylistFacetSeoProps = {
  intro: string;
  facetKeywords: readonly string[];
  className?: string;
  headingId: string;
};

export const PublicPlaylistFacetSeo = ({
  intro,
  facetKeywords,
  className,
  headingId,
}: PublicPlaylistFacetSeoProps) => (
  <section
    className={classNames(styles.facetSeo, className)}
    aria-labelledby={headingId}
    data-testid="fmdPublicPlaylistFacetSeo"
  >
    <h2 className={accessibilityStyles.visuallyHidden} id={headingId}>
      About this playlist
    </h2>
    <p className={styles.facetSeoIntro}>{intro}</p>
    {facetKeywords.length > 0 ? (
      <ul className={styles.facetPillRow} aria-label="Playlist keywords">
        {facetKeywords.map((label) => (
          <li key={label}>
            <span className={styles.facetTag}>{label}</span>
          </li>
        ))}
      </ul>
    ) : null}
  </section>
);
