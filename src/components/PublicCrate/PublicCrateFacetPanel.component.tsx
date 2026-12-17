import styles from "./PublicCrate.module.css";

type PublicCrateFacetPanelProps = {
  intro: string;
  facetKeywords: readonly string[];
};

export const PublicCrateFacetPanel = ({
  intro,
  facetKeywords,
}: PublicCrateFacetPanelProps) => (
  <section
    className={styles.seoPanel}
    aria-labelledby="public-crate-about-heading"
  >
    <h2 className={styles.seoPanelTitle} id="public-crate-about-heading">
      About this crate
    </h2>
    <p className={styles.seoPanelIntro}>{intro}</p>
    {facetKeywords.length > 0 ? (
      <ul className={styles.facetPillRow} aria-label="Collection keywords">
        {facetKeywords.map((label) => (
          <li key={label}>
            <span className={styles.facetTag}>{label}</span>
          </li>
        ))}
      </ul>
    ) : null}
  </section>
);
