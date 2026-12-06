import type { Metadata } from "next"
import { CohortView } from "@/components/cohort-view"

export const metadata: Metadata = { title: "Cohort retention", description: "Logo and revenue retention by sign-up month, as a heatmap.", alternates: { canonical: "/cohorts" } }

export default function CohortsPage() {
  return <CohortView />
}
