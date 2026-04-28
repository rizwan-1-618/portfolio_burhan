import { useEffect, useRef, useState, useCallback } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

/* ─────────────────────────────────────────────
   Constants
   ───────────────────────────────────────────── */
const TOTAL_FRAMES = 151;
const SCRUB_SMOOTHING = 0.5;
const SCROLL_DISTANCE = "+=3000";
const SURFACE_COLOR = "#0f1115";

/** Build the public URL for a given 1-indexed frame number. */
const frameSrc = (index) =>
  `/sequence/frame_${String(index).padStart(4, "0")}.jpg`;

/* ─────────────────────────────────────────────
   Static Data
   ───────────────────────────────────────────── */
const PROJECTS = [
  {
    id: 1,
    title: "Cloud Microservices Platform",
    tags: ["Go", "gRPC", "Kubernetes", "PostgreSQL"],
    description:
      "Designed and deployed a distributed microservices architecture handling 50K+ RPS with sub-20ms p99 latency, orchestrated via Kubernetes with full CI/CD pipelines.",
  },
  {
    id: 2,
    title: "Real-Time Event Pipeline",
    tags: ["Node.js", "Kafka", "Redis", "Docker"],
    description:
      "Built an event-driven data pipeline processing 2M+ daily events with exactly-once semantics, powering real-time dashboards and alerting systems.",
  },
  {
    id: 3,
    title: "Auth & Identity Service",
    tags: ["Python", "FastAPI", "OAuth 2.0", "JWT"],
    description:
      "Engineered a zero-trust authentication gateway supporting SSO, MFA, and fine-grained RBAC for an enterprise platform serving 100K+ users.",
  },
];

/* ═════════════════════════════════════════════
   App Component
   ═════════════════════════════════════════════ */
