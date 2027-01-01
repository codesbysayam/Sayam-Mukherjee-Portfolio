import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { renderToString } from "react-dom/server";
import { MotionProvider } from "../src/motion/MotionProvider.tsx";
import { SmoothScrollProvider } from "../src/motion/SmoothScrollProvider.tsx";
import { PortfolioProvider } from "../src/context/PortfolioContext.tsx";
import BackToTop from "../src/components/BackToTop.tsx";
import ScrollProgressBar from "../src/components/ScrollProgressBar.tsx";
import ReadingProgressBar from "../src/components/common/ReadingProgressBar.tsx";
import ScrollStoryThread from "../src/components/motion/ScrollStoryThread.tsx";
import HeroSection from "../src/components/HeroSection.tsx";
import HomeEditorialChapters from "../src/components/HomeEditorialChapters.tsx";
import ProjectsShowcase from "../src/components/ProjectsShowcase.tsx";
import SkillsSection from "../src/components/SkillsSection.tsx";
import EcosystemSection from "../src/components/EcosystemSection.tsx";
import EcosystemPage from "../src/components/ecosystem/EcosystemPage.tsx";
import CertificatesPage from "../src/components/certificates/CertificatesPage.tsx";
import Journal from "../src/pages/Journal.tsx";
import JournalDetail from "../src/pages/JournalDetail.tsx";
import ContactSection from "../src/components/ContactSection.tsx";
import { PROJECTS } from "../src/data/projects.ts";
import { journalEntries } from "../src/data/journal.ts";
import { ArcCardCarousel } from "../src/components/motion/ArcCardCarousel.tsx";
import { FocusFrame } from "../src/components/motion/FocusFrame.tsx";
import CommandMenu from "../src/components/CommandMenu.tsx";
import { FullScreenMenu } from "../src/components/layout/FullScreenMenu.tsx";
import MobileBottomNav from "../src/components/common/MobileBottomNav.tsx";
import AcademicRecord from "../src/components/AcademicRecord.tsx";
import ResumeModal from "../src/components/ResumeModal.tsx";
import { AssistantHeader } from "../src/components/assistant/AssistantHeader.tsx";
import { AssistantComposer } from "../src/components/assistant/AssistantComposer.tsx";
import { PROFILE_DATA } from "../src/data/profile.ts";
import { CONTACT_INFO, ABOUT_CONTENT, PROJECTS as SITE_PROJECTS } from "../src/data/siteContent.ts";
import { universityEducation } from "../src/data/education.ts";
import { portfolioKnowledge } from "../src/data/portfolioKnowledge.ts";
import { SAYAM_DATA } from "../src/data.ts";
import { EXTENDED_DATA } from "../src/data/extendedData.ts";
import { LINKS } from "../src/config/links.ts";
import { generatePortfolioAnswer } from "../src/utils/portfolioAssistantEngine.ts";
import { FeaturedProject } from "../src/components/projects/FeaturedProject.tsx";
import { ProjectCaseStudyModal } from "../src/components/projects/ProjectCaseStudyModal.tsx";
import { SkillProjectEvidence } from "../src/components/skills/SkillProjectEvidence.tsx";
import AchievementCard from "../src/components/certificates/AchievementCard.tsx";
import {
  INITIAL_CERTIFICATES,
  EXISTING_CERTIFICATES,
  ADDITIONAL_CERTIFICATES,
  mergeCertificateRecords,
} from "../src/data/initialCertificates.ts";
import { validateAchievementRecords } from "../src/types/certificates.ts";
import { TECHNEX26, TECHNEX26_ROUTE, matchesTechnexSearch } from "../src/data/technex26.ts";
import { Technex26ExpandedSection } from "../src/components/certificates/Technex26Details.tsx";
import { TechnexCertificateHub } from "../src/components/certificates/TechnexCertificateHub.tsx";
import { listCertificates } from "../server/repositories/certificates.repository.ts";
import { RollingNumber, formatRollingValue } from "../src/components/motion/RollingNumber.tsx";
import { decomposeBytesCompact } from "../src/services/githubTelemetry.ts";
import { RepositorySignal } from "../src/components/projects/RepositorySignal.tsx";
import { GitHubPulseSummary } from "../src/components/GitHubPulseSummary.tsx";
import { GitHubStats as GitHubMetricsCards } from "../src/components/github/GitHubStats.tsx";
import { LiveRepositorySignal } from "../src/components/skills/LiveRepositorySignal.tsx";
import { EngineeringSignalStrip } from "../src/components/common/EngineeringSignalStrip.tsx";
import { YouTubeAnalyticsCard } from "../src/components/YouTubeAnalyticsCard.tsx";
import CodingProfiles from "../src/components/CodingProfiles.tsx";
import ContentCreatorSection from "../src/components/ContentCreatorSection.tsx";
import { youtubeChannelAnalytics } from "../src/data/youtubeAnalytics.ts";
import type { GitHubStats as GitHubMetricsData } from "../src/data/githubTypes.ts";

function renderWithProviders(element: React.ReactElement): string {
  return renderToString(
    <MotionProvider>
      <SmoothScrollProvider>
        <PortfolioProvider>{element}</PortfolioProvider>
      </SmoothScrollProvider>
    </MotionProvider>
  );
}

