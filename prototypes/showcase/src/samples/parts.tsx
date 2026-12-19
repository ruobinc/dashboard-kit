import * as React from "react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"

/**
 * One sample: the chart type as a small label, then the conclusion as the
 * title and what is compared over which period as the description.
 */
export function SampleCard({
  kind,
  title,
  description,
  className,
  children,
}: {
  kind: string
  title: string
  description: string
  className?: string
  children: React.ReactNode
}) {
  const id = React.useId()
  return (
    <Card className={cn("shadow-xs", className)}>
      <CardHeader>
        <p className="text-xs text-muted-foreground">{kind}</p>
        <CardTitle id={`${id}-title`}>{title}</CardTitle>
        <CardDescription id={`${id}-description`}>{description}</CardDescription>
      </CardHeader>
      {/* The chart is named by its conclusion and described by what it compares. */}
      <CardContent role="figure" aria-labelledby={`${id}-title`} aria-describedby={`${id}-description`}>
        {children}
      </CardContent>
    </Card>
  )
}
