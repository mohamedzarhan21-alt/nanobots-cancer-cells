import { useTranslation } from "react-i18next";

type Kind = "grade" | "stage";
const LEVELS = [1, 2, 3, 4] as const;

/** Four segments; the number of filled segments and their color both show the level. */
export function SeverityMeter({ kind, level }: { kind: Kind; level: number }) {
  const { t } = useTranslation();
  return (
    <div className="meter" role="img" aria-label={t(`imaging.severity.${kind}.${level}.name`)}>
      {LEVELS.map((step) => (
        <span key={step} className="meter__seg" data-on={step <= level} style={step <= level ? { background: `var(--lv${level})` } : undefined} />
      ))}
    </div>
  );
}

/** Explains every grade or stage color; the current level is highlighted. */
export function SeverityLegend({ kind, active }: { kind: Kind; active: number | null }) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby={`sev-${kind}`}>
      <h3 id={`sev-${kind}`} className="legend__title">{t(`imaging.severity.${kind}.title`)}</h3>
      <ul className="legend__list">
        {LEVELS.map((level) => (
          <li key={level} className="legend__item" data-active={level === active}>
            <span className="meter meter--small" aria-hidden="true">
              {LEVELS.map((step) => (
                <span key={step} className="meter__seg" data-on={step <= level} style={step <= level ? { background: `var(--lv${level})` } : undefined} />
              ))}
            </span>
            <span>
              <strong>{t(`imaging.severity.${kind}.${level}.name`)}</strong>
              <small>{t(`imaging.severity.${kind}.${level}.hint`)}</small>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
