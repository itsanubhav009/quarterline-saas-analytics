import { generateDataset, FIRST_MONTH, LAST_MONTH } from "./metrics/generate"
import { allEvents } from "./metrics/compute"

/** Built once per server/client module load. */
export const customers = generateDataset()
export const events = allEvents(customers)
export { FIRST_MONTH, LAST_MONTH }
export const customerById = new Map(customers.map((c) => [c.id, c]))
