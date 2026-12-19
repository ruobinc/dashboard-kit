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
  return (
    <Card className={cn("shadow-xs", className)}>
      <CardHeader>
        <p className="text-xs text-muted-foreground">{kind}</p>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}
