"use client"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"
import { CheckCircle2, Wallet } from "lucide-react"

export default function SignUpSuccessPage() {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10 bg-gradient-to-br from-background via-background to-primary/5">
      <div className="w-full max-w-sm">
        <div className="flex flex-col gap-6">
          {/* Logo */}
          <div className="flex items-center justify-center gap-2">
            <div className="rounded-full bg-gradient-to-br from-primary to-primary/70 p-2.5">
              <Wallet size={24} className="text-primary-foreground" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">LifeTrack</h1>
          </div>

          <Card className="border-border/40 bg-card/50 backdrop-blur-sm">
            <CardHeader>
              <div className="flex justify-center mb-4">
                <div className="rounded-full bg-primary/10 p-3">
                  <CheckCircle2 size={32} className="text-primary" />
                </div>
              </div>
              <CardTitle className="text-2xl text-center">Account Created!</CardTitle>
              <CardDescription className="text-center">Please check your email to confirm your account</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  We&apos;ve sent a confirmation link to your email address. Click the link to activate your account and
                  start using LifeTrack.
                </p>
                <p className="text-sm text-muted-foreground">Once confirmed, you can login with your credentials.</p>
                <Button asChild className="w-full rounded-full bg-gradient-to-r from-primary to-primary/80">
                  <Link href="/auth/login">Back to Login</Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
