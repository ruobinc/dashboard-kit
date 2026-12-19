import { StateMessage } from "@/components/data-state"
import { Card } from "@/components/ui/card"

/** A screen with nothing on it yet. Shows the same message as a section with no data. */
export function PlaceholderView() {
  return (
    <Card className="justify-center">
      <StateMessage status="empty" className="h-[260px]" />
    </Card>
  )
}
