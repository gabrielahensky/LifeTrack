"use client"

import { useState, useEffect } from "react"
import { Plus, X, Clock, AlertCircle, CheckCircle2, Heart, Mail } from "lucide-react"

interface WishlistItem {
  id: string
  name: string
  category: string
  price: number
  note: string
  type: "essential" | "impulsive"
  createdDate: string
  status: "waiting" | "considering" | "purchased" | "skipped"
  lastReminderDate?: string
  reminderCount: number
  reminderEmailSent?: boolean
  reconsiderEmailSent?: boolean
  emailSentAt?: string
}

export default function Wishlist() {
  const [mounted, setMounted] = useState(false)
  const [items, setItems] = useState<WishlistItem[]>([])
  const [currency, setCurrency] = useState("IDR")
  const [showForm, setShowForm] = useState(false)
  const [activeReminder, setActiveReminder] = useState<string | null>(null)
  const [filterStatus, setFilterStatus] = useState<"all" | "waiting" | "purchased" | "skipped">("all")
  const [sendingEmail, setSendingEmail] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: "",
    category: "shopping",
    price: "",
    note: "",
    type: "impulsive" as "essential" | "impulsive",
  })

  const categories = ["shopping", "food", "health", "entertainment", "technology", "others"]

  useEffect(() => {
    const savedCurrency = localStorage.getItem("lifetrack-currency") || "IDR"
    const savedItems = localStorage.getItem("lifetrack-wishlist")

    setCurrency(savedCurrency)
    const wishlistItems = savedItems ? JSON.parse(savedItems) : []

    const updatedItems = wishlistItems.map((item: WishlistItem) => {
      if (item.status === "waiting") {
        const daysElapsed = Math.floor(
          (new Date().getTime() - new Date(item.createdDate).getTime()) / (1000 * 60 * 60 * 24),
        )

        if (daysElapsed >= 3 && item.reminderCount === 0) {
          return { ...item, status: "considering" as const }
        }

        if (item.lastReminderDate) {
          const daysSinceReminder = Math.floor(
            (new Date().getTime() - new Date(item.lastReminderDate).getTime()) / (1000 * 60 * 60 * 24),
          )
          if (daysSinceReminder >= 7 && item.reminderCount === 1) {
            return { ...item, status: "considering" as const }
          }
        }
      }
      return item
    })

    setItems(updatedItems)
    setMounted(true)
  }, [])

  if (!mounted) return null

  const handleAddItem = () => {
    if (!formData.name || !formData.price) {
      alert("Please fill in all fields")
      return
    }

    const newItem: WishlistItem = {
      id: Date.now().toString(),
      name: formData.name,
      category: formData.category,
      price: Number.parseFloat(formData.price),
      note: formData.note,
      type: formData.type,
      createdDate: new Date().toISOString(),
      status: "waiting",
      reminderCount: 0,
      reminderEmailSent: false,
      reconsiderEmailSent: false,
    }

    const updatedItems = [...items, newItem]
    setItems(updatedItems)
    localStorage.setItem("lifetrack-wishlist", JSON.stringify(updatedItems))

    setFormData({
      name: "",
      category: "shopping",
      price: "",
      note: "",
      type: "impulsive",
    })
    setShowForm(false)
  }

  const handleReminderAction = (id: string, action: "considering" | "purchased" | "skipped") => {
    const updatedItems = items.map((item) => {
      if (item.id === id) {
        if (action === "considering") {
          return {
            ...item,
            status: "waiting",
            lastReminderDate: new Date().toISOString(),
            reminderCount: item.reminderCount + 1,
          }
        } else {
          return { ...item, status: action }
        }
      }
      return item
    })

    setItems(updatedItems)
    localStorage.setItem("lifetrack-wishlist", JSON.stringify(updatedItems))
    setActiveReminder(null)
  }

  const handleSendEmailReminder = async (item: WishlistItem, reminderType: "first" | "reconsider") => {
    try {
      setSendingEmail(item.id)

      const response = await fetch("/api/wishlist/send-reminder", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          wishlistId: item.id,
          itemName: item.name,
          itemPrice: item.price,
          currency,
          itemType: item.type,
          reminderType,
          itemNote: item.note,
        }),
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to send email")
      }

      const updatedItems = items.map((i) => {
        if (i.id === item.id) {
          return {
            ...i,
            reminderEmailSent: reminderType === "first" ? true : i.reminderEmailSent,
            reconsiderEmailSent: reminderType === "reconsider" ? true : i.reconsiderEmailSent,
            emailSentAt: new Date().toISOString(),
          }
        }
        return i
      })

      setItems(updatedItems)
      localStorage.setItem("lifetrack-wishlist", JSON.stringify(updatedItems))

      alert(`Reminder email sent to your inbox!`)
    } catch (error) {
      console.error("Error sending email:", error)
      alert(`Failed to send email: ${error instanceof Error ? error.message : "Unknown error"}`)
    } finally {
      setSendingEmail(null)
    }
  }

  const handleDeleteItem = (id: string) => {
    const updatedItems = items.filter((item) => item.id !== id)
    setItems(updatedItems)
    localStorage.setItem("lifetrack-wishlist", JSON.stringify(updatedItems))
  }

  const filteredItems = items.filter((item) => filterStatus === "all" || item.status === filterStatus)

  const getReminderMessage = (item: WishlistItem) => {
    if (item.type === "essential") {
      return "Just a friendly reminder about this item you wanted!"
    } else {
      return item.reminderCount === 0
        ? "Do you still really need this?"
        : "Would future you be happy with this purchase?"
    }
  }

  const daysUntilReminder = (item: WishlistItem) => {
    const created = new Date(item.createdDate).getTime()
    const daysElapsed = Math.floor((new Date().getTime() - created) / (1000 * 60 * 60 * 24))

    if (item.reminderCount === 0) {
      return Math.max(0, 3 - daysElapsed)
    } else if (item.lastReminderDate) {
      const lastReminder = new Date(item.lastReminderDate).getTime()
      const daysSince = Math.floor((new Date().getTime() - lastReminder) / (1000 * 60 * 60 * 24))
      return Math.max(0, 7 - daysSince)
    }
    return 0
  }

  return (
    <div className="max-w-screen-md mx-auto p-4 space-y-6">
      {/* Premium header */}
      <div className="pt-6 px-2">
        <h1 className="text-3xl font-bold text-foreground mb-1">Wishlist</h1>
        <p className="text-muted-foreground">Control impulsive spending with smart timers</p>
      </div>

      <div className="px-2 flex gap-2 overflow-x-auto pb-2">
        {["all", "waiting", "purchased", "skipped"].map((status) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status as any)}
            className={`px-4 py-2 rounded-full text-sm font-semibold whitespace-nowrap transition-all ${
              filterStatus === status
                ? "bg-gradient-mint-button text-white soft-shadow"
                : "bg-secondary text-foreground hover:bg-muted border border-border"
            }`}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)}
          </button>
        ))}
      </div>

      {showForm && (
        <div className="px-2">
          <div className="glass-card glass-card-dark rounded-3xl p-5 soft-shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg text-foreground">Add to Wishlist</h3>
              <button onClick={() => setShowForm(false)} className="text-muted-foreground hover:text-foreground">
                <X size={20} />
              </button>
            </div>

            {/* Item name */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">Item Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., New headphones"
                className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-secondary text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>

            {/* Category */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-secondary text-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            {/* Price */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">Price ({currency})</label>
              <input
                type="number"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="0"
                className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-secondary text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all"
              />
            </div>

            {/* Type selection */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">Type</label>
              <div className="flex gap-2">
                {["essential", "impulsive"].map((type) => (
                  <button
                    key={type}
                    onClick={() => setFormData({ ...formData, type: type as "essential" | "impulsive" })}
                    className={`flex-1 px-4 py-2 rounded-2xl text-sm font-semibold transition-all ${
                      formData.type === type
                        ? "bg-gradient-mint-button text-white soft-shadow"
                        : "bg-secondary text-foreground hover:bg-muted"
                    }`}
                  >
                    {type.charAt(0).toUpperCase() + type.slice(1)}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {formData.type === "essential"
                  ? "No reminders, but you can track it"
                  : "Will receive reflection reminders to reconsider the purchase"}
              </p>
            </div>

            {/* Note */}
            <div>
              <label className="block text-sm font-semibold text-foreground mb-2">Note (optional)</label>
              <textarea
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                placeholder="Why do you want this?"
                className="w-full px-4 py-3 rounded-2xl border-2 border-border bg-secondary text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary transition-all resize-none"
                rows={2}
              />
            </div>

            {/* Submit button */}
            <button
              onClick={handleAddItem}
              className="w-full px-4 py-3 rounded-full bg-gradient-mint-button text-white hover:shadow-lg transition-all font-semibold flex items-center justify-center gap-2 soft-shadow"
            >
              <Plus size={20} />
              Add to Wishlist
            </button>
          </div>
        </div>
      )}

      {/* Add button */}
      {!showForm && (
        <div className="px-2">
          <button
            onClick={() => setShowForm(true)}
            className="w-full px-4 py-3 rounded-full bg-gradient-mint-button text-white hover:shadow-lg transition-all font-semibold flex items-center justify-center gap-2 soft-shadow"
          >
            <Plus size={20} />
            Add Wishlist Item
          </button>
        </div>
      )}

      {filteredItems.length > 0 ? (
        <div className="px-2 space-y-3">
          {filteredItems.map((item) => (
            <div key={item.id} className="glass-card glass-card-dark rounded-3xl overflow-hidden soft-shadow">
              {/* Reminder notification with premium styling */}
              {item.status === "considering" && activeReminder === item.id && (
                <div
                  className={`p-4 border-b ${
                    item.type === "essential" ? "bg-blue-50/80 border-blue-200" : "bg-orange-50/80 border-orange-200"
                  }`}
                >
                  <div className="flex gap-3">
                    <AlertCircle
                      size={20}
                      className={item.type === "essential" ? "text-blue-600" : "text-orange-600"}
                    />
                    <div className="flex-1">
                      <p
                        className={`font-bold text-sm ${
                          item.type === "essential" ? "text-blue-900" : "text-orange-900"
                        }`}
                      >
                        Time to Reflect
                      </p>
                      <p className={`text-sm mt-1 ${item.type === "essential" ? "text-blue-700" : "text-orange-700"}`}>
                        {getReminderMessage(item)}
                      </p>
                      <div className="flex gap-2 mt-4 flex-wrap">
                        <button
                          onClick={() => handleReminderAction(item.id, "considering")}
                          className="px-3 py-2 rounded-lg text-sm font-semibold bg-white border-2 border-current transition-all hover:bg-gray-50"
                        >
                          Still Considering
                        </button>
                        <button
                          onClick={() => handleReminderAction(item.id, "purchased")}
                          className="px-3 py-2 rounded-lg text-sm font-semibold bg-gradient-mint-button text-white transition-all hover:shadow-md"
                        >
                          Buy Now
                        </button>
                        <button
                          onClick={() => handleReminderAction(item.id, "skipped")}
                          className="px-3 py-2 rounded-lg text-sm font-semibold bg-gray-200 text-gray-700 transition-all hover:bg-gray-300"
                        >
                          Skip
                        </button>
                        <button
                          onClick={() =>
                            handleSendEmailReminder(item, item.reminderCount === 0 ? "first" : "reconsider")
                          }
                          disabled={
                            sendingEmail === item.id ||
                            (item.reminderCount === 0 ? item.reminderEmailSent : item.reconsiderEmailSent)
                          }
                          className={`px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-all ${
                            sendingEmail === item.id
                              ? "bg-gray-300 text-gray-600 cursor-wait"
                              : (item.reminderCount === 0 ? item.reminderEmailSent : item.reconsiderEmailSent)
                                ? "bg-green-100 text-green-700 cursor-default"
                                : "bg-blue-100 text-blue-700 hover:bg-blue-200"
                          }`}
                        >
                          <Mail size={16} />
                          {sendingEmail === item.id
                            ? "Sending..."
                            : (item.reminderCount === 0 ? item.reminderEmailSent : item.reconsiderEmailSent)
                              ? "Email Sent"
                              : "Send Email"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Item content */}
              <div className="p-4 flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-2 flex-wrap">
                    <h3 className="font-bold text-foreground">{item.name}</h3>
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        item.type === "essential" ? "bg-blue-100 text-blue-700" : "bg-orange-100 text-orange-700"
                      }`}
                    >
                      {item.type.charAt(0).toUpperCase() + item.type.slice(1)}
                    </span>
                  </div>

                  <p className="text-sm text-muted-foreground mb-2">{item.category}</p>

                  {item.note && <p className="text-xs text-muted-foreground italic mb-3">"{item.note}"</p>}

                  {item.status === "waiting" && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-primary bg-primary/10 w-fit px-3 py-1.5 rounded-full">
                      <Clock size={14} />
                      <span>
                        {item.reminderCount === 0
                          ? `Reminder in ${daysUntilReminder(item)} days`
                          : `Check-in in ${daysUntilReminder(item)} days`}
                      </span>
                    </div>
                  )}

                  {item.status === "purchased" && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-green-600 bg-green-50 w-fit px-3 py-1.5 rounded-full">
                      <CheckCircle2 size={14} />
                      <span>Purchased</span>
                    </div>
                  )}

                  {item.status === "skipped" && (
                    <div className="text-xs font-semibold text-muted-foreground">Not purchased</div>
                  )}
                </div>

                <div className="flex items-center gap-3 flex-shrink-0">
                  <div className="text-right">
                    <p className="font-bold text-lg text-foreground">{item.price.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">{currency}</p>
                  </div>
                  {item.status === "waiting" && (
                    <button
                      onClick={() => handleDeleteItem(item.id)}
                      className="text-muted-foreground hover:text-destructive transition-colors p-2 hover:bg-secondary rounded-lg"
                    >
                      <X size={18} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-2">
          <div className="glass-card glass-card-dark rounded-3xl p-8 soft-shadow text-center">
            <Heart size={32} className="mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-muted-foreground font-semibold mb-1">No items in this category</p>
            <p className="text-sm text-muted-foreground">
              {filterStatus === "all" ? "Add your first wishlist item to get started" : `No ${filterStatus} items yet`}
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
