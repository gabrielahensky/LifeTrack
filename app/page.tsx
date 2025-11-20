"use client"

import { useState, useEffect } from "react"
import { Home, TrendingUp, Heart, Settings } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import Onboarding from "@/components/onboarding"
import Dashboard from "@/components/dashboard"
import Expenses from "@/components/expenses"
import Wishlist from "@/components/wishlist"
import ProfileSettings from "@/components/profile-settings"

export default function App() {
  const [currentTab, setCurrentTab] = useState("home")
  const [mounted, setMounted] = useState(false)
  const [isOnboarded, setIsOnboarded] = useState(false)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const checkAuth = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      setUser(user)

      if (!user) {
        router.push("/auth/login")
        return
      }

      // Check if user has completed onboarding
      const onboarded = localStorage.getItem("lifetrack-onboarded")
      setIsOnboarded(!!onboarded)
      setMounted(true)
    }

    checkAuth()
  }, [router, supabase])

  if (!mounted) return null

  if (!isOnboarded) {
    return <Onboarding onComplete={() => setIsOnboarded(true)} />
  }

  const renderContent = () => {
    switch (currentTab) {
      case "home":
        return <Dashboard />
      case "expenses":
        return <Expenses />
      case "wishlist":
        return <Wishlist />
      case "settings":
        return <ProfileSettings />
      default:
        return <Dashboard />
    }
  }

  return (
    <div className="flex flex-col h-screen bg-background">
      {/* Main content area */}
      <main className="flex-1 overflow-y-auto pb-20">{renderContent()}</main>

      <nav className="fixed bottom-0 left-0 right-0 glass-card glass-card-dark border-t rounded-t-3xl">
        <div className="flex justify-around items-center h-20 max-w-screen-md mx-auto w-full">
          {[
            { id: "home", icon: Home, label: "Home" },
            { id: "expenses", icon: TrendingUp, label: "Expenses" },
            { id: "wishlist", icon: Heart, label: "Wishlist" },
            { id: "settings", icon: Settings, label: "Settings" },
          ].map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              onClick={() => setCurrentTab(id)}
              className={`flex flex-col items-center justify-center w-full h-full gap-1 transition-all ${
                currentTab === id ? "text-primary" : "text-muted-foreground hover:text-foreground"
              }`}
              aria-label={label}
            >
              <Icon size={24} />
              <span className="text-xs font-semibold">{label}</span>
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
