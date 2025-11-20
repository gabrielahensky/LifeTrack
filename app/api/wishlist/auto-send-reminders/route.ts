import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { sendWishlistReminderEmail, logEmailInDatabase } from "@/lib/email"

// This endpoint can be called by a cron service (like Vercel Cron, EasyCron, or internal scheduler)
// to automatically send reminder emails for wishlist items that have reached their reminder dates

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      cookies: {
        getAll() {
          return []
        },
        setAll() {},
      },
    })

    const now = new Date()
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000)

    const { data: firstReminderItems, error: firstReminderError } = await supabase
      .from("wishlist")
      .select("*, profiles(email)")
      .eq("status", "waiting")
      .eq("reminder_email_sent", false)
      .lt("added_date", threeDaysAgo.toISOString())
      .gt("added_date", new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString())

    if (firstReminderError) {
      console.error("Error fetching first reminder items:", firstReminderError)
      throw firstReminderError
    }

    let firstRemindersSent = 0
    let firstRemindersError = 0

    if (firstReminderItems && firstReminderItems.length > 0) {
      for (const item of firstReminderItems) {
        try {
          const profile = Array.isArray(item.profiles) ? item.profiles[0] : item.profiles

          if (!profile?.email) {
            console.log(`[v0] Skipping item ${item.id} - no email found`)
            continue
          }

          const result = await sendWishlistReminderEmail({
            userEmail: profile.email,
            itemName: item.name,
            itemPrice: item.price,
            currency: "IDR", // You might want to fetch this from profile
            itemType: item.item_type,
            reminderType: "first",
            itemNote: item.notes,
          })

          if (result.error) {
            console.error(`Failed to send email for item ${item.id}:`, result.error)
            firstRemindersError++
            continue
          }

          await supabase
            .from("wishlist")
            .update({
              reminder_email_sent: true,
              email_sent_at: new Date().toISOString(),
            })
            .eq("id", item.id)

          await logEmailInDatabase(
            supabase,
            item.user_id,
            item.id,
            "wishlist_reminder_first",
            profile.email,
            `First reminder: ${item.name}`,
            "sent",
          )

          firstRemindersSent++
        } catch (error) {
          console.error(`Error processing item ${item.id}:`, error)
          firstRemindersError++
        }
      }
    }

    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    const { data: secondReminderItems, error: secondReminderError } = await supabase
      .from("wishlist")
      .select("*, profiles(email)")
      .eq("status", "waiting")
      .eq("reminder_email_sent", true)
      .eq("reconsider_email_sent", false)
      .lt("email_sent_at", sevenDaysAgo.toISOString())

    if (secondReminderError) {
      console.error("Error fetching second reminder items:", secondReminderError)
      throw secondReminderError
    }

    let secondRemindersSent = 0
    let secondRemindersError = 0

    if (secondReminderItems && secondReminderItems.length > 0) {
      for (const item of secondReminderItems) {
        try {
          const profile = Array.isArray(item.profiles) ? item.profiles[0] : item.profiles

          if (!profile?.email) {
            console.log(`[v0] Skipping item ${item.id} - no email found`)
            continue
          }

          const result = await sendWishlistReminderEmail({
            userEmail: profile.email,
            itemName: item.name,
            itemPrice: item.price,
            currency: "IDR", // You might want to fetch this from profile
            itemType: item.item_type,
            reminderType: "reconsider",
            itemNote: item.notes,
          })

          if (result.error) {
            console.error(`Failed to send email for item ${item.id}:`, result.error)
            secondRemindersError++
            continue
          }

          await supabase
            .from("wishlist")
            .update({
              reconsider_email_sent: true,
              email_sent_at: new Date().toISOString(),
            })
            .eq("id", item.id)

          await logEmailInDatabase(
            supabase,
            item.user_id,
            item.id,
            "wishlist_reminder_reconsider",
            profile.email,
            `Reconsider reminder: ${item.name}`,
            "sent",
          )

          secondRemindersSent++
        } catch (error) {
          console.error(`Error processing item ${item.id}:`, error)
          secondRemindersError++
        }
      }
    }

    return NextResponse.json(
      {
        success: true,
        summary: {
          firstRemindersSent,
          firstRemindersError,
          secondRemindersSent,
          secondRemindersError,
          totalSent: firstRemindersSent + secondRemindersSent,
          totalErrors: firstRemindersError + secondRemindersError,
        },
      },
      { status: 200 },
    )
  } catch (error) {
    console.error("Auto-send reminders error:", error)
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
