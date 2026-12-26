import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { lazy, Suspense, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import { useReducedMotion, usePageTitle } from "../app/hooks";
import { canRender3D } from "../three/canRender3D";

const HeroScene = lazy(() => import("../three/HeroScene"));

/** Still image used when 3D is unavailable or motion is reduced. */
function HeroStill() {
  const spots = [
    [60, 70, 16], [150, 40, 12], [250, 90, 18], [330, 50, 11], [90, 170, 14],
    [210, 160, 20], [310, 190, 13], [150, 250, 15], [260, 270, 12], [60, 280, 17],
  ];
  return (
    <svg className="hero__still" viewBox="0 0 400 320" aria-hidden="true">
      {spots.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="var(--c-healthy)" opacity="0.5" />
      ))}
      {[[280, 140], [300, 160], [265, 165], [290, 125]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="13" fill="var(--c-cancer)" />
      ))}
      {[[200, 150], [225, 138], [182, 170], [240, 160]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="4" fill="var(--c-bot)" />
      ))}
    </svg>
  );
}

export function HomePage() {
  const { t } = useTranslation();
  usePageTitle(t("home.pageTitle"));
  const reduced = useReducedMotion();
  const show3D = useMemo(() => !reduced && canRender3D(), [reduced]);
  const steps = ["choose", "start", "read"] as const;

  return (
    <div className="home">
      <section className="hero">
        <div className="hero__stage" aria-hidden="true">
          {show3D ? (
            <Suspense fallback={<HeroStill />}>
              <HeroScene />
            </Suspense>
          ) : (
            <HeroStill />
          )}
        </div>
        <div className="hero__copy">
          <p className="eyebrow reveal" style={{ ["--i" as string]: 0 }}>{t("home.eyebrow")}</p>
          <h1 className="hero__title reveal" style={{ ["--i" as string]: 1 }}>{t("home.title")}</h1>
          <p className="hero__lead reveal" style={{ ["--i" as string]: 2 }}>{t("home.lead")}</p>
          <div className="cluster reveal" style={{ ["--i" as string]: 3 }}>
            <Link to="/simulation" className="btn btn--primary btn--lg">
              {t("home.cta")}
              <ArrowRight size={22} aria-hidden="true" className="flip-rtl" />
            </Link>
          </div>
        </div>
      </section>

      <section className="steps" aria-labelledby="steps-title">
        <h2 id="steps-title" className="steps__title">{t("home.stepsTitle")}</h2>
        <ol className="steps__list">
          {steps.map((step, index) => (
            <motion.li
              key={step}
              className="step glass"
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.7, delay: index * 0.12, ease: [0.2, 0.8, 0.2, 1] }}
            >
              <span className="step__number" aria-hidden="true">{index + 1}</span>
              <h3>{t(`home.steps.${step}.title`)}</h3>
              <p className="muted">{t(`home.steps.${step}.text`)}</p>
            </motion.li>
          ))}
        </ol>
      </section>

    </div>
  );
}
