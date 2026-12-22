import type { getStudentDashboard } from "@/lib/students/student-dashboard";
import { formatStudentClassSchedule } from "@/lib/students/student-dashboard-presentation";
import { DashboardAction, DashboardCard, DashboardLink } from "./dashboard-card";

type DashboardData = Awaited<ReturnType<typeof getStudentDashboard>>;
const mutedClass = "text-xs leading-5 text-brand-muted dark:text-neutral-400";
const featuredMutedClass = "text-sm leading-6 text-white";
const headingClass = "break-words [overflow-wrap:anywhere] text-lg leading-snug font-bold";

const paths = {
  video: "M3 5h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M17 10l6-4v12l-6-4",
  calendar: "M5 5h14a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z M7 2v6 M17 2v6 M3 10h18",
  feedback: "M5 3h14a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 2-2z",
  focus: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z",
  learning: "M5 4h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M12 4v16",
};

function CardIcon({ name, className = "text-brand-violet dark:text-violet-300" }: { name: keyof typeof paths; className?: string }) {
  return <svg aria-hidden="true" focusable="false" className={`size-5 shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]} /></svg>;
}

export function NextLiveClass({ nextClass, timeZone }: { nextClass: DashboardData["classes"]["nextClass"]; timeZone: DashboardData["timeZone"] }) {
  const schedule = nextClass ? formatStudentClassSchedule(nextClass, timeZone) : null;
  return (
    <DashboardCard title="Your Next Live Class" icon={<CardIcon name="video" className="text-white" />} featured className="min-h-[236px]" action={nextClass && <span className="rounded-full bg-[#4433a5] px-3 py-1 text-xs font-medium text-white">Confirmed</span>}>
      {nextClass && schedule ? (
        <>
          <div className="space-y-1">
            <h3 className="break-words [overflow-wrap:anywhere] text-xl leading-snug font-bold sm:text-2xl">{nextClass.title}</h3>
            <p className="text-xs text-white">{nextClass.kind === "INDIVIDUAL" ? "Individual live class" : "Group live class"}</p>
          </div>
          <div className="flex items-start gap-2">
            <CardIcon name="calendar" className="mt-0.5 text-white" />
            <div className="min-w-0 space-y-1">
              <p className={featuredMutedClass}>{schedule.date}</p>
              <p className="break-words text-xs leading-5 text-white"><time dateTime={nextClass.startsAt}>{schedule.startTime}</time> – <time dateTime={nextClass.endsAt}>{schedule.endTime}</time> · {schedule.zoneLabel}</p>
            </div>
          </div>
          <div className="mt-auto"><DashboardAction href={`/student/lessons/${nextClass.id}`} light>View class <span aria-hidden="true">›</span></DashboardAction></div>
        </>
      ) : (
        <>
          <h3 className="text-lg font-bold">No upcoming confirmed classes</h3>
          <p className={featuredMutedClass}>Your next confirmed live class will appear here.</p>
          <div className="mt-auto"><DashboardAction href="/student/lessons" light>My Classes <span aria-hidden="true">›</span></DashboardAction></div>
        </>
      )}
    </DashboardCard>
  );
}

function LatestFeedback({ feedback }: { feedback: DashboardData["latestFeedback"] }) {
  return (
    <DashboardCard title="Latest Class Feedback" icon={<CardIcon name="feedback" />} className="@container min-h-[236px]">
      {feedback ? (
        <>
          <div className="space-y-0.5">
            <h3 className={headingClass}>{feedback.title}</h3>
            <p className={mutedClass}><time dateTime={feedback.lessonDate}>{new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: feedback.timeZone }).format(new Date(feedback.lessonDate))}</time> · Class feedback</p>
          </div>
          <dl className="grid min-w-0 gap-2 @min-[24rem]:grid-cols-2">
            <div className="min-w-0 rounded-lg bg-[#e3f4e9] p-3 text-[#215d43] dark:bg-emerald-950 dark:text-emerald-200">
              <dt className="text-xs font-bold">Strengths</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-xs leading-5">{feedback.strengths || "Not included in this feedback."}</dd>
            </div>
            <div className="min-w-0 rounded-lg bg-[#fbf0d8] p-3 text-[#79510e] dark:bg-amber-950 dark:text-amber-200">
              <dt className="text-xs font-bold">Areas for Improvement</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words [overflow-wrap:anywhere] text-xs leading-5">{feedback.areasForImprovement || "Not included in this feedback."}</dd>
            </div>
          </dl>
          <div className="mt-auto"><DashboardLink href={`/student/lessons/${feedback.lessonId}#teacher-feedback-heading`}>Read full feedback</DashboardLink></div>
        </>
      ) : (
        <>
          <p className={mutedClass}>Your teacher&apos;s published class feedback will appear here.</p>
          <div className="mt-auto"><DashboardLink href="/student/feedback">My Feedback</DashboardLink></div>
        </>
      )}
    </DashboardCard>
  );
}