export default function App() {
  /* ── refs ── */
  const canvasRef = useRef(null);
  const pinRef = useRef(null);
  const heroRef = useRef(null);
  const scrollIndicatorRef = useRef(null);
  const imagesRef = useRef([]);
  const contextRef = useRef(null);

  /* section refs for reveal animations */
  const aboutRef = useRef(null);
  const worksRef = useRef(null);
  const contactRef = useRef(null);

  /* ── state ── */
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);

  /* ───────────────────────────────────────────
     Draw a frame onto the canvas with cover-fit
     ─────────────────────────────────────────── */
  const drawFrame = useCallback((frameIndex) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const img = imagesRef.current[frameIndex];
    if (!img || !img.complete) return;

    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    /* object-fit: cover calculation */
    const scale = Math.max(cw / iw, ch / ih);
    const nw = iw * scale;
    const nh = ih * scale;
    const ox = (cw - nw) / 2;
    const oy = (ch - nh) / 2;

    ctx.clearRect(0, 0, cw, ch);
    ctx.drawImage(img, ox, oy, nw, nh);
  }, []);

  /* ───────────────────────────────────────────
     Resize canvas to match viewport
     ─────────────────────────────────────────── */
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    drawFrame(0);
  }, [drawFrame]);

  /* ───────────────────────────────────────────
     Preload all frames → init GSAP
     ─────────────────────────────────────────── */
  useEffect(() => {
    let cancelled = false;

    /* 1 — preload images */
    const images = [];
    let loadedCount = 0;

    const onAllLoaded = () => {
      if (cancelled) return;
      imagesRef.current = images;
      setLoading(false);

      requestAnimationFrame(() => {
        resizeCanvas();
        drawFrame(0);
        initGSAP();
      });
    };

    for (let i = 1; i <= TOTAL_FRAMES; i++) {
      const img = new Image();
      img.src = frameSrc(i);
      img.onload = img.onerror = () => {
        loadedCount++;
        if (!cancelled)
          setProgress(Math.round((loadedCount / TOTAL_FRAMES) * 100));
        if (loadedCount === TOTAL_FRAMES) onAllLoaded();
      };
      images.push(img);
    }

    /* 2 — GSAP master timeline */
    const initGSAP = () => {
      if (cancelled) return;

      contextRef.current = gsap.context(() => {
        /* ── Hero entrance (non-scroll, plays once on load) ── */
        const heroEntrance = gsap.timeline({ delay: 0.3 });
        heroEntrance
          .to(".hero-greeting", {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
          })
          .to(
            ".hero-name",
            { opacity: 1, y: 0, duration: 0.9, ease: "power3.out" },
            "-=0.5"
          )
          .to(
            ".hero-divider",
            { opacity: 1, scaleX: 1, duration: 0.7, ease: "power3.inOut" },
            "-=0.4"
          )
          .to(
            ".hero-title",
            { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" },
            "-=0.4"
          )
          .to(
            scrollIndicatorRef.current,
            { opacity: 1, duration: 0.6, ease: "power2.out" },
            "-=0.2"
          );

        /* ── Proxy object for frame scrubbing ── */
        const frameProxy = { frame: 0 };

        /* ── Master scroll-driven timeline ── */
        const masterTl = gsap.timeline({
          scrollTrigger: {
            trigger: pinRef.current,
            start: "top top",
            end: SCROLL_DISTANCE,
            scrub: SCRUB_SMOOTHING,
            pin: true,
          },
        });

        /*  0%–40%  : Hero fades out + moves up                */
        /*  0%–100% : Frame sequence scrubs from 0 → 150       */

        masterTl
          /* Hero text fade-out (first 40% of the timeline) */
          .to(
            heroRef.current,
            {
              opacity: 0,
              y: -150,
              ease: "power2.in",
              duration: 0.4, /* 40% of normalised timeline */
            },
            0
          )
          /* Scroll indicator fades immediately (first 15%) */
          .to(
            scrollIndicatorRef.current,
            {
              opacity: 0,
              ease: "none",
              duration: 0.15,
            },
            0
          )
          /* Frame scrubbing across the ENTIRE timeline */
          .to(
            frameProxy,
            {
              frame: TOTAL_FRAMES - 1,
              snap: "frame",
              ease: "none",
              duration: 1, /* full normalised duration */
              onUpdate: () => {
                drawFrame(Math.round(frameProxy.frame));
              },
            },
            0
          );

        /* ── Section reveal animations (triggered independently) ── */
        const revealDefaults = {
          y: 60,
          opacity: 0,
          duration: 1,
          ease: "power3.out",
          stagger: 0.15,
        };

        /* About section */
        gsap.from(aboutRef.current?.querySelectorAll(".reveal") ?? [], {
          ...revealDefaults,
          scrollTrigger: {
            trigger: aboutRef.current,
            start: "top 85%",
            end: "top 40%",
            toggleActions: "play none none reverse",
          },
        });

        /* Works section */
        gsap.from(worksRef.current?.querySelectorAll(".reveal") ?? [], {
          ...revealDefaults,
          scrollTrigger: {
            trigger: worksRef.current,
            start: "top 85%",
            end: "top 40%",
            toggleActions: "play none none reverse",
          },
        });

        /* Contact section */
        gsap.from(contactRef.current?.querySelectorAll(".reveal") ?? [], {
          ...revealDefaults,
          scrollTrigger: {
            trigger: contactRef.current,
            start: "top 85%",
            end: "top 40%",
            toggleActions: "play none none reverse",
          },
        });
      });
    };

    /* 3 — resize handler */
    const handleResize = () => {
      resizeCanvas();
      ScrollTrigger.refresh();
    };
    window.addEventListener("resize", handleResize);

    /* Cleanup */
    return () => {
      cancelled = true;
      window.removeEventListener("resize", handleResize);
      if (contextRef.current) contextRef.current.revert();
      ScrollTrigger.getAll().forEach((st) => st.kill());
    };
  }, [drawFrame, resizeCanvas]);

  /* ═════════════════════════════════════════════
     Render
     ═════════════════════════════════════════════ */
  return (
    <>
      {/* ── Loading Screen ── */}
      <div className={`loading-screen ${!loading ? "loaded" : ""}`}>
        <div className="loader-ring" />
        <p className="loader-text">Loading Experience</p>
        <p className="loader-progress">{progress}%</p>
      </div>

      {/* ── Navbar (fixed, always on top) ── */}
      <nav className="navbar" role="navigation" aria-label="Main navigation">
        <a href="#" className="navbar-brand" id="nav-brand">
          Burhan.
        </a>
        <ul className="navbar-links">
          <li>
            <a href="#about" id="nav-about">About</a>
          </li>
          <li>
            <a href="#work" id="nav-work">Work</a>
          </li>
          <li>
            <a href="#contact" id="nav-contact">Contact</a>
          </li>
        </ul>
      </nav>

      {/* ── Pin Container (canvas + hero, gets pinned during scrub) ── */}
      <div ref={pinRef} className="pin-container">
        <canvas ref={canvasRef} className="sequence-canvas" />

        {/* Hero Overlay */}
        <div ref={heroRef} className="hero-overlay">
          <div className="hero-content">
            <span className="hero-greeting">Hello, I&rsquo;m</span>
            <h1 className="hero-name">Burhan</h1>
            <div className="hero-divider" />
            <p className="hero-title">
              a <span>Backend Developer</span>
            </p>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div ref={scrollIndicatorRef} className="scroll-indicator">
          <span className="scroll-indicator-text">Scroll</span>
          <div className="scroll-indicator-line" />
        </div>
      </div>

      {/* ═══════════════════════════════════════════
          Below-fold Sections
          ═══════════════════════════════════════════ */}

      {/* ── About Me ── */}
      <section
        ref={aboutRef}
        id="about"
        className="content-section"
        style={{ background: SURFACE_COLOR }}
      >
        <div className="section-inner">
          <span className="section-label reveal">01 — About</span>
          <h2 className="section-heading reveal">
            Crafting robust systems<br />that scale effortlessly.
          </h2>
          <div className="about-grid reveal">
            <div className="about-text">
              <p>
                I&rsquo;m a backend engineer who thrives at the intersection of
                clean architecture and high-performance infrastructure. I
                specialise in designing distributed systems, API platforms, and
                data pipelines that are built to last.
              </p>
              <p>
                With a deep focus on reliability and developer experience, I
                write code that other engineers love to work with &mdash;
                well-documented, thoroughly tested, and elegantly simple.
              </p>
            </div>
            <div className="about-stats">
              {[
                { value: "3+", label: "Years Experience" },
                { value: "12+", label: "Projects Delivered" },
                { value: "99.9%", label: "Uptime Achieved" },
              ].map((stat) => (
                <div key={stat.label} className="stat-card">
                  <span className="stat-value">{stat.value}</span>
                  <span className="stat-label">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Selected Works ── */}
      <section
        ref={worksRef}
        id="work"
        className="content-section"
        style={{ background: SURFACE_COLOR }}
      >
        <div className="section-inner">
          <span className="section-label reveal">02 — Work</span>
          <h2 className="section-heading reveal">Selected Projects</h2>
          <div className="projects-grid">
            {PROJECTS.map((project) => (
              <article key={project.id} className="project-card reveal">
                <div className="project-index">
                  {String(project.id).padStart(2, "0")}
                </div>
                <h3 className="project-title">{project.title}</h3>
                <p className="project-description">{project.description}</p>
                <div className="project-tags">
                  {project.tags.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </div>
                <span className="project-cta">
                  View Case Study
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 16 16"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M3.333 8h9.334M8.667 4l4 4-4 4"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ── Contact ── */}
      <section
        ref={contactRef}
        id="contact"
        className="content-section"
        style={{ background: SURFACE_COLOR }}
      >
        <div className="section-inner section-inner--contact">
          <span className="section-label reveal">03 — Contact</span>
          <h2 className="section-heading section-heading--lg reveal">
            Let&rsquo;s build<br />something great.
          </h2>
          <p className="contact-sub reveal">
            I&rsquo;m currently open to new opportunities and interesting
            projects. Whether you have a question or just want to say hello,
            my inbox is always open.
          </p>
          <a href="mailto:hello@burhan.dev" className="contact-btn reveal">
            Say Hello
          </a>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="site-footer" style={{ background: SURFACE_COLOR }}>
        <div className="footer-inner">
          <span className="footer-brand">Burhan.</span>
          <span className="footer-copy">
            &copy; {new Date().getFullYear()} &mdash; Designed &amp; built with
            precision.
          </span>
        </div>
      </footer>
    </>
  );
}
