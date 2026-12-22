export type TechnexAchievement = "Finalist" | "First Round";

export const TECHNEX26_ROUTE = "/certificates/technex-26";

export interface TechnexEvent {
  id: string;
  index: string;
  title: string;
  team: string;
  leader: string;
  role: "Team Member";
  memberCount: number;
  achievement: TechnexAchievement;
  recognitionLabel: string;
  certificateUrl: string;
  description: string;
  contribution: string[];
  focusTags: string[];
}

export interface Technex26Dataset {
  id: string;
  festivalName: string;
  title: string;
  eventType: string;
  organizer: string;
  venue: string;
  datesDisplay: string;
  startDate: string;
  endDate: string;
  year: number;
  credentialId: string;
  summary: string;
  fullDescription: string;
  recordNote: string;
  stats: {
    total: number;
    finalist: number;
    firstRound: number;
  };
  sharedContributionSummary: string;
  sharedContributions: string[];
  events: TechnexEvent[];
}

export const TECHNEX26: Technex26Dataset = {
  id: "comp-technex-iit-bhu",
  festivalName: "Technex'26",
  title: "Multi-Event Finalist | Technex'26",
  eventType: "Annual Techno-Management Fest",
  organizer: "IIT (BHU) Varanasi",
  venue: "IIT (BHU), Varanasi, Uttar Pradesh, India",
  datesDisplay: "13–15 March 2026",
  startDate: "2026-03-13",
  endDate: "2026-03-15",
  year: 2026,
  credentialId: "TX-2026-IITBHU",
  summary:
    "Consolidated Technex'26 record spanning 6 competitions at IIT (BHU) Varanasi (13–15 March 2026): 5 Finalist achievements and 1 First-Round participation (Hack-It-Out).",
  fullDescription:
    "Participated as a team member across 6 technical, sustainability, analytics, and astronomy competitions during Technex'26, the annual techno-management fest of IIT (BHU), Varanasi (13–15 March 2026). Achieved Finalist standing in 5 competitions (Stellar Analytics, Dune Hall Extreme, AstroQuiz, Star-Hopping, and Eureka – Varanasi Sustainability Case Challenge) and reached the First Round in Hack-It-Out.",
  recordNote:
    "Consolidated into one parent archive entry to avoid duplicate Technex'26 listings. Hack-It-Out is recorded as First-Round participation and is not counted as a Finalist achievement. Sayam Mukherjee participated as a team member across all six competitions; individual team leaders are recorded per event.",
  stats: {
    total: 6,
    finalist: 5,
    firstRound: 1,
  },
  sharedContributionSummary:
    "Contributed as a team member across six competitions during the 3-day festival, supporting software engineering, prototyping, data analysis, research, technical documentation, and presentation delivery.",
  sharedContributions: [
    "Frontend and backend software development across technical and hackathon tracks.",
    "Hardware architecture, prototyping, prototype coding, and testing.",
    "Data collection, preprocessing, analysis, visualization, and research.",
    "Presentation preparation, technical documentation, project planning, and validation.",
  ],
  events: [
    {
      id: "technex26-stellar-analytics",
      index: "01",
      title: "Stellar Analytics",
      team: "The Insight Nebula",
      leader: "Sounak Chowdhury",
      role: "Team Member",
      memberCount: 2,
      achievement: "Finalist",
      recognitionLabel: "Finalist",
      certificateUrl: "https://psychological-olive-kwbatb84.edgeone.dev",
      description:
        "A data analytics and astronomy-based competition involving dataset preprocessing, exploratory data analysis, visualization, dashboard creation, and presentation of findings.",
      contribution: [
        "Software development",
        "Data collection and preprocessing",
        "Data analysis and visualization",
        "Presentation preparation",
      ],
      focusTags: ["Data Analysis", "Visualization", "Astronomy"],
    },
    {
      id: "technex26-dune-hall-extreme",
      index: "02",
      title: "Dune Hall Extreme",
      team: "RoboGeeks",
      leader: "Sounak Chowdhury",
      role: "Team Member",
      memberCount: 4,
      achievement: "Finalist",
      recognitionLabel: "Finalist",
      certificateUrl: "https://awkward-scarlet-bpplylmx.edgeone.dev",
      description:
        "A rover-based engineering challenge focused on navigating obstacle-filled arenas while minimizing sand loss and optimizing completion time.",
      contribution: [
        "Hardware architecture and prototyping",
        "Software development",
        "Prototype coding and testing",
        "Technical coordination and presentation",
      ],
      focusTags: ["Hardware Prototyping", "Software", "Robotics"],
    },
    {
      id: "technex26-astroquiz",
      index: "03",
      title: "AstroQuiz",
      team: "EarthisFlat",
      leader: "Sounak Chowdhury",
      role: "Team Member",
      memberCount: 2,
      achievement: "Finalist",
      recognitionLabel: "Finalist",
      certificateUrl: "https://thoughtful-fuchsia-qdohdhkq.edgeone.dev",
      description:
        "A national-level astronomy and astrophysics quiz featuring online preliminaries followed by offline final rounds conducted by the Astronomy Club of IIT (BHU).",
      contribution: [
        "Research and preparation",
        "Technical analysis",
        "Team coordination",
      ],
      focusTags: ["Astronomy", "Astrophysics", "Technical Quiz"],
    },
    {
      id: "technex26-star-hopping",
      index: "04",
      title: "Star-Hopping",
      team: "LowkeyLeapers",
      leader: "Sounak Chowdhury",
      role: "Team Member",
      memberCount: 2,
      achievement: "Finalist",
      recognitionLabel: "Finalist",
      certificateUrl: "https://shared-sapphire-cjozqgvk.edgeone.dev",
      description:
        "An astronomy-focused practical competition involving telescope orientation, celestial object identification, and timed star-hopping challenges.",
      contribution: [
        "Research and preparation",
        "Practical observation",
        "Technical coordination",
      ],
      focusTags: ["Celestial Navigation", "Observation", "Astronomy"],
    },
    {
      id: "technex26-eureka-sustainability",
      index: "05",
      title: "Eureka – Varanasi Sustainability Case Challenge",
      team: "PATANJALI",
      leader: "MD. Najmus Sakib Pervej",
      role: "Team Member",
      memberCount: 2,
      achievement: "Finalist",
      recognitionLabel: "Finalist",
      certificateUrl: "https://inevitable-sapphire-wvb9ljt1.edgeone.dev",
      description:
        "A sustainability challenge focused on urban issues through field assessment, stakeholder interaction, solution development, and final case presentation before a jury.",
      contribution: [
        "Research and data collection",
        "Solution development",
        "Presentation preparation",
        "Technical documentation",
      ],
      focusTags: ["Sustainability Case", "Research", "Documentation"],
    },
    {
      id: "technex26-hack-it-out",
      index: "06",
      title: "Hack-It-Out",
      team: "Tech Titans",
      leader: "Sounak Chowdhury",
      role: "Team Member",
      memberCount: 4,
      achievement: "First Round",
      recognitionLabel: "First Round",
      certificateUrl: "https://secure-blue-9ikr9mjj.edgeone.dev",
      description:
        "A multi-stage hackathon involving ideation, proposal submission, offline development, MVP deployment, and final pitching. The team progressed through the first round.",
      contribution: [
        "Software development",
        "Frontend and backend implementation",
        "Technical research",
        "Project planning and presentation",
      ],
      focusTags: ["Full-Stack", "Hackathon", "First Round"],
    },
  ],
};

export function isTechnexParentRecord(record?: { id?: string } | null): boolean {
  return Boolean(record && record.id === TECHNEX26.id);
}

export function matchesTechnexSearch(query: string): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return false;
  const haystacks = [
    TECHNEX26.festivalName,
    TECHNEX26.title,
    TECHNEX26.eventType,
    TECHNEX26.organizer,
    TECHNEX26.venue,
    TECHNEX26.datesDisplay,
    TECHNEX26.credentialId,
    TECHNEX26.summary,
    TECHNEX26.sharedContributionSummary,
    ...TECHNEX26.sharedContributions,
    ...TECHNEX26.events.flatMap((ev) => [
      ev.title,
      ev.team,
      ev.leader,
      ev.role,
      ev.achievement,
      ev.recognitionLabel,
      ev.description,
      ...ev.contribution,
      ...ev.focusTags,
    ]),
  ];
  return haystacks.some((value) => value.toLowerCase().includes(q));
}
