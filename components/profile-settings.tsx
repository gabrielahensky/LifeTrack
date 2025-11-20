"use client"

import { useState, useEffect } from "react"
import { Moon, Globe, DollarSign, RotateCcw, LogOut, Mail } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

export default function ProfileSettings() {
  const [mounted, setMounted] = useState(false)
  const [currency, setCurrency] = useState("IDR")
  const [budget, setBudget] = useState("")
  const [darkMode, setDarkMode] = useState(false)
  const [language, setLanguage] = useState("English")
  const [showConfirm, setShowConfirm] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [isLoggingOut, setIsLoggingOut] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  const currencies = ["IDR", "USD", "EUR", "GBP", "JPY", "SGD", "AUD", "CAD"]

  useEffect(() => {
    const loadSettings = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser()
        setUser(user)

        if (user) {
          const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single()

          if (profile) {
            setCurrency(profile.currency || "IDR")
            setBudget(profile.monthly_budget?.toString() || "")
            setLanguage(profile.language || "English")
            setDarkMode(profile.dark_mode || false)
          }
        }
      } catch (error) {
        console.error("Error loading settings:", error)
      }

      // Load local settings for dark mode
      const savedDarkMode = localStorage.getItem("lifetrack-darkmode") === "true"
      setDarkMode(savedDarkMode)

      setMounted(true)

      if (savedDarkMode) {
        document.documentElement.classList.add("dark")
      }
    }

    loadSettings()
  }, [supabase])

  if (!mounted) return null

  const handleCurrencyChange = async (newCurrency: string) => {
    setCurrency(newCurrency)
    await saveSettings({ currency: newCurrency })
  }

  const handleBudgetChange = async (newBudget: string) => {
    setBudget(newBudget)
    await saveSettings({ monthly_budget: newBudget ? Number.parseFloat(newBudget) : 0 })
  }

  const handleLanguageChange = async (newLanguage: string) => {
    setLanguage(newLanguage)
    localStorage.setItem("lifetrack-language", newLanguage)
  }

  const handleDarkModeToggle = () => {
    const newDarkMode = !darkMode
    setDarkMode(newDarkMode)
    localStorage.setItem("lifetrack-darkmode", newDarkMode.toString())

    if (newDarkMode) {
      document.documentElement.classList.add("dark")
    } else {
      document.documentElement.classList.remove("dark")
    }
  }

  const saveSettings = async (updates: any) => {
    if (!user) return
    setIsSaving(true)

    try {
      const { error } = await supabase.from("profiles").update(updates).eq("id", user.id)

      if (error) throw error
    } catch (error) {
      console.error("Error saving settings:", error)
    } finally {
      setIsSaving(false)
    }
  }

  const handleLogout = async () => {
    setIsLoggingOut(true)
    try {
      await supabase.auth.signOut()
      localStorage.removeItem("lifetrack-onboarded")
      router.push("/auth/login")
    } catch (error) {
      console.error("Error logging out:", error)
      setIsLoggingOut(false)
    }
  }

  const handleResetData = async () => {
    if (!user) return

    try {
      // Delete all user data from Supabase
      await supabase.from("expenses").delete().eq("user_id", user.id)
      await supabase.from("income").delete().eq("user_id", user.id)
      await supabase.from("wishlist").delete().eq("user_id", user.id)

      // Reset profile to defaults
      await supabase
        .from("profiles")
        .update({
          currency: "IDR",
          monthly_budget: 0,
          language: "English",
          dark_mode: false,
        })
        .eq("id", user.id)

      // Reset local settings
      localStorage.removeItem("lifetrack-expenses")
      localStorage.removeItem("lifetrack-income")
      localStorage.removeItem("lifetrack-wishlist")
      localStorage.removeItem("lifetrack-onboarded")

      setShowConfirm(false)
      window.location.reload()
    } catch (error) {
      console.error("Error resetting data:", error)
    }
  }

  return (
    <div className="max-w-screen-md mx-auto p-4 space-y-6">
      {/* Header */}
      <div className="pt-6">
        <h1 className="text-3xl font-bold text-foreground mb-1">Settings</h1>
        <p className="text-muted-foreground">Manage your preferences</p>
      </div>

      {user && (
        <div className="bg-card rounded-lg p-4 border border-border space-y-3">
          <div className="flex items-center gap-2 mb-3">
            <Mail size={20} className="text-primary" />
            <h2 className="font-semibold text-foreground">Account</h2>
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Email</p>
              <p className="text-sm font-medium text-foreground">{user.email}</p>
            </div>
          </div>
        </div>
      )}

      {/* Currency */}
      <div className="bg-card rounded-lg p-4 border border-border space-y-3">
        <div className="flex items-center gap-2 mb-3">
          <DollarSign size={20} className="text-primary" />
          <h2 className="font-semibold text-foreground">Currency</h2>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {currencies.map((curr) => (
            <button
              key={curr}
              onClick={() => handleCurrencyChange(curr)}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                currency === curr
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:bg-secondary"
              }`}
            >
              {curr}
            </button>
          ))}
        </div>
      </div>

      {/* Monthly Budget */}
      <div className="bg-card rounded-lg p-4 border border-border space-y-3">
        <h2 className="font-semibold text-foreground">Monthly Budget</h2>
        <input
          type="number"
          value={budget}
          onChange={(e) => handleBudgetChange(e.target.value)}
          placeholder="Enter your monthly budget"
          className="w-full px-4 py-2 rounded-lg border border-border bg-card text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          disabled={isSaving}
        />
        <p className="text-xs text-muted-foreground">Used to track your spending progress on the dashboard</p>
      </div>

      {/* Language */}
      <div className="bg-card rounded-lg p-4 border border-border space-y-3">
        <div className="flex items-center gap-2 mb-3">
          <Globe size={20} className="text-primary" />
          <h2 className="font-semibold text-foreground">Language</h2>
        </div>
        <select
          value={language}
          onChange={(e) => handleLanguageChange(e.target.value)}
          className="w-full px-4 py-2 rounded-lg border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
        >
          <option value="English">English</option>
          <option value="Indonesian">Indonesian (Bahasa Indonesia)</option>
          <option value="Spanish">Spanish</option>
          <option value="French">French</option>
          <option value="German">German</option>
        </select>
        <p className="text-xs text-muted-foreground">More languages coming soon</p>
      </div>

      {/* Dark Mode */}
      <div className="bg-card rounded-lg p-4 border border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Moon size={20} className="text-primary" />
          <h2 className="font-semibold text-foreground">Dark Mode</h2>
        </div>
        <button
          onClick={handleDarkModeToggle}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            darkMode ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          }`}
        >
          {darkMode ? "On" : "Off"}
        </button>
      </div>

      {/* App Version & Info */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <h2 className="font-semibold text-foreground mb-2">About LifeTrack</h2>
        <p className="text-sm text-muted-foreground">v1.0.0 - Cloud Edition</p>
        <p className="text-xs text-muted-foreground mt-1">Your personal finance companion for mindful spending</p>
      </div>

      <div className="bg-card rounded-lg p-4 border border-border space-y-3">
        <div className="flex items-center gap-2 mb-3">
          <LogOut size={20} className="text-primary" />
          <h2 className="font-semibold text-foreground">Session</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Logout from your account and login on another device to access your data.
        </p>
        <button
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="w-full px-4 py-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors font-medium disabled:opacity-50"
        >
          {isLoggingOut ? "Logging out..." : "Logout"}
        </button>
      </div>

      {/* Reset Data */}
      <div className="bg-card rounded-lg p-4 border border-border space-y-3">
        <div className="flex items-center gap-2 mb-3">
          <RotateCcw size={20} className="text-destructive" />
          <h2 className="font-semibold text-foreground">Data Management</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          This action cannot be undone. It will clear all your data and reset the app.
        </p>
        <button
          onClick={() => setShowConfirm(true)}
          className="w-full px-4 py-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors font-medium"
        >
          Clear All Data
        </button>
      </div>

      {/* Reset confirmation modal */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card rounded-lg p-6 border border-border max-w-sm space-y-4">
            <h3 className="text-lg font-semibold text-foreground">Clear All Data?</h3>
            <p className="text-muted-foreground">
              This will permanently delete all your expenses, income, wishlist, and settings. This action cannot be
              undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConfirm(false)}
                className="flex-1 px-4 py-2 rounded-lg border border-border text-foreground hover:bg-secondary transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleResetData}
                className="flex-1 px-4 py-2 rounded-lg bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors font-medium"
              >
                Clear Data
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
