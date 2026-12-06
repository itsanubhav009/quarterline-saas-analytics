import { Overview } from "@/components/overview/overview"
import { allOverviews, recentEvents } from "@/lib/overview-data"

export default function Page() {
  return <Overview all={allOverviews()} recent={recentEvents()} />
}
