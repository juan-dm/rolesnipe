// What an account gives you, in four lines. Shown in the sign-up panel and on
// /signin. Each line describes something /saved or a list (MyList.tsx) does today.
const BENEFITS = [
  {
    title: "A shortlist",
    text: "Every role you save in one place, even after the listing closes.",
    tone: "bg-tag-mint",
    icon: <path d="M6 3.5h8a1 1 0 0 1 1 1v12l-5-3.6-5 3.6v-12a1 1 0 0 1 1-1z" />,
  },
  {
    title: "Application tracking",
    text: "Move each role from Saved to Applied, Interview and Offer.",
    tone: "bg-tag-peach",
    icon: <path d="M3 4h3.6v12H3zM8.2 4h3.6v8H8.2zM13.4 4H17v5h-3.6z" />,
  },
  {
    title: "New for you this week",
    text: "New roles that fit your graduation year, languages and countries.",
    tone: "bg-tag-ice",
    icon: <path d="M4 5.5h12a.5.5 0 0 1 .5.5v10a.5.5 0 0 1-.5.5H4a.5.5 0 0 1-.5-.5V6a.5.5 0 0 1 .5-.5zM3.5 9h13M7 3.5v3M13 3.5v3" />,
  },
  {
    title: "Shorter lists",
    text: "See only roles you can apply to, and hide the ones you’ve already opened.",
    tone: "bg-tag-mint",
    icon: <path d="M3.5 5h13M6 10h8M8.5 15h3" />,
  },
];

export function SignupBenefits() {
  return (
    <ul className="flex flex-col gap-3.5">
      {BENEFITS.map(({ title, text, tone, icon }) => (
        <li key={title} className="flex items-start gap-3">
          <span aria-hidden="true" className={`inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-tag-ink ${tone}`}>
            <svg viewBox="0 0 20 20" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              {icon}
            </svg>
          </span>
          <span className="min-w-0 text-sm leading-snug">
            <span className="block text-[15px] font-semibold">{title}</span>
            <span className="text-muted">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
