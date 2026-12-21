/**
 * Official early-career / student pages of big employers whose job boards we
 * can't read (data/companies.csv: ats = unknown). Links only: we never fetch
 * these sites or their job data. `deepLinkUnchecked: true` marks an address
 * written from memory and not opened by anyone; Juan opened the seven student
 * pages (Google … Oracle) on 21 Dec and they are fine, so none is flagged now.
 * The rest are the careers addresses already recorded in data/companies.csv.
 */
export type BigTechProgramme = {
  name: string;
  /** Matches the slug in data/companies.csv. */
  slug: string;
  url: string;
  note?: string;
  /** True: a deep link to a student page written from memory, not verified. False: the careers root from companies.csv. */
  deepLinkUnchecked: boolean;
};

export const BIG_TECH_PROGRAMMES: BigTechProgramme[] = [
  { name: "Google", slug: "google", url: "https://buildyourfuture.withgoogle.com/", note: "Students and graduates", deepLinkUnchecked: false },
  { name: "Amazon", slug: "amazon", url: "https://www.amazon.jobs/en/landing_pages/students", note: "Internships and graduate programmes", deepLinkUnchecked: false },
  { name: "Apple", slug: "apple", url: "https://www.apple.com/careers/us/students.html", note: "Students page (US-hosted, links to Europe)", deepLinkUnchecked: false },
  { name: "Meta", slug: "meta", url: "https://www.metacareers.com/careerprograms/students", deepLinkUnchecked: false },
  { name: "Microsoft", slug: "microsoft", url: "https://careers.microsoft.com/students/us/en", note: "Students and graduates", deepLinkUnchecked: false },
  { name: "Nvidia", slug: "nvidia", url: "https://www.nvidia.com/en-us/about-nvidia/careers/university-recruiting/", note: "University recruiting", deepLinkUnchecked: false },
  { name: "Oracle", slug: "oracle", url: "https://www.oracle.com/careers/students-grads/", note: "Students and graduates", deepLinkUnchecked: false },
  { name: "SAP", slug: "sap", url: "https://jobs.sap.com", note: "Careers site: filter for students and graduates", deepLinkUnchecked: false },
  { name: "Salesforce", slug: "salesforce", url: "https://www.salesforce.com", note: "Company home page: careers link in the footer", deepLinkUnchecked: false },
  { name: "IBM", slug: "ibm", url: "https://www.ibm.com", note: "Company home page: careers link in the footer", deepLinkUnchecked: false },
  { name: "Cisco", slug: "cisco", url: "https://www.cisco.com", note: "Company home page: careers link in the footer", deepLinkUnchecked: false },
  { name: "HP", slug: "hp", url: "https://www.hp.com", note: "Company home page: careers link in the footer", deepLinkUnchecked: false },
  { name: "Booking.com", slug: "booking", url: "https://careers.booking.com", note: "Careers site: filter for students and graduates", deepLinkUnchecked: false },
  { name: "Zalando", slug: "zalando", url: "https://jobs.zalando.com", note: "Careers site: filter for students and graduates", deepLinkUnchecked: false },
  { name: "Bloomberg", slug: "bloomberg", url: "https://www.bloomberg.com/careers", note: "Careers site: students and early careers", deepLinkUnchecked: false },
  { name: "Revolut", slug: "revolut", url: "https://www.revolut.com/careers", deepLinkUnchecked: false },
  { name: "Visa", slug: "visa", url: "https://corporate.visa.com/en/jobs", deepLinkUnchecked: false },
  { name: "ASML", slug: "asml", url: "https://www.asml.com/careers", deepLinkUnchecked: false },
  { name: "Spotify", slug: "spotify", url: "https://www.lifeatspotify.com", deepLinkUnchecked: false },
];