function CurrentFocus({ focus, feedback }: { focus: DashboardData["currentFocus"]; feedback: DashboardData["latestFeedback"] }) {
  return (
    <section aria-labelledby="current-focus-heading" className="min-w-0 space-y-1 rounded-xl bg-[#eeebfa] px-4 py-3.5 sm:px-[18px] dark:bg-[#28213e] @min-[48rem]:col-span-2">
      <h2 id="current-focus-heading" className="flex items-center gap-2 text-xs font-bold text-[#5141a5] dark:text-violet-200"><CardIcon name="focus" className="text-current" /> Your Current Focus · Learning GPS</h2>
      {focus ? <p className={`whitespace-pre-wrap ${headingClass}`}>{focus}</p> : <p className={mutedClass}>Your learning focus will appear here once your teacher sets it.</p>}
      {feedback?.nextSteps && <>
        <p className={`whitespace-pre-wrap break-words [overflow-wrap:anywhere] ${mutedClass}`}>{feedback.nextSteps}</p>
        <DashboardLink href={`/student/lessons/${feedback.lessonId}#teacher-feedback-heading`}>Explore your next steps</DashboardLink>
      </>}
      {focus && !feedback?.nextSteps && <p className={mutedClass}>Defined by your teacher</p>}
    </section>
  );
}

function ClassActivity({ classes }: { classes: DashboardData["classes"] }) {
  return (
    <DashboardCard title="Your Class Activity">
      <dl className="grid grid-cols-2 gap-2">
        <div className="min-w-0 rounded-lg bg-[#f5f4fa] p-3 dark:bg-neutral-800">
          <dt className="break-words text-xs text-brand-muted dark:text-neutral-400">Classes completed</dt>
          <dd className="mt-2 break-words text-2xl font-bold tabular-nums">{classes.completed}</dd>
        </div>
        <div className="min-w-0 rounded-lg bg-[#eeebfa] p-3 dark:bg-[#28213e]">
          <dt className="break-words text-xs text-brand-muted dark:text-neutral-300">Upcoming classes</dt>
          <dd className="mt-2 break-words text-2xl font-bold tabular-nums text-[#5141a5] dark:text-violet-200">{classes.upcoming}</dd>
        </div>
      </dl>
      <div className="mt-auto"><DashboardLink href="/student/lessons">My Classes</DashboardLink></div>
    </DashboardCard>
  );
}

function ContinueLearning({ learning, unavailable }: { learning: DashboardData["continueLearning"]; unavailable: boolean }) {
  return (
    <DashboardCard title="Continue Learning" icon={<CardIcon name="learning" />}>
      <div className="space-y-1">
        {learning && <h3 className={headingClass}>{learning.title}</h3>}
        <p className={mutedClass}>{unavailable ? "Your assigned learning experiences could not be loaded." : learning ? "Explore your assigned learning experiences." : "No unfinished learning experiences. Visit My Learning to review your assignments."}</p>
      </div>
      <div className="mt-auto"><DashboardAction href="/student/materials">Go to My Learning</DashboardAction></div>
    </DashboardCard>
  );
}

export function StudentDashboardGrid({ data }: { data: DashboardData }) {
  return (
    <div className="@container min-w-0">
      <div className="grid min-w-0 grid-cols-1 items-stretch gap-3.5 @min-[48rem]:grid-cols-2">
        <NextLiveClass nextClass={data.classes.nextClass} timeZone={data.timeZone} />
        <LatestFeedback feedback={data.latestFeedback} />
        <CurrentFocus focus={data.currentFocus} feedback={data.latestFeedback} />
        <ClassActivity classes={data.classes} />
        <ContinueLearning learning={data.continueLearning} unavailable={data.learningUnavailable} />
      </div>
    </div>
  );
}