describe("Portfolio Navigation Tabs, Journal Entries & Interactive Component SSR Smoke Suite", () => {
  it("renders HeroSection cleanly without hook or runtime errors", () => {
    const html = renderWithProviders(
      <HeroSection
        onViewWork={() => {}}
        onOpenResume={() => {}}
        onNavigateContact={() => {}}
      />
    );
    expect(html).toContain("SAYAM");
    expect(html).toContain("MUKHERJEE");
    expect(html).not.toContain("LIVE VISITS");
    expect(html).not.toContain("AUDIO CUE");
    expect(html).toContain('aria-pressed="false"');
    expect(html).toContain("Engineering with intent.");
    expect(html).toContain("Scroll to Explore");
  });

  it("renders HomeEditorialChapters with concise perspective and section index without project dumps", () => {
    const html = renderWithProviders(
      <HomeEditorialChapters onNavigateTab={() => {}} />
    );
    expect(html).toContain("first principles.");
    expect(html).toContain("01A · Applied Systems");
    expect(html).toContain("Selected Projects");
    expect(html).not.toContain("Interactive Evidence Matrix");
  });

  it("renders Projects tab (ProjectsShowcase + ArcCardCarousel) cleanly with tech stack, difficulty, and project type filters/sorting", () => {
    const html = renderWithProviders(<ProjectsShowcase />);
    expect(html).toContain("3D Arc Project Deck");
    expect(html).toContain("MAUSAM");
    expect(html).toContain("Filter projects by difficulty");
    expect(html).toContain("Filter projects by project type");
    expect(html).toContain("Sort projects");
    expect(html).toContain("Sort: Technology Stack");
    expect(html).toContain("Sort: Difficulty (Highest)");
    expect(html).toContain("Sort: Project Type");
    expect(html).not.toContain("Verified Repository Statistics");
  });

  it("renders Skills Observatory cleanly with constellation, capability matrix, project evidence, active learning, and workflow", () => {
    const html = renderWithProviders(<SkillsSection />);
    expect(html).toContain("Interactive Skill Constellation");
    expect(html).toContain("CSE · AI/ML");
    expect(html).toContain("SYSTEMS CORE");
    expect(html).toContain("System Architecture");
    expect(html).toContain("Control Planes &amp; Audit");
    expect(html).toContain("Data Structures &amp; Algorithms");
    expect(html).toContain("Practical Application");
    expect(html).toContain("Programming Languages");
    expect(html).toContain("Frontend Engineering");
    expect(html).toContain("Backend &amp; Data");
    expect(html).toContain("Machine Learning &amp; Computer Vision");
    expect(html).toContain("Development Tools");
    expect(html).toContain("Core Computer Science");
    expect(html).toContain("Evidence Matrix");
    expect(html).toContain("Currently Developing");
    expect(html).toContain("From Idea to Verified Deployment");
    expect(html).not.toContain("LANGUAGES IN PRACTICE");
    expect(html).not.toContain("System Archite…");
  });

  it("renders Ecosystem tab cleanly with conceptual architectural patterns instead of a duplicate project directory", () => {
    const html = renderWithProviders(<EcosystemSection />);
    expect(html).toContain("How software systems");
    expect(html).toContain("API Boundaries");
    expect(html).toContain("HITL Governance");
    expect(html).not.toContain("5.47 MB Polyglot Repository");
  });

  it("renders Certificates tab cleanly", () => {
    const html = renderWithProviders(<CertificatesPage />);
    expect(html.length).toBeGreaterThan(200);
  });

  it("renders Journal tab and verifies all 6 journal entries exist for CommandMenu indexing", () => {
    expect(journalEntries.length).toBeGreaterThanOrEqual(6);
    const html = renderWithProviders(<Journal />);
    expect(html).toContain("Building OPERON From the Interface Up");
  });

  it("renders Contact tab cleanly", () => {
    const html = renderWithProviders(<ContactSection />);
    expect(html).toContain("Send Message");
  });

  it("renders ArcCardCarousel and FocusFrame cleanly", () => {
    const arcHtml = renderWithProviders(
      <ArcCardCarousel projects={PROJECTS} onSelectProject={() => {}} />
    );
    expect(arcHtml).toContain("Inspect Case Study");

    const focusHtml = renderWithProviders(
      <FocusFrame title="Telemetry Frame">
        <div>Inner architecture</div>
      </FocusFrame>
    );
    expect(focusHtml).toContain("Telemetry Frame");
    expect(focusHtml).toContain("Focus View");
  });

  it("renders CommandMenu, FullScreenMenu, and MobileBottomNav with all primary routes", () => {
    const cmdHtml = renderWithProviders(
      <CommandMenu
        isOpen={true}
        onClose={() => {}}
        onNavigate={() => {}}
        onOpenResume={() => {}}
        onTriggerConfetti={() => {}}
      />
    );
    expect(cmdHtml).toContain("Building OPERON From the Interface Up");
    expect(cmdHtml).toContain("Projects");

    const menuHtml = renderWithProviders(
      <FullScreenMenu
        isOpen={true}
        onClose={() => {}}
        activeTab="home"
        onNavigate={() => {}}
        onOpenResume={() => {}}
        onOpenSearch={() => {}}
        theme="dark"
        toggleTheme={() => {}}
      />
    );
    expect(menuHtml).toContain("Projects");
    expect(menuHtml).toContain("Skills");
    expect(menuHtml).toContain("Ecosystem");
    expect(menuHtml).toContain("Certificates");
    expect(menuHtml).toContain("Journal");

    const mobileHtml = renderWithProviders(
      <MobileBottomNav
        activeTab="projects"
        onNavigate={() => {}}
        onOpenSearch={() => {}}
      />
    );
    expect(mobileHtml).toContain("Projects");
  });

  it("enforces consistent 2nd Year, 4th Semester academic status across data, AcademicRecord UI, and English/Hindi assistant answers", () => {
    expect(PROFILE_DATA.semester).toBe("2nd Year, 4th Semester");
    expect(PROFILE_DATA.bio).toContain("2nd Year (4th Semester)");
    expect(CONTACT_INFO.semester).toBe("2nd Year, 4th Semester");
    expect(ABOUT_CONTENT.stats.semester).toBe("2nd Year, 4th Semester");
    expect(ABOUT_CONTENT.bio).toContain("2nd Year (4th Semester)");
    expect(SAYAM_DATA.stats.semester).toBe("2nd Year, 4th Semester");
    expect(SAYAM_DATA.bio).toContain("2nd Year (4th Semester)");
    expect(universityEducation.status).toBe("Undergraduate (2nd Year, 4th Sem)");
    expect(portfolioKnowledge.identity.academicIdentity).toBe(
      "2nd Year, 4th Semester B.Tech Undergraduate at KIIT"
    );
    expect(portfolioKnowledge.education.university.currentStatus).toBe(
      "Undergraduate (2nd Year, 4th Sem)"
    );

    const academicHtml = renderWithProviders(<AcademicRecord />);
    expect(academicHtml).toContain("Undergraduate (2nd Year, 4th Sem)");
    expect(academicHtml).not.toContain("3rd Sem");

    const enSemester = generatePortfolioAnswer("What semester is he in?");
    expect(enSemester).toContain("2nd Year, 4th Semester");
    expect(enSemester).not.toContain("3rd Semester");

    const enEdu = generatePortfolioAnswer("Tell me about his education");
    expect(enEdu).toContain("2nd Year, 4th Semester");
    expect(enEdu).not.toContain("3rd Semester");

    const hiEdu = generatePortfolioAnswer("हिंदी में शिक्षा बताओ");
    expect(hiEdu).toContain("द्वितीय वर्ष (2nd Year, 4th Semester)");
    expect(hiEdu).not.toContain("3rd Semester");

    const hiAbout = generatePortfolioAnswer("हिंदी में बताओ");
    expect(hiAbout).toContain("द्वितीय वर्ष (4th Semester)");
    expect(hiAbout).not.toContain("3rd Semester");
  });

  it("enforces universal responsive containers, coarse-pointer targets, landscape adaptation, and dual-mode detail views", () => {
    const ecosystemHtml = renderWithProviders(<EcosystemPage />);
    expect(ecosystemHtml).toContain("md:hidden");
    expect(ecosystemHtml).toContain("hidden md:block");
    expect(ecosystemHtml).toContain("Inspect Case Studies");

    const journalDetailHtml = renderWithProviders(
      <JournalDetail
        slug={journalEntries[0].slug}
        onBack={() => {}}
        onSelectEntry={() => {}}
      />
    );
    expect(journalDetailHtml).toContain("<details");
    expect(journalDetailHtml).toContain("In This Essay");

    const resumeHtml = renderWithProviders(
      <ResumeModal isOpen={true} onClose={() => {}} />
    );
    expect(resumeHtml).toContain("Academic Record");
    expect(resumeHtml).toContain("9.06/10");

    const assistantHtml = renderWithProviders(
      <>
        <AssistantHeader onClear={() => {}} onClose={() => {}} />
        <AssistantComposer onSend={() => {}} onStop={() => {}} isGenerating={false} />
      </>
    );
    expect(assistantHtml).toContain("min-h-[44px]");
    expect(assistantHtml).toContain("assistant-composer-hint");
    expect(assistantHtml).not.toContain("hidden xs:inline");

    const rootDir = path.resolve(import.meta.dirname, "..");
    const indexCss = fs.readFileSync(path.join(rootDir, "src", "index.css"), "utf8");
    const assistantCss = fs.readFileSync(
      path.join(rootDir, "src", "components", "assistant", "assistant.css"),
      "utf8"
    );

    expect(indexCss).toContain("--container-standard:");
    expect(indexCss).toContain("--accent-fill:");
    expect(indexCss).toContain("--accent-contrast:");
    expect(indexCss).toContain("@media (pointer: coarse)");
    expect(indexCss).toContain("@media (max-height: 440px) and (orientation: landscape)");
    expect(indexCss).toContain("@media (min-width: 2400px)");
    expect(indexCss).toContain("@media (prefers-reduced-motion: reduce)");
    expect(assistantCss).toContain("@media (max-height: 440px)");
  });

  it("integrates all 5 verified certificates cleanly alongside existing records without data fabrication", async () => {
    expect(EXISTING_CERTIFICATES).toHaveLength(8);
    expect(ADDITIONAL_CERTIFICATES).toHaveLength(6);
    expect(INITIAL_CERTIFICATES).toHaveLength(14);
    expect(mergeCertificateRecords(EXISTING_CERTIFICATES, ADDITIONAL_CERTIFICATES)).toHaveLength(14);
    expect(validateAchievementRecords(INITIAL_CERTIFICATES)).toEqual([]);

    const rootDir = path.resolve(import.meta.dirname, "..");

    const expectedFive = [
      {
        id: "automatrix-2-2025",
        url: "https://excellent-ivory-4q97cwpu.edgeone.dev",
        credentialType: "Certificate of Participation",
        dateCheck: "2025-08-19",
      },
      {
        id: "toycathon-2021",
        url: "https://ridiculous-chocolate-nwjqaaa8.edgeone.dev",
        credentialType: "Certificate of Participation",
        dateCheck: "2021",
      },
      {
        id: "microsoft-cbse-exposure-2022",
        url: "https://creepy-aqua-zim8h2zi.edgeone.dev",
        credentialType: "Certificate of Completion",
        dateCheck: "2022-10-30",
      },
      {
        id: "mindquest-quiz-achievement",
        url: "https://musical-peach-anlpglvx.edgeone.dev",
        credentialType: "Certificate of Achievement",
        dateCheck: "",
      },
      {
        id: "decode-dominate-2-2026",
        url: "https://secure-black-gupqskus.edgeone.dev",
        credentialType: "Certificate of Participation",
        dateCheck: "2026-03-07",
      },
    ];

    for (const item of expectedFive) {
      const record = INITIAL_CERTIFICATES.find((c) => c.id === item.id);
      expect(record).toBeDefined();
      expect(record!.certificateUrl).toBe(item.url);
      expect(record!.credentialType).toBe(item.credentialType);
      expect(record!.issueDate).toBe(item.dateCheck);
      expect(record!.pdfUrl).toBeUndefined();
      expect(record!.associatedProjects).toBeUndefined();
      expect(record!.imageUrl).toMatch(/^\/images\/certificates\/.*\.png$/);
      expect(fs.existsSync(path.join(rootDir, "public", record!.imageUrl!))).toBe(true);

      const cardHtml = renderWithProviders(
        <AchievementCard record={record!} onViewDetails={() => {}} onInspect={() => {}} />
      );
      expect(cardHtml).toContain(item.credentialType);
      expect(cardHtml).toContain(item.url);
      expect(cardHtml).toContain("achievement-card__header");
      expect(cardHtml).toContain("achievement-card__identity");
      expect(cardHtml).toContain("achievement-card__metadata");
      expect(cardHtml).toContain("achievement-card__overview");
      expect(cardHtml).toContain("achievement-card__details");
      expect(cardHtml).toContain("achievement-card__topics");
      expect(cardHtml).toContain("achievement-card__footer");
      expect(cardHtml).toContain("Record Details");
      expect(cardHtml).toContain("View Details");
      expect(cardHtml).toContain("Inspect Record");
      expect(cardHtml).toContain("Open Source");
      expect(cardHtml).not.toContain("<img");
      expect(cardHtml).not.toContain("Associated Project");
      expect(cardHtml).not.toContain("Recipient: SAYAM MUKHERJEE");
      expect(cardHtml).not.toContain(">Download<");
      expect(cardHtml).not.toContain(">Source Page<");
      expect(cardHtml).not.toContain("undefined");
      expect(cardHtml).not.toContain("null");
    }

    const dataforge = INITIAL_CERTIFICATES.find((c) => c.id === "dataforge-2026-memory-in-motion")!;
    const dataforgeCardHtml = renderWithProviders(
      <AchievementCard record={dataforge} onViewDetails={() => {}} onInspect={() => {}} />
    );
    expect(dataforgeCardHtml).toContain("achievement-card__header");
    expect(dataforgeCardHtml).toContain("achievement-card__details");
    expect(dataforgeCardHtml).toContain("achievement-card__footer");
    expect(dataforgeCardHtml).toContain("Record Details");
    expect(dataforgeCardHtml).toContain("View Details");
    expect(dataforgeCardHtml).toContain("Inspect Record");
    expect(dataforgeCardHtml).toContain("Open Source");
    expect(dataforgeCardHtml).not.toContain("Associated Project");
    expect(dataforgeCardHtml).not.toContain("Memory in Motion");
    expect(dataforgeCardHtml).not.toContain(">Download<");
    expect(dataforgeCardHtml).not.toContain("<img");

    expect(dataforge.associatedProjects?.[0]?.name).toBe("Memory in Motion");
    expect(dataforge.associatedProjects?.[0]?.url).toBe("https://memoryinmotion.vercel.app");
    expect(dataforge.track).toBe("Explain the Frontier");

    for (const record of INITIAL_CERTIFICATES) {
      const cardHtml = renderWithProviders(
        <AchievementCard record={record} onViewDetails={() => {}} onInspect={() => {}} />
      );
      expect(cardHtml).toContain("achievement-card__header");
      expect(cardHtml).toContain("achievement-card__identity");
      expect(cardHtml).toContain("achievement-card__metadata");
      expect(cardHtml).toContain("achievement-card__overview");
      expect(cardHtml).toContain("achievement-card__details");
      expect(cardHtml).toContain("achievement-card__topics");
      expect(cardHtml).toContain("achievement-card__footer");
      expect(cardHtml).toContain("Record Details");
      expect(cardHtml).toContain("View Details");
      expect(cardHtml).toContain("Inspect Record");
      if (record.id === "comp-technex-iit-bhu") {
        expect(cardHtml).toContain("All Events &amp; Certificates");
        expect(cardHtml).toContain(`href="${TECHNEX26_ROUTE}"`);
      } else {
        expect(cardHtml).toContain("Open Source");
      }
      expect(cardHtml).not.toContain("<img");
      expect(cardHtml).not.toContain("Associated Project");
      expect(cardHtml).not.toContain("Recipient: SAYAM MUKHERJEE");
      expect(cardHtml).not.toContain(">Download<");
      expect(cardHtml).not.toContain(">Source Page<");
    }

    const viewerModalSource = fs.readFileSync(
      path.join(rootDir, "src", "components", "certificates", "CertificateViewerModal.tsx"),
      "utf8"
    );
    expect(viewerModalSource).toContain("Inspect Record · Archival & Project Details");
    expect(viewerModalSource).toContain("certificate.associatedProjects");
    expect(viewerModalSource).toContain("Inspect Certificate");

    const cmdHtml = renderWithProviders(
      <CommandMenu
        isOpen={true}
        onClose={() => {}}
        onNavigate={() => {}}
        onOpenResume={() => {}}
        onTriggerConfetti={() => {}}
      />
    );
    expect(cmdHtml).toContain("Automatrix 2.0");
    expect(cmdHtml).toContain("MindQuest Quiz");
    expect(cmdHtml).not.toContain("ACHIEVEMENTS ()");

    const toycathon = INITIAL_CERTIFICATES.find((c) => c.id === "toycathon-2021")!;
    expect(toycathon.team).toBe("ABVB TECHIES");
    expect(toycathon.achievementClaim).toContain("West Bengal");

    const decodeDominate = INITIAL_CERTIFICATES.find((c) => c.id === "decode-dominate-2-2026")!;
    expect(decodeDominate.year).toBe(2026);
    expect(decodeDominate.date).toBe("6–7 March 2026");
    expect(decodeDominate.credentialId).toBe("U2D | KF-D02-2026-EU8R");

    const mindquest = INITIAL_CERTIFICATES.find((c) => c.id === "mindquest-quiz-achievement")!;
    expect(mindquest.issueDate).toBe("");
    expect(mindquest.year).toBeUndefined();
    expect(mindquest.credentialId).toBeUndefined();

    const pageHtml = renderWithProviders(<CertificatesPage />);
    expect(pageHtml).toContain("Automatrix 2.0");
    expect(pageHtml).toContain("Toycathon 2021");
    expect(pageHtml).toContain("Industry Engagement and Technology Exposure Program");
    expect(pageHtml).toContain("MindQuest Quiz");
    expect(pageHtml).toContain("Decode &amp; Dominate 2.0");
    expect(pageHtml).toContain("WCC Launchpad 30");
    expect(pageHtml).toContain("L30-PTQXNX");
    expect(pageHtml).toContain("Technex&#x27;26");
    expect(pageHtml).toContain("DATAFORGE 2026");
    expect(pageHtml).toContain("Workshops");
    expect(pageHtml).toContain("Certifications");
    expect(pageHtml).not.toContain("<img");
    expect(pageHtml).not.toContain("wcc-launchpad-30-shinibali-kumar");
    expect(pageHtml).not.toContain("L30-F3RFRC");
    expect(pageHtml).not.toContain("comp-toycathon-2021");
    expect(pageHtml).not.toContain("TC-2021-FIN");
    expect(pageHtml).not.toContain("National Finalist | Toycathon");

    const wccSayam = INITIAL_CERTIFICATES.find(
      (c) => c.id === "wcc-launchpad-30-participation-2026"
    );
    expect(wccSayam).toBeDefined();
    expect(wccSayam!.recipient).toBe("Sayam Mukherjee");
    expect(wccSayam!.credentialId).toBe("L30-PTQXNX");

    const axiomProject = PROJECTS.find((p) => p.id === "axiom");
    expect(axiomProject).toBeDefined();
    expect(axiomProject!.githubUrl).toContain("AXIOM");
    expect(axiomProject!.liveUrl).toBe("https://axiomwcc.vercel.app");

    const repoAll = await listCertificates();
    expect(repoAll).toHaveLength(14);
    expect(repoAll.some((c) => c.id === "wcc-launchpad-30-shinibali-kumar")).toBe(false);
    expect(repoAll.some((c) => c.id === "comp-toycathon-2021")).toBe(false);
    expect(repoAll.some((c) => c.id === "ach-toycathon")).toBe(false);
    expect(repoAll.some((c) => c.credentialId === "L30-F3RFRC")).toBe(false);
    expect(repoAll.some((c) => c.credentialId === "TC-2021-FIN")).toBe(false);
    expect(repoAll.some((c) => c.id === "wcc-launchpad-30-participation-2026")).toBe(true);
    const repoWorkshops = await listCertificates({ category: "WORKSHOPS" });
    expect(repoWorkshops.some((c) => c.id === "automatrix-2-2025")).toBe(true);
    const repo2022 = await listCertificates({ year: "2022" });
    expect(repo2022.some((c) => c.id === "microsoft-cbse-exposure-2022")).toBe(true);
  });

  it("coordinates unified Lenis smooth scroll with GSAP ScrollTrigger, reduced-motion, and nested scroll isolation", () => {
    const cssSource = fs.readFileSync(path.resolve("src/index.css"), "utf8");
    expect(cssSource).toContain("scroll-behavior: auto;");
    expect(cssSource).toContain("scroll-margin-top: 96px;");
    expect(cssSource).toContain("[data-lenis-prevent]");

    const providerSource = fs.readFileSync(
      path.resolve("src/motion/SmoothScrollProvider.tsx"),
      "utf8"
    );
    expect(providerSource).toContain("lerp: 0.16");
    expect(providerSource).toContain("wheelMultiplier: 1.08");
    expect(providerSource).toContain("autoRaf: false");
    expect(providerSource).toContain("ScrollTrigger.update()");
    expect(providerSource).toContain("gsap.ticker.add(handleGsapTick)");
    expect(providerSource).toContain('instance.off("scroll", handleScroll)');
    expect(providerSource).toContain("prefersReducedMotion");

    const progressHtml = renderWithProviders(<ScrollProgressBar />);
    expect(progressHtml).toContain("scaleX(0)");

    const readingHtml = renderWithProviders(<ReadingProgressBar showPercentage />);
    expect(readingHtml).toContain('role="progressbar"');

    const backToTopHtml = renderWithProviders(<BackToTop />);
    expect(typeof backToTopHtml).toBe("string");

    const threadHtml = renderWithProviders(<ScrollStoryThread />);
    expect(threadHtml).toContain("Page chapters index");

    const resumeHtml = renderWithProviders(
      <ResumeModal isOpen onClose={() => {}} />
    );
    expect(resumeHtml).toContain("data-lenis-prevent");

    const fullMenuHtml = renderWithProviders(
      <FullScreenMenu
        isOpen
        onClose={() => {}}
        activeTab="home"
        onNavigate={() => {}}
        onOpenResume={() => {}}
        onOpenSearch={() => {}}
        theme="dark"
        toggleTheme={() => {}}
      />
    );
    expect(fullMenuHtml).toContain("data-lenis-prevent");
  });

  it("syncs SightForge live deployment URL across all project registries, assistant responses, and UI components without duplicate entries", () => {
    const expectedLiveUrl = "https://sightforge-yolov8.vercel.app/";
    const expectedGithubUrl = "https://github.com/codesbysayam/SightForge";

    const mainEntries = PROJECTS.filter((p) => p.id === "sightforge");
    expect(mainEntries).toHaveLength(1);
    expect(mainEntries[0].liveUrl).toBe(expectedLiveUrl);
    expect(mainEntries[0].demoUrl).toBe(expectedLiveUrl);
    expect(mainEntries[0].githubUrl).toBe(expectedGithubUrl);
    expect(mainEntries[0].statusType).toBe("live");

    const siteEntries = SITE_PROJECTS.filter((p) => p.id === "sightforge");
    expect(siteEntries).toHaveLength(1);
    expect(siteEntries[0].liveUrl).toBe(expectedLiveUrl);
    expect(siteEntries[0].githubUrl).toBe(expectedGithubUrl);

    const legacyEntry = SAYAM_DATA.projects.find((p) => p.id === "sightforge");
    expect(legacyEntry?.liveUrl).toBe(expectedLiveUrl);
    expect(legacyEntry?.demoUrl).toBe(expectedLiveUrl);
    expect(legacyEntry?.githubUrl).toBe(expectedGithubUrl);

    const extEntry = EXTENDED_DATA.projects.find((p) => p.id === "sightforge");
    expect(extEntry?.liveUrl).toBe(expectedLiveUrl);
    expect(extEntry?.githubUrl).toBe(expectedGithubUrl);

    const knowledgeEntry = portfolioKnowledge.projects.find((p) => p.id === "sightforge");
    expect(knowledgeEntry?.links.demo).toBe(expectedLiveUrl);
    expect(knowledgeEntry?.links.github).toBe(expectedGithubUrl);

    expect(LINKS.projects.sightforge).toBe(expectedGithubUrl);
    expect(LINKS.projects.sightforgeLive).toBe(expectedLiveUrl);

    const rootDir = path.resolve(import.meta.dirname, "..");
    const dataStore = JSON.parse(fs.readFileSync(path.join(rootDir, "data_store.json"), "utf8"));
    const dsSightForge = dataStore.projects.find((p: { id: string }) => p.id === "sightforge");
    expect(dsSightForge.liveUrl).toBe(expectedLiveUrl);
    expect(dsSightForge.githubUrl).toBe(expectedGithubUrl);

    const llmsTxt = fs.readFileSync(path.join(rootDir, "public", "llms.txt"), "utf8");
    expect(llmsTxt).toContain(expectedLiveUrl);
    expect(llmsTxt).not.toContain("self-hosted local runtime");

    const showcaseHtml = renderWithProviders(<ProjectsShowcase />);
    expect(showcaseHtml).toContain(expectedLiveUrl);
    expect(showcaseHtml.match(/id="sightforge"|SIGHTFORGE<\/h3>/g)?.length ?? 0).toBeLessThanOrEqual(2);

    const featuredHtml = renderWithProviders(
      <FeaturedProject project={mainEntries[0]} repo={null} onSelectCaseStudy={() => {}} />
    );
    expect(featuredHtml).toContain(expectedLiveUrl);
    expect(featuredHtml).toContain(expectedGithubUrl);

    const modalHtml = renderWithProviders(
      <ProjectCaseStudyModal project={mainEntries[0]} repo={null} onClose={() => {}} />
    );
    expect(modalHtml).toContain(expectedLiveUrl);
    expect(modalHtml).toContain("Open Live Project");
    expect(modalHtml).not.toContain("without a public live URL");

    const evidenceHtml = renderWithProviders(<SkillProjectEvidence />);
    expect(evidenceHtml).toContain(expectedLiveUrl);
    expect(evidenceHtml).not.toContain("no public live URL");

    const assistantAns = generatePortfolioAnswer("Tell me about SightForge");
    expect(assistantAns).toContain(expectedLiveUrl);
    expect(assistantAns).toContain(expectedGithubUrl);
    expect(assistantAns).not.toContain("no public cloud host URL");
  });

  it("renders RollingNumber and enhanced telemetry metrics cards with exact SSR values and tabular-nums", () => {
    expect(formatRollingValue(153049, { locale: "en-US" })).toBe("153,049");
    expect(formatRollingValue(3.5, { decimals: 1, suffix: "K hours", locale: "en-US" })).toBe("3.5K hours");
    expect(formatRollingValue(Number.NaN)).toBe("0");
    expect(decomposeBytesCompact(5.47 * 1024 * 1024)).toEqual({
      value: 5.47,
      decimals: 1,
      suffix: " MB",
    });

    const rollingHtml = renderWithProviders(
      <RollingNumber value={153049} locale="en-US" delayMs={60} />
    );
    expect(rollingHtml).toContain("tabular-nums");
    expect(rollingHtml).toContain("153,049");

    const repoSignalHtml = renderWithProviders(<RepositorySignal />);
    expect(repoSignalHtml).toContain("VERIFIED REPOSITORIES");
    expect(repoSignalHtml).toContain(String(PROJECTS.length));

    const pulseHtml = renderWithProviders(
      <GitHubPulseSummary
        pulse={{
          commitsCount: 48,
          activeReposCount: 5,
          dailyCadence: "~6.9/day",
          periodDays: 7,
          periodLabel: "Last 7 Days",
          activeRepos: [],
          isLive: false,
          syncedAt: 1761004800000,
        }}
        isLight={false}
      />
    );
    expect(pulseHtml).toContain("48");
    expect(pulseHtml).toContain("5");

    const sampleStats: GitHubMetricsData = {
      username: "codesbysayam",
      name: "Sayam Mukherjee",
      avatarUrl: "",
      bio: null,
      publicRepos: 11,
      followers: 8,
      following: 5,
      publicGists: 0,
      accountCreatedAt: "2021-06-01T00:00:00Z",
      profileUrl: "https://github.com/codesbysayam",
      latestPush: "2026-10-21T00:00:00Z",
      repositories: [
        {
          id: 1,
          name: "Operon",
          full_name: "codesbysayam/Operon",
          html_url: "https://github.com/codesbysayam/Operon",
          description: null,
          language: "TypeScript",
          stargazers_count: 3,
          forks_count: 1,
          watchers_count: 3,
          fork: false,
          archived: false,
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-10-21T00:00:00Z",
          pushed_at: "2026-10-21T00:00:00Z",
        },
      ],
      languageBytes: { TypeScript: 120000 },
      languageCounts: { TypeScript: 1 },
      contributionCalendar: {
        totalContributions: 312,
        weeks: [],
      },
      recentActivity: [],
      totalStars: 3,
      totalForks: 1,
      source: "snapshot",
      fetchedAt: "2026-10-21T00:00:00Z",
    };

    const ghStatsHtml = renderWithProviders(
      <GitHubMetricsCards stats={sampleStats} />
    );
    expect(ghStatsHtml).toContain("Public Repositories");
    expect(ghStatsHtml).toContain("11");
    expect(ghStatsHtml).toContain("312");

    const liveRepoHtml = renderWithProviders(<LiveRepositorySignal />);
    expect(liveRepoHtml).toContain("Public Repositories");
    expect(liveRepoHtml).toContain(">6</span> Live");

    const signalStripHtml = renderWithProviders(<EngineeringSignalStrip />);
    expect(signalStripHtml).toContain("Weekly Cadence");
    expect(signalStripHtml).toContain("48");

    const ytAnalyticsHtml = renderWithProviders(
      <YouTubeAnalyticsCard channel={youtubeChannelAnalytics[0]} />
    );
    expect(ytAnalyticsHtml).toContain("153,049");
    expect(ytAnalyticsHtml).toContain("3.5K hours");
    expect(ytAnalyticsHtml).toContain("1,305");
    expect(ytAnalyticsHtml).toContain("1,967");
    expect(ytAnalyticsHtml).toContain("1,200");
    expect(ytAnalyticsHtml).toContain("1.5L");
    expect(ytAnalyticsHtml).toContain("+1.1K");

    const codingHtml = renderWithProviders(<CodingProfiles />);
    expect(codingHtml).toContain("LeetCode Challenges");

    const creatorHtml = renderWithProviders(<ContentCreatorSection />);
    expect(creatorHtml).toContain("Selected channels and work.");
    expect(creatorHtml).toContain("Obsidian Optics");
    expect(creatorHtml).toContain("https://www.youtube.com/@ObsidianOptics_in");
    expect(creatorHtml).toContain("Visit Channel");
    expect(creatorHtml).not.toContain("Daily Decipher");
    expect(creatorHtml).not.toContain("BEASTIFIED");
    expect(creatorHtml).not.toContain("153,049");
    expect(creatorHtml).not.toContain("unsplash.com");
    expect(creatorHtml).not.toContain("Featured videos");
  });

  it("renders the dedicated Technex'26 Event & Certificate Hub and consolidated card route accurately with zero duplicates, zero images, and exact 5 Finalist / 1 First Round distinction", async () => {
    expect(TECHNEX26_ROUTE).toBe("/certificates/technex-26");
    expect(TECHNEX26.events).toHaveLength(6);
    expect(TECHNEX26.stats).toEqual({ total: 6, finalist: 5, firstRound: 1 });
    expect(TECHNEX26.datesDisplay).toBe("13–15 March 2026");

    const finalists = TECHNEX26.events.filter((e) => e.achievement === "Finalist");
    const firstRound = TECHNEX26.events.filter((e) => e.achievement === "First Round");
    expect(finalists).toHaveLength(5);
    expect(firstRound).toHaveLength(1);
    expect(firstRound[0].title).toBe("Hack-It-Out");

    const expectedEvents = [
      {
        index: "01",
        title: "Stellar Analytics",
        team: "The Insight Nebula",
        leader: "Sounak Chowdhury",
        memberCount: 2,
        achievement: "Finalist",
        url: "https://psychological-olive-kwbatb84.edgeone.dev",
      },
      {
        index: "02",
        title: "Dune Hall Extreme",
        team: "RoboGeeks",
        leader: "Sounak Chowdhury",
        memberCount: 4,
        achievement: "Finalist",
        url: "https://awkward-scarlet-bpplylmx.edgeone.dev",
      },
      {
        index: "03",
        title: "AstroQuiz",
        team: "EarthisFlat",
        leader: "Sounak Chowdhury",
        memberCount: 2,
        achievement: "Finalist",
        url: "https://thoughtful-fuchsia-qdohdhkq.edgeone.dev",
      },
      {
        index: "04",
        title: "Star-Hopping",
        team: "LowkeyLeapers",
        leader: "Sounak Chowdhury",
        memberCount: 2,
        achievement: "Finalist",
        url: "https://shared-sapphire-cjozqgvk.edgeone.dev",
      },
      {
        index: "05",
        title: "Eureka – Varanasi Sustainability Case Challenge",
        team: "PATANJALI",
        leader: "MD. Najmus Sakib Pervej",
        memberCount: 2,
        achievement: "Finalist",
        url: "https://inevitable-sapphire-wvb9ljt1.edgeone.dev",
      },
      {
        index: "06",
        title: "Hack-It-Out",
        team: "Tech Titans",
        leader: "Sounak Chowdhury",
        memberCount: 4,
        achievement: "First Round",
        url: "https://secure-blue-9ikr9mjj.edgeone.dev",
      },
    ];

    for (const expected of expectedEvents) {
      const actual = TECHNEX26.events.find((e) => e.title === expected.title);
      expect(actual).toBeDefined();
      expect(actual!.index).toBe(expected.index);
      expect(actual!.team).toBe(expected.team);
      expect(actual!.leader).toBe(expected.leader);
      expect(actual!.role).toBe("Team Member");
      expect(actual!.memberCount).toBe(expected.memberCount);
      expect(actual!.achievement).toBe(expected.achievement);
      expect(actual!.certificateUrl).toBe(expected.url);
    }

    // Ensure exactly one Technex'26 record exists in both baseline and repository listings
    const technexInInitial = INITIAL_CERTIFICATES.filter((c) =>
      c.title.toLowerCase().includes("technex")
    );
    expect(technexInInitial).toHaveLength(1);
    expect(technexInInitial[0].id).toBe("comp-technex-iit-bhu");

    const parentCardHtml = renderWithProviders(
      <AchievementCard record={technexInInitial[0]} onViewDetails={() => {}} onInspect={() => {}} />
    );
    expect(parentCardHtml).toContain("All Events &amp; Certificates");
    expect(parentCardHtml).toContain(`href="${TECHNEX26_ROUTE}"`);
    expect(parentCardHtml).toContain("View Details");
    expect(parentCardHtml).toContain("Inspect Record");
    expect(parentCardHtml).not.toContain("Open Source");

    const repoAll = await listCertificates();
    expect(repoAll.filter((c) => c.title.toLowerCase().includes("technex"))).toHaveLength(1);
    const repoSearch = await listCertificates({ search: "LowkeyLeapers" });
    expect(repoSearch.map((c) => c.id)).toContain("comp-technex-iit-bhu");
    expect(matchesTechnexSearch("PATANJALI")).toBe(true);
    expect(matchesTechnexSearch("Hack-It-Out")).toBe(true);
    expect(matchesTechnexSearch("NonExistentEventXYZ")).toBe(false);

    // Ensure dedicated Event & Certificate Hub page renders accurately with zero raw visible URLs
    const hubHtml = renderWithProviders(<TechnexCertificateHub />);
    const normalizedHub = hubHtml.replace(/<!-- -->/g, "");
    expect(normalizedHub).toContain("TECHNEX&#x27;26");
    expect(normalizedHub).toContain("Event &amp;");
    expect(normalizedHub).toContain("Certificate Hub");
    expect(normalizedHub).toContain("TX-2026-IITBHU");
    expect(normalizedHub).toContain("06");
    expect(normalizedHub).toContain("05");
    expect(normalizedHub).toContain("01");
    expect(normalizedHub).toContain("Competitions");
    expect(normalizedHub).toContain("Finalist achievements");
    expect(normalizedHub).toContain("First-round participation");
    expect(normalizedHub).toContain("Role: Team Member");
    expect(normalizedHub).toContain("Event Details");
    expect(normalizedHub).toContain('aria-expanded="false"');
    expect(normalizedHub).toContain("View Certificate");
    expect(normalizedHub).toContain('target="_blank"');
    expect(normalizedHub).toContain('rel="noopener noreferrer"');
    expect(normalizedHub).toContain("Back to Certificates");
    expect(hubHtml).not.toContain("<img");
    expect(hubHtml).not.toContain(">https://");
    expect(hubHtml).not.toContain(">Download<");

    for (const ev of expectedEvents) {
      expect(normalizedHub).toContain(`EVENT ${ev.index}`);
      expect(normalizedHub).toContain(ev.title);
      expect(normalizedHub).toContain(ev.team);
      expect(normalizedHub).toContain(`Team Leader: ${ev.leader}`);
      expect(normalizedHub).toContain(`${ev.memberCount} Members`);
      expect(normalizedHub).toContain(`href="${ev.url}"`);
    }

    // Ensure expanded modal view stays in sync with updated central dataset
    const expandedHtml = renderWithProviders(<Technex26ExpandedSection />);
    const normalizedExpanded = expandedHtml.replace(/<!-- -->/g, "");
    expect(normalizedExpanded).toContain("6 events");
    expect(normalizedExpanded).toContain("5/6");
    expect(normalizedExpanded).toContain("1/6");
    expect(normalizedExpanded).toContain("Open Dedicated Hub");
    expect(normalizedExpanded).toContain(`href="${TECHNEX26_ROUTE}"`);
    expect(expandedHtml).not.toContain("<img");
    expect(expandedHtml).not.toContain(">https://");

    const appSource = fs.readFileSync(path.resolve("src/App.tsx"), "utf8");
    expect(appSource).toContain('"/certificates/technex-26"');
    expect(appSource).toContain("TechnexCertificateHub");
  });

  it("renders Holocron: The Hackathon (2026) exactly once with participation details and no fabricated team fields", () => {
    const matches = INITIAL_CERTIFICATES.filter((c) => c.id === "holocron-hackathon-2026");
    expect(matches).toHaveLength(1);
    const holocron = matches[0];
    expect(holocron.team).toBeUndefined();
    expect(holocron.teamMembers).toBeUndefined();
    expect(holocron.credentialId).toBeUndefined();
    expect(holocron.role).toBe("Participant");
    expect(holocron.participants).toEqual(["Sayam Mukherjee", "Aarush Roy"]);
    expect(holocron.certificateUrl).toBe("https://relieved-gray-8dpoh6me.edgeone.dev");

    const cardHtml = renderWithProviders(
      <AchievementCard record={holocron} onViewDetails={() => {}} onInspect={() => {}} />
    );
    expect(cardHtml).toContain("Holocron: The Hackathon");
    expect(cardHtml).toContain("COMPETITION · 2026");
    expect(cardHtml).toContain("Certificate of Participation");
    expect(cardHtml).toContain("12 December 2026");
    expect(cardHtml).toContain("Campus 25, KIIT");
    expect(cardHtml).toContain("AlgoZenith KIIT Chapter");
    expect(cardHtml).toContain("Kodewreck");
    expect(cardHtml).toContain("Other Participant");
    expect(cardHtml).toContain("Aarush Roy");
    expect(cardHtml).toContain('href="https://relieved-gray-8dpoh6me.edgeone.dev"');
    expect(cardHtml).toContain('target="_blank"');
    expect(cardHtml).toContain('rel="noopener noreferrer"');
    expect(cardHtml).toContain("Inspect Record");
    expect(cardHtml).toContain("Open Source");
    expect(cardHtml).not.toContain("Team Leader");
    expect(cardHtml).not.toContain("<img");
    expect(cardHtml).not.toMatch(/\bfinalist\b|\bwinner\b/i);
    expect(cardHtml).not.toContain(">https://relieved-gray-8dpoh6me.edgeone.dev<");

    const pageHtml = renderWithProviders(<CertificatesPage />);
    expect(pageHtml).toContain("Holocron: The Hackathon");
    expect(pageHtml).toContain("DATAFORGE 2026");
  });
});
